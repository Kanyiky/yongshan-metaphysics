#!/usr/bin/env node
/**
 * Build compact birthplace data for /divination/bazi/.
 *
 * Sources (real administrative / gazetteer records, no invented coordinates):
 * - China prefecture-level divisions: modood/Administrative-divisions-of-China
 *   (NBS 2023 statistical division codes)
 * - US / JP / KR / TH / TW / CN coordinates and English names:
 *   dr5hn/countries-states-cities-database (ODbL-1.0)
 * - Vietnam 63-province structure: daohoangson/dvhcvn
 *
 * Output: public/data/bazi-cities.json
 *
 * Compact city tuple: [zhName, enName, lat|null, lng|null]
 */
import { createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createGunzip, gunzipSync } from "node:zlib";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = process.env.BAZI_GEO_CACHE || "/tmp/bazi-geo";
const OUT = join(ROOT, "public/data/bazi-cities.json");

const SOURCES = {
  chinaProvinces: {
    file: "china-provinces.json",
    url: "https://raw.githubusercontent.com/modood/Administrative-divisions-of-China/master/dist/provinces.json"
  },
  chinaCities: {
    file: "china-cities.json",
    url: "https://raw.githubusercontent.com/modood/Administrative-divisions-of-China/master/dist/cities.json"
  },
  chinaAreas: {
    file: "china-areas.json",
    url: "https://raw.githubusercontent.com/modood/Administrative-divisions-of-China/master/dist/areas.json"
  },
  world: {
    file: "json-countries+states+cities.json.gz",
    url: "https://github.com/dr5hn/countries-states-cities-database/releases/download/v6.6.0-export.3/json-countries+states+cities.json.gz"
  },
  translations: {
    file: "csv-translations.csv.gz",
    url: "https://github.com/dr5hn/countries-states-cities-database/releases/download/v6.6.0-export.3/csv-translations.csv.gz"
  },
  vietnam: {
    file: "dvhcvn.json",
    url: "https://raw.githubusercontent.com/daohoangson/dvhcvn/master/data/dvhcvn.json"
  }
};

const US_SKIP = new Set(["AS", "AE", "AA", "AP", "GU", "MP", "PR", "UM", "VI"]);
const MUNICIPALITIES = {
  "11": "北京市",
  "12": "天津市",
  "31": "上海市",
  "50": "重庆市"
};

const T2S = {
  臺: "台", 台: "台", 國: "国", 區: "区", 縣: "县", 鄉: "乡", 鎮: "镇", 島: "岛",
  門: "门", 蓮: "莲", 東: "东", 灣: "湾", 陽: "阳", 陰: "阴", 雲: "云", 電: "电",
  風: "风", 龍: "龙", 鳳: "凤", 華: "华", 廣: "广", 慶: "庆", 寧: "宁", 遠: "远",
  達: "达", 運: "运", 連: "连", 進: "进", 過: "过", 還: "还", 這: "这", 裡: "里",
  後: "后", 從: "从", 來: "来", 個: "个", 們: "们", 與: "与", 為: "为", 無: "无",
  愛: "爱", 學: "学", 會: "会", 體: "体", 點: "点", 萬: "万", 億: "亿", 業: "业",
  叢: "丛", 絲: "丝", 經: "经", 緯: "纬", 總: "总", 線: "线", 練: "练", 縣: "县",
  義: "义", 聖: "圣", 聽: "听", 聲: "声", 聯: "联", 肅: "肃", 腸: "肠", 膚: "肤",
  興: "兴", 舊: "旧", 舖: "铺", 艦: "舰", 藝: "艺", 莊: "庄", 葉: "叶", 蒼: "苍",
  蓋: "盖", 蔣: "蒋", 蕭: "萧", 薑: "姜", 蘇: "苏", 蘭: "兰", 處: "处", 號: "号",
  蟲: "虫", 術: "术", 衛: "卫", 製: "制", 複: "复", 見: "见", 規: "规", 視: "视",
  親: "亲", 觀: "观", 訂: "订", 計: "计", 訊: "讯", 討: "讨", 訓: "训", 記: "记",
  訪: "访", 設: "设", 許: "许", 診: "诊", 註: "注", 評: "评", 詞: "词", 試: "试",
  詩: "诗", 話: "话", 該: "该", 詳: "详", 認: "认", 語: "语", 誤: "误", 說: "说",
  請: "请", 諸: "诸", 諾: "诺", 謀: "谋", 謂: "谓", 講: "讲", 謝: "谢", 證: "证",
  識: "识", 議: "议", 護: "护", 讀: "读", 變: "变", 讓: "让", 豐: "丰", 豬: "猪",
  貓: "猫", 貝: "贝", 貞: "贞", 負: "负", 財: "财", 貢: "贡", 貧: "贫", 貨: "货",
  販: "贩", 貪: "贪", 貫: "贯", 責: "责", 貴: "贵", 買: "买", 貸: "贷", 費: "费",
  貼: "贴", 貿: "贸", 賀: "贺", 資: "资", 賈: "贾", 賊: "贼", 賓: "宾", 賜: "赐",
  賞: "赏", 賢: "贤", 賣: "卖", 賦: "赋", 質: "质", 賬: "账", 賭: "赌", 賴: "赖",
  賺: "赚", 購: "购", 賽: "赛", 贈: "赠", 贊: "赞", 贏: "赢", 趙: "赵", 趕: "赶",
  趨: "趋", 跡: "迹", 踐: "践", 踴: "踊", 蹤: "踪", 車: "车", 軌: "轨", 軍: "军",
  軒: "轩", 軟: "软", 軸: "轴", 較: "较", 載: "载", 輔: "辅", 輕: "轻", 輛: "辆",
  輝: "辉", 輩: "辈", 輪: "轮", 輯: "辑", 輸: "输", 轄: "辖", 轉: "转", 轎: "轿",
  辦: "办", 辭: "辞", 農: "农", 迴: "回", 週: "周", 遊: "游", 運: "运", 過: "过",
  道: "道", 達: "达", 違: "违", 遙: "遥", 遜: "逊", 遞: "递", 遠: "远", 適: "适",
  遲: "迟", 遷: "迁", 選: "选", 遺: "遗", 遼: "辽", 邁: "迈", 還: "还", 邊: "边",
  邏: "逻", 郵: "邮", 鄉: "乡", 鄒: "邹", 鄧: "邓", 鄭: "郑", 鄰: "邻", 醜: "丑",
  醫: "医", 醬: "酱", 釀: "酿", 釋: "释", 釐: "厘", 針: "针", 釣: "钓", 鈴: "铃",
  鉅: "巨", 鉗: "钳", 鉸: "铰", 銀: "银", 銅: "铜", 銑: "铣", 銘: "铭", 銳: "锐",
  銷: "销", 鋁: "铝", 鋒: "锋", 鋤: "锄", 鋪: "铺", 鋼: "钢", 錄: "录", 錢: "钱",
  錦: "锦", 錫: "锡", 錯: "错", 鍋: "锅", 鍛: "锻", 鍵: "键", 鍾: "钟", 鎖: "锁",
  鎮: "镇", 鏡: "镜", 鐘: "钟", 鐵: "铁", 鐸: "铎", 鑄: "铸", 鑑: "鉴", 鑰: "钥",
  鑲: "镶", 長: "长", 開: "开", 閒: "闲", 間: "间", 閣: "阁", 閱: "阅", 關: "关",
  闡: "阐", 阪: "阪", 陝: "陕", 陣: "阵", 陰: "阴", 陳: "陈", 陸: "陆", 陽: "阳",
  隊: "队", 階: "阶", 際: "际", 隨: "随", 險: "险", 隱: "隐", 隻: "只", 雋: "隽",
  雖: "虽", 雙: "双", 雜: "杂", 雞: "鸡", 離: "离", 難: "难", 雲: "云", 電: "电",
  霧: "雾", 靈: "灵", 靜: "静", 韓: "韩", 韻: "韵", 響: "响", 頁: "页", 頂: "顶",
  頃: "顷", 項: "项", 順: "顺", 須: "须", 頌: "颂", 預: "预", 頑: "顽", 頒: "颁",
  頓: "顿", 頗: "颇", 領: "领", 頭: "头", 頰: "颊", 頸: "颈", 頻: "频", 顆: "颗",
  題: "题", 額: "额", 顏: "颜", 願: "愿", 類: "类", 顧: "顾", 顯: "显", 風: "风",
  飛: "飞", 飯: "饭", 飲: "饮", 飼: "饲", 飽: "饱", 飾: "饰", 餃: "饺", 餅: "饼",
  養: "养", 餘: "余", 館: "馆", 饀: "馅", 饋: "馈", 饑: "饥", 馬: "马", 馭: "驭",
  馮: "冯", 馳: "驰", 馴: "驯", 駁: "驳", 駐: "驻", 駕: "驾", 駛: "驶", 駝: "驼",
  駱: "骆", 駿: "骏", 騎: "骑", 騙: "骗", 騰: "腾", 驅: "驱", 驊: "骅", 驕: "骄",
  驗: "验", 驚: "惊", 驛: "驿", 驟: "骤", 驢: "驴", 髒: "脏", 體: "体", 髕: "髌",
  髮: "发", 鬆: "松", 鬍: "胡", 鬚: "须", 鬥: "斗", 鬧: "闹", 鬱: "郁", 魚: "鱼",
  魯: "鲁", 鮑: "鲍", 鮮: "鲜", 鯉: "鲤", 鯨: "鲸", 鰲: "鳌", 鱔: "鳝", 鱗: "鳞",
  鳥: "鸟", 鳩: "鸠", 鳳: "凤", 鳴: "鸣", 鴉: "鸦", 鴕: "鸵", 鴛: "鸳", 鴨: "鸭",
  鴻: "鸿", 鴿: "鸽", 鵑: "鹃", 鵝: "鹅", 鵡: "鹉", 鵬: "鹏", 鶯: "莺", 鶴: "鹤",
  鸚: "鹦", 鷹: "鹰", 鷺: "鹭", 鹹: "咸", 鹽: "盐", 麗: "丽", 麥: "麦", 麩: "麸",
  麵: "面", 黃: "黄", 點: "点", 黨: "党", 齊: "齐", 齋: "斋", 齒: "齿", 齡: "龄",
  龍: "龙", 龔: "龚", 龜: "龟", 広島: "广岛", 広: "广", 浜: "滨", 渋: "涩",
  沢: "泽", 桜: "樱", 黒: "黑", 辺: "边", 芸: "艺", 気: "气", 円: "圆", 図: "图",
  団: "团", 囲: "围", 圧: "压", 塩: "盐", 壱: "壹", 売: "卖", 変: "变", 奥: "奥",
  奨: "奖", 嬢: "娘", 実: "实", 寛: "宽", 寝: "寝", 対: "对", 専: "专", 将: "将",
  尽: "尽", 届: "届", 島: "岛", 崎: "崎", 巣: "巢", 帯: "带", 帰: "归", 庁: "厅",
  広: "广", 廃: "废", 廻: "回", 弾: "弹", 当: "当", 径: "径", 従: "从", 徳: "德",
  徴: "征", 応: "应", 懐: "怀", 戦: "战", 戯: "戏", 戸: "户", 払: "拂", 抜: "拔",
  択: "择", 拠: "据", 挿: "插", 掲: "揭", 揺: "摇", 摂: "摄", 撃: "击", 斉: "齐",
  斎: "斋", 断: "断", 旧: "旧", 暁: "晓", 暦: "历", 曽: "曾", 桧: "桧", 桟: "栈",
  棟: "栋", 楽: "乐", 楼: "楼", 楕: "椭", 様: "样", 権: "权", 横: "横", 橋: "桥",
  機: "机", 欄: "栏", 欠: "欠", 歩: "步", 歳: "岁", 歴: "历", 残: "残", 殻: "壳",
  毎: "每", 気: "气", 氷: "冰", 汚: "污", 沢: "泽", 涙: "泪", 渇: "渴", 渋: "涩",
  済: "济", 渉: "涉", 渓: "溪", 滝: "泷", 漢: "汉", 潅: "灌", 瀬: "濑", 灯: "灯",
  炉: "炉", 焼: "烧", 営: "营", 煮: "煮", 爵: "爵", 犠: "牺", 状: "状", 狭: "狭",
  猟: "猎", 獣: "兽", 献: "献", 瓶: "瓶", 画: "画", 畳: "叠", 疎: "疏", 痩: "瘦",
  発: "发", 県: "县", 砕: "碎", 砺: "砺", 碑: "碑", 礼: "礼", 祷: "祷", 禅: "禅",
  秀: "秀", 称: "称", 稲: "稻", 穂: "穗", 穏: "稳", 穣: "穰", 窓: "窗", 竪: "竖",
  竜: "龙", 粋: "粹", 粛: "肃", 糸: "丝", 糾: "纠", 紀: "纪", 約: "约", 紅: "红",
  紋: "纹", 納: "纳", 純: "纯", 紙: "纸", 級: "级", 紛: "纷", 素: "素", 紡: "纺",
  索: "索", 紫: "紫", 累: "累", 細: "细", 紳: "绅", 紹: "绍", 紺: "绀", 終: "终",
  組: "组", 経: "经", 結: "结", 絞: "绞", 絡: "络", 給: "给", 統: "统", 絵: "绘",
  絶: "绝", 絹: "绢", 継: "继", 続: "续", 維: "维", 綱: "纲", 網: "网", 緊: "紧",
  緒: "绪", 線: "线", 締: "缔", 編: "编", 緩: "缓", 緯: "纬", 練: "练", 縁: "缘",
  縄: "绳", 縦: "纵", 縮: "缩", 績: "绩", 繁: "繁", 織: "织", 繕: "缮", 繭: "茧",
  繰: "缲", 缶: "罐", 罠: "阱", 罪: "罪", 置: "置", 罰: "罚", 署: "署", 罵: "骂",
  罷: "罢", 羅: "罗", 羊: "羊", 美: "美", 群: "群", 義: "义", 羽: "羽", 翁: "翁",
  翌: "翌", 習: "习", 翔: "翔", 翠: "翠", 翻: "翻", 翼: "翼", 老: "老", 考: "考",
  者: "者", 耐: "耐", 耕: "耕", 耳: "耳", 聖: "圣", 聞: "闻", 聡: "聪", 聴: "听",
  職: "职", 肉: "肉", 肌: "肌", 肖: "肖", 肝: "肝", 股: "股", 肢: "肢", 肥: "肥",
  肩: "肩", 肯: "肯", 育: "育", 肺: "肺", 胃: "胃", 胆: "胆", 背: "背", 胎: "胎",
  胞: "胞", 胡: "胡", 胴: "胴", 胸: "胸", 能: "能", 脂: "脂", 脅: "胁", 脈: "脉",
  脚: "脚", 脱: "脱", 脳: "脑", 脹: "胀", 腐: "腐", 腕: "腕", 腰: "腰", 腸: "肠",
  腹: "腹", 膚: "肤", 膜: "膜", 膝: "膝", 膨: "膨", 膳: "膳", 臓: "脏", 臣: "臣",
  臨: "临", 自: "自", 臭: "臭", 至: "至", 致: "致", 興: "兴", 舌: "舌", 舎: "舍",
  舗: "铺", 舞: "舞", 舟: "舟", 航: "航", 般: "般", 船: "船", 艇: "艇", 艦: "舰",
  良: "良", 色: "色", 艶: "艳", 芋: "芋", 芝: "芝", 花: "花", 芳: "芳", 芸: "艺",
  芽: "芽", 苗: "苗", 若: "若", 苦: "苦", 英: "英", 茂: "茂", 茎: "茎", 茶: "茶",
  草: "草", 荒: "荒", 荷: "荷", 菊: "菊", 菓: "果", 菜: "菜", 華: "华", 落: "落",
  葉: "叶", 著: "著", 葬: "葬", 蒸: "蒸", 蓄: "蓄", 蓮: "莲", 蔵: "藏", 薄: "薄",
  薬: "药", 藤: "藤", 蘭: "兰", 虎: "虎", 虐: "虐", 虚: "虚", 虫: "虫", 虹: "虹",
  蚊: "蚊", 蚕: "蚕", 蛇: "蛇", 蛍: "萤", 蛮: "蛮", 蝶: "蝶", 融: "融", 血: "血",
  衆: "众", 行: "行", 術: "术", 街: "街", 衛: "卫", 衡: "衡", 衣: "衣", 表: "表",
  衰: "衰", 袋: "袋", 袖: "袖", 被: "被", 裁: "裁", 裂: "裂", 装: "装", 裏: "里",
  補: "补", 裸: "裸", 製: "制", 複: "复", 褐: "褐", 褒: "褒", 襟: "襟", 襲: "袭",
  西: "西", 要: "要", 覆: "覆", 覇: "霸", 見: "见", 規: "规", 視: "视", 覚: "觉",
  覧: "览", 親: "亲", 観: "观", 角: "角", 解: "解", 触: "触", 言: "言", 訂: "订",
  計: "计", 討: "讨", 訓: "训", 託: "托", 記: "记", 訟: "讼", 訪: "访", 設: "设",
  許: "许", 訳: "译", 訴: "诉", 診: "诊", 証: "证", 詐: "诈", 詔: "诏", 評: "评",
  詞: "词", 詠: "咏", 試: "试", 詩: "诗", 話: "话", 該: "该", 詳: "详", 誇: "夸",
  誉: "誉", 誌: "志", 認: "认", 誓: "誓", 誕: "诞", 誘: "诱", 語: "语", 誠: "诚",
  誤: "误", 説: "说", 読: "读", 誰: "谁", 課: "课", 調: "调", 談: "谈", 請: "请",
  論: "论", 諭: "谕", 諮: "咨", 諸: "诸", 諾: "诺", 謀: "谋", 謁: "谒", 謄: "誊",
  謎: "谜", 謙: "谦", 講: "讲", 謝: "谢", 謡: "谣", 謹: "谨", 譜: "谱", 警: "警",
  議: "议", 護: "护", 譲: "让", 谷: "谷", 豆: "豆", 豊: "丰", 豚: "豚", 象: "象",
  豪: "豪", 貝: "贝", 貞: "贞", 負: "负", 財: "财", 貢: "贡", 貧: "贫", 貨: "货",
  販: "贩", 貪: "贪", 貫: "贯", 責: "责", 貯: "贮", 貴: "贵", 買: "买", 貸: "贷",
  費: "费", 貼: "贴", 貿: "贸", 賀: "贺", 賂: "赂", 賃: "赁", 賄: "贿", 資: "资",
  賊: "贼", 賓: "宾", 賜: "赐", 賞: "赏", 賠: "赔", 賢: "贤", 売: "卖", 賦: "赋",
  質: "质", 賭: "赌", 購: "购", 贈: "赠", 赤: "赤", 赦: "赦", 走: "走", 赴: "赴",
  起: "起", 超: "超", 越: "越", 趣: "趣", 足: "足", 距: "距", 跡: "迹", 路: "路",
  跳: "跳", 践: "践", 踊: "踊", 踏: "踏", 踪: "踪", 蹴: "蹴", 躍: "跃", 身: "身",
  車: "车", 軌: "轨", 軍: "军", 軒: "轩", 軟: "软", 転: "转", 軸: "轴", 軽: "轻",
  較: "较", 載: "载", 輔: "辅", 輝: "辉", 輩: "辈", 輪: "轮", 輸: "输", 轄: "辖",
  辛: "辛", 辞: "辞", 農: "农", 辺: "边", 込: "込", 辻: "辻", 迅: "迅", 迎: "迎",
  近: "近", 返: "返", 迫: "迫", 迭: "迭", 述: "述", 迷: "迷", 追: "追", 退: "退",
  送: "送", 逃: "逃", 逆: "逆", 透: "透", 逐: "逐", 逓: "递", 途: "途", 通: "通",
  逝: "逝", 速: "速", 造: "造", 連: "连", 逮: "逮", 週: "周", 進: "进", 逸: "逸",
  遂: "遂", 遅: "迟", 遇: "遇", 遊: "游", 運: "运", 遍: "遍", 過: "过", 道: "道",
  達: "达", 違: "违", 遠: "远", 遣: "遣", 遥: "遥", 適: "适", 遭: "遭", 遮: "遮",
  遵: "遵", 遷: "迁", 選: "选", 遺: "遗", 遼: "辽", 避: "避", 還: "还", 邦: "邦",
  邪: "邪", 邸: "邸", 郊: "郊", 郎: "郎", 郡: "郡", 部: "部", 郭: "郭", 郵: "邮",
  郷: "乡", 都: "都", 酉: "酉", 酌: "酌", 配: "配", 酒: "酒", 酔: "醉", 酢: "醋",
  酪: "酪", 酬: "酬", 酵: "酵", 酷: "酷", 酸: "酸", 醜: "丑", 醤: "酱", 醸: "酿",
  采: "采", 釈: "释", 里: "里", 重: "重", 野: "野", 量: "量", 金: "金", 針: "针",
  釣: "钓", 鈍: "钝", 鈴: "铃", 鉄: "铁", 鉛: "铅", 鉢: "钵", 鉱: "矿", 銀: "银",
  銃: "铳", 銅: "铜", 銘: "铭", 銭: "钱", 鋭: "锐", 鋳: "铸", 鋼: "钢", 錘: "锤",
  錠: "锭", 錦: "锦", 錬: "炼", 録: "录", 鍋: "锅", 鍛: "锻", 鍵: "键", 鎌: "镰",
  鎖: "锁", 鎮: "镇", 鏡: "镜", 鐘: "钟", 鑑: "鉴", 長: "长", 門: "门", 閉: "闭",
  開: "开", 閑: "闲", 間: "间", 関: "关", 閣: "阁", 閥: "阀", 閲: "阅", 闘: "斗",
  阪: "阪", 防: "防", 阻: "阻", 阿: "阿", 附: "附", 限: "限", 陛: "陛", 院: "院",
  陣: "阵", 除: "除", 陥: "陷", 陪: "陪", 陰: "阴", 陳: "陈", 陵: "陵", 陶: "陶",
  陸: "陆", 険: "险", 陽: "阳", 隅: "隅", 隆: "隆", 隊: "队", 階: "阶", 随: "随",
  隔: "隔", 際: "际", 障: "障", 隠: "隐", 隣: "邻", 隷: "隶", 隻: "只", 雄: "雄",
  雅: "雅", 集: "集", 雇: "雇", 雌: "雌", 雑: "杂", 離: "离", 難: "难", 雨: "雨",
  雪: "雪", 雰: "氛", 雲: "云", 零: "零", 雷: "雷", 電: "电", 需: "需", 震: "震",
  霊: "灵", 霜: "霜", 霧: "雾", 露: "露", 青: "青", 静: "静", 非: "非", 面: "面",
  革: "革", 靴: "靴", 韓: "韩", 音: "音", 韻: "韵", 響: "响", 頁: "页", 頂: "顶",
  頃: "顷", 項: "项", 順: "顺", 須: "须", 預: "预", 頑: "顽", 頒: "颁", 頓: "顿",
  領: "领", 頭: "头", 頻: "频", 頼: "赖", 題: "题", 額: "额", 顔: "颜", 願: "愿",
  類: "类", 顧: "顾", 風: "风", 飛: "飞", 食: "食", 飢: "饥", 飯: "饭", 飲: "饮",
  飼: "饲", 飽: "饱", 飾: "饰", 養: "养", 餓: "饿", 館: "馆", 首: "首", 香: "香",
  馬: "马", 駄: "驮", 駅: "驿", 駆: "驱", 駐: "驻", 騎: "骑", 騒: "骚", 験: "验",
  騰: "腾", 驚: "惊", 骨: "骨", 髄: "髓", 高: "高", 髪: "发", 鬼: "鬼", 魂: "魂",
  魅: "魅", 魔: "魔", 魚: "鱼", 鮮: "鲜", 鯨: "鲸", 鳥: "鸟", 鳴: "鸣", 鶏: "鸡",
  鶴: "鹤", 鹿: "鹿", 麗: "丽", 麦: "麦", 麹: "曲", 麻: "麻", 黄: "黄", 黒: "黑",
  黙: "默", 鼓: "鼓", 鼠: "鼠", 鼻: "鼻", 齢: "龄", 竜: "龙"
};

const KR_STATE_ZH = {
  Seoul: "首尔",
  Busan: "釜山",
  Daegu: "大邱",
  Incheon: "仁川",
  Gwangju: "光州",
  Daejeon: "大田",
  Ulsan: "蔚山",
  Sejong: "世宗",
  "Sejong City": "世宗",
  Gyeonggi: "京畿道",
  Gangwon: "江原道",
  "North Chungcheong": "忠清北道",
  "South Chungcheong": "忠清南道",
  "North Jeolla": "全罗北道",
  "South Jeolla": "全罗南道",
  "North Gyeongsang": "庆尚北道",
  "South Gyeongsang": "庆尚南道",
  Jeju: "济州"
};

const VN_PROVINCE_ZH = {
  "Thành phố Hà Nội": "河内",
  "Tỉnh Hà Giang": "河江",
  "Tỉnh Cao Bằng": "高平",
  "Tỉnh Bắc Kạn": "北𣴓",
  "Tỉnh Tuyên Quang": "宣光",
  "Tỉnh Lào Cai": "老街",
  "Tỉnh Điện Biên": "奠边",
  "Tỉnh Lai Châu": "莱州",
  "Tỉnh Sơn La": "山罗",
  "Tỉnh Yên Bái": "安沛",
  "Tỉnh Hoà Bình": "和平",
  "Tỉnh Thái Nguyên": "太原",
  "Tỉnh Lạng Sơn": "谅山",
  "Tỉnh Quảng Ninh": "广宁",
  "Tỉnh Bắc Giang": "北江",
  "Tỉnh Phú Thọ": "富寿",
  "Tỉnh Vĩnh Phúc": "永福",
  "Tỉnh Bắc Ninh": "北宁",
  "Tỉnh Hải Dương": "海阳",
  "Thành phố Hải Phòng": "海防",
  "Tỉnh Hưng Yên": "兴安",
  "Tỉnh Thái Bình": "太平",
  "Tỉnh Hà Nam": "河南",
  "Tỉnh Nam Định": "南定",
  "Tỉnh Ninh Bình": "宁平",
  "Tỉnh Thanh Hóa": "清化",
  "Tỉnh Nghệ An": "义安",
  "Tỉnh Hà Tĩnh": "河静",
  "Tỉnh Quảng Bình": "广平",
  "Tỉnh Quảng Trị": "广治",
  "Thành phố Huế": "顺化",
  "Thành phố Đà Nẵng": "岘港",
  "Tỉnh Quảng Nam": "广南",
  "Tỉnh Quảng Ngãi": "广义",
  "Tỉnh Bình Định": "平定",
  "Tỉnh Phú Yên": "富安",
  "Tỉnh Khánh Hòa": "庆和",
  "Tỉnh Ninh Thuận": "宁顺",
  "Tỉnh Bình Thuận": "平顺",
  "Tỉnh Kon Tum": "昆嵩",
  "Tỉnh Gia Lai": "嘉莱",
  "Tỉnh Đắk Lắk": "得乐",
  "Tỉnh Đắk Nông": "得农",
  "Tỉnh Lâm Đồng": "林同",
  "Tỉnh Bình Phước": "平福",
  "Tỉnh Tây Ninh": "西宁",
  "Tỉnh Bình Dương": "平阳",
  "Tỉnh Đồng Nai": "同奈",
  "Tỉnh Bà Rịa - Vũng Tàu": "巴地头顿",
  "Thành phố Hồ Chí Minh": "胡志明市",
  "Tỉnh Long An": "隆安",
  "Tỉnh Tiền Giang": "前江",
  "Tỉnh Bến Tre": "槟椥",
  "Tỉnh Trà Vinh": "茶荣",
  "Tỉnh Vĩnh Long": "永隆",
  "Tỉnh Đồng Tháp": "同塔",
  "Tỉnh An Giang": "安江",
  "Tỉnh Kiên Giang": "坚江",
  "Thành phố Cần Thơ": "芹苴",
  "Tỉnh Hậu Giang": "后江",
  "Tỉnh Sóc Trăng": "朔庄",
  "Tỉnh Bạc Liêu": "薄辽",
  "Tỉnh Cà Mau": "金瓯"
};

const VN_CITY_ZH = {
  "Hà Nội": "河内",
  "Ha Noi": "河内",
  Hanoi: "河内",
  "Hồ Chí Minh": "胡志明市",
  "Ho Chi Minh": "胡志明市",
  "Ho Chi Minh City": "胡志明市",
  "Đà Nẵng": "岘港",
  "Da Nang": "岘港",
  "Hải Phòng": "海防",
  "Hai Phong": "海防",
  "Cần Thơ": "芹苴",
  "Can Tho": "芹苴",
  Huế: "顺化",
  Hue: "顺化",
  "Hạ Long": "下龙",
  "Ha Long": "下龙",
  "Nha Trang": "芽庄",
  "Đà Lạt": "大叻",
  "Da Lat": "大叻",
  "Vũng Tàu": "头顿",
  "Vung Tau": "头顿",
  "Hội An": "会安",
  "Hoi An": "会安",
  "Phú Quốc": "富国",
  "Phu Quoc": "富国",
  "Biên Hòa": "边和",
  "Bien Hoa": "边和",
  Vinh: "荣市",
  "Buôn Ma Thuột": "邦美蜀",
  "Quy Nhơn": "归仁",
  "Thủ Đức": "守德"
};

const TW_STATES = [
  ["TPE", "台北市", "Taipei"],
  ["NWT", "新北市", "New Taipei"],
  ["TAO", "桃园市", "Taoyuan"],
  ["TXG", "台中市", "Taichung"],
  ["TNN", "台南市", "Tainan"],
  ["KHH", "高雄市", "Kaohsiung"],
  ["KEE", "基隆市", "Keelung"],
  ["HSZ", "新竹市", "Hsinchu"],
  ["CYI", "嘉义市", "Chiayi"],
  ["HSQ", "新竹县", "Hsinchu County"],
  ["MIA", "苗栗县", "Miaoli"],
  ["CHA", "彰化县", "Changhua"],
  ["NAN", "南投县", "Nantou"],
  ["YUN", "云林县", "Yunlin"],
  ["CYQ", "嘉义县", "Chiayi County"],
  ["PIF", "屏东县", "Pingtung"],
  ["ILA", "宜兰县", "Yilan"],
  ["HUA", "花莲县", "Hualien"],
  ["TTT", "台东县", "Taitung"],
  ["PEN", "澎湖县", "Penghu"],
  ["KIN", "金门县", "Kinmen"],
  ["LIE", "连江县", "Lienchiang"]
];

function toSimplified(text) {
  return String(text || "").replace(/./gu, (ch) => T2S[ch] || ch);
}

function hasCjk(text) {
  return /[\u3400-\u9fff]/.test(text || "");
}

function roundCoord(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.round(num * 1e5) / 1e5;
}

function cityTuple(zh, en, lat, lng) {
  const zhName = (zh || en || "").trim();
  const enName = (en || zh || "").trim();
  const la = roundCoord(lat);
  const ln = roundCoord(lng);
  if (la == null || ln == null) return [zhName, enName];
  return [zhName, enName, la, ln];
}

function stripAdminSuffix(name) {
  return String(name || "")
    .replace(/(特别行政区|自治区|自治州|地区|林区|盟|省|市|县)$/u, "")
    .trim();
}

function foldLatin(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function uniqueCities(list) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const key = `${item[0]}|${item[1]}`.toLowerCase();
    if (seen.has(key) || !item[0]) continue;
    seen.add(key);
    out.push(item);
  }
  out.sort((a, b) => a[0].localeCompare(b[0], "zh-CN"));
  return out;
}

async function download(url, dest) {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`下载失败 ${res.status} ${url}`);
  mkdirSync(dirname(dest), { recursive: true });
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
}

async function ensureSources() {
  mkdirSync(CACHE, { recursive: true });
  for (const source of Object.values(SOURCES)) {
    const dest = join(CACHE, source.file);
    if (!existsSync(dest)) {
      console.log(`下载 ${source.file}`);
      await download(source.url, dest);
    }
  }
}

function readJsonMaybeGzip(file) {
  const path = join(CACHE, file);
  const raw = readFileSync(path);
  const text = file.endsWith(".gz") ? gunzipSync(raw).toString("utf8") : raw.toString("utf8");
  return JSON.parse(text);
}

async function loadZhMaps(neededStateIds, neededCityIds) {
  const stateZh = new Map();
  const cityZh = new Map();
  const path = join(CACHE, SOURCES.translations.file);
  const stream = Readable.from(readFileSync(path)).pipe(createGunzip());
  let leftover = "";
  let header = null;
  for await (const chunk of stream) {
    leftover += chunk.toString("utf8");
    const lines = leftover.split(/\r?\n/);
    leftover = lines.pop() || "";
    for (const line of lines) {
      if (!header) {
        header = line.split(",");
        continue;
      }
      if (!line.includes(",zh-CN,")) continue;
      const first = line.indexOf(",");
      const second = line.indexOf(",", first + 1);
      const third = line.indexOf(",", second + 1);
      const placeId = line.slice(0, first);
      const placeType = line.slice(first + 1, second);
      const language = line.slice(second + 1, third);
      const translation = line.slice(third + 1);
      if (language !== "zh-CN") continue;
      if (placeType === "state" && neededStateIds.has(placeId)) stateZh.set(placeId, translation);
      if (placeType === "city" && neededCityIds.has(placeId)) cityZh.set(placeId, translation);
    }
  }
  return { stateZh, cityZh };
}

function indexChinaCoords(world, cityZh) {
  const cn = world.find((item) => item.iso2 === "CN");
  const byZh = new Map();
  const byEn = new Map();
  for (const state of cn.states || []) {
    for (const city of state.cities || []) {
      const zh = cityZh.get(String(city.id)) || "";
      const rec = {
        en: city.name,
        lat: city.latitude,
        lng: city.longitude,
        zh
      };
      if (zh) {
        byZh.set(zh, rec);
        byZh.set(stripAdminSuffix(zh), rec);
      }
      byEn.set(foldLatin(city.name), rec);
    }
  }
  return { byZh, byEn };
}

function lookupChinaCoord(index, zhName) {
  return (
    index.byZh.get(zhName) ||
    index.byZh.get(stripAdminSuffix(zhName)) ||
    null
  );
}

function plausibleZh(text) {
  if (!text || !hasCjk(text)) return false;
  if (/[久空]$/.test(text) && text.length <= 4) return false;
  return true;
}

function displayZh(preferred, fallbackNative, english) {
  if (plausibleZh(preferred)) return toSimplified(preferred);
  if (hasCjk(fallbackNative)) return toSimplified(fallbackNative);
  return english;
}

function buildChina(world, chinaProvinces, chinaCities, chinaAreas, cityZh) {
  const coordIndex = indexChinaCoords(world, cityZh);
  const areasByCity = new Map();
  for (const area of chinaAreas) {
    const list = areasByCity.get(area.cityCode) || [];
    list.push(area);
    areasByCity.set(area.cityCode, list);
  }

  const regions = [];
  for (const province of chinaProvinces) {
    const cities = [];
    if (MUNICIPALITIES[province.code]) {
      const name = MUNICIPALITIES[province.code];
      const hit = lookupChinaCoord(coordIndex, name);
      cities.push(cityTuple(name, hit?.en || name, hit?.lat, hit?.lng));
    } else {
      for (const city of chinaCities.filter((item) => item.provinceCode === province.code)) {
        if (city.name === "市辖区" || city.name === "县") continue;
        if (city.name === "省直辖县级行政区划") {
          for (const area of areasByCity.get(city.code) || []) {
            const hit = lookupChinaCoord(coordIndex, area.name);
            cities.push(cityTuple(area.name, hit?.en || area.name, hit?.lat, hit?.lng));
          }
          continue;
        }
        const hit = lookupChinaCoord(coordIndex, city.name);
        cities.push(cityTuple(city.name, hit?.en || city.name, hit?.lat, hit?.lng));
      }
    }
    regions.push([province.code, province.name, province.name, uniqueCities(cities)]);
  }

  const hk = world.find((item) => item.iso2 === "HK");
  const mo = world.find((item) => item.iso2 === "MO");
  const hkCities = [cityTuple("香港", "Hong Kong", hk?.latitude, hk?.longitude)];
  for (const state of hk?.states || []) {
    const zh = toSimplified(state.native || state.name);
    hkCities.push(cityTuple(zh.endsWith("区") ? zh : `${zh}区`, state.name, state.latitude, state.longitude));
  }
  regions.push(["81", "香港特别行政区", "Hong Kong", uniqueCities(hkCities)]);
  regions.push(["82", "澳门特别行政区", "Macau", uniqueCities([
    cityTuple("澳门", "Macau", mo?.latitude, mo?.longitude)
  ])]);

  return ["CN", "中国", "China", regions];
}

function buildTaiwan(world) {
  const tw = world.find((item) => item.iso2 === "TW");
  const byIso = new Map((tw?.states || []).map((state) => [state.iso2, state]));
  const regions = TW_STATES.map(([iso, zh, en]) => {
    const state = byIso.get(iso);
    const cities = [cityTuple(zh, en, state?.latitude, state?.longitude)];
    for (const city of state?.cities || []) {
      const native = city.name;
      cities.push(cityTuple(toSimplified(native), native, city.latitude, city.longitude));
    }
    return [iso, zh, en, uniqueCities(cities)];
  });
  return ["TW", "台湾", "Taiwan", regions];
}

function buildFromWorldCountry(world, iso, countryZh, countryEn, stateZh, cityZh, options = {}) {
  const country = world.find((item) => item.iso2 === iso);
  const regions = [];
  for (const state of country.states || []) {
    if (options.skipState?.(state)) continue;
    const mapped = options.mapState?.(state);
    if (mapped === null) continue;
    const regionId = mapped?.id || state.iso2;
    const regionZh = mapped?.zh || options.stateZh?.(state, stateZh.get(String(state.id))) || displayZh(stateZh.get(String(state.id)), state.native, state.name);
    const regionEn = mapped?.en || state.name;
    const sourceCities = mapped?.cities || state.cities || [];
    const cities = [];
    if (options.includeRegionAsCity) {
      cities.push(cityTuple(regionZh.replace(/(特别市|广域市|特别自治道|特别自治市|道)$/u, "") || regionZh, regionEn, state.latitude, state.longitude));
    }
    for (const city of sourceCities) {
      const zh = options.cityZh?.(city, cityZh.get(String(city.id)), state) || displayZh(cityZh.get(String(city.id)), city.native, city.name);
      cities.push(cityTuple(zh, city.name, city.latitude, city.longitude));
    }
    if (!cities.length && options.keepEmptyRegion) {
      cities.push(cityTuple(regionZh, regionEn, state.latitude, state.longitude));
    }
    regions.push([regionId, regionZh, regionEn, uniqueCities(cities)]);
  }
  if (options.extraRegions) regions.push(...options.extraRegions(country, regions));
  regions.sort((a, b) => a[1].localeCompare(b[1], "zh-CN"));
  return [iso, countryZh, countryEn, regions];
}

function splitKorea(world, stateZh, cityZh) {
  const kr = world.find((item) => item.iso2 === "KR");
  const regions = [];
  for (const state of kr.states || []) {
    if (state.name.includes("Jeonnam-Gwangju") || state.iso2 === "12") {
      const gwangjuCities = [];
      const jeonnamCities = [];
      for (const city of state.cities || []) {
        const bucket = /gwangju|gwangsan/i.test(city.name) ? gwangjuCities : jeonnamCities;
        const zh = displayZh(cityZh.get(String(city.id)), city.native, city.name);
        bucket.push(cityTuple(zh, city.name, city.latitude, city.longitude));
      }
      gwangjuCities.unshift(cityTuple("光州", "Gwangju", state.latitude, state.longitude));
      regions.push(["29", "光州", "Gwangju", uniqueCities(gwangjuCities)]);
      regions.push(["46", "全罗南道", "South Jeolla", uniqueCities(jeonnamCities)]);
      continue;
    }
    const zh = KR_STATE_ZH[state.name] || displayZh(stateZh.get(String(state.id)), state.native, state.name);
    const cities = [];
    const metro = /special city|metropolitan city|special self-governing city/i.test(state.type || "");
    if (metro) {
      cities.push(cityTuple(zh.replace(/特别行政区$/, ""), state.name.replace(/ City$/, ""), state.latitude, state.longitude));
    }
    for (const city of state.cities || []) {
      const cityNameZh = displayZh(cityZh.get(String(city.id)), city.native, city.name);
      cities.push(cityTuple(cityNameZh, city.name, city.latitude, city.longitude));
    }
    regions.push([state.iso2, zh, state.name.replace(/ City$/, ""), uniqueCities(cities)]);
  }
  regions.sort((a, b) => a[1].localeCompare(b[1], "zh-CN"));
  return ["KR", "韩国", "South Korea", regions];
}

function vietnamCityLabel(raw) {
  return String(raw || "")
    .replace(/^(Thành phố|Thành Phố|Tỉnh|Quận|Huyện|Thị xã|Thị Xã)\s+/u, "")
    .trim();
}

function buildVietnam(world, cityZh) {
  const dvhcvn = JSON.parse(readFileSync(join(CACHE, SOURCES.vietnam.file), "utf8"));
  const vn = world.find((item) => item.iso2 === "VN");
  const coordByFold = new Map();
  for (const state of vn.states || []) {
    coordByFold.set(foldLatin(state.name), { lat: state.latitude, lng: state.longitude, en: state.name });
    for (const city of state.cities || []) {
      coordByFold.set(foldLatin(city.name), {
        lat: city.latitude,
        lng: city.longitude,
        en: city.name,
        zh: cityZh.get(String(city.id))
      });
    }
  }

  const regions = [];
  for (const province of dvhcvn.data) {
    const zh = VN_PROVINCE_ZH[province.name];
    if (!zh) throw new Error(`越南省级中文名缺失：${province.name}`);
    const en = vietnamCityLabel(province.name);
    const cities = [];
    const provinceHit = coordByFold.get(foldLatin(en));
    const isMunicipality = province.type === "Thành phố Trung ương";
    if (isMunicipality) {
      cities.push(cityTuple(VN_CITY_ZH[en] || zh, en, provinceHit?.lat, provinceHit?.lng));
    }
    for (const level2 of province.level2s || []) {
      const type = level2.type || "";
      const isCity = /Thành phố|Thị xã/i.test(type);
      if (!isCity) continue;
      const cityEn = vietnamCityLabel(level2.name);
      const hit = coordByFold.get(foldLatin(cityEn)) || coordByFold.get(foldLatin(level2.name));
      const cityZhName = VN_CITY_ZH[cityEn] || VN_CITY_ZH[level2.name] || (plausibleZh(hit?.zh) ? hit.zh : cityEn);
      cities.push(cityTuple(cityZhName, cityEn, hit?.lat, hit?.lng));
    }
    if (!cities.length) {
      cities.push(cityTuple(zh, en, provinceHit?.lat, provinceHit?.lng));
    }
    regions.push([province.level1_id, zh, en, uniqueCities(cities)]);
  }
  regions.sort((a, b) => a[1].localeCompare(b[1], "zh-CN"));
  return ["VN", "越南", "Vietnam", regions];
}

function statsOf(countries) {
  return countries.map((country) => {
    const regions = country[3];
    const cities = regions.reduce((sum, region) => sum + region[3].length, 0);
    return { id: country[0], name: country[1], regions: regions.length, cities };
  });
}

async function main() {
  await ensureSources();
  const world = readJsonMaybeGzip(SOURCES.world.file);
  const chinaProvinces = JSON.parse(readFileSync(join(CACHE, SOURCES.chinaProvinces.file), "utf8"));
  const chinaCities = JSON.parse(readFileSync(join(CACHE, SOURCES.chinaCities.file), "utf8"));
  const chinaAreas = JSON.parse(readFileSync(join(CACHE, SOURCES.chinaAreas.file), "utf8"));

  const neededStateIds = new Set();
  const neededCityIds = new Set();
  for (const iso of ["CN", "US", "JP", "KR", "VN", "TH", "TW", "HK"]) {
    const country = world.find((item) => item.iso2 === iso);
    for (const state of country?.states || []) {
      neededStateIds.add(String(state.id));
      for (const city of state.cities || []) neededCityIds.add(String(city.id));
    }
  }
  const { stateZh, cityZh } = await loadZhMaps(neededStateIds, neededCityIds);

  const us = buildFromWorldCountry(world, "US", "美国", "United States", stateZh, cityZh, {
    skipState: (state) => US_SKIP.has(state.iso2) || !["state", "district"].includes(state.type),
    stateZh: (state, zh) => zh || state.name,
    includeRegionAsCity: false,
    extraRegions: (country, regions) => {
      const dc = regions.find((region) => region[0] === "DC");
      if (dc && !dc[3].some((city) => city[0] === "华盛顿" || /^washington$/i.test(city[1]))) {
        const dcState = (country.states || []).find((state) => state.iso2 === "DC");
        dc[3].unshift(cityTuple("华盛顿", "Washington", dcState?.latitude, dcState?.longitude));
        dc[3] = uniqueCities(dc[3]);
      }
      return [];
    }
  });

  const jp = buildFromWorldCountry(world, "JP", "日本", "Japan", stateZh, cityZh, {
    stateZh: (state, zh) => zh || toSimplified(state.native || state.name),
    includeRegionAsCity: true
  });

  const th = buildFromWorldCountry(world, "TH", "泰国", "Thailand", stateZh, cityZh, {
    skipState: (state) => state.iso2 === "S" || /pattaya/i.test(state.name),
    extraRegions: (country, regions) => {
      const chon = regions.find((region) => /chon/i.test(region[2]) || region[1].includes("春武里") || region[1].includes("春武里府") || region[1] === "春武里");
      const pattaya = (country.states || []).find((state) => /pattaya/i.test(state.name));
      if (chon && pattaya) {
        chon[3] = uniqueCities([...chon[3], cityTuple("芭堤雅", "Pattaya", pattaya.latitude, pattaya.longitude)]);
      }
      return [];
    },
    keepEmptyRegion: true,
    includeRegionAsCity: true
  });

  const countries = [
    buildChina(world, chinaProvinces, chinaCities, chinaAreas, cityZh),
    buildTaiwan(world),
    us,
    jp,
    splitKorea(world, stateZh, cityZh),
    buildVietnam(world, cityZh),
    th
  ];

  const payload = {
    v: 1,
    generatedAt: new Date().toISOString().slice(0, 10),
    note: "城市坐标仅收录开源地理数据集中的真实经纬度；真太阳时换算尚未启用。",
    sources: [
      "modood/Administrative-divisions-of-China (China prefecture-level names)",
      "dr5hn/countries-states-cities-database v6.6.0-export.3 (ODbL-1.0)",
      "daohoangson/dvhcvn (Vietnam 63 provinces and municipal cities)"
    ],
    countries
  };

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(payload));
  const bytes = Buffer.byteLength(JSON.stringify(payload));
  console.log(`写入 ${OUT} (${(bytes / 1024 / 1024).toFixed(2)} MB)`);
  for (const row of statsOf(countries)) {
    console.log(`${row.name}\t省/州 ${row.regions}\t市级 ${row.cities}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

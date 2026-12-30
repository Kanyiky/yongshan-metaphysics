import type { WuXing } from "../../lib/bazi/types";

export type KnowledgeEntry = {
  id: string;
  category: string;
  title: string;
  conditions: string;
  source: string;
  schoolNote?: string;
  body: string;
};

export const BAZI_KNOWLEDGE: KnowledgeEntry[] = [
  { id: "stem-jia", category: "十天干", title: "甲木", conditions: "日干或他干见甲", source: "《渊海子平》《三命通会》", body: "甲为阳木，取象乔木栋梁，主生发、伸展与向上。" },
  { id: "stem-yi", category: "十天干", title: "乙木", conditions: "日干或他干见乙", source: "《渊海子平》《三命通会》", body: "乙为阴木，取象花草藤萝，主柔韧、攀附与曲折生长。" },
  { id: "stem-bing", category: "十天干", title: "丙火", conditions: "日干或他干见丙", source: "《渊海子平》《三命通会》", body: "丙为阳火，取象太阳光明，主显明、外放与普照。" },
  { id: "stem-ding", category: "十天干", title: "丁火", conditions: "日干或他干见丁", source: "《渊海子平》《三命通会》", body: "丁为阴火，取象灯烛炉火，主温煦、内照与文明。" },
  { id: "stem-wu", category: "十天干", title: "戊土", conditions: "日干或他干见戊", source: "《渊海子平》《三命通会》", body: "戊为阳土，取象城垣高山，主承载、厚重与止守。" },
  { id: "stem-ji", category: "十天干", title: "己土", conditions: "日干或他干见己", source: "《渊海子平》《三命通会》", body: "己为阴土，取象田园湿土，主涵养、生化与包容。" },
  { id: "stem-geng", category: "十天干", title: "庚金", conditions: "日干或他干见庚", source: "《渊海子平》《三命通会》", body: "庚为阳金，取象刀剑矿铁，主刚健、裁成与变革。" },
  { id: "stem-xin", category: "十天干", title: "辛金", conditions: "日干或他干见辛", source: "《渊海子平》《三命通会》", body: "辛为阴金，取象珠玉精金，主收敛、精纯与修饰。" },
  { id: "stem-ren", category: "十天干", title: "壬水", conditions: "日干或他干见壬", source: "《渊海子平》《三命通会》", body: "壬为阳水，取象江河大海，主润下、流通与浩荡。" },
  { id: "stem-gui", category: "十天干", title: "癸水", conditions: "日干或他干见癸", source: "《渊海子平》《三命通会》", body: "癸为阴水，取象雨露泉脉，主渗透、滋养与潜藏。" },

  { id: "branch-zi", category: "十二地支", title: "子水", conditions: "地支见子", source: "《五行大义》《三命通会》", body: "子为阳水，对应夜半，藏干癸水，传统上主藏伏与一阳初生。" },
  { id: "branch-chou", category: "十二地支", title: "丑土", conditions: "地支见丑", source: "《五行大义》《三命通会》", body: "丑为阴土，对应黎明前，藏己癸辛，传统上主凝结蓄藏，并为金库。" },
  { id: "branch-yin", category: "十二地支", title: "寅木", conditions: "地支见寅", source: "《五行大义》《三命通会》", body: "寅为阳木，对应平旦，藏甲丙戊，传统上主萌动出发。" },
  { id: "branch-mao", category: "十二地支", title: "卯木", conditions: "地支见卯", source: "《五行大义》《三命通会》", body: "卯为阴木，对应日出，藏干乙木，传统上主舒展条达。" },
  { id: "branch-chen", category: "十二地支", title: "辰土", conditions: "地支见辰", source: "《五行大义》《三命通会》", body: "辰为阳土，对应食时，藏戊乙癸，传统上主水库与转折。" },
  { id: "branch-si", category: "十二地支", title: "巳火", conditions: "地支见巳", source: "《五行大义》《三命通会》", body: "巳为阴火，对应隅中，藏丙庚戊，传统上主炎上变化。" },
  { id: "branch-wu", category: "十二地支", title: "午火", conditions: "地支见午", source: "《五行大义》《三命通会》", body: "午为阳火，对应日中，藏丁己，传统上主光明极盛。" },
  { id: "branch-wei", category: "十二地支", title: "未土", conditions: "地支见未", source: "《五行大义》《三命通会》", body: "未为阴土，对应日昳，藏己丁乙，传统上主木库与收束。" },
  { id: "branch-shen", category: "十二地支", title: "申金", conditions: "地支见申", source: "《五行大义》《三命通会》", body: "申为阳金，对应晡时，藏庚壬戊，传统上主肃降传送。" },
  { id: "branch-you", category: "十二地支", title: "酉金", conditions: "地支见酉", source: "《五行大义》《三命通会》", body: "酉为阴金，对应日入，藏干辛金，传统上主收敛成实。" },
  { id: "branch-xu", category: "十二地支", title: "戌土", conditions: "地支见戌", source: "《五行大义》《三命通会》", body: "戌为阳土，对应黄昏，藏戊辛丁，传统上主火库与守成。" },
  { id: "branch-hai", category: "十二地支", title: "亥水", conditions: "地支见亥", source: "《五行大义》《三命通会》", body: "亥为阴水，对应人定，藏壬甲，传统上主归藏孕育。" },

  { id: "yinyang-wuxing", category: "阴阳五行", title: "阴阳与五行配属", conditions: "解释干支属性时", source: "《周易·系辞》《尚书·洪范》", body: "天干地支各有阴阳。五行以木火土金水为序，阳干支与阴干支交错出现。阴阳说明气之动静，五行说明气之性质，二者合看才构成干支全称。" },
  { id: "hidden-stems", category: "地支藏干", title: "地支所藏天干", conditions: "展开藏干或推导地支十神时", source: "《渊海子平》地支藏遁歌", schoolNote: "个别师承对午、亥所藏余气取舍略有出入，本库采用通行子平藏干表。", body: "地支不止本气，还藏中气、余气。十神推导时，地支常以本气天干对照日主；完整观察仍需列出全部藏干。" },

  { id: "wuxing-generate", category: "五行生克", title: "五行相生", conditions: "说明生扶流向时", source: "《五行大义》", body: "木生火，火生土，土生金，金生水，水生木。相生表示资生与流通，不等于现实中的必然吉应。" },
  { id: "wuxing-restrain", category: "五行生克", title: "五行相克", conditions: "说明制约流向时", source: "《五行大义》", body: "木克土，土克水，水克火，火克金，金克木。相克表示制约与裁成，需结合旺衰才能讨论是否太过。" },

  { id: "rel-he", category: "干支关系", title: "天干五合与地支六合", conditions: "两干或两支相遇且构成合", source: "《三命通会》《渊海子平》", schoolNote: "合化是否成功，取决于月令与忌神，规则待确认前只记录成合事实。", body: "天干五合为甲己、乙庚、丙辛、丁壬、戊癸。地支六合为子丑、寅亥、卯戌、辰酉、巳申、午未。" },
  { id: "rel-chong", category: "干支关系", title: "冲", conditions: "干支对冲", source: "《三命通会》", body: "天干相冲常见甲庚、乙辛、丙壬、丁癸。地支六冲为子午、丑未、寅申、卯酉、辰戌、巳亥。冲主动荡与对峙，是否有情仍需全盘观察。" },
  { id: "rel-xing", category: "干支关系", title: "刑", conditions: "地支构成刑", source: "《三命通会》", schoolNote: "自刑与三刑的取用范围，各家表述详略不一。", body: "通行说法包括寅巳申三刑、丑戌未三刑、子卯刑，以及辰午酉亥自刑。" },
  { id: "rel-hai-po", category: "干支关系", title: "害与破", conditions: "地支构成害或破", source: "《三命通会》", body: "六害为子未、丑午、寅巳、卯辰、申亥、酉戌。相破常见子酉、卯午、辰丑、未戌、寅亥、巳申。二者多作辅助观察，不单独决定命局。" },

  { id: "nayin", category: "六十甲子纳音", title: "纳音取象", conditions: "显示柱中纳音时", source: "《三命通会》纳音篇", schoolNote: "纳音与正五行并行，部分子平实践较少用纳音定格局。", body: "六十甲子各有纳音，如甲子乙丑海中金、丙寅丁卯炉中火。纳音用于传统取象，不替代干支正五行。" },

  { id: "god-bijian", category: "十神", title: "比肩", conditions: "他干与日主同类同阴阳", source: "《渊海子平》", body: "比肩为同气并肩。传统上观察自主、同辈与分夺，需结合财星与官杀同看。" },
  { id: "god-jiecai", category: "十神", title: "劫财", conditions: "他干与日主同类异阴阳", source: "《渊海子平》", body: "劫财亦属比劫，阴阳与日主相反。传统上多主竞争、分财与行动力。" },
  { id: "god-shishen", category: "十神", title: "食神", conditions: "日主所生且阴阳相同", source: "《渊海子平》", body: "食神为日主所生。传统上主才华、饮食、表达与泄秀，喜忌取决于日主强弱。" },
  { id: "god-shangguan", category: "十神", title: "伤官", conditions: "日主所生且阴阳相异", source: "《渊海子平》", body: "伤官亦为日主所生，性较食神外露。传统上主技艺、批评与不受拘束，见官时需另辨。" },
  { id: "god-zhengcai", category: "十神", title: "正财", conditions: "日主所克且阴阳相异", source: "《渊海子平》", body: "正财为日主所克。传统上主稳定财用、经营与现实承担。" },
  { id: "god-piancai", category: "十神", title: "偏财", conditions: "日主所克且阴阳相同", source: "《渊海子平》", body: "偏财亦为日主所克。传统上主流动财、机遇与交际。" },
  { id: "god-zhengguan", category: "十神", title: "正官", conditions: "克制日主且阴阳相异", source: "《渊海子平》", body: "正官克日主。传统上主规范、职位与约束，宜清不宜混杂。" },
  { id: "god-qisha", category: "十神", title: "七杀", conditions: "克制日主且阴阳相同", source: "《渊海子平》", body: "七杀亦称偏官。传统上主压力、魄力与裁制，有制则权，无制则攻身。" },
  { id: "god-zhengyin", category: "十神", title: "正印", conditions: "生日主且阴阳相异", source: "《渊海子平》", body: "正印生日主。传统上主学问、庇护与生扶。" },
  { id: "god-pianyin", category: "十神", title: "偏印", conditions: "生日主且阴阳相同", source: "《渊海子平》", body: "偏印亦称枭神。传统上主独特领悟与偏门学问，见食神时需观察是否夺食。" },

  { id: "dm-jia", category: "日主", title: "甲木日主", conditions: "日干为甲", source: "《滴天髓》《穷通宝鉴》", body: "甲木日主先看是否得春令或亥卯未木局，再看庚金裁成与水火既济。本条只提供观察路径，不直接判断强弱。" },
  { id: "dm-yi", category: "日主", title: "乙木日主", conditions: "日干为乙", source: "《滴天髓》《穷通宝鉴》", body: "乙木日主重柔木得阳与否，常参丙火向阳、癸水滋润。具体取用待旺衰规则确认。" },
  { id: "dm-bing", category: "日主", title: "丙火日主", conditions: "日干为丙", source: "《滴天髓》《穷通宝鉴》", body: "丙火日主观察是否得令、有无壬水映照、戊土泄秀。不以单一干支定喜忌。" },
  { id: "dm-ding", category: "日主", title: "丁火日主", conditions: "日干为丁", source: "《滴天髓》《穷通宝鉴》", body: "丁火日主重甲木引化与庚金劈甲。需结合月令寒暖，不可只看火之数量。" },
  { id: "dm-wu", category: "日主", title: "戊土日主", conditions: "日干为戊", source: "《滴天髓》《穷通宝鉴》", body: "戊土日主观察是否得令、有无甲木疏土、癸水润泽。数量多不等于土旺。" },
  { id: "dm-ji", category: "日主", title: "己土日主", conditions: "日干为己", source: "《滴天髓》《穷通宝鉴》", body: "己土日主重丙火温养与癸水润泽，并观察是否被木所克太过。" },
  { id: "dm-geng", category: "日主", title: "庚金日主", conditions: "日干为庚", source: "《滴天髓》《穷通宝鉴》", body: "庚金日主观察丁火锻炼与壬水洗淘，并看土金是否过厚。" },
  { id: "dm-xin", category: "日主", title: "辛金日主", conditions: "日干为辛", source: "《滴天髓》《穷通宝鉴》", body: "辛金日主重壬水淘洗与己土滋生，忌土厚埋金之说需结合全局。" },
  { id: "dm-ren", category: "日主", title: "壬水日主", conditions: "日干为壬", source: "《滴天髓》《穷通宝鉴》", body: "壬水日主观察是否有源、有无戊土堤防、丙火照暖。" },
  { id: "dm-gui", category: "日主", title: "癸水日主", conditions: "日干为癸", source: "《滴天髓》《穷通宝鉴》", body: "癸水日主重辛金生源与丙火调候，并观察是否被土所克。" },

  { id: "chart-strength", category: "命局分析", title: "日主强弱", conditions: "讨论日主能否任财官食伤时", source: "《滴天髓》", schoolNote: "月令为纲与量化计分两套体系尚未选定。", body: "传统观察日主强弱，通常先看月令，再看通根、透干与生扶克泄。本模块在规则确认前不给出强或弱的结论。" },
  { id: "chart-month", category: "命局分析", title: "月令提纲", conditions: "解释月柱地支时", source: "《子平真诠》", body: "月令为命局提纲，决定当令之气。月柱边界依赖节气规则，确认前不以演示月柱充当真实提纲。" },
  { id: "chart-root", category: "命局分析", title: "通根", conditions: "日主或他干在地支见同类藏干", source: "《子平真诠》《滴天髓》", body: "通根指天干在地支中见到同类或印星藏干，表示有根基。根之深浅仍待旺衰规则。" },
  { id: "chart-appear", category: "命局分析", title: "透干", conditions: "藏干出现在天干", source: "《子平真诠》", body: "透干指地支所藏天干出现在年、月、时干。透出之神更容易成为观察重点。" },
  { id: "chart-support", category: "命局分析", title: "生扶", conditions: "印星或比劫出现", source: "《滴天髓》", body: "生扶指印星生身与比劫帮身。生扶过多或不及，都需结合月令再看。" },
  { id: "chart-drain", category: "命局分析", title: "克泄耗", conditions: "官杀、食伤、财星出现", source: "《滴天髓》", body: "克指官杀，泄指食伤，耗指财星。三者都会消耗日主之气，是否为病需看日主能否胜任。" },
  { id: "chart-pattern", category: "命局分析", title: "格局", conditions: "讨论命局结构名称时", source: "《子平真诠》", schoolNote: "正格与变格取用条件待确认。", body: "格局讨论命局的主要结构。规则确认前，报告只说明观察路径，不命名格局。" },
  { id: "chart-wuxing-strength", category: "命局分析", title: "五行旺衰", conditions: "区分数量与旺衰时", source: "《五行大义》《穷通宝鉴》", schoolNote: "旺相休囚死与藏干加权尚未选定。", body: "五行数量是干支出现次数；旺衰是结合月令、季节与生克后的气势判断。数量最多不等于最旺。" },
  { id: "chart-god-combo", category: "命局分析", title: "十神组合", conditions: "两种以上十神同现", source: "《渊海子平》《子平真诠》", body: "常见观察包括官杀混杂、食伤并见、财星逢比劫、印星见食伤。本模块只记录同现事实，不作成败断语。" },

  { id: "luck-dayun", category: "大运流年", title: "大运", conditions: "展示十年阶段时", source: "《渊海子平》《三命通会》", schoolNote: "顺逆与起运算法待确认。", body: "大运以十年为一阶段，用来观察原局在不同时段的气机变化。未确认规则前，轴上干支仅供界面演示。" },
  { id: "luck-liunian", category: "大运流年", title: "流年", conditions: "展示某年干支时", source: "《三命通会》", body: "流年是当年干支与原局、大运的叠加观察。年柱换年规则确认前，不把演示流年当作真实岁运。" },
  { id: "luck-hour-unknown", category: "大运流年", title: "时辰不详的限制", conditions: "用户选择出生时辰不详", source: "排盘实务通例", body: "时柱未知时，凡依赖时干时支、时柱藏干与晚年观察的条目，都应明确标注无法判断，不得补造时柱。" }
];

export function knowledgeByCategory(category: string) {
  return BAZI_KNOWLEDGE.filter((item) => item.category === category);
}

export function knowledgeById(id: string) {
  return BAZI_KNOWLEDGE.find((item) => item.id === id) || null;
}

export function dayMasterKnowledge(stem: string) {
  const map: Record<string, string> = {
    甲: "dm-jia", 乙: "dm-yi", 丙: "dm-bing", 丁: "dm-ding", 戊: "dm-wu",
    己: "dm-ji", 庚: "dm-geng", 辛: "dm-xin", 壬: "dm-ren", 癸: "dm-gui"
  };
  return knowledgeById(map[stem] || "");
}

export function tenGodKnowledge(name: string) {
  const map: Record<string, string> = {
    比肩: "god-bijian", 劫财: "god-jiecai", 食神: "god-shishen", 伤官: "god-shangguan",
    正财: "god-zhengcai", 偏财: "god-piancai", 正官: "god-zhengguan", 七杀: "god-qisha",
    正印: "god-zhengyin", 偏印: "god-pianyin"
  };
  return knowledgeById(map[name] || "");
}

export function stemKnowledge(stem: string) {
  const map: Record<string, string> = {
    甲: "stem-jia", 乙: "stem-yi", 丙: "stem-bing", 丁: "stem-ding", 戊: "stem-wu",
    己: "stem-ji", 庚: "stem-geng", 辛: "stem-xin", 壬: "stem-ren", 癸: "stem-gui"
  };
  return knowledgeById(map[stem] || "");
}

export function branchKnowledge(branch: string) {
  const map: Record<string, string> = {
    子: "branch-zi", 丑: "branch-chou", 寅: "branch-yin", 卯: "branch-mao",
    辰: "branch-chen", 巳: "branch-si", 午: "branch-wu", 未: "branch-wei",
    申: "branch-shen", 酉: "branch-you", 戌: "branch-xu", 亥: "branch-hai"
  };
  return knowledgeById(map[branch] || "");
}

export function wuxingKnowledge(element: WuXing) {
  return {
    generate: knowledgeById("wuxing-generate"),
    restrain: knowledgeById("wuxing-restrain"),
    strength: knowledgeById("chart-wuxing-strength"),
    element
  };
}

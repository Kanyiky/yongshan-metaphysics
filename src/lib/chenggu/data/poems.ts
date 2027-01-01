import { formatQian } from "../format";
import { CHENGGU_SCOPE, CHENGGU_SOURCE } from "../version";
import type { ChengguPoem } from "../types";

type PoemDraft = {
  qian: number;
  originalText: string;
  plainExplanation: string;
  traditionalMeaning: string;
  modernReference: string;
};

const DRAFTS: PoemDraft[] = [
  {
    qian: 21,
    originalText: "短命非业谓大空，平生灾难事重重，凶祸频临陷逆境，终世困苦事不成。",
    plainExplanation: "原文说此骨轻，一生事业落空，灾难接连，常陷逆境，到老事情也难成。这是旧时歌诀对轻骨的写法，不是对寿命或灾祸的测定。",
    traditionalMeaning: "传统称骨把这一档写成早年多阻、事业难立的象。歌诀语气很重，宜当作旧文本来读。",
    modernReference: "现代生活里，起点艰难并不等于一生定局。健康、安全与前途都不能由四句旧诗判定。"
  },
  {
    qian: 22,
    originalText: "身寒骨冷苦伶仃，此命推来行乞人，劳劳碌碌无度日，终年打拱过平生。",
    plainExplanation: "原文写身体寒苦、独自支撑，终日劳碌，靠低头求人过活。这是旧时对贫苦生活的夸张描写。",
    traditionalMeaning: "传统象意偏在孤苦、劳碌、少依傍。不宜把「行乞」理解成现实身份。",
    modernReference: "劳碌与求助在今天有社会保障、职业与人际网络可依，不能把旧诗里的贫苦场景直接套到个人身上。"
  },
  {
    qian: 23,
    originalText: "此命推来骨肉轻，求谋做事事难成，妻儿兄弟实难靠，外出他乡做散人。",
    plainExplanation: "原文说骨肉缘薄，谋事难成，亲属少能依靠，宜离开本地另谋生路。通行本此处「散人」旁注「善」，正文取「散人」。",
    traditionalMeaning: "传统象意是亲缘助力弱、宜外出自立。",
    modernReference: "是否离乡、亲属能否互助，取决于现实家庭与机会，不能由骨重单独决定。"
  },
  {
    qian: 24,
    originalText: "此命推来福禄无，门庭困苦总难荣，六亲骨肉皆无靠，流浪他乡作老翁。",
    plainExplanation: "原文写福禄不足、家门难兴，亲族无可依靠，晚年仍在他乡漂泊。",
    traditionalMeaning: "传统象意偏在家业难兴、亲缘疏远。",
    modernReference: "晚年居所与亲属关系会随时代变化，旧诗不能当作晚年结局的预言。"
  },
  {
    qian: 25,
    originalText: "此命推来祖业微，门庭营度似稀奇，六亲骨肉如冰炭，一世勤劳自把持。",
    plainExplanation: "原文说祖业微薄，家计经营不易，亲属关系冷淡，一生要靠自己勤劳撑持。",
    traditionalMeaning: "传统象意是少承祖业、靠自身勤劳立身。",
    modernReference: "家境起点不同很常见。勤劳能否改善生活，仍看教育、技能与时代条件。"
  },
  {
    qian: 26,
    originalText: "平生衣禄苦中求，独自营谋事不休，离祖出门宜早计，晚来衣禄自无休。",
    plainExplanation: "原文说衣食要在辛苦中求得，独自经营少有停歇；早些离开祖居去谋事，晚年衣食才可持续。",
    traditionalMeaning: "传统象意是先苦后稳、宜早外出经营。",
    modernReference: "职业选择与迁徙应看个人条件，不宜把「离祖出门」当成必须执行的指令。"
  },
  {
    qian: 27,
    originalText: "一生作事少商量，难靠祖宗作主张，独马单枪空做去，早年晚岁总无长。",
    plainExplanation: "原文说做事少有人商量，难靠祖上作主，独自去做也难有长久积蓄，早年晚年都显得不足。",
    traditionalMeaning: "传统象意是少助力、谋事难成气候。",
    modernReference: "现代做事可以寻求同伴与专业意见。孤立无援不是命定状态。"
  },
  {
    qian: 28,
    originalText: "一生行事似飘蓬，祖宗产业在梦中，若不过房改名姓，也当移徒二三通。",
    plainExplanation: "原文把一生行事比作飘蓬，祖业如在梦中；若不过继改姓，也会多次迁徙。通行本原文作「移徒」，未改字。",
    traditionalMeaning: "传统象意是迁徙多、祖业难守。",
    modernReference: "迁居在今天很平常，不等于命运漂泊。是否改名过继更不属于现代必须面对的选择。"
  },
  {
    qian: 29,
    originalText: "初年运限未曾亨，纵有功名在后成，须过四旬才可立，移居改姓始为良。",
    plainExplanation: "原文说早年不顺，功名要到后来才成，过了四十才能站稳，并提到移居改姓。",
    traditionalMeaning: "传统象意是早滞晚成。",
    modernReference: "成事早晚因人而异。四十岁不是统一门槛，改姓也不是现代通行做法。"
  },
  {
    qian: 30,
    originalText: "劳劳碌碌苦中求，东奔西走何日休，若使终身勤与俭，老来稍可免忧愁。",
    plainExplanation: "原文说一生劳碌奔走，若能始终勤俭，晚年忧愁可以稍减。",
    traditionalMeaning: "传统象意是劳碌求衣食，勤俭可缓晚年之忧。",
    modernReference: "勤俭有助于生活稳定，但养老还依赖收入、保障与健康，不能只靠一句歌诀。"
  },
  {
    qian: 31,
    originalText: "忙忙碌碌苦中求，何日云开见日头，难得祖基家可立，中年衣食渐无忧。",
    plainExplanation: "原文说早年忙碌辛苦，盼望云开见日；祖业难靠，到中年衣食才渐渐少忧。通行本另有「渐能周」一句，本系统取正文首出的「渐无忧」。",
    traditionalMeaning: "传统象意是先忙后缓、中年衣食渐稳。",
    modernReference: "中年是否宽裕，与职业积累和社会条件有关，不是到了某个年龄就自动改善。"
  },
  {
    qian: 32,
    originalText: "初年运蹇事难谋，渐有财源如水流，到得中年衣食旺，那时名利一齐收。",
    plainExplanation: "原文说早年谋事不顺，后来财源渐开，中年衣食转旺，名利一并到来。",
    traditionalMeaning: "传统象意是先难后顺、中年见起色。",
    modernReference: "收入与名声不会按歌诀时间表兑现。早年不顺也不等于中年必然转旺。"
  },
  {
    qian: 33,
    originalText: "早年作事事难成，百计徒劳枉费心，半世自如流水去，后来运到得黄金。",
    plainExplanation: "原文说早年做事难成，费心也少结果，半生如流水过去，等到运到才见收获。",
    traditionalMeaning: "传统象意是前半劳而无功、后半才见财。",
    modernReference: "把希望全部押在「后来」并不稳妥。持续学习与调整，比等待运到更可把握。"
  },
  {
    qian: 34,
    originalText: "此命福气果如何，僧道门中衣禄多，离祖出家方为妙，朝晚拜佛念弥陀。",
    plainExplanation: "原文问福气如何，并说僧道门中衣禄较多，离开本家修行、早晚礼佛更为合适。这是旧时宗教语境下的写法。",
    traditionalMeaning: "传统象意偏向清修、离俗求衣食。",
    modernReference: "宗教信仰是个人选择。歌诀不能要求任何人出家，也不能据此判断世俗职业是否合适。"
  },
  {
    qian: 35,
    originalText: "生平福量不周全，祖业根基觉少传，营事生涯宜守旧，时来衣食胜从前。",
    plainExplanation: "原文说福分不够周全，祖业传承少，经营宜守成，时机到了衣食会胜过从前。",
    traditionalMeaning: "传统象意是福量平常、宜守旧待时。",
    modernReference: "守成或开拓要看行业变化。时机改善生活是可能的，但不是自动发生。"
  },
  {
    qian: 36,
    originalText: "不须劳碌过平生，独自成家福不轻，早有福星常照命，任君行去百般成。",
    plainExplanation: "原文说不必一生过度劳碌，独自成家也有福，所行之事容易办成。",
    traditionalMeaning: "传统象意是自立成家、行事较顺。",
    modernReference: "事情能否办成，仍取决于准备与条件。歌诀里的「百般成」不能当成保证。"
  },
  {
    qian: 37,
    originalText: "此命般般事不成、弟兄少力自孤行。虽然祖业须微有，来得明时去不明。",
    plainExplanation: "原文说诸事难成，兄弟助力少，只能独自前行；祖业虽略有，来去却不清楚。通行本此处用顿号，照录。",
    traditionalMeaning: "传统象意是助力少、财物来去不定。",
    modernReference: "财务进出需要记账与规划。亲属助力多少因家庭而异，不能由骨重推定。"
  },
  {
    qian: 38,
    originalText: "一身骨肉最清高，早入簧门姓氏标。待到年将三十六，蓝衫脱去换红袍。",
    plainExplanation: "原文说骨肉清高，早年入学扬名，到三十六岁左右由生员身份转为仕途。通行本原文作「簧门」，未改字。",
    traditionalMeaning: "传统象意是读书入仕、中年转贵。",
    modernReference: "入学与职业晋升走现代教育与职场路径，不会按三十六岁自动转换身份。"
  },
  {
    qian: 39,
    originalText: "此命终身运不通，劳劳作事尽皆空，苦心竭力成家计，到得那时在梦中。",
    plainExplanation: "原文说终身运势不通，劳作落空，苦心成家到头来仍像一场梦。语气很重，属于旧歌诀的夸张写法。",
    traditionalMeaning: "传统象意是劳而少成。不宜把「尽皆空」读成现实判决。",
    modernReference: "努力没有立刻回报，并不等于一生空无。具体得失要看实际经历，不能由这一档骨重下结论。"
  },
  {
    qian: 40,
    originalText: "平生衣禄是绵长，件件心中自主张。前面风霜多受过，后来必定享安康。",
    plainExplanation: "原文说衣食可以长久，凡事自己作主；前面受过风霜，往后可享安康。",
    traditionalMeaning: "传统象意是自主立身、先苦后安。",
    modernReference: "自主决定有助于生活，但「必定安康」不是健康或晚年的保证。"
  },
  {
    qian: 41,
    originalText: "此命推来事不同，为人能干异凡庸，中年还有逍遥福，不比前时运未通。",
    plainExplanation: "原文说此人格局不同于一般，为人能干，中年以后比早年通达，并有较从容的福分。",
    traditionalMeaning: "传统象意是才干出众、中年转顺。",
    modernReference: "能力需要在具体事务中表现。中年是否更从容，取决于工作、家庭与身体状况。"
  },
  {
    qian: 42,
    originalText: "得宽怀处且宽怀，何用双眉皱不开，若使中年命运济，那时名利一齐来。",
    plainExplanation: "原文劝人能宽心时且宽心，不必终日皱眉；若中年际遇转好，名利会一起到来。",
    traditionalMeaning: "传统象意是先宜宽怀、中年可望名利。",
    modernReference: "情绪放松有益生活，但名利不会因为宽心就自动到来。"
  },
  {
    qian: 43,
    originalText: "为人心性最聪明，作事轩昂近贵人，衣禄一生天数定，不须劳碌过平生。",
    plainExplanation: "原文说心性聪明，做事气度开展，容易接近有地位的人，衣禄早已注定，不必过度劳碌。",
    traditionalMeaning: "传统象意是聪敏近贵、衣禄现成。",
    modernReference: "聪明与人脉有帮助，但衣食仍要靠实际工作。「天数定」不是现代可以验证的结论。"
  },
  {
    qian: 44,
    originalText: "万事由天莫苦求，须知福禄命里收，少壮名利难如意，晚景欣然更不忧。",
    plainExplanation: "原文说万事不必苦求，福禄自有安排；少壮时名利难称心，晚年反而欣然少忧。",
    traditionalMeaning: "传统象意是早年名利迟、晚年心安。",
    modernReference: "年轻时进展慢并不罕见。晚年是否少忧，仍与健康、储蓄和家庭支持有关。"
  },
  {
    qian: 45,
    originalText: "名利推来竟若何，前番辛苦后奔波，命中难养男与女，骨肉扶持也不多。",
    plainExplanation: "原文问名利究竟如何，说前后都辛苦奔波，子女缘薄，亲属扶持也少。这是旧时家族观念下的写法。",
    traditionalMeaning: "传统象意是奔波多、骨肉助力弱。",
    modernReference: "生育与亲属关系属于个人与家庭事务，不能由骨重判断，也不应据此制造压力。"
  },
  {
    qian: 46,
    originalText: "东西南北尽皆通，出姓移居更觉隆，衣禄无亏天数定，中年晚景一般同。",
    plainExplanation: "原文说四方都行得通，改姓迁居后更兴旺，衣禄不缺，中年与晚年差不多。",
    traditionalMeaning: "传统象意是出行顺利、迁居后更稳。",
    modernReference: "出行与迁居是否顺利，要看准备与环境。改姓不是现代必要步骤。"
  },
  {
    qian: 47,
    originalText: "此命推为旺末年，妻荣子贵自怡然，平生原有滔滔福，财源滚滚似水流。",
    plainExplanation: "原文说晚年转旺，家庭荣耀，自己也安然，平生福分与财源都很充足。这是旧时对家庭与财富的祝愿式写法。",
    traditionalMeaning: "传统象意是晚景兴旺、财源较畅。",
    modernReference: "婚姻、子女与财富都不能由歌诀保证。家庭幸福取决于相处与现实条件。"
  },
  {
    qian: 48,
    originalText: "初年运道未曾亨，若是蹉跎再不兴，兄弟六亲皆无靠，一身事业晚年成。",
    plainExplanation: "原文说早年不顺，若再拖延就更难兴起；亲属少可靠，事业要到晚年才成。",
    traditionalMeaning: "传统象意是早滞、晚成、少依傍。",
    modernReference: "拖延确实会耽误事情，但这是行事提醒，不是命运宣判。事业完成时间因人而异。"
  },
  {
    qian: 49,
    originalText: "此命推来福不轻，自成自立显门庭，从来富贵人钦敬，使婢差奴过一生。",
    plainExplanation: "原文说福分不轻，自立后能光耀门庭，富贵受人尊敬，并写到使唤仆役。后一句属于旧时等级社会的用语。",
    traditionalMeaning: "传统象意是自立兴家、地位抬升。",
    modernReference: "现代社会不以奴婢衡量地位。自立与受人尊重，要靠品行与实际贡献。"
  },
  {
    qian: 50,
    originalText: "为利为名终日劳，中年福禄也多遭，老来是有财星照，不比前番目下高。",
    plainExplanation: "原文说为名利终日劳碌，中年福禄也多波折，到老年才有财星照应，景况高于眼前。通行本作「老来是有」，照录。",
    traditionalMeaning: "传统象意是中年多劳、老年财禄转好。",
    modernReference: "中年压力常见。老年财务安全需要长期安排，不会因为歌诀自动出现。"
  },
  {
    qian: 51,
    originalText: "一世荣华事事通，不须劳碌自亨通，兄弟叔侄皆如意，家业成时福禄宏。",
    plainExplanation: "原文说一生荣华、事事通达，不必过分劳碌，亲属也顺遂，家业成就后福禄更大。",
    traditionalMeaning: "传统象意是家业兴、亲属和顺。",
    modernReference: "家业与亲属关系需要经营。通达不是无需努力的保证。"
  },
  {
    qian: 52,
    originalText: "一世荣华事事能，不须劳思自然宁，宗族欣然心皆好，家业丰亨自称心。",
    plainExplanation: "原文说一生荣华、诸事能干，不必多虑也能安宁，宗族和睦，家业丰足而称心。",
    traditionalMeaning: "传统象意是能干兴家、亲族和顺。",
    modernReference: "安宁与称心来自具体生活安排。宗族关系在现代家庭结构里也不再是唯一依靠。"
  },
  {
    qian: 53,
    originalText: "此格推为气量真，兴家发达在其中，一生福禄安排定，却是人间一富翁。",
    plainExplanation: "原文说此格气量真实，兴家发达包含在其中，福禄早已安排，可成富裕之人。",
    traditionalMeaning: "传统象意是气量宽、可兴家致富。",
    modernReference: "财富积累取决于收入、支出与风险。歌诀不能证明一个人会成为富翁。"
  },
  {
    qian: 54,
    originalText: "此命推来厚且清，诗书满腹看功成，丰衣足食自然稳，正是人间有福人。",
    plainExplanation: "原文说气质厚重清明，读书有成，衣食丰足而安稳，可称有福之人。",
    traditionalMeaning: "传统象意是读书有成、衣食安稳。",
    modernReference: "读书与职业成就走现代路径。衣食安稳需要实际收入支撑。"
  },
  {
    qian: 55,
    originalText: "走马扬鞭争利名，少年作事费筹论，一朝福禄源源至，富贵荣华显六亲。",
    plainExplanation: "原文说出外争取名利，少年做事多费思量，一旦福禄到来，富贵会显及亲属。",
    traditionalMeaning: "传统象意是少年筹谋、日后显达。",
    modernReference: "少年多思考是正常过程。富贵是否到来、是否惠及亲属，都不能预定。"
  },
  {
    qian: 56,
    originalText: "此格推来礼义通，一身福禄用无穷，甜酸苦辣皆尝过，滚滚财源稳且丰。",
    plainExplanation: "原文说此格通晓礼义，福禄用不尽，经历过各种滋味后，财源稳定而丰厚。",
    traditionalMeaning: "传统象意是知礼、历练后财源转稳。",
    modernReference: "经历丰富有助于判断，但财源稳定仍靠职业与理财，不是歌诀赋予的结果。"
  },
  {
    qian: 57,
    originalText: "福禄丰盈万事全，一身荣耀乐天年。名扬威震人争羡，此世逍遥宛似仙。",
    plainExplanation: "原文说福禄充足、万事齐备，一生荣耀安乐，名声被人羡慕，生活逍遥。通行本另有「显双亲」一稿，本系统取正文首出四句。",
    traditionalMeaning: "传统象意是福禄全、名声显。",
    modernReference: "名声与安乐都不是固定配额。把旧诗里的极赞当成现实目标，容易脱离实际。"
  },
  {
    qian: 58,
    originalText: "平生福禄自然来，名利兼全福寿偕，雁塔题名为贵客，紫袍金带走金阶。",
    plainExplanation: "原文说福禄自然到来，名利与福寿兼有，科举题名、穿官服上殿阶。这是旧时功名想象。",
    traditionalMeaning: "传统象意是功名显达。",
    modernReference: "现代成就对应考试、专业与公共职务，不会以雁塔、紫袍的形式出现。"
  },
  {
    qian: 59,
    originalText: "细推此格妙且清，必定才高礼义通，甲第之中应有分，扬鞭走马显威荣。",
    plainExplanation: "原文说此格清妙，才高知礼，科举甲第有份，出仕后显扬威荣。",
    traditionalMeaning: "传统象意是才学与功名。",
    modernReference: "才学要通过学习和实践体现。考试录取没有「应有分」的保证。"
  },
  {
    qian: 60,
    originalText: "一朝金榜快题名，显祖荣宗立大功，衣禄定然原裕足，田园财帛更丰盈。",
    plainExplanation: "原文说一旦金榜题名，就能显扬祖宗、建立功业，衣禄充足，田产财物更丰。通行本作「立大功」「原裕足」，照录。",
    traditionalMeaning: "传统象意是功名与家业并进。",
    modernReference: "考试成功不等于自动带来田产与财富。家庭荣誉也不应由一张榜单单独定义。"
  },
  {
    qian: 61,
    originalText: "不作朝中金榜客，定为世上大财翁，聪明天赋经书熟，名显高科自是荣。",
    plainExplanation: "原文说即使不做朝中及第之人，也会成为富有者；聪明且熟悉经书，高科扬名自有荣耀。",
    traditionalMeaning: "传统象意是仕途或财富两条显达路径。",
    modernReference: "职业路径远多于「做官或致富」。聪明与读书有帮助，但不预定结果。"
  },
  {
    qian: 62,
    originalText: "此命生来福不穷，读书必定显亲宗，紫衣金带为卿相，富贵荣华皆可同。",
    plainExplanation: "原文说福分无穷，读书必能显扬亲族，可居卿相之位，富贵荣华齐备。通行本作「皆可同」，照录。",
    traditionalMeaning: "传统象意是读书致贵。",
    modernReference: "读书能增加机会，但不能保证官职或财富。「必定」是歌诀语气，不是现实承诺。"
  },
  {
    qian: 63,
    originalText: "命主为官福禄长，得来富贵实丰常，名题金塔传金榜，定中高科天下扬。",
    plainExplanation: "原文说适合为官、福禄长久，富贵丰厚，题名传榜，高科扬名天下。通行本作「实丰常」「名题金塔」，照录。",
    traditionalMeaning: "传统象意是官禄与高科。",
    modernReference: "公共职务需要资格与考核。歌诀里的官禄描写属于旧时想象。"
  },
  {
    qian: 64,
    originalText: "此格威权不可当，紫袍金带尘高堂。荣华富贵谁能及？万古留名姓氏扬。",
    plainExplanation: "原文说威权很重，官服坐于高堂，荣华少有人比，名声可长久传扬。通行本作「尘高堂」，照录。",
    traditionalMeaning: "传统象意是权位与声名。",
    modernReference: "权力与名声都伴随责任与约束。把「万古留名」当成目标，并不适合大多数人的现实生活。"
  },
  {
    qian: 65,
    originalText: "细推此命福非轻，富贵荣华孰与争？定国安邦人极品，威声显赫震寰瀛。",
    plainExplanation: "原文说福分不轻，富贵少有人能比，可担当安定国家的重任，声威远播。",
    traditionalMeaning: "传统象意是极贵、任重。",
    modernReference: "公共责任属于极少数人的职业位置。普通人不必用这种尺度衡量自己。"
  },
  {
    qian: 66,
    originalText: "此格人间一福人，堆金积玉满堂春，从来富贵由天定，正笏垂绅谒圣君。",
    plainExplanation: "原文说此格是有福之人，财富满堂，富贵由天安排，并可朝见君主。",
    traditionalMeaning: "传统象意是大富且近贵。",
    modernReference: "财富与公共身份都不是天定结果。朝见君主的场景也不属于现代生活。"
  },
  {
    qian: 67,
    originalText: "此命生来福自宏，田园家业最高隆，平生衣禄盈丰足，一世荣华万事通。",
    plainExplanation: "原文说福分宏大，田园家业兴隆，衣禄丰足，一世荣华、万事通达。",
    traditionalMeaning: "传统象意是家业隆、衣禄足。",
    modernReference: "家业兴隆需要长期经营。万事通达不是可以预先领取的结果。"
  },
  {
    qian: 68,
    originalText: "富贵由天莫苦求，万金家计不须谋，如今不比前翻事，祖业根基千古留。",
    plainExplanation: "原文说富贵不必苦求，家计也不用多谋，如今不同于从前，祖业根基可以长久留下。通行本作「前翻事」，照录。",
    traditionalMeaning: "传统象意是承祖业、少劳谋。",
    modernReference: "即使有家庭积累，现代财务仍需管理。「不须谋」不能当成放弃规划的理由。"
  },
  {
    qian: 69,
    originalText: "君是人间衣禄星，一生富贵众人钦，纵然福禄由天定，安享荣华过一生。",
    plainExplanation: "原文把此人比作衣禄星，一生富贵受人敬重，并说福禄由天定，可以安享荣华。通行本作「纵然」，照录。",
    traditionalMeaning: "传统象意是衣禄充足、受人敬重。",
    modernReference: "受人敬重来自行为与贡献。安享荣华不是可以坐等的安排。"
  },
  {
    qian: 70,
    originalText: "此命推来福禄宏，不须愁虑苦劳心，一生天定衣与禄，富贵荣华主一生。",
    plainExplanation: "原文说福禄宏大，不必忧愁劳心，衣禄由天而定，富贵荣华伴随一生。",
    traditionalMeaning: "传统象意是福厚、少忧。",
    modernReference: "减少无谓忧虑有好处，但衣食仍需实际安排。「天定」不能替代工作与保障。"
  },
  {
    qian: 71,
    originalText: "此命生成大不同，公侯卿相在其中。一生自有逍遥福，富贵荣华极品隆。",
    plainExplanation: "原文说此格与众不同，位在公侯卿相之间，一生有逍遥之福，富贵到很高的等级。",
    traditionalMeaning: "传统象意是极贵。按本表计算，这是实际可达的最高一档。",
    modernReference: "高位与逍遥并不是多数人的现实路径。骨重最重，也不等于现实地位最高。"
  },
  {
    qian: 72,
    originalText: "此格世界罕有生，十代积善产此人。天上紫微来照命，统治万民乐太平。",
    plainExplanation: "原文说此格世上少有，需多代积善才出现，并写到紫微照命、统治万民。按本通行本四张骨重表相加，实际排不出七两二钱，这一档只保留备查。",
    traditionalMeaning: "传统文本把七两二钱写成罕有的极格。本系统正常称骨不会落到这一档。",
    modernReference: "这类帝王式描写属于旧歌诀夸张，不能对应任何现代个人身份。"
  }
];

function poemScope(qian: number) {
  if (qian === 72) {
    return "通行本歌诀收有七两二钱，但按本表年、月、日、时最大值组合，实际总骨重到不了七两二钱。本条仅备查，不作为正常排盘结果。";
  }
  return CHENGGU_SCOPE;
}

export const POEMS: ChengguPoem[] = DRAFTS.map((item) => ({
  weightQian: item.qian,
  weightLabel: formatQian(item.qian),
  originalText: item.originalText,
  source: `${CHENGGU_SOURCE}「评骨格歌诀」`,
  plainExplanation: item.plainExplanation,
  traditionalMeaning: item.traditionalMeaning,
  modernReference: item.modernReference,
  scope: poemScope(item.qian)
}));

export const POEM_MAP = new Map(POEMS.map((item) => [item.weightQian, item]));

export function poemOf(weightQian: number) {
  return POEM_MAP.get(weightQian) || null;
}

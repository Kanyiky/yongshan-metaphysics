/**
 * 三十种纳音的传统象意规则库。只作传统文化取象，不写成人格、财富或命运结论。
 */
import type { NayinImageryRule } from "../types";

const SOURCE = "《三命通会》传统取象口径";

export const NAYIN_IMAGERY_RULES: NayinImageryRule[] = [
  {
    name: "海中金",
    element: "金",
    traditionalImagery: "金藏深渊，光未外露，取潜藏未显、待时而发之象。",
    imagerySource: SOURCE,
    plainExplanation: "像沉在海里的金属，外表看不见锋芒。传统上用来形容尚未显露的金气，不是说人一定深藏不露。"
  },
  {
    name: "炉中火",
    element: "火",
    traditionalImagery: "火在炉灶之中，须柴薪围护，取依托温养、聚而成焰之象。",
    imagerySource: SOURCE,
    plainExplanation: "炉火要靠炉膛和燃料维持。传统上强调有所依托才能成用，不是说性格一定温和或急躁。"
  },
  {
    name: "大林木",
    element: "木",
    traditionalImagery: "众木成林，根连土厚，取生长根基、枝叶相扶之象。",
    imagerySource: SOURCE,
    plainExplanation: "大林不是一棵孤树，而是成片生长。传统上取根基与群体相扶，不直接对应事业规模。"
  },
  {
    name: "路旁土",
    element: "土",
    traditionalImagery: "土在道路之侧，承往来车马，取承载通行、平实可践之象。",
    imagerySource: SOURCE,
    plainExplanation: "路旁土被人踩踏、也能托住道路。传统上取承载与通行，不是说人生一定奔波。"
  },
  {
    name: "剑锋金",
    element: "金",
    traditionalImagery: "金已成锋刃，锐气外见，取裁割分明、锋芒已具之象。",
    imagerySource: SOURCE,
    plainExplanation: "剑锋是已经磨出刃口的金。传统上取锐利与裁断之象，不能据此断定人必刚烈。"
  },
  {
    name: "山头火",
    element: "火",
    traditionalImagery: "火在高处照远，光可见而根不深，取远照显明、易为风动之象。",
    imagerySource: SOURCE,
    plainExplanation: "山顶之火容易被看见，也容易受风。传统上取显明与高处之象，不是命运起伏的保证。"
  },
  {
    name: "涧下水",
    element: "水",
    traditionalImagery: "水行山涧，细流曲折，取清浅有源、循隙而下之象。",
    imagerySource: SOURCE,
    plainExplanation: "涧水流量不大，却有自己的路径。传统上取细水与曲折，不写成性格内向或外向。"
  },
  {
    name: "城头土",
    element: "土",
    traditionalImagery: "土筑城垣，围护内外，取界隔防守、积垒成形之象。",
    imagerySource: SOURCE,
    plainExplanation: "城头土是垒起来的墙。传统上取围护与界限，不是说人一定保守。"
  },
  {
    name: "白蜡金",
    element: "金",
    traditionalImagery: "金在矿蜡之中，质柔未炼，取含藏待冶、尚未成器之象。",
    imagerySource: SOURCE,
    plainExplanation: "白蜡金还带着矿中柔质，要经过冶炼才成器。传统上取未成之金，不对应才能高低。"
  },
  {
    name: "杨柳木",
    element: "木",
    traditionalImagery: "木性柔韧，近水而生，取随风舒展、枝条易弯之象。",
    imagerySource: SOURCE,
    plainExplanation: "杨柳枝软而能伸。传统上取柔韧与近水，不能写成为人软弱。"
  },
  {
    name: "泉中水",
    element: "水",
    traditionalImagery: "水出泉眼，源清而量有限，取始出未远、澄澈可鉴之象。",
    imagerySource: SOURCE,
    plainExplanation: "泉水刚离开源头，清而不阔。传统上取初出与澄澈，不是财源或智慧的测定。"
  },
  {
    name: "屋上土",
    element: "土",
    traditionalImagery: "土覆屋面，遮风雨而位在上，取覆盖安宅、承上护下之象。",
    imagerySource: SOURCE,
    plainExplanation: "屋上土用来遮盖房屋。传统上取覆盖与安宅，不对应房产多少。"
  },
  {
    name: "霹雳火",
    element: "火",
    traditionalImagery: "火发迅雷，光烈而时短，取骤发明灭、震动一时之象。",
    imagerySource: SOURCE,
    plainExplanation: "霹雳火来得快、亮得猛。传统上取突发与短暂显明，不是脾气或灾异的预言。"
  },
  {
    name: "松柏木",
    element: "木",
    traditionalImagery: "木耐寒岁，叶不易凋，取坚贞后凋、历久仍立之象。",
    imagerySource: SOURCE,
    plainExplanation: "松柏在寒天仍保持枝叶。传统上取耐久与后凋，不能写成寿命或节操鉴定。"
  },
  {
    name: "长流水",
    element: "水",
    traditionalImagery: "水行长川，连续不断，取远逝有程、流而不止之象。",
    imagerySource: SOURCE,
    plainExplanation: "长流水强调持续前行。传统上取绵长与有程，不对应人生是否顺利。"
  },
  {
    name: "砂中金",
    element: "金",
    traditionalImagery: "金混沙砾，须淘洗乃见，取杂中藏珍、待拣而出之象。",
    imagerySource: SOURCE,
    plainExplanation: "砂金要淘去泥沙才显。传统上取混藏与拣选，不是财富埋藏的暗示。"
  },
  {
    name: "山下火",
    element: "火",
    traditionalImagery: "火在山麓，光为山所掩，取近地温照、不及高远之象。",
    imagerySource: SOURCE,
    plainExplanation: "山下之火照得近，不容易远扬。传统上取近照与收敛，不写成际遇高低。"
  },
  {
    name: "平地木",
    element: "木",
    traditionalImagery: "木生平野，无高山大壑相倚，取平铺生长、自立于地之象。",
    imagerySource: SOURCE,
    plainExplanation: "平地木长在开阔处，没有山林遮蔽。传统上取平地自立，不对应出身环境。"
  },
  {
    name: "壁上土",
    element: "土",
    traditionalImagery: "土附墙壁，依垣而立，取附着成形、不能离壁之象。",
    imagerySource: SOURCE,
    plainExplanation: "壁上土要靠墙才能站住。传统上取依附与成形，不是说人必须依赖他人。"
  },
  {
    name: "金箔金",
    element: "金",
    traditionalImagery: "金已锤薄成箔，光在表面，取装饰外见、质薄易损之象。",
    imagerySource: SOURCE,
    plainExplanation: "金箔很亮，但很薄。传统上取外饰与表面光彩，不能据此判断虚实人格。"
  },
  {
    name: "覆灯火",
    element: "火",
    traditionalImagery: "火在灯罩之内，光聚一室，取近照有护、不及旷野之象。",
    imagerySource: SOURCE,
    plainExplanation: "灯火有罩，照亮近处。传统上取护持与近光，不写成命运明暗。"
  },
  {
    name: "天河水",
    element: "水",
    traditionalImagery: "水在高天如河汉，雨露所本，取上润下土、远而能济之象。",
    imagerySource: SOURCE,
    plainExplanation: "天河水取天上水气与雨露。传统上取上润与远济，不是灵感或贵气的保证。"
  },
  {
    name: "大驿土",
    element: "土",
    traditionalImagery: "土当通衢驿道，四方可至，取广承载纳、往来交会之象。",
    imagerySource: SOURCE,
    plainExplanation: "大驿土像大路上的土地，能承多方往来。传统上取通达与承载，不对应出行运势。"
  },
  {
    name: "钗钏金",
    element: "金",
    traditionalImagery: "金已成妆饰器物，形定而用在佩戴，取成器可见、精巧外饰之象。",
    imagerySource: SOURCE,
    plainExplanation: "钗钏是做成的金饰。传统上取成器与装饰，不对应婚姻或财富。"
  },
  {
    name: "桑柘木",
    element: "木",
    traditionalImagery: "木为蚕桑之用，叶可养、材可伐，取资生有用、按时荣枯之象。",
    imagerySource: SOURCE,
    plainExplanation: "桑柘与农事、蚕桑相关。传统上取有用之木与时令荣枯，不对应具体职业。"
  },
  {
    name: "大溪水",
    element: "水",
    traditionalImagery: "水出山溪，势比涧泉为大，取奔注有声、仍未成江海之象。",
    imagerySource: SOURCE,
    plainExplanation: "溪水比涧水更畅，但还不是江海。传统上取渐盛与奔注，不对应情绪大小。"
  },
  {
    name: "沙中土",
    element: "土",
    traditionalImagery: "土杂沙质，聚散不定，取疏薄易移、须培乃固之象。",
    imagerySource: SOURCE,
    plainExplanation: "沙中土不够黏结，容易移动。传统上取疏薄与培固，不写成根基必然不稳。"
  },
  {
    name: "天上火",
    element: "火",
    traditionalImagery: "火如日丽中天，普照而无炉灶，取光明遍覆、高明在上之象。",
    imagerySource: SOURCE,
    plainExplanation: "天上火取太阳普照。传统上取高明与遍照，不能写成地位或名声。"
  },
  {
    name: "石榴木",
    element: "木",
    traditionalImagery: "木开花结实，房多子密，取华实并见、内含多粒之象。",
    imagerySource: SOURCE,
    plainExplanation: "石榴花实分明、子粒众多。传统上取华实与含藏，不对应子女或收成。"
  },
  {
    name: "大海水",
    element: "水",
    traditionalImagery: "水汇百川，汪洋无际，取容纳众流、深广难测之象。",
    imagerySource: SOURCE,
    plainExplanation: "大海水能纳众流，边界难一眼看尽。传统上取容纳与深广，不写成心胸或命运的定论。"
  }
];

const RULE_BY_NAME = new Map(NAYIN_IMAGERY_RULES.map((item) => [item.name, item]));

export function imageryOf(name: string): NayinImageryRule | null {
  return RULE_BY_NAME.get(name) || null;
}

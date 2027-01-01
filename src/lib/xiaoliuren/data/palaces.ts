/**
 * 小六壬六宫规则库。顺序固定，不可改排。
 * 五行取象与六神对应均标明本页采用的民间口径，不宣称所有传承一致。
 */
import type { PalaceIndex, PalaceName, PalaceRule } from "../types";

export const PALACE_ORDER: PalaceName[] = ["大安", "留连", "速喜", "赤口", "小吉", "空亡"];

export const PALACE_RULES: PalaceRule[] = [
  {
    index: 0,
    order: 1,
    name: "大安",
    element: "木",
    elementNote: "本页采用民间通行五行取象：大安属木。另有口诀只论六宫不论五行，此处不混用。",
    spirit: "青龙",
    spiritNote: "常见民间六神对应口径：大安配青龙。另有版本不作六神配属，本页只作对照，不作独立吉凶开关。",
    imagery: "大安取安稳、停驻、局面暂时不易大动。事情多半还在原有轨道上，宜先稳住节奏，再看下一步能否展开。",
    favorable: "适合守成、复核、维持现有安排，也适合把已经谈妥的事项按原计划推进。",
    unfavorable: "节奏偏慢，急于求成时容易觉得事情停住；长期拖延不处理，也会把可推进的窗口耗掉。",
    suitableFocus: "适合问眼下是否宜守、原计划能否继续、手头事项是否还在可控范围。",
    unsuitableConclusion: "不宜把大安直接说成万事已定，也不宜据此断言对方一定不会改变主意。"
  },
  {
    index: 1,
    order: 2,
    name: "留连",
    element: "水",
    elementNote: "本页采用民间通行五行取象：留连属水。另有版本把留连配土，本页不混用。",
    spirit: "腾蛇",
    spiritNote: "常见民间六神对应口径：留连配腾蛇。另有版本配玄武，本页标明此口径，只作象意对照。",
    imagery: "留连取纠缠、往复、事情尚未走完。过程里常有反复确认、旧事未了或对方迟迟不给准话。",
    favorable: "适合把未完成的手续补齐，也适合再核对一次条件，避免在信息不全时拍板。",
    unfavorable: "容易拖、容易绕回原点；若一直等待而不设期限，事情会继续悬着。",
    suitableFocus: "适合问为何迟迟没有结果、哪一步还没走完、是否需要再等一轮消息。",
    unsuitableConclusion: "不宜把留连说成事情已经黄了，也不宜断言再等就一定会有转机。"
  },
  {
    index: 2,
    order: 3,
    name: "速喜",
    element: "火",
    elementNote: "本页采用民间通行五行取象：速喜属火。另有口诀强调喜讯快至，本页仍按六宫本义解释。",
    spirit: "朱雀",
    spiritNote: "常见民间六神对应口径：速喜配朱雀。朱雀在此只提示消息与文书往来，不等于结果已经落定。",
    imagery: "速喜取消息来得较快、气氛转活、眼前出现可抓住的进展。重点在“快”和“有回音”，不是保证最终圆满。",
    favorable: "适合尽快回复、确认档期、把已经露头的机会落到具体动作上。",
    unfavorable: "快不等于稳。仓促答应、只看热闹不看条件，后续仍可能反复。",
    suitableFocus: "适合问近期有没有回音、眼前这件事能不能先推进一小步、消息是否即将到来。",
    unsuitableConclusion: "不宜把速喜解释成事情已经圆满收场，也不宜据此许诺眼前回音等于最终结果。"
  },
  {
    index: 3,
    order: 4,
    name: "赤口",
    element: "金",
    elementNote: "本页采用民间通行五行取象：赤口属金。金在此多取口舌、争执与锋利言辞，不作灾异推演。",
    spirit: "白虎",
    spiritNote: "常见民间六神对应口径：赤口配白虎。白虎在此提示言语冲突与硬碰硬，不引申为人身伤害。",
    imagery: "赤口取口舌、意见相左、话说重了容易伤和气。事情本身未必停摆，但沟通成本会升高。",
    favorable: "适合把争议点写清楚、改用书面确认、先降温再谈条件。",
    unfavorable: "急着辩赢、当众顶撞或把猜测说成事实，容易把可谈的事谈僵。",
    suitableFocus: "适合问沟通是否容易起冲突、合同措辞是否要再改、双方是否需要第三方转述。",
    unsuitableConclusion: "不宜把赤口解释成一定会出事，也不宜据此断言一定破财或一定翻脸。"
  },
  {
    index: 4,
    order: 5,
    name: "小吉",
    element: "木",
    elementNote: "本页采用民间通行五行取象：小吉属木。另有版本把小吉配水，本页不混用。",
    spirit: "六合",
    spiritNote: "常见民间六神对应口径：小吉配六合。六合在此提示有人从旁协助或条件略顺，不是大成之象。",
    imagery: "小吉取小有助力、局面略顺、适合借助现成条件往前挪一步。力量不大，但方向偏可用。",
    favorable: "适合请人牵线、借用现成渠道、先完成一件较小而具体的目标。",
    unfavorable: "助力有限。把小进展当成大局已定，或同时铺开太多事项，容易把这点顺势用薄。",
    suitableFocus: "适合问眼前有没有可借助的人或条件、先做哪一件小事更合适。",
    unsuitableConclusion: "不宜把小吉说成已经大功告成，也不宜断言贵人一定会出面摆平全部问题。"
  },
  {
    index: 5,
    order: 6,
    name: "空亡",
    element: "土",
    elementNote: "本页采用民间通行五行取象：空亡属土。土在此多取落空、未实、条件尚未落地。",
    spirit: "玄武",
    spiritNote: "常见民间六神对应口径：空亡配玄武。另有版本配勾陈，本页标明此口径，只提示信息不实或尚未成形。",
    imagery: "空亡取尚未落实、线索不足、眼下所见未必能直接当成结果。宜先查证，再决定是否继续投入。",
    favorable: "适合暂停加码、核对消息来源、把口头承诺改成可检查的凭据。",
    unfavorable: "容易把愿望当成事实，或在证据不足时继续投入时间与金钱。",
    suitableFocus: "适合问这件事是否还没成形、手头信息是否够用、是否该先核实再行动。",
    unsuitableConclusion: "不宜把空亡解释成所问之事已经彻底落空，也不宜据此断言所寻之物或所问之人已经不在。"
  }
];

export function palaceByIndex(index: number): PalaceRule {
  const normalized = ((index % 6) + 6) % 6;
  const palace = PALACE_RULES[normalized];
  if (!palace) throw new Error(`六宫索引无效：${index}`);
  return palace;
}

export function palaceByName(name: string): PalaceRule {
  const palace = PALACE_RULES.find((item) => item.name === name);
  if (!palace) throw new Error(`未知六宫：${name}`);
  return palace;
}

export function isPalaceIndex(value: number): value is PalaceIndex {
  return Number.isInteger(value) && value >= 0 && value <= 5;
}

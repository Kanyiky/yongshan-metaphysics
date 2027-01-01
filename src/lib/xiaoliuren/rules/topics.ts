/**
 * 九大占问主题 × 六宫，共 54 条独立解释与建议。
 * 每条只服务一个主题，禁止跨主题复用同一段文案。
 */
import type { PalaceIndex, TopicId, TopicPalaceRule } from "../types";

export const TOPICS: { id: TopicId; label: string }[] = [
  { id: "career", label: "事业" },
  { id: "wealth", label: "财运" },
  { id: "love", label: "感情" },
  { id: "marriage", label: "婚姻" },
  { id: "study", label: "学业" },
  { id: "cooperation", label: "合作" },
  { id: "travel", label: "出行" },
  { id: "find", label: "寻物" },
  { id: "other", label: "其他" }
];

const TOPIC_IDS = new Set(TOPICS.map((item) => item.id));

export function isTopicId(value: string): value is TopicId {
  return TOPIC_IDS.has(value as TopicId);
}

export function topicLabel(id: TopicId): string {
  return TOPICS.find((item) => item.id === id)?.label || "其他";
}

export const TOPIC_PALACE_RULES: TopicPalaceRule[] = [
  {
    topic: "career",
    palaceIndex: 0,
    interpretation: "事业落在大安，岗位与职责多半仍按原安排运转。眼下更宜把已接手的工作做稳，不宜突然改赛道。",
    advice: "先列出本周必须交付的三件事，按原节点推进，暂缓没有准备的跳槽或大幅改组。"
  },
  {
    topic: "career",
    palaceIndex: 1,
    interpretation: "事业落在留连，升迁、调岗或项目批复容易停在半途。对方可能还在内部周转，尚未给出最终口径。",
    advice: "给关键节点设一个明确询问日期，同时把材料补齐，避免只靠口头催问。"
  },
  {
    topic: "career",
    palaceIndex: 2,
    interpretation: "事业落在速喜，近期较容易收到面试、批复或同事回音。进展来得快，但仍要把职责边界问清楚。",
    advice: "收到消息后当天回复，并把下一步会议、材料或到岗时间写成书面确认。"
  },
  {
    topic: "career",
    palaceIndex: 3,
    interpretation: "事业落在赤口，职场沟通容易顶牛。方案本身未必不能做，但会上措辞和责任划分要格外小心。",
    advice: "重要意见改用邮件或纪要确认，会上先复述对方诉求，再提出自己的修改点。"
  },
  {
    topic: "career",
    palaceIndex: 4,
    interpretation: "事业落在小吉，眼前有小的助力，例如同事接手一段流程、上级愿意听一次说明。适合先做成一件可见的小事。",
    advice: "挑一件本周能完成的具体任务先交付，再据此申请下一步资源。"
  },
  {
    topic: "career",
    palaceIndex: 5,
    interpretation: "事业落在空亡，岗位消息、口头许诺或项目前景还不够落实。现在看到的机会，可能还停在意向阶段。",
    advice: "在拿到书面职责、汇报关系和时间表之前，先不要辞职或公开承诺转岗。"
  },
  {
    topic: "wealth",
    palaceIndex: 0,
    interpretation: "财运落在大安，收支节奏偏稳。适合守住现有进账，不宜为了求快而改动已经跑通的收款方式。",
    advice: "先核对本月固定支出与到账日期，把可延期的大额消费放到账目核对之后。"
  },
  {
    topic: "wealth",
    palaceIndex: 1,
    interpretation: "财运落在留连，回款、报销或分成容易拖着。钱未必没有，但到账路径还在周转。",
    advice: "把欠款对象、金额和约定日期列成一张表，按日期逐笔催收，并保留转账凭证。"
  },
  {
    topic: "wealth",
    palaceIndex: 2,
    interpretation: "财运落在速喜，近期较容易出现进账消息、报价回复或一笔小额回款。快来的钱仍要核对数目。",
    advice: "到账后先对合同金额和手续费，确认无误再安排下一笔支出。"
  },
  {
    topic: "wealth",
    palaceIndex: 3,
    interpretation: "财运落在赤口，谈价、分账或报销容易起争执。数目本身或可谈拢，但语气一冲就会把条件谈硬。",
    advice: "报价和分成先写成条目发给对方，避免在饭局或群聊里口头改价。"
  },
  {
    topic: "wealth",
    palaceIndex: 4,
    interpretation: "财运落在小吉，眼前有小的进益或节省空间，例如一笔尾款可收、一项开支可砍。幅度不大，但方向可用。",
    advice: "先收回已经到期的小额款项，或取消一项不必要的订阅，再考虑更大的投入。"
  },
  {
    topic: "wealth",
    palaceIndex: 5,
    interpretation: "财运落在空亡，口头收益、未签约报价或“很快到账”的说法还缺少凭据。现在不宜按预期收入做开支。",
    advice: "把未到账金额从可用资金里剔除，等银行流水或合同生效后再安排支出。"
  },
  {
    topic: "love",
    palaceIndex: 0,
    interpretation: "感情落在大安，关系气氛偏平稳。双方互动还在熟悉的节奏里，适合维持日常联系，不宜突然逼问结果。",
    advice: "保持一次正常的约见或通话，先把近况说清楚，不要用最后通牒测试对方。"
  },
  {
    topic: "love",
    palaceIndex: 1,
    interpretation: "感情落在留连，回应偏慢，旧话题容易反复提起。对方未必抽身，但态度还没有落到一句准话。",
    advice: "把想确认的一件事问清楚，并给对方一两天回复时间，期间不要连续追问。"
  },
  {
    topic: "love",
    palaceIndex: 2,
    interpretation: "感情落在速喜，近期较容易收到邀约、回复或关系回暖的信号。气氛转活，但仍要看对方是否兑现见面。",
    advice: "若对方提出具体时间，尽快确认地点和时段，把这次联系落到一次真实见面或通话。"
  },
  {
    topic: "love",
    palaceIndex: 3,
    interpretation: "感情落在赤口，言语容易擦枪走火。小事也可能被说重，适合先停争论，再谈真正在意的点。",
    advice: "今晚先不翻旧账。若必须沟通，只谈一件具体事情，并避免在第三人面前争执。"
  },
  {
    topic: "love",
    palaceIndex: 4,
    interpretation: "感情落在小吉，有轻微的靠近或旁人牵线。关系可以往前挪一小步，但还不到立刻定调的程度。",
    advice: "安排一次轻松的短见面或共同做一件小事，观察对方是否愿意继续联系。"
  },
  {
    topic: "love",
    palaceIndex: 5,
    interpretation: "感情落在空亡，对方态度、承诺或外界传闻还不够实。现在听到的好话或冷淡，都还不宜直接当成定局。",
    advice: "先核对最近一次真实互动，而不是根据猜测下结论；没有新事实之前，先不公开关系变化。"
  },
  {
    topic: "marriage",
    palaceIndex: 0,
    interpretation: "婚姻落在大安，家庭安排与既有约定仍可按原节奏维持。适合处理日常分工，不宜在此时强推重大变更。",
    advice: "先把本月家用、照护和出行安排对一遍，重大决定放到双方都有空的一次正式谈话。"
  },
  {
    topic: "marriage",
    palaceIndex: 1,
    interpretation: "婚姻落在留连，手续、双方家庭意见或共同计划容易拖着。事情还在商量，尚未形成可执行的时间表。",
    advice: "把待办事项写成清单，约定下一次共同核对的日期，避免只在情绪上来时讨论。"
  },
  {
    topic: "marriage",
    palaceIndex: 2,
    interpretation: "婚姻落在速喜，近期较容易出现可推进的消息，例如档期、证件或双方家庭的回复。仍要把条件写清楚。",
    advice: "收到回复后尽快确认下一步手续和负责人，避免喜讯停在口头。"
  },
  {
    topic: "marriage",
    palaceIndex: 3,
    interpretation: "婚姻落在赤口，夫妻或双方家庭容易因措辞起冲突。议题可以谈，但公开指责会让事情更僵。",
    advice: "把争议点改成书面条目，约定只谈事实和分工，不在长辈面前互相揭短。"
  },
  {
    topic: "marriage",
    palaceIndex: 4,
    interpretation: "婚姻落在小吉，眼前有小的缓和或协助，例如一方愿意让步、亲友愿意帮忙跑一趟手续。适合先完成一件家中实事。",
    advice: "先办成一件双方都同意的小事，例如一次共同采购或一次证件预约，再谈更大安排。"
  },
  {
    topic: "marriage",
    palaceIndex: 5,
    interpretation: "婚姻落在空亡，口头承诺、未定档期或外界说法还没有落到可执行安排。现在不宜按传闻调整共同生活。",
    advice: "先核对证件、账户和已约定日期，没有书面或双方确认之前，先不对外宣布变动。"
  },
  {
    topic: "study",
    palaceIndex: 0,
    interpretation: "学业落在大安，复习节奏和课程安排仍可按原计划走。适合把已学内容再过一遍，不宜临时改教材体系。",
    advice: "按原课表完成今天的复习量，把错题单独订正，不要临时更换整套资料。"
  },
  {
    topic: "study",
    palaceIndex: 1,
    interpretation: "学业落在留连，成绩反馈、报名审核或论文修改容易来回。进度还在周转，需要把卡住的环节找出来。",
    advice: "找出目前卡住的一章或一份材料，今天只处理这一处，并记下下次提交日期。"
  },
  {
    topic: "study",
    palaceIndex: 2,
    interpretation: "学业落在速喜，近期较容易收到成绩、录取或老师回复。消息来得快，仍要核对分数和截止日期。",
    advice: "看到通知后立刻核对姓名、科目和时间，并在当天完成确认或缴费。"
  },
  {
    topic: "study",
    palaceIndex: 3,
    interpretation: "学业落在赤口，答辩、小组作业或师生沟通容易因表达起冲突。内容可以争，但态度要收住。",
    advice: "把不同意见写成三条理由，当面只陈述依据，避免打断对方或当众反驳。"
  },
  {
    topic: "study",
    palaceIndex: 4,
    interpretation: "学业落在小吉，眼前有小的助力，例如同学分享笔记、老师指出一处关键错误。适合先补上这一处。",
    advice: "今天先消化别人指出的那个薄弱点，做完一组对应练习再扩展新内容。"
  },
  {
    topic: "study",
    palaceIndex: 5,
    interpretation: "学业落在空亡，复习效果、报名资格或考试信息还不够落实。道听途说的重点不宜直接当成范围。",
    advice: "以官方大纲和最近一次模考错题为准，先核对报名状态，再决定是否加报课程。"
  },
  {
    topic: "cooperation",
    palaceIndex: 0,
    interpretation: "合作落在大安，现有分工仍可维持。适合按已谈妥的职责继续做，不宜中途改规则。",
    advice: "把双方已确认的交付物和日期再发一次，按原分工推进，暂不新增合作方。"
  },
  {
    topic: "cooperation",
    palaceIndex: 1,
    interpretation: "合作落在留连，对方回复慢，条款还在来回改。合作意向可能还在，但落地条件尚未收口。",
    advice: "列出仍未确认的三项条款，约一次专门对条款的沟通，不再只催“什么时候能定”。"
  },
  {
    topic: "cooperation",
    palaceIndex: 2,
    interpretation: "合作落在速喜，近期较容易收到对方点头、样品反馈或会议邀约。进展快，仍要把权责写进纪要。",
    advice: "会后当天发出纪要，写明谁负责、何时交付、费用如何结算。"
  },
  {
    topic: "cooperation",
    palaceIndex: 3,
    interpretation: "合作落在赤口，分成、署名或进度追责容易吵起来。事情还能谈，但公开指责会让对方退回防守。",
    advice: "争议条款单独开会，先确认共同目标，再逐条改合同，不要在项目群里互相指责。"
  },
  {
    topic: "cooperation",
    palaceIndex: 4,
    interpretation: "合作落在小吉，眼前有小的配合空间，例如对方愿意先提供一份资料或介绍一个对接人。适合先做成一小段协作。",
    advice: "先共同完成一个最小交付，用这次结果决定是否扩大合作范围。"
  },
  {
    topic: "cooperation",
    palaceIndex: 5,
    interpretation: "合作落在空亡，口头合伙、未盖章意向或中间人传话还缺少约束。现在不宜按“已经谈成”投入资源。",
    advice: "在合同、授权或预付款凭证到位前，只做可撤回的准备工作，不垫付大额费用。"
  },
  {
    topic: "travel",
    palaceIndex: 0,
    interpretation: "出行落在大安，行程宜按原计划走。道路与安排偏稳，适合守时出发，不宜临时大改路线。",
    advice: "按原定车次或航班核对证件和行李，提前到达，不要在出发当天改目的地。"
  },
  {
    topic: "travel",
    palaceIndex: 1,
    interpretation: "出行落在留连，行程容易延误、改签或在途中多停一站。人未必走不成，但时间表要留余地。",
    advice: "给换乘和入住多留一小时，并提前查好备选车次，行李中放好充电和证件。"
  },
  {
    topic: "travel",
    palaceIndex: 2,
    interpretation: "出行落在速喜，近期较容易订到票、收到同行回复或顺利成行。动作宜快，但仍要核对班次。",
    advice: "票务信息出来后立刻核对日期、站点与姓名，并把行程发给同行人。"
  },
  {
    topic: "travel",
    palaceIndex: 3,
    interpretation: "出行落在赤口，途中或同行之间容易因安排争执。路线本身或可走，但沟通要提前说清。",
    advice: "出发前把集合点、费用分担和返程时间写成一条消息，避免路上临时争。"
  },
  {
    topic: "travel",
    palaceIndex: 4,
    interpretation: "出行落在小吉，眼前有小的便利，例如有人顺路接送、住宿尚有空房。适合走一趟目标清楚的短途。",
    advice: "先确认接送或住宿这一处便利是否属实，再订其余行程。"
  },
  {
    topic: "travel",
    palaceIndex: 5,
    interpretation: "出行落在空亡，票务、同行承诺或目的地安排还没有落实。现在看到的行程可能还会改。",
    advice: "在出票成功和住宿确认之前，先不要请假或支付不可退的大额费用。"
  },
  {
    topic: "find",
    palaceIndex: 0,
    interpretation: "寻物落在大安，物品多半还在常用范围内，只是暂时没放到眼前。适合按原路线回想，不宜先认定已经遗失。",
    advice: "先搜外套口袋、包内夹层和最近停留的桌面，按回家路线再走一遍。"
  },
  {
    topic: "find",
    palaceIndex: 1,
    interpretation: "寻物落在留连，寻找过程容易反复，东西可能被挪到别处或夹在旧物里。需要多问经手的人。",
    advice: "询问最近借用或打扫的人，并检查洗衣篮、抽屉底层和上次出门的交通工具。"
  },
  {
    topic: "find",
    palaceIndex: 2,
    interpretation: "寻物落在速喜，近期较容易得到线索或很快找回。动作宜快，先查最可能的一两处。",
    advice: "立刻联系最后见面的场所或同行人，并打开物品的定位或挂失渠道。"
  },
  {
    topic: "find",
    palaceIndex: 3,
    interpretation: "寻物落在赤口，寻找过程容易因互相埋怨耽误时间。先停指责，把最后出现的地点问清楚。",
    advice: "只问“最后一次看见是在哪里”，不要先追责；问完再分头按地点查找。"
  },
  {
    topic: "find",
    palaceIndex: 4,
    interpretation: "寻物落在小吉，有人可能提供线索，或物品就在附近但不显眼。适合请一位知情者一起找。",
    advice: "请当时在场的人帮忙回忆，并重点查看座位周围、柜台和失物招领处。"
  },
  {
    topic: "find",
    palaceIndex: 5,
    interpretation: "寻物落在空亡，现有线索不足，物品位置还不清楚。不宜只凭感觉认定已经找不回，应先扩大核对范围。",
    advice: "列出最后出现的时间线，同步做挂失或定位，并检查是否被误收、误寄或放进另一只包。"
  },
  {
    topic: "other",
    palaceIndex: 0,
    interpretation: "所问之事落在大安，局面暂时不易大动。适合维持现状、把已知条件再核对一遍，不宜突然改方向。",
    advice: "先把已知事实写成三行，按原计划观察一两天，再决定是否加码。"
  },
  {
    topic: "other",
    palaceIndex: 1,
    interpretation: "所问之事落在留连，进展偏慢，中间还有未了环节。事情没有结束，但也不会立刻给出干脆结果。",
    advice: "找出还没完成的那一个环节，设一个复查日期，到期再看要不要调整做法。"
  },
  {
    topic: "other",
    palaceIndex: 2,
    interpretation: "所问之事落在速喜，近期较容易出现回音或可见变化。宜趁消息还新时处理，同时核对细节。",
    advice: "有回音就当天处理，并把时间、对象和下一步写下来，避免只停留在高兴。"
  },
  {
    topic: "other",
    palaceIndex: 3,
    interpretation: "所问之事落在赤口，相关沟通容易起争执。事情可以继续，但说话方式和场合要先收住。",
    advice: "把要说的话先写下来，删掉指责句，再选一个双方都能平心说话的时间沟通。"
  },
  {
    topic: "other",
    palaceIndex: 4,
    interpretation: "所问之事落在小吉，眼前有小的助力或轻微好转。适合先完成一件具体小事，不宜同时铺开太多目标。",
    advice: "只选一件今天能做完的小事去做，做完再决定下一步。"
  },
  {
    topic: "other",
    palaceIndex: 5,
    interpretation: "所问之事落在空亡，眼前信息不足，结果尚未成形。宜先查证，再决定是否继续投入。",
    advice: "先补齐一个关键事实，例如对方是否回复、材料是否提交，再决定下一步。"
  }
];

export function topicPalaceRule(topic: TopicId, palaceIndex: PalaceIndex): TopicPalaceRule {
  const found = TOPIC_PALACE_RULES.find((item) => item.topic === topic && item.palaceIndex === palaceIndex);
  if (!found) throw new Error(`缺少主题落宫规则：${topic} / ${palaceIndex}`);
  return found;
}

export function topicRuleCount() {
  return TOPIC_PALACE_RULES.length;
}

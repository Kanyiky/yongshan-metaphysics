/**
 * 课体与常用神煞。只作辅助参考，不脱离四课三传独立断吉凶。
 * 未核口径的神煞不编造。
 */
import { TAO_HUA, YI_MA } from "./data/constants";
import type { Branch, DaliurenCalendarSnapshot, KeTiHit, SanChuanChart, ShenShaChart, ShenShaHit, SiKeChart, TianDiPan } from "./types";

function keTiHits(pan: TianDiPan, sike: SiKeChart, sanchuan: SanChuanChart): KeTiHit[] {
  const hits: KeTiHit[] = [
    { name: sanchuan.zongMen, note: sanchuan.reason },
    { name: sanchuan.keTi, note: `本课发传课体为${sanchuan.keTi}。` }
  ];
  if (pan.fuYin) hits.push({ name: "伏吟盘", note: "月将与占时同支，天地盘同位。" });
  if (pan.fanYin) hits.push({ name: "返吟盘", note: "月将与占时相冲，天地盘对冲。" });
  if (sike.uniqueCount === 2) hits.push({ name: "两课", note: "干支同位，四课只得两课。" });
  if (sike.uniqueCount === 3) hits.push({ name: "不备", note: "四课有重复，只得三课。" });
  if (sike.uniqueCount === 4) hits.push({ name: "四课全备", note: "四课上下俱全。" });
  const branches = [sanchuan.chu, sanchuan.zhong, sanchuan.mo];
  if (branches[0] === branches[1] && branches[1] === branches[2]) {
    hits.push({ name: "三传同支", note: "初中末三传同属一支。" });
  }
  return hits;
}

export function buildShenSha(
  calendar: Pick<DaliurenCalendarSnapshot, "xunKong" | "pillars">,
  pan: TianDiPan,
  sike: SiKeChart,
  sanchuan: SanChuanChart
): ShenShaChart {
  const dayBranch = calendar.pillars.dayBranch;
  const yiMa = YI_MA[dayBranch];
  const taoHua = TAO_HUA[dayBranch];
  const items: ShenShaHit[] = [
    {
      name: "旬空",
      branch: calendar.xunKong[0],
      note: `日柱${calendar.pillars.day}属${calendar.pillars.day}所在之旬，旬空${calendar.xunKong[0]}${calendar.xunKong[1]}。`
    },
    {
      name: "旬空",
      branch: calendar.xunKong[1],
      note: `日柱旬空第二支为${calendar.xunKong[1]}。`
    },
    {
      name: "驿马",
      branch: yiMa,
      note: `日支${dayBranch}驿马在${yiMa}，主迁动、出行与消息往来。`
    },
    {
      name: "桃花",
      branch: taoHua,
      note: `日支${dayBranch}咸池桃花在${taoHua}，只作人情往来的辅助参考。`
    }
  ];
  const chuanKong = sanchuan.items.filter((item) => item.xunKong).map((item) => `${item.role}${item.branch}`);
  if (chuanKong.length) {
    items.push({
      name: "传空",
      branch: sanchuan.items.find((item) => item.xunKong)?.branch as Branch,
      note: `${chuanKong.join("、")}逢旬空，事情容易落空或推迟，仍须合看四课三传。`
    });
  }
  return {
    keTi: keTiHits(pan, sike, sanchuan),
    items,
    xunKong: calendar.xunKong,
    yiMa,
    taoHua
  };
}

/**
 * 九宗门发三传。必须逐门实算，不得用课名猜测。
 *
 * 判定顺序：
 * 1. 伏吟 2. 返吟 3. 贼克/比用/涉害 4. 八专（论克不论遥）
 * 5. 遥克 6. 昴星 7. 别责
 */
import {
  BA_ZHUAN_DAYS,
  BRANCH_HOSTED_STEMS,
  BRANCH_YINYANG,
  CHONG,
  SANHE_NEXT,
  SELF_XING,
  STEM_HE,
  STEM_LODGING,
  STEM_YINYANG,
  XING,
  YI_MA,
  elementOf,
  mengZhongJi,
  overcomes,
  shiftBranch
} from "./data/constants";
import { earthUnder, heavenOn } from "./tiandipan";
import type {
  Branch,
  ChuanItem,
  DayNight,
  LiuQin,
  SanChuanChart,
  SheHaiDetail,
  SiKeChart,
  SiKeItem,
  Stem,
  TianDiPan,
  TianJiangChart,
  ZongMen
} from "./types";
import { BRANCH_ELEMENT, STEM_ELEMENT } from "./data/constants";

type Candidate = {
  item: SiKeItem;
  upper: Branch;
  earth: Branch;
  kind: "贼" | "克" | "蒿矢" | "弹射";
};

type IssueResult = {
  zongMen: ZongMen;
  keTi: string;
  reason: string;
  chu: Branch;
  zhong: Branch;
  mo: Branch;
  sheHai: SheHaiDetail[];
};

function liuQinOf(dayStem: Stem, branch: Branch): LiuQin {
  const me = STEM_ELEMENT[dayStem];
  const other = BRANCH_ELEMENT[branch];
  if (me === other) return "兄弟";
  if (
    (me === "木" && other === "火") ||
    (me === "火" && other === "土") ||
    (me === "土" && other === "金") ||
    (me === "金" && other === "水") ||
    (me === "水" && other === "木")
  ) {
    return "子孙";
  }
  if (
    (other === "木" && me === "火") ||
    (other === "火" && me === "土") ||
    (other === "土" && me === "金") ||
    (other === "金" && me === "水") ||
    (other === "水" && me === "木")
  ) {
    return "父母";
  }
  if (
    (me === "木" && other === "土") ||
    (me === "土" && other === "水") ||
    (me === "水" && other === "火") ||
    (me === "火" && other === "金") ||
    (me === "金" && other === "木")
  ) {
    return "妻财";
  }
  return "官鬼";
}

function sameYinYangAsDay(dayStem: Stem, branch: Branch) {
  return STEM_YINYANG[dayStem] === BRANCH_YINYANG[branch];
}

function collectDirectKe(sike: SiKeChart): { zei: Candidate[]; ke: Candidate[] } {
  const zei: Candidate[] = [];
  const ke: Candidate[] = [];
  const seenZei = new Set<Branch>();
  const seenKe = new Set<Branch>();
  for (const item of sike.items) {
    if (item.relation === "下贼上") {
      if (seenZei.has(item.upper)) continue;
      seenZei.add(item.upper);
      zei.push({ item, upper: item.upper, earth: item.earth, kind: "贼" });
    } else if (item.relation === "上克下") {
      if (seenKe.has(item.upper)) continue;
      seenKe.add(item.upper);
      ke.push({ item, upper: item.upper, earth: item.earth, kind: "克" });
    }
  }
  return { zei, ke };
}

function sheHaiDepth(upper: Branch, earth: Branch, mode: "贼" | "克"): SheHaiDetail {
  const path: Branch[] = [];
  let depth = 0;
  let cursor = earth;
  const upperEl = elementOf(upper);
  while (cursor !== upper) {
    path.push(cursor);
    const tokens = [cursor, ...BRANCH_HOSTED_STEMS[cursor]];
    for (const token of tokens) {
      const tokenEl = elementOf(token);
      if (mode === "贼" && overcomes(tokenEl, upperEl)) depth += 1;
      if (mode === "克" && overcomes(upperEl, tokenEl)) depth += 1;
    }
    cursor = shiftBranch(cursor, 1);
    if (path.length > 12) throw new Error("涉害归家路径异常。");
  }
  return { upper, earth, depth, mengZhongJi: mengZhongJi(earth), path };
}

function pickBySheHai(
  dayStem: Stem,
  sike: SiKeChart,
  candidates: Candidate[],
  mode: "贼" | "克"
): { chosen: Candidate; details: SheHaiDetail[]; keTi: string; reason: string } {
  const details = candidates.map((item) => sheHaiDepth(item.upper, item.earth, mode));
  const maxDepth = Math.max(...details.map((item) => item.depth));
  let remain = candidates.filter((_, index) => details[index].depth === maxDepth);
  let remainDetails = details.filter((item) => item.depth === maxDepth);
  if (remain.length === 1) {
    return {
      chosen: remain[0],
      details,
      keTi: "涉害",
      reason: `诸课俱比或俱不比，按归本家计克，${remain[0].upper}涉害${maxDepth}重最深，发用。`
    };
  }
  const meng = remain.filter((item) => mengZhongJi(item.earth) === "孟");
  if (meng.length === 1) {
    return {
      chosen: meng[0],
      details,
      keTi: "见机",
      reason: `涉害同为${maxDepth}重，取临地盘四孟的${meng[0].upper}发用，是为见机。`
    };
  }
  if (meng.length > 1) {
    remain = meng;
    remainDetails = remainDetails.filter((item) => item.mengZhongJi === "孟");
  } else {
    const zhong = remain.filter((item) => mengZhongJi(item.earth) === "仲");
    if (zhong.length === 1) {
      return {
        chosen: zhong[0],
        details,
        keTi: "察微",
        reason: `涉害同为${maxDepth}重且无孟可取，取临地盘四仲的${zhong[0].upper}发用，是为察微。`
      };
    }
    if (zhong.length > 1) {
      remain = zhong;
      remainDetails = remainDetails.filter((item) => item.mengZhongJi === "仲");
    }
  }
  const yang = STEM_YINYANG[dayStem] === "阳";
  const preferred = yang ? sike.ganShang : sike.zhiShang;
  const hit = remain.find((item) => item.upper === preferred) || remain[0];
  return {
    chosen: hit,
    details,
    keTi: "复等",
    reason: `涉害、孟仲俱等，${yang ? "阳日取干上先见" : "阴日取支上先见"}，以${hit.upper}发用，是为复等。`
  };
}

function resolveZeiKeGroup(
  dayStem: Stem,
  sike: SiKeChart,
  candidates: Candidate[],
  mode: "贼" | "克",
  prefix: string
): IssueResult {
  const follow = (chu: Branch, pan: TianDiPan) => ({
    zhong: heavenOn(pan, chu),
    mo: heavenOn(pan, heavenOn(pan, chu))
  });
  void follow;
  if (candidates.length === 1) {
    const chosen = candidates[0];
    return {
      zongMen: "贼克",
      keTi: mode === "贼" ? "重审" : "元首",
      reason: `${prefix}四课去重后唯${chosen.item.label}见${mode === "贼" ? "下贼上" : "上克下"}，取上神${chosen.upper}发用。`,
      chu: chosen.upper,
      zhong: chosen.upper,
      mo: chosen.upper,
      sheHai: []
    };
  }
  const bi = candidates.filter((item) => sameYinYangAsDay(dayStem, item.upper));
  if (bi.length === 1) {
    return {
      zongMen: "比用",
      keTi: "知一",
      reason: `${prefix}同类${mode === "贼" ? "贼" : "克"}有${candidates.length}课，唯${bi[0].upper}与日干阴阳相比，取为初传。`,
      chu: bi[0].upper,
      zhong: bi[0].upper,
      mo: bi[0].upper,
      sheHai: []
    };
  }
  const pool = bi.length > 1 ? bi : candidates;
  const picked = pickBySheHai(dayStem, sike, pool, mode);
  return {
    zongMen: "涉害",
    keTi: picked.keTi,
    reason: `${prefix}${picked.reason}`,
    chu: picked.chosen.upper,
    zhong: picked.chosen.upper,
    mo: picked.chosen.upper,
    sheHai: picked.details
  };
}

function fillFollow(pan: TianDiPan, issued: IssueResult): IssueResult {
  if (issued.zongMen === "伏吟" || issued.zongMen === "返吟" || issued.zongMen === "昴星" || issued.zongMen === "别责" || issued.zongMen === "八专") {
    return issued;
  }
  return {
    ...issued,
    zhong: heavenOn(pan, issued.chu),
    mo: heavenOn(pan, heavenOn(pan, issued.chu))
  };
}

function fuYinZhongMo(pan: TianDiPan, sike: SiKeChart, dayStem: Stem, chu: Branch): { zhong: Branch; mo: Branch; note: string } {
  const yang = STEM_YINYANG[dayStem] === "阳";
  if (SELF_XING.includes(chu)) {
    const zhong = yang ? sike.zhiShang : sike.ganShang;
    if (SELF_XING.includes(zhong)) {
      return {
        zhong,
        mo: CHONG[zhong],
        note: `初传${chu}自刑，中传颠倒日辰取${zhong}；中传再自刑，末传取冲${CHONG[zhong]}。`
      };
    }
    return {
      zhong,
      mo: XING[zhong],
      note: `初传${chu}自刑，中传颠倒日辰取${zhong}，末传取${zhong}所刑${XING[zhong]}。`
    };
  }
  const zhong = XING[chu];
  if (SELF_XING.includes(zhong)) {
    return {
      zhong,
      mo: CHONG[zhong],
      note: `初传${chu}刑${zhong}为中传；中传自刑，末传取冲${CHONG[zhong]}。`
    };
  }
  return {
    zhong,
    mo: XING[zhong],
    note: `中传取初传所刑${zhong}，末传取中传所刑${XING[zhong]}。`
  };
}

function resolveFuYin(pan: TianDiPan, sike: SiKeChart, dayStem: Stem): IssueResult {
  const { zei, ke } = collectDirectKe(sike);
  if (zei.length || ke.length) {
    const group = zei.length ? zei : ke;
    const mode = zei.length ? "贼" : "克";
    const resolved = resolveZeiKeGroup(dayStem, sike, group, mode, "伏吟有克，");
    const next = fuYinZhongMo(pan, sike, dayStem, resolved.chu);
    return {
      ...resolved,
      zongMen: "伏吟",
      keTi: `伏吟·${resolved.keTi}`,
      zhong: next.zhong,
      mo: next.mo,
      reason: `天地盘同位为伏吟。${resolved.reason}${next.note}`
    };
  }
  const yang = STEM_YINYANG[dayStem] === "阳";
  const chu = yang ? sike.ganShang : sike.zhiShang;
  const next = fuYinZhongMo(pan, sike, dayStem, chu);
  return {
    zongMen: "伏吟",
    keTi: yang ? "自任" : "自信",
    reason: `天地盘同位为伏吟，四课无克。${yang ? "阳日取干上" : "阴日取支上"}${chu}发用。${next.note}`,
    chu,
    zhong: next.zhong,
    mo: next.mo,
    sheHai: []
  };
}

function resolveFanYin(pan: TianDiPan, sike: SiKeChart, dayStem: Stem, dayBranch: Branch): IssueResult {
  const { zei, ke } = collectDirectKe(sike);
  if (zei.length || ke.length) {
    const group = zei.length ? zei : ke;
    const mode = zei.length ? "贼" : "克";
    const resolved = fillFollow(pan, resolveZeiKeGroup(dayStem, sike, group, mode, "返吟有克，"));
    return {
      ...resolved,
      zongMen: "返吟",
      keTi: `返吟·${resolved.keTi}`,
      reason: `天地盘相冲为返吟。${resolved.reason}中末传按初传上神递取，返吟盘上亦即初传之冲、中传之冲。`
    };
  }
  const chu = YI_MA[dayBranch];
  return {
    zongMen: "返吟",
    keTi: "井栏射",
    reason: `天地盘相冲为返吟，四课无克，取日支驿马${chu}为初传，支上${sike.zhiShang}为中传，干上${sike.ganShang}为末传。`,
    chu,
    zhong: sike.zhiShang,
    mo: sike.ganShang,
    sheHai: []
  };
}

function resolveBaZhuan(sike: SiKeChart, dayStem: Stem): IssueResult {
  const yang = STEM_YINYANG[dayStem] === "阳";
  const chu = yang ? shiftBranch(sike.ganShang, 2) : shiftBranch(sike.items[3].upper, -2);
  return {
    zongMen: "八专",
    keTi: yang ? "八专·阳日" : "八专·阴日",
    reason: yang
      ? `八专日无贼克，阳日从干上${sike.ganShang}顺数三位（连本位数）得${chu}为初传，中末传皆取干上${sike.ganShang}。`
      : `八专日无贼克，阴日从第四课上神${sike.items[3].upper}逆数三位（连本位数）得${chu}为初传，中末传皆取干上${sike.ganShang}。`,
    chu,
    zhong: sike.ganShang,
    mo: sike.ganShang,
    sheHai: []
  };
}

function collectYaoKe(sike: SiKeChart, dayStem: Stem): { haoShi: Candidate[]; tanShe: Candidate[] } {
  const haoShi: Candidate[] = [];
  const tanShe: Candidate[] = [];
  const seen = new Set<Branch>();
  for (const item of sike.items.slice(1)) {
    if (seen.has(item.upper)) continue;
    seen.add(item.upper);
    const dayEl = STEM_ELEMENT[dayStem];
    const upperEl = BRANCH_ELEMENT[item.upper];
    if (overcomes(upperEl, dayEl)) {
      haoShi.push({ item, upper: item.upper, earth: item.earth, kind: "蒿矢" });
    } else if (overcomes(dayEl, upperEl)) {
      tanShe.push({ item, upper: item.upper, earth: item.earth, kind: "弹射" });
    }
  }
  return { haoShi, tanShe };
}

function resolveYaoKe(pan: TianDiPan, sike: SiKeChart, dayStem: Stem): IssueResult | null {
  const { haoShi, tanShe } = collectYaoKe(sike, dayStem);
  const pool = haoShi.length ? haoShi : tanShe;
  if (!pool.length) return null;
  const kind = haoShi.length ? "蒿矢" : "弹射";
  if (pool.length === 1) {
    const chu = pool[0].upper;
    return {
      zongMen: "遥克",
      keTi: kind,
      reason:
        kind === "蒿矢"
          ? `四课无直接贼克，二三四课上神${chu}遥克日干，是为蒿矢，取${chu}发用。`
          : `四课无直接贼克，亦无神遥克日，日干遥克${chu}，是为弹射，取${chu}发用。`,
      chu,
      zhong: heavenOn(pan, chu),
      mo: heavenOn(pan, heavenOn(pan, chu)),
      sheHai: []
    };
  }
  const bi = pool.filter((item) => sameYinYangAsDay(dayStem, item.upper));
  if (bi.length === 1) {
    const chu = bi[0].upper;
    return {
      zongMen: "遥克",
      keTi: `${kind}·比用`,
      reason: `${kind}有${pool.length}神，唯${chu}与日干阴阳相比，取为初传。`,
      chu,
      zhong: heavenOn(pan, chu),
      mo: heavenOn(pan, heavenOn(pan, chu)),
      sheHai: []
    };
  }
  const mode = kind === "蒿矢" ? "克" : "贼";
  const picked = pickBySheHai(dayStem, sike, bi.length > 1 ? bi : pool, mode);
  return {
    zongMen: "遥克",
    keTi: `${kind}·${picked.keTi}`,
    reason: `${kind}多神，${picked.reason}`,
    chu: picked.chosen.upper,
    zhong: heavenOn(pan, picked.chosen.upper),
    mo: heavenOn(pan, heavenOn(pan, picked.chosen.upper)),
    sheHai: picked.details
  };
}

function resolveMaoXing(pan: TianDiPan, sike: SiKeChart, dayStem: Stem): IssueResult {
  const yang = STEM_YINYANG[dayStem] === "阳";
  if (yang) {
    const chu = heavenOn(pan, "酉");
    return {
      zongMen: "昴星",
      keTi: "昴星·仰视",
      reason: `四课全备，无贼克亦无遥克。阳日仰视，取地盘酉上神${chu}为初传，支上${sike.zhiShang}为中传，干上${sike.ganShang}为末传。`,
      chu,
      zhong: sike.zhiShang,
      mo: sike.ganShang,
      sheHai: []
    };
  }
  const chu = earthUnder(pan, "酉");
  return {
    zongMen: "昴星",
    keTi: "昴星·俯视",
    reason: `四课全备，无贼克亦无遥克。阴日俯视，取天盘酉所临地盘${chu}为初传，干上${sike.ganShang}为中传，支上${sike.zhiShang}为末传。`,
    chu,
    zhong: sike.ganShang,
    mo: sike.zhiShang,
    sheHai: []
  };
}

function resolveBieZe(pan: TianDiPan, sike: SiKeChart, dayStem: Stem, dayBranch: Branch): IssueResult {
  const yang = STEM_YINYANG[dayStem] === "阳";
  if (yang) {
    const he = STEM_HE[dayStem];
    const lodging = STEM_LODGING[he];
    const chu = heavenOn(pan, lodging);
    return {
      zongMen: "别责",
      keTi: "别责·刚日",
      reason: `四课仅三课，无贼克亦无遥克。阳日取日干五合${he}寄宫${lodging}上神${chu}为初传，中末传皆取干上${sike.ganShang}。`,
      chu,
      zhong: sike.ganShang,
      mo: sike.ganShang,
      sheHai: []
    };
  }
  const chu = SANHE_NEXT[dayBranch];
  return {
    zongMen: "别责",
    keTi: "别责·柔日",
    reason: `四课仅三课，无贼克亦无遥克。阴日取日支三合前一位${chu}为初传，中末传皆取干上${sike.ganShang}。`,
    chu,
    zhong: sike.ganShang,
    mo: sike.ganShang,
    sheHai: []
  };
}

export function issueSanChuan(
  pan: TianDiPan,
  sike: SiKeChart,
  dayStem: Stem,
  dayBranch: Branch
): Omit<SanChuanChart, "items"> {
  let issued: IssueResult;
  if (pan.fuYin) {
    issued = resolveFuYin(pan, sike, dayStem);
  } else if (pan.fanYin) {
    issued = resolveFanYin(pan, sike, dayStem, dayBranch);
  } else {
    const { zei, ke } = collectDirectKe(sike);
    if (zei.length || ke.length) {
      const group = zei.length ? zei : ke;
      issued = fillFollow(pan, resolveZeiKeGroup(dayStem, sike, group, zei.length ? "贼" : "克", ""));
    } else if ((BA_ZHUAN_DAYS as readonly string[]).includes(`${dayStem}${dayBranch}`)) {
      issued = resolveBaZhuan(sike, dayStem);
    } else {
      const yao = resolveYaoKe(pan, sike, dayStem);
      if (yao) issued = yao;
      else if (sike.uniqueCount >= 4) issued = resolveMaoXing(pan, sike, dayStem);
      else issued = resolveBieZe(pan, sike, dayStem, dayBranch);
    }
  }
  return issued;
}

function chuanRelations(
  role: ChuanItem["role"],
  branch: Branch,
  earth: Branch,
  dayStem: Stem,
  dayBranch: Branch,
  others: Branch[],
  xunKong: boolean
): string[] {
  const notes: string[] = [];
  if (xunKong) notes.push("旬空");
  if (branch === dayBranch) notes.push("临日支");
  if (earth === dayBranch) notes.push("临日支之位");
  if (STEM_LODGING[dayStem] === earth) notes.push("临日干寄宫");
  if (CHONG[branch] === dayBranch) notes.push("冲日支");
  for (const other of others) {
    if (other === branch) notes.push("与他传同支");
    else if (CHONG[branch] === other) notes.push(`冲${other}`);
    else if (XING[branch] === other) notes.push(`刑${other}`);
  }
  notes.push(`${role}所临地盘${earth}`);
  return notes;
}

export function buildSanChuan(
  pan: TianDiPan,
  sike: SiKeChart,
  tianjiang: TianJiangChart,
  dayStem: Stem,
  dayBranch: Branch,
  xunKong: [Branch, Branch],
  _dayNight?: DayNight
): SanChuanChart {
  const issued = issueSanChuan(pan, sike, dayStem, dayBranch);
  const branches: [Branch, Branch, Branch] = [issued.chu, issued.zhong, issued.mo];
  const roles: Array<ChuanItem["role"]> = ["初传", "中传", "末传"];
  const items = branches.map((branch, index) => {
    const earth = earthUnder(pan, branch);
    const kong = xunKong.includes(branch);
    const others = branches.filter((_, otherIndex) => otherIndex !== index);
    return {
      role: roles[index],
      branch,
      earth,
      element: BRANCH_ELEMENT[branch],
      yinYang: BRANCH_YINYANG[branch],
      liuQin: liuQinOf(dayStem, branch),
      tianJiang: tianjiang.heavenToGeneral[branch],
      xunKong: kong,
      relations: chuanRelations(roles[index], branch, earth, dayStem, dayBranch, others, kong)
    };
  }) as [ChuanItem, ChuanItem, ChuanItem];
  return { ...issued, items };
}

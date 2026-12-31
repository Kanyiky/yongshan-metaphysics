import { isWeakState } from "../wuxing";
import type { MeihuaRule } from "./types";

export const coreRules: MeihuaRule[] = [
  {
    id: "TY-YONG-SHENG-TI",
    domain: "tiyong",
    match: (ctx) => ctx.tiYong.relation === "用生体",
    interpret: (ctx) =>
      `用卦${ctx.tiYong.yong.name}属${ctx.tiYong.yong.element}，体卦${ctx.tiYong.ti.name}属${ctx.tiYong.ti.element}，用生体，外部条件对主体有生助。`
  },
  {
    id: "TY-TI-SHENG-YONG",
    domain: "tiyong",
    match: (ctx) => ctx.tiYong.relation === "体生用",
    interpret: (ctx) =>
      `体卦${ctx.tiYong.ti.name}${ctx.tiYong.ti.element}生用卦${ctx.tiYong.yong.name}${ctx.tiYong.yong.element}，主体气机外泄，推进此事需要付出。`
  },
  {
    id: "TY-TI-KE-YONG",
    domain: "tiyong",
    match: (ctx) => ctx.tiYong.relation === "体克用",
    interpret: (ctx) =>
      `体卦${ctx.tiYong.ti.name}${ctx.tiYong.ti.element}克用卦${ctx.tiYong.yong.name}${ctx.tiYong.yong.element}，主体对所问之事有制约之力，但仍要看体卦是否当令。`
  },
  {
    id: "TY-YONG-KE-TI",
    domain: "tiyong",
    match: (ctx) => ctx.tiYong.relation === "用克体",
    interpret: (ctx) =>
      `用卦${ctx.tiYong.yong.name}${ctx.tiYong.yong.element}克体卦${ctx.tiYong.ti.name}${ctx.tiYong.ti.element}，外部作用压过主体，事情阻力偏大。`
  },
  {
    id: "TY-BIHE",
    domain: "tiyong",
    match: (ctx) => ctx.tiYong.relation === "体用比和",
    interpret: (ctx) =>
      `体卦${ctx.tiYong.ti.name}与用卦${ctx.tiYong.yong.name}同属${ctx.tiYong.ti.element}，体用比和，双方气势接近，宜看互变是否继续同向。`
  },
  {
    id: "BEN-TIYONG-PLACE",
    domain: "ben",
    match: () => true,
    interpret: (ctx) =>
      `本卦${ctx.ben.fullName}中，${ctx.tiYong.movingLineName}动，动在${ctx.tiYong.movingIn === "upper" ? "上" : "下"}卦，故${ctx.tiYong.ti.name}为体、${ctx.tiYong.yong.name}为用。`
  },
  {
    id: "HU-SIDE",
    domain: "hu",
    match: () => true,
    interpret: (ctx) =>
      `互卦${ctx.hu.fullName}取本卦二三四爻为下互${ctx.change.huLower.name}、三四五爻为上互${ctx.change.huUpper.name}。体侧互卦为${ctx.analysis.huTiSide.name}，对原体的关系是${ctx.analysis.huRelationToTi}。`
  },
  {
    id: "BIAN-SIDE",
    domain: "bian",
    match: () => true,
    interpret: (ctx) =>
      `变卦${ctx.bian.fullName}只改变${ctx.tiYong.movingLineName}。变后体侧为${ctx.analysis.bianTiSide.name}，对原体的关系是${ctx.analysis.bianRelationToTi}；用侧为${ctx.analysis.bianYongSide.name}，对原用的关系是${ctx.analysis.bianRelationToYong}。`
  },
  {
    id: "SEASON-TI-WEAK",
    domain: "season",
    match: (ctx) => isWeakState(ctx.analysis.tiStrength.state),
    interpret: (ctx) =>
      `占问当令为${ctx.analysis.tiStrength.season}，体卦${ctx.tiYong.ti.element}处${ctx.analysis.tiStrength.state}地，体气偏弱，原有生克之力需要打折看待。`
  },
  {
    id: "SEASON-TI-STRONG",
    domain: "season",
    match: (ctx) => ctx.analysis.tiStrength.state === "旺" || ctx.analysis.tiStrength.state === "相",
    interpret: (ctx) =>
      `占问当令为${ctx.analysis.tiStrength.season}，体卦${ctx.tiYong.ti.element}处${ctx.analysis.tiStrength.state}地，体气较足，较能承担当前体用关系。`
  },
  {
    id: "SEASON-YONG-STRONG",
    domain: "season",
    match: (ctx) => ctx.analysis.yongStrength.state === "旺" || ctx.analysis.yongStrength.state === "相",
    interpret: (ctx) =>
      `用卦${ctx.tiYong.yong.element}在${ctx.analysis.yongStrength.season}处${ctx.analysis.yongStrength.state}地，外部作用本身有力。`
  },
  {
    id: "SEASON-YONG-WEAK",
    domain: "season",
    match: (ctx) => isWeakState(ctx.analysis.yongStrength.state),
    interpret: (ctx) =>
      `用卦${ctx.tiYong.yong.element}在${ctx.analysis.yongStrength.season}处${ctx.analysis.yongStrength.state}地，外部作用虽有生克之名，力量并不充足。`
  },
  {
    id: "ELEM-TI-KE-WEAK",
    domain: "element",
    match: (ctx) => ctx.tiYong.relation === "体克用" && isWeakState(ctx.analysis.tiStrength.state),
    interpret: (ctx) =>
      `虽见体克用，但体卦此时囚死，克制难以落实，不能据此直接看作顺利。`
  },
  {
    id: "ELEM-YONG-KE-WEAK",
    domain: "element",
    match: (ctx) => ctx.tiYong.relation === "用克体" && isWeakState(ctx.analysis.yongStrength.state),
    interpret: (ctx) =>
      `虽见用克体，但用卦此时囚死，克制力量减弱，阻力仍在，却不宜写成无可转圜。`
  },
  {
    id: "MOVING-LOWER",
    domain: "moving",
    match: (ctx) => ctx.tiYong.movingIn === "lower",
    interpret: (ctx) => `${ctx.tiYong.movingLineName}在下卦，事情发动点靠近主体一侧的对方或所问之事，下卦承担用卦角色。`
  },
  {
    id: "MOVING-UPPER",
    domain: "moving",
    match: (ctx) => ctx.tiYong.movingIn === "upper",
    interpret: (ctx) => `${ctx.tiYong.movingLineName}在上卦，事情发动点在上卦，上卦为用，下卦守为体。`
  },
  {
    id: "CHANGE-SHIFT",
    domain: "change",
    match: (ctx) => ctx.analysis.shifts.length > 0,
    interpret: (ctx) => ctx.analysis.shifts.map((item) => `${item.from}转入${item.to}，呈现${item.kind}`).join("；") + "。"
  }
];

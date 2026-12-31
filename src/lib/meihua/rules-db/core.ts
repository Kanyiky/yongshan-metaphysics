import { isWeakState } from "../wuxing";
import type { MeihuaRule } from "./types";

export const coreRules: MeihuaRule[] = [
  {
    id: "TY-YONG-SHENG-TI",
    domain: "tiyong",
    match: (ctx) => ctx.tiYong.relation === "用生体",
    interpret: (ctx) =>
      `原用${ctx.tiYong.originalYong.name}${ctx.tiYong.originalYong.element}对原体${ctx.tiYong.originalTi.name}${ctx.tiYong.originalTi.element}为用生体。`
  },
  {
    id: "TY-TI-SHENG-YONG",
    domain: "tiyong",
    match: (ctx) => ctx.tiYong.relation === "体生用",
    interpret: (ctx) =>
      `原体${ctx.tiYong.originalTi.name}${ctx.tiYong.originalTi.element}对原用${ctx.tiYong.originalYong.name}${ctx.tiYong.originalYong.element}为体生用。`
  },
  {
    id: "TY-TI-KE-YONG",
    domain: "tiyong",
    match: (ctx) => ctx.tiYong.relation === "体克用",
    interpret: (ctx) =>
      `原体${ctx.tiYong.originalTi.name}${ctx.tiYong.originalTi.element}对原用${ctx.tiYong.originalYong.name}${ctx.tiYong.originalYong.element}为体克用。`
  },
  {
    id: "TY-YONG-KE-TI",
    domain: "tiyong",
    match: (ctx) => ctx.tiYong.relation === "用克体",
    interpret: (ctx) =>
      `原用${ctx.tiYong.originalYong.name}${ctx.tiYong.originalYong.element}对原体${ctx.tiYong.originalTi.name}${ctx.tiYong.originalTi.element}为用克体。`
  },
  {
    id: "TY-BIHE",
    domain: "tiyong",
    match: (ctx) => ctx.tiYong.relation === "体用比和",
    interpret: (ctx) =>
      `原体${ctx.tiYong.originalTi.name}与原用${ctx.tiYong.originalYong.name}同属${ctx.tiYong.originalTi.element}，本卦体用比和。`
  },
  {
    id: "BEN-TIYONG-PLACE",
    domain: "ben",
    match: () => true,
    interpret: (ctx) =>
      `${ctx.tiYong.movingLineName}动，动在${ctx.tiYong.movingIn === "upper" ? "上" : "下"}卦，原体为${ctx.tiYong.originalTi.name}，原用为${ctx.tiYong.originalYong.name}。`
  },
  {
    id: "HU-ORIGINAL-TI",
    domain: "hu",
    match: () => true,
    interpret: (ctx) =>
      `上互${ctx.analysis.huUpperToOriginalTi.actor.name}对原体为${ctx.analysis.huUpperToOriginalTi.relation}；下互${ctx.analysis.huLowerToOriginalTi.actor.name}对原体为${ctx.analysis.huLowerToOriginalTi.relation}。`
  },
  {
    id: "BIAN-NEW-YONG",
    domain: "bian",
    match: () => true,
    interpret: (ctx) =>
      `变出用卦${ctx.analysis.bianNewYong.name}对原体为${ctx.analysis.bianNewYongToOriginalTi.relation}。`
  },
  {
    id: "SEASON-TI-WEAK",
    domain: "season",
    match: (ctx) => isWeakState(ctx.analysis.tiStrength.state),
    interpret: (ctx) =>
      `原体${ctx.tiYong.originalTi.element}在${ctx.analysis.tiStrength.season}处${ctx.analysis.tiStrength.state}。`
  },
  {
    id: "SEASON-TI-STRONG",
    domain: "season",
    match: (ctx) => ctx.analysis.tiStrength.state === "旺" || ctx.analysis.tiStrength.state === "相",
    interpret: (ctx) =>
      `原体${ctx.tiYong.originalTi.element}在${ctx.analysis.tiStrength.season}处${ctx.analysis.tiStrength.state}。`
  },
  {
    id: "SEASON-YONG-STRONG",
    domain: "season",
    match: (ctx) => ctx.analysis.yongStrength.state === "旺" || ctx.analysis.yongStrength.state === "相",
    interpret: (ctx) =>
      `原用${ctx.tiYong.originalYong.element}在${ctx.analysis.yongStrength.season}处${ctx.analysis.yongStrength.state}。`
  },
  {
    id: "SEASON-YONG-WEAK",
    domain: "season",
    match: (ctx) => isWeakState(ctx.analysis.yongStrength.state),
    interpret: (ctx) =>
      `原用${ctx.tiYong.originalYong.element}在${ctx.analysis.yongStrength.season}处${ctx.analysis.yongStrength.state}。`
  },
  {
    id: "ELEM-TI-KE-WEAK",
    domain: "element",
    match: (ctx) => ctx.tiYong.relation === "体克用" && isWeakState(ctx.analysis.tiStrength.state),
    interpret: () => `体克用但原体囚死，克制难以落实。`
  },
  {
    id: "ELEM-YONG-KE-WEAK",
    domain: "element",
    match: (ctx) => ctx.tiYong.relation === "用克体" && isWeakState(ctx.analysis.yongStrength.state),
    interpret: () => `用克体但原用囚死，压力减弱。`
  },
  {
    id: "MOVING-LOWER",
    domain: "moving",
    match: (ctx) => ctx.tiYong.movingIn === "lower",
    interpret: (ctx) => `${ctx.tiYong.movingLineName}动在下卦，变出用卦来自下卦。`
  },
  {
    id: "MOVING-UPPER",
    domain: "moving",
    match: (ctx) => ctx.tiYong.movingIn === "upper",
    interpret: (ctx) => `${ctx.tiYong.movingLineName}动在上卦，变出用卦来自上卦。`
  },
  {
    id: "CHANGE-SHIFT",
    domain: "change",
    match: (ctx) => ctx.analysis.relationShift.from !== ctx.analysis.relationShift.to,
    interpret: (ctx) => ctx.analysis.relationShift.note
  }
];

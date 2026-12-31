import { escapeHtml } from "../../data/bazi/constants";
import { buildDisplayModel } from "../../lib/bazi/analysis";
import { formatShichen } from "../../lib/bazi/core";
import type { BaziChartResult, BaziProfile } from "../../lib/bazi/types";
import { $ } from "./dom";

export function buildPrintDoc(profile: BaziProfile, result: BaziChartResult) {
  const doc = $("#bz-print-doc");
  if (!doc) return;
  const model = buildDisplayModel(profile, result);
  const hour = model.pillars.hour;
  doc.hidden = false;
  doc.innerHTML = `
    <h1>八字命理报告</h1>
    <p>${escapeHtml(model.demoNote)}</p>
    <h2>01 命盘总览</h2>
    <p>称呼：${escapeHtml(model.overview.name)}　性别：${model.overview.genderText}　日期：${escapeHtml(model.overview.dateText)}　时辰：${escapeHtml(model.overview.timeText)}　出生地：${escapeHtml(model.overview.placeText)}　日主：${model.overview.dayMaster}</p>
    <h2>02 四柱排盘</h2>
    <table>
      <tr><th>项目</th><th>年柱</th><th>月柱</th><th>日柱</th><th>时柱</th></tr>
      <tr><td>天干</td><td>${model.pillars.year.stem}</td><td>${model.pillars.month.stem}</td><td>${model.pillars.day.stem}</td><td>${hour ? hour.stem : "未提供"}</td></tr>
      <tr><td>十神</td><td>${model.pillars.year.stemTenGod}</td><td>${model.pillars.month.stemTenGod}</td><td>日主</td><td>${hour ? hour.stemTenGod : "未提供"}</td></tr>
      <tr><td>地支</td><td>${model.pillars.year.branch}</td><td>${model.pillars.month.branch}</td><td>${model.pillars.day.branch}</td><td>${hour ? hour.branch : "未提供"}</td></tr>
      <tr><td>藏干</td><td>${model.pillars.year.hiddenStems.map((item) => item.stem).join(" ")}</td><td>${model.pillars.month.hiddenStems.map((item) => item.stem).join(" ")}</td><td>${model.pillars.day.hiddenStems.map((item) => item.stem).join(" ")}</td><td>${hour ? hour.hiddenStems.map((item) => item.stem).join(" ") : "未提供"}</td></tr>
      <tr><td>纳音</td><td>${model.pillars.year.nayin}</td><td>${model.pillars.month.nayin}</td><td>${model.pillars.day.nayin}</td><td>${hour ? hour.nayin : "未提供"}</td></tr>
      <tr><td>十二长生</td><td>${model.pillars.year.twelveStage}</td><td>${model.pillars.month.twelveStage}</td><td>${model.pillars.day.twelveStage}</td><td>${hour ? hour.twelveStage : "未提供"}</td></tr>
    </table>
    <h2>03 五行结构</h2>
    <p>${model.wuxingRows.map((item) => `${item.name}表层${item.surface} / 藏干${item.hidden} / 参考${item.reference}`).join("　")}</p>
    <h2>04 十神分布</h2>
    <p>${model.tenGods.map((item) => `${item.name}${item.count}`).join("　")}</p>
    <h2>05 日主旺衰</h2>
    <p>${model.strength.conclusion}</p>
    <h2>06 格局分析</h2>
    <p>${model.pattern.name}。${model.pattern.status}</p>
    <h2>07 干支关系</h2>
    <p>${model.relations.map((item) => item.detail).join("") || "未检出。"}</p>
    <h2>08 喜用神分析</h2>
    ${model.xiyong.layers.map((item) => `<p>${item.id} ${item.title}：${item.direction}</p>`).join("")}
    <p>${model.xiyong.conclusion.note}</p>
    <h2>09 人生领域分析</h2>
    ${model.domains.map((item) => `<h3>${item.id} ${item.title}</h3><p>${item.conclusion}</p>`).join("")}
    <h2>10 大运详解</h2>
    <p>${result.dayunNote}</p>
    <h2>11 流年分析</h2>
    <p>${model.overview.currentLiunian}</p>
    <h2>12 综合命理总结</h2>
    ${model.summary.map((item) => `<p><strong>${item.title}</strong>　${item.body}</p>`).join("")}
    <h2>13 测算依据与规则说明</h2>
    <p>算法版本 ${model.rules.algorithmVersion}　规则版本 ${model.rules.ruleVersion}</p>
    <ul>${model.rules.implemented.map((item) => `<li>${item.name}：${item.status}。${item.note}</li>`).join("")}</ul>
    <p>${model.rules.disclaimer}</p>
  `;
}

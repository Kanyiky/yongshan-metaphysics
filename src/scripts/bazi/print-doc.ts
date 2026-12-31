import { escapeHtml } from "../../data/bazi/constants";
import type { BaziChartResult, BaziProfile } from "../../lib/bazi/types";
import { $ } from "./dom";

export function buildPrintDoc(profile: BaziProfile, result: BaziChartResult) {
  const doc = $("#bz-print-doc");
  if (!doc) return;
  const report = result.report;
  const hour = result.pillars.hour;
  doc.hidden = false;
  doc.innerHTML = `
    <h1>八字命理报告</h1>
    <p>${escapeHtml(profile.name || "未填写称呼")}　${escapeHtml(report.overview.genderText)}　${escapeHtml(report.overview.solarText)}　${escapeHtml(report.overview.lunarText)}</p>
    <h2>01 命盘总览</h2>
    <p>时辰：${escapeHtml(report.overview.shichenText)}　出生地：${escapeHtml(report.overview.placeText)}　生肖：${escapeHtml(report.overview.shengxiao)}</p>
    <table>
      <tr><th>项目</th><th>年柱</th><th>月柱</th><th>日柱</th><th>时柱</th></tr>
      <tr><td>天干</td><td>${result.pillars.year.stem}</td><td>${result.pillars.month.stem}</td><td>${result.pillars.day.stem}</td><td>${hour ? hour.stem : "未提供"}</td></tr>
      <tr><td>十神</td><td>${result.pillars.year.stemTenGod}</td><td>${result.pillars.month.stemTenGod}</td><td>日主</td><td>${hour ? hour.stemTenGod : "未提供"}</td></tr>
      <tr><td>地支</td><td>${result.pillars.year.branch}</td><td>${result.pillars.month.branch}</td><td>${result.pillars.day.branch}</td><td>${hour ? hour.branch : "未提供"}</td></tr>
      <tr><td>藏干</td><td>${result.pillars.year.hiddenStems.map((item) => item.stem).join(" ")}</td><td>${result.pillars.month.hiddenStems.map((item) => item.stem).join(" ")}</td><td>${result.pillars.day.hiddenStems.map((item) => item.stem).join(" ")}</td><td>${hour ? hour.hiddenStems.map((item) => item.stem).join(" ") : "未提供"}</td></tr>
    </table>
    <p>日主 ${escapeHtml(report.overview.dayMaster)}　${escapeHtml(report.overview.dayMasterYinYang)}${escapeHtml(report.overview.dayMasterElement)}　旺衰 ${escapeHtml(report.overview.strengthLevel)}</p>
    <p>${escapeHtml(report.overview.structure)}　喜用 ${escapeHtml(report.overview.xiyong)}</p>
    <h2>02 命局深度解析</h2>
    ${(report.chapters[1].blocks?.[0].items || []).map((item) => `<h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.conclusion)}</p>${item.evidence.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}`).join("")}
    <h2>03 性格与个人特征</h2>
    ${(report.chapters[2].blocks?.[0].items || []).map((item) => `<h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.conclusion)}</p>`).join("")}
    <h2>04 人生关键领域</h2>
    ${report.domains.map((block) => `<h3>${escapeHtml(block.title)}</h3>${block.items.map((item) => `<p>${escapeHtml(item.conclusion)}</p>`).join("")}`).join("")}
    <h2>05 大运与人生阶段</h2>
    <p>${escapeHtml(result.dayunNote)}</p>
    ${report.dayun.map((item) => `<p><strong>${item.ganzhi}</strong> ${item.startYear}–${item.endYear}　${escapeHtml(item.conclusion)}</p>`).join("")}
    <h2>06 当前及未来流年</h2>
    ${report.liunian.map((item) => `<p><strong>${item.year} ${item.ganzhi}</strong> ${escapeHtml(item.career)} ${escapeHtml(item.wealth)}</p>`).join("")}
    <h2>报告收束</h2>
    ${report.summary.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    <p>${escapeHtml(report.disclaimer)}</p>
  `;
}

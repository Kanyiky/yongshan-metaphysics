import { escapeHtml } from "../../data/bazi/constants";
import { BRANCH_META, STEM_META } from "../../lib/bazi/core";
import type { BaziChartResult, BaziPillar, BaziProfile, RenderedRule } from "../../lib/bazi/types";
import { $, $all, elementClass } from "./dom";

export type ResultUiState = {
  selectedLiunian: number | "";
  openGanzhi: string;
};

export function createResultUiState(): ResultUiState {
  return {
    selectedLiunian: "",
    openGanzhi: ""
  };
}

function unknownCell() {
  return `<span class="bz-muted">未提供</span>`;
}

function hiddenText(pillar: BaziPillar | null) {
  if (!pillar) return unknownCell();
  return pillar.hiddenStems.map((item) => `${item.stem}${item.tenGod}`).join(" ");
}

function pillarButton(pillar: BaziPillar | null, kind: "stem" | "branch") {
  if (!pillar) return unknownCell();
  const name = kind === "stem" ? pillar.stem : pillar.branch;
  const element = kind === "stem" ? pillar.stemElement : pillar.branchElement;
  return `<button class="bz-pillar-btn ${elementClass(element)}" type="button" data-ganzhi="${kind}:${pillar.key}:${name}">${name}</button>`;
}

function ganzhiDetail(chart: BaziChartResult, token: string) {
  const [kind, key, name] = token.split(":");
  const pillar = chart.pillars[key as keyof typeof chart.pillars];
  if (!pillar) return "";
  const meta = kind === "stem" ? STEM_META[name] : BRANCH_META[name];
  return `
    <div class="bz-inline-detail">
      <p>${name} · ${kind === "stem" ? "天干" : "地支"} · ${pillar.label}</p>
      <p>五行 ${meta?.elementName || "未知"}，阴阳 ${meta?.yinyang === "yang" ? "阳" : "阴"}。</p>
      <p>对应十神：${kind === "stem" ? pillar.stemTenGod : pillar.branchTenGod}。</p>
      <p>藏干：${kind === "branch" ? pillar.hiddenStems.map((item) => `${item.stem}（${item.role}，${item.tenGod}）`).join("、") : "天干无藏干"}。</p>
    </div>
  `;
}

function renderRule(item: RenderedRule) {
  return `
    <article class="bz-read">
      <h3>${escapeHtml(item.title)}</h3>
      <p class="bz-lead-line">${escapeHtml(item.conclusion)}</p>
      <p class="bz-kicker-sm">命盘依据</p>
      ${item.evidence.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
      ${item.analysis.length ? `<p class="bz-kicker-sm">具体分析</p>${item.analysis.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}` : ""}
      ${item.caution.length ? `<p class="bz-kicker-sm">需要关注</p>${item.caution.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}` : ""}
    </article>
  `;
}

export function renderResultView(profile: BaziProfile, chart: BaziChartResult, state: ResultUiState) {
  const root = $("#bz-result-root");
  const status = $("#bz-status");
  if (!root) return;
  if (status) status.hidden = true;
  const report = chart.report;
  if (state.selectedLiunian === "") {
    state.selectedLiunian = report.liunian[0]?.year || new Date().getFullYear();
  }
  const yearItem = report.liunian.find((item) => item.year === state.selectedLiunian) || report.liunian[0];
  const hour = chart.pillars.hour;
  const overview = report.overview;

  root.innerHTML = `
    <section class="bz-block" id="sec-overview" data-group="overview">
      <header class="bz-block-head">
        <p class="bz-index">01</p>
        <h2>命盘总览</h2>
      </header>
      <dl class="bz-overview-meta">
        <div><dt>公历</dt><dd>${escapeHtml(overview.solarText)}</dd></div>
        <div><dt>农历</dt><dd>${escapeHtml(overview.lunarText)}</dd></div>
        <div><dt>出生时辰</dt><dd>${escapeHtml(overview.shichenText)}</dd></div>
        <div><dt>出生地点</dt><dd>${escapeHtml(overview.placeText)}</dd></div>
        <div><dt>性别</dt><dd>${escapeHtml(overview.genderText)}</dd></div>
        <div><dt>生肖</dt><dd>${escapeHtml(overview.shengxiao)}</dd></div>
      </dl>
      <div class="bz-table-scroll">
        <table class="bz-chart">
          <thead>
            <tr><th>项目</th><th>年柱</th><th>月柱</th><th class="is-day">日柱</th><th>时柱</th></tr>
          </thead>
          <tbody>
            <tr><th>天干</th><td>${pillarButton(chart.pillars.year, "stem")}</td><td>${pillarButton(chart.pillars.month, "stem")}</td><td class="is-day">${pillarButton(chart.pillars.day, "stem")}</td><td>${pillarButton(hour, "stem")}</td></tr>
            <tr><th>十神</th><td>${chart.pillars.year.stemTenGod}</td><td>${chart.pillars.month.stemTenGod}</td><td class="is-day">日主</td><td>${hour ? hour.stemTenGod : unknownCell()}</td></tr>
            <tr><th>地支</th><td>${pillarButton(chart.pillars.year, "branch")}</td><td>${pillarButton(chart.pillars.month, "branch")}</td><td class="is-day">${pillarButton(chart.pillars.day, "branch")}</td><td>${pillarButton(hour, "branch")}</td></tr>
            <tr><th>藏干</th><td>${hiddenText(chart.pillars.year)}</td><td>${hiddenText(chart.pillars.month)}</td><td class="is-day">${hiddenText(chart.pillars.day)}</td><td>${hiddenText(hour)}</td></tr>
          </tbody>
        </table>
      </div>
      ${chart.hourUnknown ? `<p class="bz-help">出生时辰不详，时柱未提供。</p>` : ""}
      ${state.openGanzhi ? ganzhiDetail(chart, state.openGanzhi) : ""}
      <dl class="bz-kv">
        <div><dt>日主</dt><dd>${escapeHtml(overview.dayMaster)}</dd></div>
        <div><dt>五行</dt><dd>${escapeHtml(overview.dayMasterElement)}</dd></div>
        <div><dt>阴阳</dt><dd>${escapeHtml(overview.dayMasterYinYang)}</dd></div>
        <div><dt>旺衰</dt><dd>${escapeHtml(overview.strengthLevel)}</dd></div>
      </dl>
      <div class="bz-core-summary">
        <p><strong>命局主要结构</strong>　${escapeHtml(overview.structure)}</p>
        <p><strong>日主旺衰</strong>　${escapeHtml(overview.strengthLevel)}</p>
        <p><strong>喜用神</strong>　${escapeHtml(overview.xiyong)}</p>
        <p><strong>最突出特点</strong>　${escapeHtml(overview.highlight)}</p>
      </div>
      <div class="bz-quiet-actions">
        <button class="bz-text-btn" type="button" id="bz-edit">修改资料</button>
        <button class="bz-text-btn" type="button" id="bz-save">保存命盘</button>
        <button class="bz-text-btn" type="button" id="bz-export">导出 PDF</button>
        <button class="bz-text-btn" type="button" id="bz-again">重新排盘</button>
      </div>
    </section>

    <section class="bz-block" id="sec-analysis" data-group="analysis">
      <header class="bz-block-head">
        <p class="bz-index">02</p>
        <h2>命局深度解析</h2>
      </header>
      <h3 class="bz-subhead">2.1 日主旺衰</h3>
      ${report.chapters[1].blocks?.[0].items.filter((item) => item.domain === "strength").map(renderRule).join("") || ""}
      <h3 class="bz-subhead">2.2 命局结构</h3>
      ${report.chapters[1].blocks?.[0].items.filter((item) => item.domain === "structure").map(renderRule).join("") || ""}
      <h3 class="bz-subhead">2.3 格局判断</h3>
      ${report.chapters[1].blocks?.[0].items.filter((item) => item.domain === "pattern").map(renderRule).join("") || ""}
      <h3 class="bz-subhead">2.4 五行力量</h3>
      <div class="bz-wx-table">
        <div class="bz-wx-head"><span>五行</span><span>表层</span><span>力量</span><span>状态</span><span>流通</span></div>
        ${chart.analysis.wuxingPower.map((item) => `
          <div class="bz-wx-row is-static">
            <strong class="${elementClass(item.key)}">${item.name}</strong>
            <span>${item.surfaceCount}</span>
            <span>${item.power}</span>
            <span>${item.state}</span>
            <span>${item.flowing ? "有流通" : "偏滞"}</span>
          </div>
        `).join("")}
      </div>
      ${report.chapters[1].blocks?.[0].items.filter((item) => item.domain === "wuxing").map(renderRule).join("") || ""}
      <h3 class="bz-subhead">2.5 喜用神分析</h3>
      ${report.chapters[1].blocks?.[0].items.filter((item) => item.domain === "xiyong").map(renderRule).join("") || ""}
    </section>

    <section class="bz-block" id="sec-personality" data-group="personality">
      <header class="bz-block-head">
        <p class="bz-index">03</p>
        <h2>性格与个人特征</h2>
      </header>
      ${report.chapters[2].blocks?.[0].items.map(renderRule).join("") || `<p class="bz-help">当前命盘缺少足够依据展开性格条目。</p>`}
    </section>

    <section class="bz-block" id="sec-domains" data-group="domains">
      <header class="bz-block-head">
        <p class="bz-index">04</p>
        <h2>人生关键领域</h2>
      </header>
      ${report.domains.map((block) => `
        <h3 class="bz-subhead">${escapeHtml(block.title)}</h3>
        ${block.items.map(renderRule).join("")}
      `).join("")}
    </section>

    <section class="bz-block" id="sec-dayun" data-group="dayun">
      <header class="bz-block-head">
        <p class="bz-index">05</p>
        <h2>大运与人生阶段</h2>
      </header>
      <p>${escapeHtml(chart.dayunNote)}</p>
      <div class="bz-dayun-scroll">
        <div class="bz-dayun-track">
          ${chart.dayun.map((item) => `
            <div class="bz-dayun-btn${item.status === "current" ? " is-current" : ""}">
              <strong>${item.ganzhi}</strong>
              <span>${item.stemTenGod}</span>
              <span>${item.startYear}–${item.endYear}</span>
              <span>${item.startAgeText}</span>
            </div>
          `).join("")}
        </div>
      </div>
      ${report.dayun.map((item) => `
        <article class="bz-read">
          <h3>${item.ganzhi} · ${escapeHtml(item.stemTenGod)}</h3>
          <p class="bz-lead-line">${escapeHtml(item.conclusion)}</p>
          <p class="bz-kicker-sm">命盘依据</p>
          ${item.evidence.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
          <p class="bz-kicker-sm">具体分析</p>
          ${item.analysis.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
        </article>
      `).join("")}
    </section>

    <section class="bz-block" id="sec-liunian" data-group="liunian">
      <header class="bz-block-head">
        <p class="bz-index">06</p>
        <h2>当前及未来流年</h2>
      </header>
      <div class="bz-year-nav">
        ${report.liunian.map((item) => `<button type="button" data-liunian="${item.year}" class="${item.year === state.selectedLiunian ? "is-on" : ""}">${item.year}</button>`).join("")}
      </div>
      ${yearItem ? `
        <div class="bz-liunian-board">
          <div><span>流年干支</span><strong>${yearItem.year} ${yearItem.ganzhi}</strong></div>
          <div><span>主十神</span><strong>${escapeHtml(yearItem.stemTenGod)}</strong></div>
          <div><span>所属大运</span><strong>${escapeHtml(yearItem.dayunGanzhi)}</strong></div>
        </div>
        <article class="bz-read">
          <p class="bz-kicker-sm">与原局及大运的关键关系</p>
          ${(yearItem.relations.length ? yearItem.relations : ["该年与原局未见必须单列的冲合。"]).map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
          <p class="bz-kicker-sm">事业</p><p>${escapeHtml(yearItem.career)}</p>
          <p class="bz-kicker-sm">财富</p><p>${escapeHtml(yearItem.wealth)}</p>
          <p class="bz-kicker-sm">感情与家庭</p><p>${escapeHtml(yearItem.loveFamily)}</p>
          <p class="bz-kicker-sm">需要关注</p><p>${escapeHtml(yearItem.caution)}</p>
          ${yearItem.analysis.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
        </article>
      ` : ""}
    </section>

    <section class="bz-block" id="sec-summary">
      <header class="bz-block-head">
        <p class="bz-index">结</p>
        <h2>报告收束</h2>
      </header>
      ${report.summary.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
      <p class="bz-disclaimer">${escapeHtml(report.disclaimer)}</p>
    </section>
  `;
}

export function bindResultNav() {
  const nav = $("#bz-section-nav");
  if (!nav) return;
  nav.addEventListener("click", (event) => {
    const btn = (event.target as HTMLElement).closest("[data-nav]") as HTMLElement | null;
    if (!btn?.dataset.nav) return;
    const target = document.querySelector(`[data-group="${btn.dataset.nav}"]`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  const groups = ["overview", "analysis", "personality", "domains", "dayun", "liunian"];
  const observer = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    const group = (visible?.target as HTMLElement | undefined)?.dataset.group;
    if (!group) return;
    $all("[data-nav]", nav).forEach((btn) => btn.classList.toggle("is-on", btn.dataset.nav === group));
  }, { rootMargin: "-30% 0px -55% 0px", threshold: [0.15, 0.4] });

  const watch = () => {
    groups.forEach((group) => {
      const node = document.querySelector(`[data-group="${group}"]`);
      if (node) observer.observe(node);
    });
  };
  watch();
  return watch;
}

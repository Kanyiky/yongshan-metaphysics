import { escapeHtml } from "../../data/bazi/constants";
import { branchKnowledge, stemKnowledge } from "../../data/bazi/knowledge";
import { buildDisplayModel, type BaziDisplayModel } from "../../lib/bazi/analysis";
import { BRANCH_META, STEM_META } from "../../lib/bazi/core";
import type { BaziChartResult, BaziProfile, DayunStage } from "../../lib/bazi/types";
import { $, $all, elementClass } from "./dom";

export type ResultUiState = {
  selectedDayun: string;
  selectedLiunian: number | "";
  openGanzhi: string;
  openWuxing: string;
  openGod: string;
  openRelation: string;
  openDomain: string;
  strengthOpen: boolean;
  patternOpen: boolean;
};

export function createResultUiState(): ResultUiState {
  return {
    selectedDayun: "",
    selectedLiunian: "",
    openGanzhi: "",
    openWuxing: "",
    openGod: "",
    openRelation: "",
    openDomain: "01",
    strengthOpen: false,
    patternOpen: false
  };
}

function unknownCell() {
  return `<span class="bz-muted">未提供</span>`;
}

function pillarButton(pillar: BaziDisplayModel["pillars"]["year"] | null, kind: "stem" | "branch") {
  if (!pillar) return unknownCell();
  const name = kind === "stem" ? pillar.stem : pillar.branch;
  const element = kind === "stem" ? pillar.stemElement : pillar.branchElement;
  return `<button class="bz-pillar-btn ${elementClass(element)}" type="button" data-ganzhi="${kind}:${pillar.key}:${name}">${name}</button>`;
}

function ganzhiDetail(model: BaziDisplayModel, token: string) {
  const [kind, key, name] = token.split(":");
  const pillar = model.pillars[key as keyof typeof model.pillars];
  if (!pillar) return "";
  const meta = kind === "stem" ? STEM_META[name] : BRANCH_META[name];
  const knowledge = kind === "stem" ? stemKnowledge(name) : branchKnowledge(name);
  return `
    <div class="bz-inline-detail">
      <p>${name} · ${kind === "stem" ? "天干" : "地支"} · ${pillar.label}</p>
      <p>五行 ${meta?.elementName || "未知"}，阴阳 ${meta?.yinyang === "yang" ? "阳" : "阴"}。</p>
      <p>对应十神：${kind === "stem" ? pillar.stemTenGod : pillar.branchTenGod}。</p>
      <p>藏干：${kind === "branch" ? pillar.hiddenStems.map((item) => `${item.stem}（${item.role}，${item.tenGod}）`).join("、") : "天干无藏干"}。</p>
      <p>十二长生：${pillar.twelveStage}。</p>
      <p>${knowledge?.body || ""}</p>
    </div>
  `;
}

function currentStage(chart: BaziChartResult, state: ResultUiState): DayunStage | null {
  return chart.dayun.find((item) => item.id === state.selectedDayun) || chart.dayun.find((item) => item.status === "current") || chart.dayun[0] || null;
}

export function renderResultView(profile: BaziProfile, chart: BaziChartResult, state: ResultUiState) {
  const root = $("#bz-result-root");
  const status = $("#bz-status-note");
  if (!root) return;
  const model = buildDisplayModel(profile, chart);
  if (status) status.textContent = model.demoNote;
  if (!state.selectedDayun) {
    state.selectedDayun = chart.dayun.find((item) => item.status === "current")?.id || chart.dayun[0]?.id || "";
  }
  const stage = currentStage(chart, state);
  if (state.selectedLiunian === "" && stage) {
    const year = new Date().getFullYear();
    state.selectedLiunian = stage.liunian.find((item) => item.year === year)?.year || stage.liunian[0]?.year || "";
  }
  const liunian = stage?.liunian.find((item) => item.year === state.selectedLiunian) || stage?.liunian[0] || null;
  const hour = model.pillars.hour;

  root.innerHTML = `
    <section class="bz-block" id="sec-overview" data-group="overview">
      <header class="bz-block-head">
        <p class="bz-index">01</p>
        <h2>命盘总览</h2>
      </header>
      <div class="bz-overview">
        <div class="bz-overview-main">
          <p class="bz-help">日主</p>
          <strong class="bz-daymaster ${elementClass(chart.dayMasterElement)}">${escapeHtml(model.overview.dayMaster)}</strong>
          <p>${escapeHtml(model.overview.coreFeature)}</p>
        </div>
        <dl class="bz-overview-meta">
          <div><dt>称呼</dt><dd>${escapeHtml(model.overview.name)}</dd></div>
          <div><dt>出生日期</dt><dd>${escapeHtml(model.overview.dateText)}</dd></div>
          <div><dt>出生时辰</dt><dd>${escapeHtml(model.overview.timeText)}</dd></div>
          <div><dt>出生地</dt><dd>${escapeHtml(model.overview.placeText)}</dd></div>
          <div><dt>性别</dt><dd>${model.overview.genderText}</dd></div>
          <div><dt>当前大运</dt><dd>${escapeHtml(model.overview.currentDayun)}</dd></div>
          <div><dt>当前流年</dt><dd>${escapeHtml(model.overview.currentLiunian)}</dd></div>
        </dl>
      </div>
      <div class="bz-quiet-actions">
        <button class="bz-text-btn" type="button" id="bz-edit">修改资料</button>
        <button class="bz-text-btn" type="button" id="bz-save">保存命盘</button>
        <button class="bz-text-btn" type="button" id="bz-export">导出 PDF</button>
        <button class="bz-text-btn" type="button" id="bz-again">重新排盘</button>
      </div>
    </section>

    <section class="bz-block" id="sec-pillars" data-group="overview">
      <header class="bz-block-head">
        <p class="bz-index">02</p>
        <h2>四柱排盘</h2>
      </header>
      <div class="bz-table-scroll">
        <table class="bz-chart">
          <thead>
            <tr><th>项目</th><th>年柱</th><th>月柱</th><th class="is-day">日柱</th><th>时柱</th></tr>
          </thead>
          <tbody>
            <tr><th>天干</th><td>${pillarButton(model.pillars.year, "stem")}</td><td>${pillarButton(model.pillars.month, "stem")}</td><td class="is-day">${pillarButton(model.pillars.day, "stem")}</td><td>${pillarButton(hour, "stem")}</td></tr>
            <tr><th>十神</th><td>${model.pillars.year.stemTenGod}</td><td>${model.pillars.month.stemTenGod}</td><td class="is-day">日主</td><td>${hour ? hour.stemTenGod : unknownCell()}</td></tr>
            <tr><th>地支</th><td>${pillarButton(model.pillars.year, "branch")}</td><td>${pillarButton(model.pillars.month, "branch")}</td><td class="is-day">${pillarButton(model.pillars.day, "branch")}</td><td>${pillarButton(hour, "branch")}</td></tr>
            <tr><th>藏干</th><td>${model.pillars.year.hiddenStems.map((item) => item.stem).join(" ")}</td><td>${model.pillars.month.hiddenStems.map((item) => item.stem).join(" ")}</td><td class="is-day">${model.pillars.day.hiddenStems.map((item) => item.stem).join(" ")}</td><td>${hour ? hour.hiddenStems.map((item) => item.stem).join(" ") : unknownCell()}</td></tr>
            <tr><th>藏干十神</th><td>${model.pillars.year.hiddenStems.map((item) => item.tenGod).join(" ")}</td><td>${model.pillars.month.hiddenStems.map((item) => item.tenGod).join(" ")}</td><td class="is-day">${model.pillars.day.hiddenStems.map((item) => item.tenGod).join(" ")}</td><td>${hour ? hour.hiddenStems.map((item) => item.tenGod).join(" ") : unknownCell()}</td></tr>
            <tr><th>纳音</th><td>${model.pillars.year.nayin}</td><td>${model.pillars.month.nayin}</td><td class="is-day">${model.pillars.day.nayin}</td><td>${hour ? hour.nayin : unknownCell()}</td></tr>
            <tr><th>十二长生</th><td>${model.pillars.year.twelveStage}</td><td>${model.pillars.month.twelveStage}</td><td class="is-day">${model.pillars.day.twelveStage}</td><td>${hour ? hour.twelveStage : unknownCell()}</td></tr>
          </tbody>
        </table>
      </div>
      ${model.hourUnknown ? `<p class="bz-help">因出生时辰不详，时柱标明未提供，不补造时柱。</p>` : ""}
      ${state.openGanzhi ? ganzhiDetail(model, state.openGanzhi) : ""}
    </section>

    <section class="bz-block" id="sec-wuxing" data-group="analysis">
      <header class="bz-block-head">
        <p class="bz-index">03</p>
        <h2>五行结构</h2>
      </header>
      <p class="bz-help">表层数量、藏干分布与综合力量参考值分开列出。参考值按规则计算，不是旺衰定论。</p>
      <div class="bz-wx-table">
        <div class="bz-wx-head"><span>五行</span><span>表层</span><span>藏干</span><span>参考值</span><span>旺衰状态</span></div>
        ${model.wuxingRows.map((item) => `
          <button class="bz-wx-row" type="button" data-wuxing="${item.key}">
            <strong class="${elementClass(item.key)}">${item.name}</strong>
            <span>${item.surface}</span>
            <span>${item.hidden}</span>
            <span class="en-num">${item.reference}</span>
            <span>${item.seasonal}</span>
          </button>
          ${state.openWuxing === item.key ? `
            <div class="bz-inline-detail">
              <p>天干：${item.stems.join("、") || "无"}</p>
              <p>地支：${item.branches.join("、") || "无"}</p>
              <p>藏干：${item.hiddenSources.join("、") || "无"}</p>
              <p>生克：${item.generate}；${item.restrain}；${item.generatedBy}；${item.restrainedBy}</p>
              <p>${item.influence}</p>
              <p>${item.evidence}</p>
            </div>
          ` : ""}
        `).join("")}
      </div>
    </section>

    <section class="bz-block" id="sec-gods" data-group="analysis">
      <header class="bz-block-head">
        <p class="bz-index">04</p>
        <h2>十神分布</h2>
      </header>
      <div class="bz-god-list">
        ${model.tenGods.map((item) => `
          <button class="bz-god-row" type="button" data-god="${item.name}">
            <strong>${item.name}</strong>
            <span>${item.count}</span>
            <em>${item.positions.join("、") || (model.hourUnknown ? "可见柱未见；时柱未提供" : "未见")}</em>
          </button>
          ${state.openGod === item.name ? `<div class="bz-inline-detail">${item.detail.map((line) => `<p>${line}</p>`).join("")}</div>` : ""}
        `).join("")}
      </div>
    </section>

    <section class="bz-split" id="sec-strength" data-group="analysis">
      <div class="bz-block">
        <header class="bz-block-head">
          <p class="bz-index">05</p>
          <h2>日主旺衰</h2>
        </header>
        <p>${model.strength.conclusion}</p>
        <dl class="bz-kv">${model.strength.items.map((item) => `<div><dt>${item.label}</dt><dd>${item.value}</dd></div>`).join("")}</dl>
        <button class="bz-text-btn" type="button" data-toggle="strength">${state.strengthOpen ? "收起判断依据" : "展开判断依据"}</button>
        ${state.strengthOpen ? `<div class="bz-inline-detail">${model.strength.evidence.map((item) => `<p>${item}</p>`).join("")}</div>` : ""}
      </div>
      <div class="bz-block" id="sec-pattern">
        <header class="bz-block-head">
          <p class="bz-index">06</p>
          <h2>格局分析</h2>
        </header>
        <p class="bz-pattern-name">${model.pattern.name}</p>
        <p>${model.pattern.status}</p>
        <p class="bz-help">${model.pattern.monthRelation}</p>
        <button class="bz-text-btn" type="button" data-toggle="pattern">${state.patternOpen ? "收起格局依据" : "展开格局依据"}</button>
        ${state.patternOpen ? `<div class="bz-inline-detail">${[...model.pattern.evidence, ...model.pattern.factors, model.pattern.special].map((item) => `<p>${item}</p>`).join("")}</div>` : ""}
      </div>
    </section>

    <section class="bz-block" id="sec-relations" data-group="analysis">
      <header class="bz-block-head">
        <p class="bz-index">07</p>
        <h2>干支关系</h2>
      </header>
      <div class="bz-rel-list">
        ${model.relations.length ? model.relations.map((item, index) => `
          <button class="bz-rel-row" type="button" data-relation="${index}">
            <strong>${item.scope} · ${item.type}</strong>
            <span>${item.pillars.join("、")} · ${item.members.join("、")}</span>
          </button>
          ${state.openRelation === String(index) ? `
            <div class="bz-inline-detail">
              <p>成立条件：${item.condition}</p>
              <p>影响：${item.influence}</p>
              <p>${item.detail}</p>
            </div>
          ` : ""}
        `).join("") : `<p class="bz-help">当前命盘未检出需要列出的干支关系。</p>`}
      </div>
    </section>

    <section class="bz-block" id="sec-xiyong" data-group="xiyong">
      <header class="bz-block-head">
        <p class="bz-index">08</p>
        <h2>喜用神分析</h2>
      </header>
      ${model.xiyong.layers.map((layer) => `
        <article class="bz-layer">
          <h3>${layer.id} ${layer.title}</h3>
          <p>${layer.method}</p>
          <p class="bz-help">命局依据</p>
          ${layer.basis.map((item) => `<p>${item}</p>`).join("")}
          <p class="bz-help">判断过程</p>
          ${layer.process.map((item) => `<p>${item}</p>`).join("")}
          <p>五行方向：${layer.direction}</p>
          <p class="bz-help">${layer.dispute}</p>
        </article>
      `).join("")}
      <dl class="bz-kv bz-xiyong-final">
        <div><dt>用神</dt><dd>${model.xiyong.conclusion.yong}</dd></div>
        <div><dt>喜神</dt><dd>${model.xiyong.conclusion.xi}</dd></div>
        <div><dt>忌神</dt><dd>${model.xiyong.conclusion.ji}</dd></div>
        <div><dt>仇神</dt><dd>${model.xiyong.conclusion.chou}</dd></div>
        <div><dt>闲神</dt><dd>${model.xiyong.conclusion.xian}</dd></div>
      </dl>
      <p class="bz-help">${model.xiyong.conclusion.note}</p>
    </section>

    <section class="bz-block" id="sec-domains" data-group="domains">
      <header class="bz-block-head">
        <p class="bz-index">09</p>
        <h2>人生领域分析</h2>
      </header>
      <div class="bz-domain-nav">
        ${model.domains.map((item) => `<button type="button" data-domain="${item.id}" class="${state.openDomain === item.id ? "is-on" : ""}">${item.id} ${item.title}</button>`).join("")}
      </div>
      ${model.domains.filter((item) => item.id === state.openDomain).map((item) => `
        <article class="bz-domain">
          <h3>${item.title}</h3>
          <h4>分析结论</h4><p>${item.conclusion}</p>
          <h4>命盘依据</h4>${item.evidence.map((line) => `<p>${line}</p>`).join("")}
          <h4>详细解释</h4>${item.explanation.map((line) => `<p>${line}</p>`).join("")}
          <h4>需要注意的方面</h4>${item.caution.map((line) => `<p>${line}</p>`).join("")}
          <h4>综合建议</h4>${item.advice.map((line) => `<p>${line}</p>`).join("")}
        </article>
      `).join("")}
    </section>

    <section class="bz-block" id="sec-dayun" data-group="luck">
      <header class="bz-block-head">
        <p class="bz-index">10</p>
        <h2>大运详解</h2>
      </header>
      <p class="bz-help">${chart.dayunNote}</p>
      <div class="bz-dayun-toolbar">
        <button class="bz-text-btn" type="button" data-dayun-shift="-1">上一运</button>
        <button class="bz-text-btn" type="button" data-dayun-shift="1">下一运</button>
      </div>
      <div class="bz-dayun-scroll">
        <div class="bz-dayun-track">
          ${chart.dayun.map((item) => `
            <button class="bz-dayun-btn${item.id === state.selectedDayun ? " is-on" : ""}${item.status === "current" ? " is-current" : ""}" type="button" data-dayun="${item.id}">
              <strong>${item.ganzhi}</strong>
              <span>${item.stemTenGod}</span>
              <span>${item.startYear}–${item.endYear}</span>
              <span>${item.status === "current" ? "当前阶段" : item.status === "past" ? "已过" : "未至"}</span>
            </button>
          `).join("")}
        </div>
      </div>
      ${stage ? `
        <div class="bz-inline-detail">
          <p>${stage.ganzhi} · ${stage.startAge} 岁起 · ${stage.startYear}–${stage.endYear}</p>
          <p>天干十神：${stage.stemTenGod}</p>
          <p>地支藏干：${stage.branchRelation}</p>
          <p>${stage.natalRelation}</p>
          <p>当前阶段分析仅说明阅读方法，演示大运不构成岁运判断。</p>
        </div>
      ` : ""}
    </section>

    <section class="bz-block" id="sec-liunian" data-group="luck">
      <header class="bz-block-head">
        <p class="bz-index">11</p>
        <h2>流年分析</h2>
      </header>
      <div class="bz-year-nav">
        ${(stage?.liunian || []).map((item) => `<button type="button" data-liunian="${item.year}" class="${item.year === state.selectedLiunian ? "is-on" : ""}">${item.year}</button>`).join("")}
      </div>
      ${liunian && stage ? `
        <div class="bz-liunian-board">
          <div><span>本命局</span><strong>${chart.pillars.year.stem}${chart.pillars.year.branch} ${chart.pillars.month.stem}${chart.pillars.month.branch} ${chart.pillars.day.stem}${chart.pillars.day.branch} ${chart.pillars.hour ? `${chart.pillars.hour.stem}${chart.pillars.hour.branch}` : "时柱未提供"}</strong></div>
          <div><span>当前大运</span><strong>${stage.ganzhi} · ${stage.stemTenGod}</strong></div>
          <div><span>流年</span><strong>${liunian.year} ${liunian.ganzhi} · ${liunian.stemTenGod}</strong></div>
        </div>
        <div class="bz-inline-detail">
          <p>${liunian.branchRelation}</p>
          <p>${liunian.natalRelation}</p>
          <p>${liunian.dayunRelation}</p>
          <p>喜忌变化待用神规则确认。当前流年为演示数据。</p>
        </div>
      ` : ""}
    </section>

    <section class="bz-block" id="sec-summary" data-group="summary">
      <header class="bz-block-head">
        <p class="bz-index">12</p>
        <h2>综合命理总结</h2>
      </header>
      <div class="bz-summary-read">
        ${model.summary.map((item) => `<article><h3>${item.title}</h3><p>${item.body}</p></article>`).join("")}
      </div>
    </section>

    <section class="bz-block" id="sec-rules" data-group="summary">
      <header class="bz-block-head">
        <p class="bz-index">13</p>
        <h2>测算依据与规则说明</h2>
      </header>
      <p class="bz-help">算法版本 ${model.rules.algorithmVersion} · 规则版本 ${model.rules.ruleVersion}</p>
      <div class="bz-status-table">
        ${model.rules.implemented.map((item) => `<div><strong>${item.name}</strong><span>${item.status}</span><em>${item.note}</em></div>`).join("")}
      </div>
      <ol class="bz-rule-list">${model.rules.pending.map((rule) => `<li><strong>${rule.name}</strong>：待确认。${rule.note}</li>`).join("")}</ol>
      <p class="bz-help">${model.rules.historyNote}</p>
      <p class="bz-disclaimer">${model.rules.disclaimer}</p>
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

  const groups = ["overview", "analysis", "xiyong", "domains", "luck", "summary"];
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

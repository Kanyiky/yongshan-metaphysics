import { BAZI_DRAFT_KEY, BAZI_STORAGE_KEY, YEAR_END, YEAR_START, escapeHtml, formatSavedAt } from "../data/bazi/constants";
import { branchKnowledge, stemKnowledge, tenGodKnowledge, wuxingKnowledge } from "../data/bazi/knowledge";
import {
  BRANCH_META,
  SHICHEN_LIST,
  STEM_META,
  daysInSolarMonth,
  formatShichen,
  shichenById
} from "../lib/bazi/core";
import { baziEngine, createEmptyProfile } from "../lib/bazi/engine";
import { LUNAR_DAYS, LUNAR_MONTHS, formatLunarDate, formatSolarDate, lunarYearLeapMonth } from "../lib/bazi/lunar";
import { PENDING_RULES } from "../lib/bazi/rules";
import type { BaziChartResult, BaziPillar, BaziProfile, SavedBaziRecord, WuXing } from "../lib/bazi/types";

type ViewName = "home" | "result";
type HomeScroll = "top" | "form" | "records";

function $(selector: string, root: ParentNode = document) {
  return root.querySelector(selector) as HTMLElement | null;
}

function $all(selector: string, root: ParentNode = document) {
  return Array.from(root.querySelectorAll(selector)) as HTMLElement[];
}

function cloneProfile(profile: BaziProfile): BaziProfile {
  return JSON.parse(JSON.stringify(profile));
}

function readRecords(): SavedBaziRecord[] {
  try {
    const raw = localStorage.getItem(BAZI_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item?.result?.pillars && item?.profile) : [];
  } catch {
    return [];
  }
}

function writeRecords(records: SavedBaziRecord[]) {
  localStorage.setItem(BAZI_STORAGE_KEY, JSON.stringify(records));
}

function genderLabel(gender: BaziProfile["gender"]) {
  if (gender === "male") return "男";
  if (gender === "female") return "女";
  return "未选择";
}

function formatProfileDate(profile: BaziProfile) {
  if (profile.year === "" || profile.month === "" || profile.day === "") return "未填写";
  if (profile.calendar === "lunar") {
    return formatLunarDate(Number(profile.year), Number(profile.month), Number(profile.day), profile.leapMonth);
  }
  return formatSolarDate(Number(profile.year), Number(profile.month), Number(profile.day));
}

function elementClass(element: string) {
  return `bz-${element}`;
}

const SHICHEN_GROUPS = [
  { title: "夜", ids: ["hai", "zi", "chou"] },
  { title: "晨", ids: ["yin", "mao", "chen"] },
  { title: "昼", ids: ["si", "wu", "wei"] },
  { title: "暮", ids: ["shen", "you", "xu"] }
];

function normalizeProfile(raw: Partial<BaziProfile> | BaziProfile): BaziProfile {
  const empty = createEmptyProfile();
  return {
    ...empty,
    ...raw,
    name: raw.name || "",
    gender: raw.gender === "male" || raw.gender === "female" ? raw.gender : "",
    calendar: raw.calendar === "lunar" ? "lunar" : "solar",
    leapMonth: Boolean(raw.leapMonth),
    shichen: raw.shichen || "",
    hourUnknown: Boolean(raw.hourUnknown)
  };
}

function pillarSummary(result: BaziChartResult) {
  const hour = result.pillars.hour ? `${result.pillars.hour.stem}${result.pillars.hour.branch}` : "未知";
  return `${result.pillars.year.stem}${result.pillars.year.branch} ${result.pillars.month.stem}${result.pillars.month.branch} ${result.pillars.day.stem}${result.pillars.day.branch} ${hour}`;
}

export function initBaziApp() {
  const page = $("#bz-page");
  if (!page) return;

  let view: ViewName = "home";
  let profile = createEmptyProfile();
  let result: BaziChartResult | null = null;
  let pendingAction: null | (() => void) = null;
  let selectedDayun = "";
  let hiddenOpen = false;
  let pendingCalendar: BaziProfile["calendar"] | null = null;

  const views = {
    home: $("#bz-view-home"),
    result: $("#bz-view-result")
  };

  const toastEl = $("#bz-toast");
  const modal = $("#bz-modal");
  const modalText = $("#bz-modal-text");

  function showToast(message: string) {
    if (!toastEl) return;
    toastEl.hidden = false;
    toastEl.textContent = message;
    window.setTimeout(() => {
      toastEl.hidden = true;
    }, 2200);
  }

  function setHash(next: ViewName, replace = false, homeHash = "#home") {
    const hash = next === "home" ? homeHash : `#${next}`;
    if (replace) history.replaceState({ view: next }, "", hash);
    else history.pushState({ view: next }, "", hash);
  }

  function scrollToHomeTarget(target: HomeScroll, focusForm = false) {
    if (target === "top") {
      window.scrollTo(0, 0);
      return;
    }
    const selector = target === "records" ? "#records" : "#form";
    const node = $(selector);
    node?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (focusForm && target === "form") {
      window.setTimeout(() => {
        ($("#bz-name") as HTMLInputElement | null)?.focus({ preventScroll: true });
      }, 320);
    }
  }

  function renderView(next: ViewName, homeScroll: HomeScroll = "top") {
    view = next;
    page.dataset.view = next;
    (Object.keys(views) as ViewName[]).forEach((key) => {
      const node = views[key];
      if (node) node.hidden = key !== next;
    });
    if (next === "home") {
      fillForm();
      renderRecords();
      scrollToHomeTarget(homeScroll, homeScroll === "form");
    } else {
      window.scrollTo(0, 0);
      if (next === "result") renderResult();
    }
  }

  function go(next: ViewName, replace = false, homeScroll: HomeScroll = "top") {
    const homeHash = homeScroll === "form" ? "#form" : homeScroll === "records" ? "#records" : "#home";
    setHash(next, replace, homeHash);
    renderView(next, homeScroll);
  }

  function homeScrollFromHash(hash: string): HomeScroll {
    if (hash === "form") return "form";
    if (hash === "records") return "records";
    return "top";
  }

  function openModal(message: string, action: () => void) {
    pendingAction = action;
    if (modalText) modalText.textContent = message;
    if (modal) modal.hidden = false;
  }

  function closeModal(runPending: boolean) {
    if (modal) modal.hidden = true;
    const action = pendingAction;
    pendingAction = null;
    pendingCalendar = null;
    if (runPending && action) action();
  }

  function fillYearOptions() {
    const yearSelect = $("#bz-year") as HTMLSelectElement | null;
    if (!yearSelect || yearSelect.options.length > 1) return;
    for (let year = YEAR_END; year >= YEAR_START; year -= 1) {
      const option = document.createElement("option");
      option.value = String(year);
      option.textContent = `${year}年`;
      yearSelect.append(option);
    }
  }

  function fillMonthDayOptions() {
    const monthSelect = $("#bz-month") as HTMLSelectElement | null;
    const daySelect = $("#bz-day") as HTMLSelectElement | null;
    const yearLabel = $("#bz-year-label");
    const monthLabel = $("#bz-month-label");
    const dayLabel = $("#bz-day-label");
    if (!monthSelect || !daySelect) return;

    monthSelect.innerHTML = `<option value="">请选择</option>`;
    daySelect.innerHTML = `<option value="">请选择</option>`;

    if (profile.calendar === "lunar") {
      if (yearLabel) yearLabel.textContent = "农历年";
      if (monthLabel) monthLabel.textContent = "农历月";
      if (dayLabel) dayLabel.textContent = "农历日";
      LUNAR_MONTHS.forEach((label, index) => {
        const option = document.createElement("option");
        option.value = String(index + 1);
        option.textContent = label;
        monthSelect.append(option);
      });
      LUNAR_DAYS.forEach((label, index) => {
        const option = document.createElement("option");
        option.value = String(index + 1);
        option.textContent = label;
        daySelect.append(option);
      });
    } else {
      if (yearLabel) yearLabel.textContent = "年";
      if (monthLabel) monthLabel.textContent = "月";
      if (dayLabel) dayLabel.textContent = "日";
      for (let month = 1; month <= 12; month += 1) {
        const option = document.createElement("option");
        option.value = String(month);
        option.textContent = `${month}月`;
        monthSelect.append(option);
      }
      const maxDay = daysInSolarMonth(Number(profile.year) || YEAR_END, Number(profile.month) || 1);
      for (let day = 1; day <= maxDay; day += 1) {
        const option = document.createElement("option");
        option.value = String(day);
        option.textContent = `${day}日`;
        daySelect.append(option);
      }
    }

    monthSelect.value = profile.month === "" ? "" : String(profile.month);
    const maxDay = profile.calendar === "lunar" ? 30 : daysInSolarMonth(Number(profile.year) || YEAR_END, Number(profile.month) || 1);
    if (profile.day !== "" && Number(profile.day) > maxDay) profile.day = "";
    daySelect.value = profile.day === "" ? "" : String(profile.day);
  }

  function renderShichen() {
    const ring = $("#bz-shichen-ring");
    const grid = $("#bz-shichen-grid");
    const dial = $("#bz-shichen-dial");
    if (ring && !ring.childElementCount) {
      ring.innerHTML = SHICHEN_LIST.map((item, index) => {
        const angle = (index / 12) * Math.PI * 2 - Math.PI / 2;
        const x = 50 + Math.cos(angle) * 40;
        const y = 50 + Math.sin(angle) * 40;
        return `
          <button class="bz-dial-node" type="button" data-shichen="${item.id}" style="left:${x}%;top:${y}%">
            <strong>${item.name}</strong>
            <span>${item.range}</span>
          </button>
        `;
      }).join("");
    }
    if (grid && !grid.childElementCount) {
      grid.innerHTML = SHICHEN_GROUPS.map((group) => `
        <section class="bz-shichen-group">
          <h3>${group.title}</h3>
          <div class="bz-shichen-row">
            ${group.ids.map((id) => {
              const item = shichenById(id);
              if (!item) return "";
              return `
                <button class="bz-shichen" type="button" data-shichen="${item.id}">
                  <strong>${item.name}</strong>
                  <span>${item.range}</span>
                </button>
              `;
            }).join("")}
          </div>
        </section>
      `).join("");
    }
    $all("[data-shichen]").forEach((btn) => {
      btn.classList.toggle("is-on", btn.dataset.shichen === profile.shichen);
      (btn as HTMLButtonElement).disabled = profile.hourUnknown;
    });
    if (dial) dial.classList.toggle("is-disabled", profile.hourUnknown);
    const selected = shichenById(profile.shichen);
    const dialName = $("#bz-dial-name");
    const dialRange = $("#bz-dial-range");
    if (dialName) dialName.textContent = profile.hourUnknown ? "时辰不详" : selected?.name || "未选";
    if (dialRange) dialRange.textContent = profile.hourUnknown ? "时柱留空" : selected?.range || "请选择时辰";
  }

  function renderPreview() {
    const title = $("#bz-preview-title");
    const body = $("#bz-preview-body");
    if (!body) return;
    const preview = baziEngine.previewSummary(profile);
    if (title) title.textContent = preview.ready ? "资料已齐 · 四柱待排" : "四柱待定";
    const dateReady = profile.year !== "" && profile.month !== "" && profile.day !== "";
    const dateText = dateReady ? formatProfileDate(profile) : "未填写";
    const timeText = profile.hourUnknown
      ? "时辰不详，时柱留空"
      : formatShichen(profile.shichen, profile.hourUnknown);
    body.innerHTML = `
      <div><dt>称呼</dt><dd>${escapeHtml(profile.name || "未填写")}</dd></div>
      <div><dt>性别</dt><dd>${genderLabel(profile.gender)}</dd></div>
      <div><dt>历法与日期</dt><dd>${profile.calendar === "lunar" ? "农历" : "公历"} · ${dateText}</dd></div>
      <div><dt>出生时辰</dt><dd>${timeText}</dd></div>
      <p class="bz-preview-note">${escapeHtml(preview.lines[preview.lines.length - 1] || "")}</p>
    `;
  }

  function fillForm() {
    fillYearOptions();
    const nameInput = $("#bz-name") as HTMLInputElement | null;
    if (nameInput) nameInput.value = profile.name;
    $all("[data-gender]").forEach((btn) => btn.classList.toggle("is-on", btn.dataset.gender === profile.gender));
    $all("[data-calendar]").forEach((btn) => btn.classList.toggle("is-on", btn.dataset.calendar === profile.calendar));
    const yearSelect = $("#bz-year") as HTMLSelectElement | null;
    if (yearSelect) yearSelect.value = profile.year === "" ? "" : String(profile.year);
    fillMonthDayOptions();
    const leapWrap = $("#bz-leap-wrap");
    const leapInput = $("#bz-leap") as HTMLInputElement | null;
    if (leapWrap) leapWrap.hidden = profile.calendar !== "lunar";
    if (leapInput) {
      const leapMonth = profile.year === "" ? 0 : lunarYearLeapMonth(Number(profile.year));
      leapInput.checked = profile.leapMonth;
      leapInput.disabled = profile.calendar === "lunar" && profile.month !== "" && leapMonth !== Number(profile.month);
    }
    const hourUnknown = $("#bz-hour-unknown") as HTMLInputElement | null;
    if (hourUnknown) hourUnknown.checked = profile.hourUnknown;
    renderShichen();
    const hourStatus = $("#bz-hour-status");
    if (hourStatus) hourStatus.hidden = !profile.hourUnknown;
    const calendarNote = $("#bz-calendar-note");
    if (calendarNote) {
      calendarNote.textContent = profile.calendar === "lunar"
        ? "当前为农历。切换回公历前，如已填写日期，将先展示转换结果并请你确认。"
        : "当前为公历。切换历法时，如已填写日期，将先展示转换结果并请你确认。";
    }
    renderPreview();
    persistDraft();
  }

  function persistDraft() {
    sessionStorage.setItem(BAZI_DRAFT_KEY, JSON.stringify({ profile, result, view }));
  }

  function collectForm() {
    const nameInput = $("#bz-name") as HTMLInputElement | null;
    const yearSelect = $("#bz-year") as HTMLSelectElement | null;
    const monthSelect = $("#bz-month") as HTMLSelectElement | null;
    const daySelect = $("#bz-day") as HTMLSelectElement | null;
    const leapInput = $("#bz-leap") as HTMLInputElement | null;
    const hourUnknown = $("#bz-hour-unknown") as HTMLInputElement | null;
    profile.name = nameInput?.value.trim() || "";
    profile.year = yearSelect?.value ? Number(yearSelect.value) : "";
    profile.month = monthSelect?.value ? Number(monthSelect.value) : "";
    profile.day = daySelect?.value ? Number(daySelect.value) : "";
    profile.leapMonth = Boolean(leapInput?.checked);
    profile.hourUnknown = Boolean(hourUnknown?.checked);
    if (profile.hourUnknown) profile.shichen = "";
  }

  function setError(id: string, message: string) {
    const node = $(id);
    if (node) node.textContent = message;
  }

  function validateForm() {
    collectForm();
    setError("#bz-error-gender", "");
    setError("#bz-error-date", "");
    setError("#bz-error-time", "");
    const issues = baziEngine.validate(profile);
    issues.forEach((issue) => {
      if (issue.field === "gender") setError("#bz-error-gender", issue.message);
      if (issue.field === "date") setError("#bz-error-date", issue.message);
      if (issue.field === "time") setError("#bz-error-time", issue.message);
    });
    return issues.length === 0;
  }

  function renderRecords() {
    const list = $("#bz-record-list");
    const empty = $("#bz-record-empty");
    if (!list || !empty) return;
    const records = readRecords();
    list.innerHTML = "";
    empty.hidden = records.length > 0;
    records.forEach((record) => {
      const item = document.createElement("article");
      item.className = "bz-record";
      item.innerHTML = `
        <div>
          <strong>${escapeHtml(record.profile.name || "未填写称呼")}</strong>
          <span>${genderLabel(record.profile.gender)} · ${formatProfileDate(record.profile)} · ${formatShichen(record.profile.shichen, record.profile.hourUnknown)}</span>
          <em>最近排盘 ${formatSavedAt(record.savedAt)} · ${pillarSummary(record.result)}</em>
        </div>
        <button class="bz-text-link" type="button" data-open-record="${record.id}">打开</button>
        <button class="bz-text-link" type="button" data-del-record="${record.id}">删除</button>
      `;
      list.append(item);
    });
  }

  function unknownHourCell() {
    return `<span class="bz-muted">未知</span>`;
  }

  function pillarCell(pillar: BaziPillar | null, field: "stem" | "branch" | "tenGod" | "hidden" | "nayin") {
    if (!pillar) return unknownHourCell();
    if (field === "stem") {
      return `<button class="bz-pillar-btn ${elementClass(pillar.stemElement)}" type="button" data-ganzhi="stem:${pillar.key}:${pillar.stem}">${pillar.stem}</button>`;
    }
    if (field === "branch") {
      return `<button class="bz-pillar-btn ${elementClass(pillar.branchElement)}" type="button" data-ganzhi="branch:${pillar.key}:${pillar.branch}">${pillar.branch}</button>`;
    }
    if (field === "tenGod") return `${pillar.stemTenGod}<br />${pillar.branchTenGod}`;
    if (field === "hidden") {
      return hiddenOpen ? pillar.hiddenStems.map((item) => `${item.stem}${item.tenGod}`).join(" ") : "—";
    }
    return pillar.nayin;
  }

  function renderResult() {
    if (!result) return;
    const chart = result;
    const ruleList = $("#bz-rule-list");
    if (ruleList && !ruleList.childElementCount) {
      ruleList.innerHTML = PENDING_RULES.map((rule) => `<li><strong>${rule.name}</strong>：${rule.question} ${rule.note}</li>`).join("");
    }

    const summary = $("#bz-summary");
    if (summary) {
      summary.innerHTML = `
        <div><dt>称呼</dt><dd>${escapeHtml(profile.name || "未填写")}</dd></div>
        <div><dt>性别</dt><dd>${genderLabel(profile.gender)}</dd></div>
        <div><dt>出生日期</dt><dd>${formatProfileDate(profile)}</dd></div>
        <div><dt>出生历法</dt><dd>${profile.calendar === "lunar" ? "农历" : "公历"}</dd></div>
        <div><dt>出生时辰</dt><dd>${formatShichen(profile.shichen, profile.hourUnknown)}</dd></div>
      `;
    }

    const hiddenToggle = $("#bz-hidden-toggle");
    if (hiddenToggle) hiddenToggle.textContent = hiddenOpen ? "收起藏干" : "展开藏干";
    const hourLimit = $("#bz-hour-limit");
    if (hourLimit) hourLimit.hidden = !chart.hourUnknown;

    const table = $("#bz-chart-body");
    if (table) {
      const hour = chart.pillars.hour;
      table.innerHTML = `
        <tr><th>十神</th><td>${pillarCell(chart.pillars.year, "tenGod")}</td><td>${pillarCell(chart.pillars.month, "tenGod")}</td><td class="is-day">${pillarCell(chart.pillars.day, "tenGod")}</td><td>${pillarCell(hour, "tenGod")}</td></tr>
        <tr><th>天干</th><td>${pillarCell(chart.pillars.year, "stem")}</td><td>${pillarCell(chart.pillars.month, "stem")}</td><td class="is-day">${pillarCell(chart.pillars.day, "stem")}</td><td>${pillarCell(hour, "stem")}</td></tr>
        <tr><th>地支</th><td>${pillarCell(chart.pillars.year, "branch")}</td><td>${pillarCell(chart.pillars.month, "branch")}</td><td class="is-day">${pillarCell(chart.pillars.day, "branch")}</td><td>${pillarCell(hour, "branch")}</td></tr>
        <tr><th>藏干</th><td>${pillarCell(chart.pillars.year, "hidden")}</td><td>${pillarCell(chart.pillars.month, "hidden")}</td><td class="is-day">${pillarCell(chart.pillars.day, "hidden")}</td><td>${pillarCell(hour, "hidden")}</td></tr>
        <tr><th>纳音</th><td>${pillarCell(chart.pillars.year, "nayin")}</td><td>${pillarCell(chart.pillars.month, "nayin")}</td><td class="is-day">${pillarCell(chart.pillars.day, "nayin")}</td><td>${pillarCell(hour, "nayin")}</td></tr>
      `;
    }

    const wx = $("#bz-wuxing");
    if (wx) {
      const max = Math.max(...chart.wuxing.map((item) => item.count), 1);
      wx.innerHTML = chart.wuxing.map((item) => `
        <button class="bz-wx-row" type="button" data-wuxing="${item.key}">
          <strong class="${elementClass(item.key)}">${item.name}</strong>
          <span class="bz-wx-bar"><i style="width:${(item.count / max) * 100}%;background:${item.color}"></i></span>
          <em>${item.count}</em>
        </button>
      `).join("");
    }

    const godTable = $("#bz-tengod-table");
    if (godTable) {
      godTable.innerHTML = `
        <thead><tr><th>十神</th><th>数量</th><th>位置</th><th>与日主关系</th></tr></thead>
        <tbody>
          ${chart.tenGods.map((item) => `
            <tr>
              <td><button class="bz-text-btn" type="button" data-god="${item.name}">${item.name}</button></td>
              <td>${item.count}</td>
              <td>${item.positions.join("、") || (chart.hourUnknown ? "可见柱中未见；时柱未知" : "未见")}</td>
              <td>${item.relationToDayMaster}</td>
            </tr>
          `).join("")}
        </tbody>
      `;
    }

    if (!selectedDayun) selectedDayun = chart.dayun.find((item) => item.status === "current")?.id || chart.dayun[0]?.id || "";
    const dayunNote = $("#bz-dayun-note");
    if (dayunNote) dayunNote.textContent = chart.dayunNote;
    const dayun = $("#bz-dayun-track");
    if (dayun) {
      dayun.innerHTML = chart.dayun.map((stage) => `
        <button class="bz-dayun-btn${stage.id === selectedDayun ? " is-on" : ""}" type="button" data-dayun="${stage.id}">
          <strong>${stage.ganzhi}</strong>
          <span>${stage.stemTenGod}</span>
          <span>起运 ${stage.startAge} 岁</span>
          <span>${stage.startYear}–${stage.endYear}</span>
          <span>${stage.status === "current" ? "当前阶段" : stage.status === "past" ? "已过" : "未至"}</span>
        </button>
      `).join("");
    }
    renderDayunDetail(chart);
    renderReport(chart);
    persistDraft();
  }

  function renderDayunDetail(chart: BaziChartResult) {
    const stage = chart.dayun.find((item) => item.id === selectedDayun) || chart.dayun[0];
    const detail = $("#bz-dayun-detail");
    const table = $("#bz-liunian-table");
    if (!stage || !detail || !table) return;
    detail.innerHTML = `
      <p class="bz-help">当前查看：${stage.ganzhi}，${stage.startAge} 岁起，${stage.startYear}–${stage.endYear}。天干十神 ${stage.stemTenGod}。${stage.natalRelation}</p>
    `;
    table.innerHTML = `
      <thead><tr><th>年份</th><th>流年干支</th><th>天干十神</th><th>地支关系</th><th>与原局及大运</th></tr></thead>
      <tbody>
        ${stage.liunian.map((item) => `
          <tr>
            <td><button class="bz-text-btn" type="button" data-liunian="${item.year}">${item.year}</button></td>
            <td>${item.ganzhi}</td>
            <td>${item.stemTenGod}</td>
            <td>${item.branchRelation}</td>
            <td>${item.natalRelation}${item.dayunRelation}</td>
          </tr>
        `).join("")}
      </tbody>
    `;
  }

  function renderReport(chart: BaziChartResult) {
    const nav = $("#bz-report-nav");
    const box = $("#bz-report");
    if (!nav || !box) return;
    nav.innerHTML = chart.report.chapters.map((chapter) => `<button type="button" data-scroll="#bz-report-${chapter.id}">${chapter.id} ${chapter.title}</button>`).join("");
    box.innerHTML = chart.report.chapters.map((chapter) => `
      <section class="bz-report-chapter" id="bz-report-${chapter.id}">
        <h3>${chapter.id} ${chapter.title}</h3>
        <h4>本章结论</h4>
        <p>${chapter.conclusion}</p>
        <h4>命盘依据</h4>
        <ul>${chapter.evidence.map((item) => `<li>${item}</li>`).join("")}</ul>
        <details>
          <summary>相关传统理论</summary>
          ${chapter.theory.map((item) => `<p>${item}</p>`).join("")}
        </details>
        <h4>具体分析</h4>
        ${chapter.analysis.map((item) => `<p>${item}</p>`).join("")}
        <h4>与其他命盘信息的关联</h4>
        ${chapter.relations.map((item) => `<p>${item}</p>`).join("")}
      </section>
    `).join("") + `<p class="bz-disclaimer">${chart.report.disclaimer}</p>`;
  }

  function openDrawer(title: string, html: string) {
    const drawer = $("#bz-drawer");
    const heading = $("#bz-drawer-title");
    const body = $("#bz-drawer-body");
    if (!drawer || !heading || !body) return;
    heading.textContent = title;
    body.innerHTML = html;
    drawer.hidden = false;
  }

  function showGanzhi(kind: "stem" | "branch", pillarKey: string, name: string) {
    if (!result) return;
    const pillar = result.pillars[pillarKey as keyof typeof result.pillars];
    if (!pillar) return;
    const meta = kind === "stem" ? STEM_META[name] : BRANCH_META[name];
    const knowledge = kind === "stem" ? stemKnowledge(name) : branchKnowledge(name);
    const related = result.relations.filter((item) => item.members.includes(name)).map((item) => item.detail);
    openDrawer(`${name} · ${kind === "stem" ? "天干" : "地支"}`, `
      <p>名称：${name}</p>
      <p>五行：${meta?.elementName || "未知"}</p>
      <p>阴阳：${meta?.yinyang === "yang" ? "阳" : "阴"}</p>
      <p>对应十神：${kind === "stem" ? pillar.stemTenGod : pillar.branchTenGod}</p>
      <p>藏干：${kind === "branch" ? pillar.hiddenStems.map((item) => `${item.stem}（${item.role}，${item.tenGod}）`).join("、") : "天干无藏干"}</p>
      <p>当前命盘位置：${pillar.label}</p>
      <p>相关干支关系：${related.join("") || "本字在当前演示命盘中未检出合冲刑害破。"}</p>
      <p>传统理论解释：${knowledge?.body || ""}</p>
      <p class="bz-help">来源：${knowledge?.source || "传统命理通例"}。${knowledge?.schoolNote || ""}</p>
    `);
  }

  function buildPrintDoc() {
    if (!result) return;
    const doc = $("#bz-print-doc");
    if (!doc) return;
    const chart = result;
    const hour = chart.pillars.hour;
    doc.hidden = false;
    doc.innerHTML = `
      <h1>八字命理报告</h1>
      <p>${chart.note}</p>
      <h2>出生资料</h2>
      <p>称呼：${escapeHtml(profile.name || "未填写")}　性别：${genderLabel(profile.gender)}　日期：${formatProfileDate(profile)}　历法：${profile.calendar === "lunar" ? "农历" : "公历"}　时辰：${formatShichen(profile.shichen, profile.hourUnknown)}</p>
      <h2>四柱命盘</h2>
      <table>
        <tr><th>项目</th><th>年柱</th><th>月柱</th><th>日柱</th><th>时柱</th></tr>
        <tr><td>天干</td><td>${chart.pillars.year.stem}</td><td>${chart.pillars.month.stem}</td><td>${chart.pillars.day.stem}</td><td>${hour ? hour.stem : "未知"}</td></tr>
        <tr><td>地支</td><td>${chart.pillars.year.branch}</td><td>${chart.pillars.month.branch}</td><td>${chart.pillars.day.branch}</td><td>${hour ? hour.branch : "未知"}</td></tr>
        <tr><td>纳音</td><td>${chart.pillars.year.nayin}</td><td>${chart.pillars.month.nayin}</td><td>${chart.pillars.day.nayin}</td><td>${hour ? hour.nayin : "未知"}</td></tr>
      </table>
      <h2>五行分析</h2>
      <p>${chart.wuxing.map((item) => `${item.name}${item.count}`).join("　")}。${chart.wuxingStrengthNote}</p>
      <h2>十神分析</h2>
      <p>${chart.tenGods.map((item) => `${item.name}${item.count}`).join("　")}</p>
      <h2>大运流年</h2>
      <p>${chart.dayunNote}</p>
      <p>${chart.dayun.map((item) => `${item.ganzhi} ${item.startYear}-${item.endYear}`).join("；")}</p>
      <h2>命局分析报告</h2>
      ${chart.report.chapters.map((chapter) => `<h3>${chapter.id} ${chapter.title}</h3><p>${chapter.conclusion}</p><p>${chapter.analysis.join("")}</p>`).join("")}
      <h2>排盘规则说明</h2>
      <ol>${PENDING_RULES.map((rule) => `<li>${rule.name}：待确认。${rule.note}</li>`).join("")}</ol>
      <p>${chart.report.disclaimer}</p>
    `;
  }

  function applyCalendarSwitch(next: BaziProfile["calendar"]) {
    const conversion = baziEngine.convertCalendar(profile);
    profile.calendar = next;
    if (conversion) {
      if (next === "lunar" && conversion.lunar) {
        profile.year = conversion.lunar.year;
        profile.month = conversion.lunar.month;
        profile.day = conversion.lunar.day;
        profile.leapMonth = conversion.lunar.leapMonth;
      }
      if (next === "solar" && conversion.solar) {
        profile.year = conversion.solar.year;
        profile.month = conversion.solar.month;
        profile.day = conversion.solar.day;
        profile.leapMonth = false;
      }
    }
    fillForm();
  }

  function bind() {
    $("#bz-start")?.addEventListener("click", () => {
      setHash("home", false, "#form");
      scrollToHomeTarget("form", true);
    });

    $("#bz-goto-records")?.addEventListener("click", (event) => {
      event.preventDefault();
      setHash("home", false, "#records");
      scrollToHomeTarget("records");
    });

    $("#bz-name")?.addEventListener("input", () => {
      collectForm();
      renderPreview();
      persistDraft();
    });

    $all("[data-gender]").forEach((btn) => {
      btn.addEventListener("click", () => {
        profile.gender = (btn.dataset.gender as BaziProfile["gender"]) || "";
        fillForm();
      });
    });

    $all("[data-calendar]").forEach((btn) => {
      btn.addEventListener("click", () => {
        collectForm();
        const next = (btn.dataset.calendar as BaziProfile["calendar"]) || "solar";
        if (next === profile.calendar) return;
        const filled = profile.year !== "" && profile.month !== "" && profile.day !== "";
        if (!filled) {
          profile.calendar = next;
          profile.leapMonth = false;
          fillForm();
          return;
        }
        const conversion = baziEngine.convertCalendar(profile);
        if (!conversion) {
          showToast("当前日期无法完成历法转换，请先修正日期。");
          return;
        }
        pendingCalendar = next;
        const targetCalendar = next;
        openModal(`当前为${conversion.from}。转换后为${conversion.to}。确认后才会改写已填写的日期。`, () => {
          applyCalendarSwitch(targetCalendar);
        });
      });
    });

    $("#bz-year")?.addEventListener("change", () => {
      collectForm();
      fillMonthDayOptions();
      fillForm();
    });
    $("#bz-month")?.addEventListener("change", () => {
      collectForm();
      fillMonthDayOptions();
      fillForm();
    });
    $("#bz-day")?.addEventListener("change", () => {
      collectForm();
      fillForm();
    });
    $("#bz-leap")?.addEventListener("change", () => {
      collectForm();
      fillForm();
    });

    $("#bz-shichen-board")?.addEventListener("click", (event) => {
      const btn = (event.target as HTMLElement).closest("[data-shichen]") as HTMLElement | null;
      if (!btn || profile.hourUnknown) return;
      profile.shichen = btn.dataset.shichen || "";
      fillForm();
    });

    $("#bz-hour-unknown")?.addEventListener("change", () => {
      collectForm();
      if (profile.hourUnknown) profile.shichen = "";
      fillForm();
    });

    $("#bz-submit")?.addEventListener("click", () => {
      if (!validateForm()) return;
      const conversion = baziEngine.convertCalendar(profile);
      if (conversion) {
        profile.convertedSolar = conversion.solar;
        profile.convertedLunar = conversion.lunar;
      }
      result = baziEngine.assembleDemoChart(profile);
      selectedDayun = "";
      hiddenOpen = false;
      persistDraft();
      go("result");
    });

    $("#bz-reset")?.addEventListener("click", () => {
      openModal("重置后已填写的出生资料将清空。是否确认？", () => {
        profile = createEmptyProfile();
        fillForm();
        showToast("资料已重置。");
      });
    });

    $("#bz-edit")?.addEventListener("click", () => {
      go("home", false, "form");
    });

    $("#bz-save")?.addEventListener("click", () => {
      if (!result) return;
      const records = readRecords();
      records.unshift({
        id: `bz-${Date.now()}`,
        savedAt: new Date().toISOString(),
        algorithmVersion: result.algorithmVersion,
        ruleVersion: result.ruleVersion,
        profile: cloneProfile(profile),
        result
      });
      writeRecords(records);
      showToast("命盘已保存，可在「我的排盘记录」中重新打开。");
    });

    $("#bz-export")?.addEventListener("click", () => {
      buildPrintDoc();
      window.print();
    });

    $("#bz-again")?.addEventListener("click", () => {
      go("home", false, "form");
    });

    $("#bz-result-home")?.addEventListener("click", () => go("home"));
    $("#bz-toggle-rules")?.addEventListener("click", () => {
      const list = $("#bz-rule-list");
      if (list) list.hidden = !list.hidden;
    });
    $("#bz-hidden-toggle")?.addEventListener("click", () => {
      hiddenOpen = !hiddenOpen;
      renderResult();
    });
    $("#bz-drawer-close")?.addEventListener("click", () => {
      const drawer = $("#bz-drawer");
      if (drawer) drawer.hidden = true;
    });
    $("#bz-drawer")?.addEventListener("click", (event) => {
      if (event.target === $("#bz-drawer")) {
        const drawer = $("#bz-drawer");
        if (drawer) drawer.hidden = true;
      }
    });

    page.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      const openId = target.closest("[data-open-record]") as HTMLElement | null;
      if (openId) {
        const record = readRecords().find((item) => item.id === openId.dataset.openRecord);
        if (!record) return;
        profile = normalizeProfile(record.profile);
        result = record.result;
        selectedDayun = "";
        go("result");
        return;
      }
      const delId = target.closest("[data-del-record]") as HTMLElement | null;
      if (delId) {
        openModal("删除后该条排盘记录将无法恢复。是否确认删除？", () => {
          writeRecords(readRecords().filter((item) => item.id !== delId.dataset.delRecord));
          renderRecords();
          showToast("已删除该条排盘记录。");
        });
        return;
      }
      const ganzhiBtn = target.closest("[data-ganzhi]") as HTMLElement | null;
      if (ganzhiBtn?.dataset.ganzhi) {
        const [kind, pillarKey, name] = ganzhiBtn.dataset.ganzhi.split(":");
        showGanzhi(kind as "stem" | "branch", pillarKey, name);
        return;
      }
      const wxBtn = target.closest("[data-wuxing]") as HTMLElement | null;
      if (wxBtn?.dataset.wuxing && result) {
        const item = result.wuxing.find((entry) => entry.key === wxBtn.dataset.wuxing);
        const knowledge = wuxingKnowledge(wxBtn.dataset.wuxing as WuXing);
        const panel = $("#bz-wx-detail");
        if (panel && item) {
          panel.hidden = false;
          panel.innerHTML = `<strong>${item.name}</strong>　数量 ${item.count}<br />来源：${item.sources.join("、") || "无"}<br />生克：${item.generate}；${item.restrain}；${item.generatedBy}；${item.restrainedBy}<br />旺衰说明：${result.wuxingStrengthNote}<br />判断依据：只统计可见天干与地支，不含未知时柱。<br />传统理论：${knowledge.strength?.body || ""}`;
        }
        return;
      }
      const godBtn = target.closest("[data-god]") as HTMLElement | null;
      if (godBtn?.dataset.god && result) {
        const item = result.tenGods.find((entry) => entry.name === godBtn.dataset.god);
        const knowledge = tenGodKnowledge(godBtn.dataset.god);
        const panel = $("#bz-god-detail");
        if (panel && item) {
          panel.hidden = false;
          panel.innerHTML = `<strong>${item.name}</strong><br />位置：${item.positions.join("、") || "未见"}<br />${item.relationToDayMaster}<br />${item.combinations.join("")}<br />${knowledge?.body || ""}<br />来源：${knowledge?.source || ""}`;
        }
        return;
      }
      const dayunBtn = target.closest("[data-dayun]") as HTMLElement | null;
      if (dayunBtn?.dataset.dayun && result) {
        selectedDayun = dayunBtn.dataset.dayun;
        renderResult();
        return;
      }
      const scrollBtn = target.closest("[data-scroll]") as HTMLElement | null;
      if (scrollBtn?.dataset.scroll) {
        document.querySelector(scrollBtn.dataset.scroll)?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      const liunianBtn = target.closest("[data-liunian]") as HTMLElement | null;
      if (liunianBtn?.dataset.liunian && result) {
        const stage = result.dayun.find((item) => item.id === selectedDayun);
        const item = stage?.liunian.find((entry) => String(entry.year) === liunianBtn.dataset.liunian);
        const panel = $("#bz-liunian-detail");
        if (panel && item) {
          panel.hidden = false;
          panel.innerHTML = `<strong>${item.year}年 ${item.ganzhi}</strong><br />天干十神：${item.stemTenGod}<br />${item.branchRelation}<br />${item.natalRelation}<br />${item.dayunRelation}<br />当前为演示流年，不构成岁运判断。`;
        }
      }
    });

    $("#bz-modal-cancel")?.addEventListener("click", () => closeModal(false));
    $("#bz-modal-ok")?.addEventListener("click", () => closeModal(true));

    window.addEventListener("popstate", () => {
      const hash = location.hash.replace("#", "");
      const next: ViewName = hash === "result" ? "result" : "home";
      renderView(next, next === "home" ? homeScrollFromHash(hash) : "top");
    });
  }

  function restoreDraft() {
    try {
      const raw = sessionStorage.getItem(BAZI_DRAFT_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.profile) profile = normalizeProfile(parsed.profile);
      if (parsed.result?.pillars) result = parsed.result;
    } catch {
      /* ignore broken draft */
    }
  }

  restoreDraft();
  bind();
  const hash = location.hash.replace("#", "");
  if ((hash === "result" || hash.startsWith("bz-report-") || hash === "overview" || hash === "wuxing-gods" || hash === "luck" || hash === "report") && result) {
    renderView("result");
  } else if (hash === "form" || hash === "records") {
    go("home", true, homeScrollFromHash(hash));
  } else {
    go("home", true);
  }
}

import { LUNAR_DAYS, LUNAR_MONTHS, lunarYearLeapMonth } from "../lib/bazi/lunar";
import { formatBirthplace } from "../lib/bazi/location";
import { calculateZiwei, createEmptyZiweiInput } from "../lib/ziwei/calculator";
import { buildZiweiReport } from "../lib/ziwei/report";
import {
  clearZiweiRecords,
  deleteZiweiRecord,
  readZiweiRecords,
  saveZiweiRecord
} from "../lib/ziwei/storage";
import type {
  ZiweiCalendar,
  ZiweiChart,
  ZiweiGender,
  ZiweiHourUnknownResult,
  ZiweiInput,
  ZiweiLocation,
  ZiweiPalace,
  ZiweiReport,
  ZiweiShichen
} from "../lib/ziwei/types";
import { loadCityDataset, parseHitToken, searchCities } from "./bazi/location-picker";
import { setFieldError } from "./divination-form";
import { notifySiteView } from "./site-nav";

const YEAR_START = 1901;
const YEAR_END = 2099;
const BOARD_ORDER = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11];

let currentInput: ZiweiInput = createEmptyZiweiInput();
let currentChart: ZiweiChart | null = null;
let currentReport: ZiweiReport | null = null;
let currentSection = "01";
let currentLocation: ZiweiLocation | null = null;
let selectedBranch = 0;

function $(id: string) {
  return document.getElementById(id);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function calendar(): ZiweiCalendar {
  return document.querySelector<HTMLButtonElement>("[data-calendar].is-on")?.dataset.calendar === "lunar" ? "lunar" : "solar";
}

function gender(): ZiweiGender | "" {
  const value = document.querySelector<HTMLButtonElement>("[data-gender].is-on")?.dataset.gender;
  return value === "male" || value === "female" ? value : "";
}

function fillSelect(select: HTMLSelectElement, options: Array<{ value: string; label: string }>, placeholder: string) {
  const current = select.value;
  select.innerHTML = "";
  const empty = document.createElement("option");
  empty.value = "";
  empty.textContent = placeholder;
  select.appendChild(empty);
  options.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.value;
    option.textContent = item.label;
    select.appendChild(option);
  });
  if ([...select.options].some((option) => option.value === current)) select.value = current;
}

function daysInSolarMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function refreshDateControls() {
  const yearSelect = $("zw-year") as HTMLSelectElement;
  const monthSelect = $("zw-month") as HTMLSelectElement;
  const daySelect = $("zw-day") as HTMLSelectElement;
  const leapWrap = $("zw-leap-wrap");
  const leap = $("zw-leap") as HTMLInputElement;
  const years = [];
  for (let year = YEAR_END; year >= YEAR_START; year -= 1) {
    years.push({ value: String(year), label: `${year}年` });
  }
  fillSelect(yearSelect, years, "请选择年");

  const isLunar = calendar() === "lunar";
  const months = isLunar
    ? LUNAR_MONTHS.map((label, index) => ({ value: String(index + 1), label }))
    : Array.from({ length: 12 }, (_, index) => ({ value: String(index + 1), label: `${index + 1}月` }));
  fillSelect(monthSelect, months, "请选择月");

  const year = Number(yearSelect.value);
  const month = Number(monthSelect.value);
  let dayCount = 31;
  if (year && month) {
    dayCount = isLunar ? 30 : daysInSolarMonth(year, month);
  }
  const days = isLunar
    ? LUNAR_DAYS.slice(0, dayCount).map((label, index) => ({ value: String(index + 1), label }))
    : Array.from({ length: dayCount }, (_, index) => ({ value: String(index + 1), label: `${index + 1}日` }));
  fillSelect(daySelect, days, "请选择日");

  const leapMonth = isLunar && year ? lunarYearLeapMonth(year) : 0;
  const showLeap = Boolean(isLunar && month && leapMonth === month);
  if (leapWrap) leapWrap.hidden = !showLeap;
  if (!showLeap) leap.checked = false;
}

function renderLocation() {
  const status = $("zw-place-status");
  const input = $("zw-place-search") as HTMLInputElement | null;
  const clearBtn = $("zw-place-clear") as HTMLButtonElement | null;
  const selected = formatBirthplace(currentLocation);
  const hasCity = selected !== "未填写";
  if (input && hasCity && document.activeElement !== input) {
    input.value = selected;
  }
  if (clearBtn) clearBtn.hidden = !hasCity;
  if (status) {
    status.hidden = !hasCity;
    status.textContent = hasCity ? `已选出生地：${selected}` : "";
  }
}

function renderSearchHits(query: string) {
  const box = $("zw-place-suggest");
  if (!box) return;
  if (!query.trim()) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  const hits = searchCities(query);
  box.hidden = false;
  box.innerHTML = hits.length
    ? hits.map((item) => `<button type="button" data-place-hit="${escapeHtml(item.countryId)}|${escapeHtml(item.regionId)}|${item.cityIndex}">${escapeHtml(item.label)}</button>`).join("")
    : `<p class="df-help">没有匹配的城市，请换一个市名再试。</p>`;
}

function hideSearchHits() {
  const box = $("zw-place-suggest");
  if (!box) return;
  box.hidden = true;
}

function collectInput(): ZiweiInput {
  return {
    name: (($("zw-name") as HTMLInputElement).value || "").trim(),
    gender: gender(),
    calendar: calendar(),
    year: ($("zw-year") as HTMLSelectElement).value ? Number(($("zw-year") as HTMLSelectElement).value) : "",
    month: ($("zw-month") as HTMLSelectElement).value ? Number(($("zw-month") as HTMLSelectElement).value) : "",
    day: ($("zw-day") as HTMLSelectElement).value ? Number(($("zw-day") as HTMLSelectElement).value) : "",
    leapMonth: ($("zw-leap") as HTMLInputElement).checked,
    shichen: (($("zw-shichen") as HTMLSelectElement).value || "") as ZiweiShichen | "",
    hourUnknown: ($("zw-hour-unknown") as HTMLInputElement).checked,
    location: currentLocation
  };
}

function clearErrors() {
  ["zw-error-gender", "zw-error-date", "zw-error-time", "zw-error"].forEach((id) => {
    const node = $(id);
    if (node) node.textContent = "";
  });
}

function hideAllViews() {
  ["zw-view-home", "zw-view-result", "zw-view-unknown"].forEach((id) => {
    const node = $(id);
    if (node) node.hidden = true;
  });
}

function showHome() {
  $("zw-page")?.setAttribute("data-view", "home");
  hideAllViews();
  const home = $("zw-view-home");
  if (home) home.hidden = false;
  notifySiteView("home");
}

function showResult() {
  $("zw-page")?.setAttribute("data-view", "result");
  hideAllViews();
  const result = $("zw-view-result");
  if (result) result.hidden = false;
  notifySiteView("result", { fromHistory: sessionStorage.getItem("ysame-view-origin") === "history" });
}

function showUnknown() {
  $("zw-page")?.setAttribute("data-view", "unknown");
  hideAllViews();
  const unknown = $("zw-view-unknown");
  if (unknown) unknown.hidden = false;
  notifySiteView("unknown");
}

function starText(palace: ZiweiPalace) {
  const majors = palace.majorStars.map((item) => (item.sihua ? `${item.name}化${item.sihua}` : item.name));
  if (majors.length) return majors.join(" ");
  if (palace.borrowed) return `空宫借${palace.borrowedFrom}`;
  return "无主星";
}

function renderHero(chart: ZiweiChart, report: ZiweiReport) {
  const hero = $("zw-hero");
  const core = $("zw-core");
  if (hero) {
    hero.innerHTML = `
      <p class="zw-hero-title">${escapeHtml(report.headline)}</p>
      <p class="zw-hero-note">${escapeHtml(report.headlineNote)}</p>
      <p class="zw-hero-note">${escapeHtml(chart.solarText)} · ${escapeHtml(chart.lunarText)} · ${escapeHtml(chart.shichenText)}</p>
    `;
  }
  if (core) {
    core.innerHTML = [
      ["命宫", `${chart.mingPalace.ganzhi} · ${chart.mingPalace.name}`],
      ["身宫", `${chart.shenPalace.ganzhi} · ${chart.shenPalace.name}`],
      ["五行局", `${chart.juName} · ${chart.mingNayinName}`],
      ["命主 / 身主", `${chart.mingZhu} / ${chart.shenZhu}`]
    ].map(([label, value]) => `<div class="zw-core-item"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join("");
  }
}

function renderSection(report: ZiweiReport) {
  const chapter = $("zw-chapter");
  const section = report.sections.find((item) => item.id === currentSection) || report.sections[0];
  if (!chapter || !section) return;
  const facts = (section.facts || [])
    .map((item) => `<p class="zw-fact"><span>${escapeHtml(item.label)}</span><strong>${escapeHtml(item.value)}</strong></p>`)
    .join("");
  chapter.innerHTML = `
    <h2>${escapeHtml(section.id)} ${escapeHtml(section.title)}</h2>
    ${section.paragraphs.map((text) => `<p>${escapeHtml(text)}</p>`).join("")}
    <div class="zw-facts">${facts}</div>
  `;
}

function palaceDetail(chart: ZiweiChart, palace: ZiweiPalace) {
  const sanfang = [palace.sanfang.self, palace.sanfang.opposite, palace.sanfang.triadA, palace.sanfang.triadB]
    .map((index) => chart.palacesByBranch[index]);
  const stars = [...palace.majorStars, ...palace.luckyStars, ...palace.shaStars, ...palace.otherStars]
    .map((item) => (item.sihua ? `${item.name}化${item.sihua}` : item.name))
    .join("、") || "无星曜";
  return `
    <p><strong>${escapeHtml(palace.name)} ${escapeHtml(palace.ganzhi)}</strong>${palace.isMing ? " · 命宫" : ""}${palace.isShen ? " · 身宫" : ""}</p>
    <p>主星：${escapeHtml(palace.majorStars.map((item) => item.name).join("、") || (palace.borrowed ? `空宫，借对宫${palace.borrowedFrom}${palace.borrowedStars.join("、")}` : "无"))}</p>
    <p>本宫星曜与四化：${escapeHtml(stars)}</p>
    <p>三方四正：${escapeHtml(sanfang.map((item) => `${item.name}${item.branch}`).join("、"))}</p>
  `;
}

function renderBoard(chart: ZiweiChart) {
  const board = $("zw-board");
  const detail = $("zw-board-detail");
  if (!board) return;
  const selected = chart.palacesByBranch[selectedBranch] || chart.mingPalace;
  const marks = new Set([selected.sanfang.self, selected.sanfang.opposite, selected.sanfang.triadA, selected.sanfang.triadB]);
  const cells = BOARD_ORDER.map((branchIndex) => {
    const palace = chart.palacesByBranch[branchIndex];
    const classes = [
      "zw-cell",
      `zw-pos-${branchIndex}`,
      palace.isMing ? "is-ming" : "",
      palace.branchIndex === selected.branchIndex ? "is-selected" : "",
      marks.has(palace.branchIndex) ? "is-sanfang" : ""
    ].filter(Boolean).join(" ");
    return `
      <button class="${classes}" type="button" data-branch="${palace.branchIndex}">
        <p class="zw-cell-name">${escapeHtml(palace.name)}${palace.isShen ? " · 身" : ""}</p>
        <p class="zw-cell-ganzhi">${escapeHtml(palace.ganzhi)}</p>
        <p class="zw-cell-stars">${escapeHtml(starText(palace))}</p>
      </button>
    `;
  });
  cells.splice(4, 0, `
    <div class="zw-center">
      <p>${escapeHtml(chart.genderLabel)}命 · ${escapeHtml(chart.yearGanzhi)}</p>
      <p>命宫 ${escapeHtml(chart.mingPalace.ganzhi)} · 身宫 ${escapeHtml(chart.shenPalace.ganzhi)}</p>
      <p>${escapeHtml(chart.juName)} · 命主${escapeHtml(chart.mingZhu)} · 身主${escapeHtml(chart.shenZhu)}</p>
      <p>紫微在${escapeHtml(chart.palacesByBranch[chart.ziweiIndex].branch)} · 天府在${escapeHtml(chart.palacesByBranch[chart.tianfuIndex].branch)}</p>
    </div>
  `);
  board.innerHTML = cells.join("");
  if (detail) detail.innerHTML = palaceDetail(chart, selected);
}

function renderUnknown(result: ZiweiHourUnknownResult) {
  const box = $("zw-unknown-box");
  if (!box) return;
  box.innerHTML = `
    <p>${escapeHtml(result.hourUnknownNotice)}</p>
    <p>${escapeHtml(result.solarText)} · ${escapeHtml(result.lunarText)} · ${escapeHtml(result.genderLabel)}命 · 生年${escapeHtml(result.yearGanzhi)}</p>
    <p>${escapeHtml(result.leapMonthNote)}</p>
    <p>系统没有填入默认时辰，因此不生成命宫、身宫、十二宫与星曜位置。</p>
    <button class="df-primary" type="button" id="zw-unknown-edit">返回补填时辰</button>
  `;
  $("zw-unknown-edit")?.addEventListener("click", () => {
    applyInput(currentInput);
    showHome();
  });
}

function renderRecords() {
  const records = readZiweiRecords();
  const empty = $("zw-record-empty");
  const list = $("zw-record-list");
  const clear = $("zw-clear-records");
  if (!list) return;
  list.innerHTML = "";
  if (empty) empty.hidden = records.length > 0;
  if (clear) clear.hidden = records.length === 0;
  records.forEach((record) => {
    const row = document.createElement("div");
    row.className = "zw-record";
    row.innerHTML = `
      <button class="zw-record-main" type="button" data-open="${escapeHtml(record.id)}">
        <strong>${escapeHtml(record.chart.mingPalace.ganzhi)}命 · ${escapeHtml(record.chart.juName)}</strong>
        <div>${escapeHtml(record.chart.solarText)} · ${escapeHtml(record.chart.genderLabel)}</div>
      </button>
      <div class="zw-record-actions">
        <button class="df-quiet" type="button" data-delete="${escapeHtml(record.id)}">删除</button>
      </div>
    `;
    list.appendChild(row);
  });
}

function openChart(chart: ZiweiChart, report: ZiweiReport, input: ZiweiInput) {
  currentChart = chart;
  currentReport = report;
  currentInput = input;
  currentLocation = input.location || null;
  currentSection = "01";
  selectedBranch = chart.mingIndex;
  document.querySelectorAll<HTMLButtonElement>("#zw-section-nav button").forEach((button) => {
    const on = button.dataset.section === "01";
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-selected", on ? "true" : "false");
  });
  renderHero(chart, report);
  renderSection(report);
  renderBoard(chart);
  const fold = $("zw-board-fold") as HTMLDetailsElement | null;
  if (fold) fold.open = false;
  const status = $("zw-save-status");
  if (status) status.textContent = "";
  showResult();
}

function applyInput(input: ZiweiInput) {
  (($("zw-name") as HTMLInputElement).value = input.name || "");
  document.querySelectorAll<HTMLButtonElement>("[data-gender]").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.gender === input.gender);
  });
  document.querySelectorAll<HTMLButtonElement>("[data-calendar]").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.calendar === input.calendar);
  });
  refreshDateControls();
  if (input.year !== "") ($("zw-year") as HTMLSelectElement).value = String(input.year);
  refreshDateControls();
  if (input.month !== "") ($("zw-month") as HTMLSelectElement).value = String(input.month);
  refreshDateControls();
  if (input.day !== "") ($("zw-day") as HTMLSelectElement).value = String(input.day);
  ($("zw-leap") as HTMLInputElement).checked = Boolean(input.leapMonth);
  ($("zw-hour-unknown") as HTMLInputElement).checked = Boolean(input.hourUnknown);
  const shichen = $("zw-shichen") as HTMLSelectElement;
  shichen.disabled = Boolean(input.hourUnknown);
  shichen.value = input.hourUnknown ? "" : input.shichen;
  const help = $("zw-hour-help");
  if (help) help.hidden = !input.hourUnknown;
  currentLocation = input.location || null;
  const search = $("zw-place-search") as HTMLInputElement | null;
  if (search) search.value = currentLocation ? formatBirthplace(currentLocation) : "";
  renderLocation();
}

export function initZiweiApp() {
  refreshDateControls();
  renderRecords();
  renderLocation();
  loadCityDataset().catch((error) => {
    const status = $("zw-place-status");
    if (status) {
      status.hidden = false;
      status.textContent = error instanceof Error ? error.message : "出生地数据加载失败";
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-calendar]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll<HTMLButtonElement>("[data-calendar]").forEach((item) => item.classList.toggle("is-on", item === button));
      refreshDateControls();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-gender]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll<HTMLButtonElement>("[data-gender]").forEach((item) => item.classList.toggle("is-on", item === button));
    });
  });
  ["zw-year", "zw-month"].forEach((id) => {
    $(id)?.addEventListener("change", refreshDateControls);
  });
  $("zw-hour-unknown")?.addEventListener("change", () => {
    const unknown = ($("zw-hour-unknown") as HTMLInputElement).checked;
    const shichen = $("zw-shichen") as HTMLSelectElement;
    shichen.disabled = unknown;
    if (unknown) shichen.value = "";
    const help = $("zw-hour-help");
    if (help) help.hidden = !unknown;
  });

  $("zw-place-search")?.addEventListener("focus", () => {
    const input = $("zw-place-search") as HTMLInputElement | null;
    if (input?.value) renderSearchHits(input.value);
  });
  $("zw-place-search")?.addEventListener("input", () => {
    const input = $("zw-place-search") as HTMLInputElement | null;
    const value = input?.value || "";
    if (currentLocation && value !== formatBirthplace(currentLocation)) {
      currentLocation = null;
      renderLocation();
    }
    renderSearchHits(value);
  });
  $("zw-place-clear")?.addEventListener("click", () => {
    currentLocation = null;
    const search = $("zw-place-search") as HTMLInputElement | null;
    if (search) search.value = "";
    hideSearchHits();
    renderLocation();
  });
  $("zw-place-suggest")?.addEventListener("click", (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-place-hit]");
    if (!btn?.dataset.placeHit) return;
    const next = parseHitToken(btn.dataset.placeHit);
    if (!next) return;
    currentLocation = next;
    const search = $("zw-place-search") as HTMLInputElement | null;
    if (search) search.value = formatBirthplace(next);
    hideSearchHits();
    renderLocation();
  });
  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("#zw-place-search") || target?.closest("#zw-place-suggest") || target?.closest("#zw-place-clear")) return;
    hideSearchHits();
  });

  $("zw-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearErrors();
    const input = collectInput();
    const result = calculateZiwei(input);
    if (!result.ok) {
      if (result.field === "gender") setFieldError("zw-error-gender", null, result.message);
      else if (result.field === "date") setFieldError("zw-error-date", $("zw-year"), result.message);
      else if (result.field === "time") setFieldError("zw-error-time", $("zw-shichen"), result.message);
      else setFieldError("zw-error", null, result.message);
      return;
    }
    currentInput = input;
    if (result.hourUnknown) {
      currentChart = null;
      currentReport = null;
      renderUnknown(result);
      showUnknown();
      return;
    }
    openChart(result, buildZiweiReport(result), input);
  });

  $("zw-reset")?.addEventListener("click", () => {
    applyInput(createEmptyZiweiInput());
    clearErrors();
    hideSearchHits();
  });
  $("zw-result-home")?.addEventListener("click", showHome);
  $("zw-unknown-home")?.addEventListener("click", showHome);
  $("zw-edit")?.addEventListener("click", () => {
    applyInput(currentInput);
    showHome();
  });
  $("zw-save")?.addEventListener("click", () => {
    if (!currentChart || !currentReport) return;
    saveZiweiRecord(currentInput, currentChart, currentReport);
    renderRecords();
    const status = $("zw-save-status");
    if (status) status.textContent = "已保存到本机记录。";
  });
  $("zw-section-nav")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest("button");
    if (!button || !currentReport) return;
    currentSection = button.dataset.section || "01";
    document.querySelectorAll<HTMLButtonElement>("#zw-section-nav button").forEach((item) => {
      const on = item === button;
      item.classList.toggle("is-on", on);
      item.setAttribute("aria-selected", on ? "true" : "false");
    });
    renderSection(currentReport);
  });
  $("zw-board")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-branch]");
    if (!button || !currentChart) return;
    selectedBranch = Number(button.dataset.branch);
    renderBoard(currentChart);
  });
  $("zw-record-list")?.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const openId = target.closest<HTMLElement>("[data-open]")?.dataset.open;
    const deleteId = target.closest<HTMLElement>("[data-delete]")?.dataset.delete;
    if (deleteId) {
      deleteZiweiRecord(deleteId);
      renderRecords();
      return;
    }
    if (!openId) return;
    const record = readZiweiRecords().find((item) => item.id === openId);
    if (!record) return;
    openChart(record.chart, record.report, record.input);
  });
  $("zw-clear-records")?.addEventListener("click", () => {
    clearZiweiRecords();
    renderRecords();
  });
}

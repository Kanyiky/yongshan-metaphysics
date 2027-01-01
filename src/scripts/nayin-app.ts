import { LUNAR_DAYS, LUNAR_MONTHS, lunarYearLeapMonth } from "../lib/bazi/lunar";
import { formatBirthplace } from "../lib/bazi/location";
import { calculateNayin, createEmptyNayinInput } from "../lib/nayin/calculator";
import { buildNayinReport } from "../lib/nayin/report";
import {
  clearNayinRecords,
  deleteNayinRecord,
  readNayinRecords,
  saveNayinRecord
} from "../lib/nayin/storage";
import type { NayinCalendar, NayinChart, NayinGender, NayinInput, NayinLocation, NayinPillar, NayinReport, NayinShichen } from "../lib/nayin/types";
import { loadCityDataset, parseHitToken, searchCities } from "./bazi/location-picker";
import { setFieldError } from "./divination-form";
import { notifySiteView } from "./site-nav";

const YEAR_START = 1901;
const YEAR_END = 2099;

let currentInput: NayinInput = createEmptyNayinInput();
let currentChart: NayinChart | null = null;
let currentReport: NayinReport | null = null;
let currentSection = "01";
let currentLocation: NayinLocation | null = null;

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

function calendar(): NayinCalendar {
  return document.querySelector<HTMLButtonElement>("[data-calendar].is-on")?.dataset.calendar === "lunar" ? "lunar" : "solar";
}

function gender(): NayinGender | "" {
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
  const yearSelect = $("ny-year") as HTMLSelectElement;
  const monthSelect = $("ny-month") as HTMLSelectElement;
  const daySelect = $("ny-day") as HTMLSelectElement;
  const leapWrap = $("ny-leap-wrap");
  const leap = $("ny-leap") as HTMLInputElement;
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
  const status = $("ny-place-status");
  const input = $("ny-place-search") as HTMLInputElement | null;
  const clearBtn = $("ny-place-clear") as HTMLButtonElement | null;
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
  const box = $("ny-place-suggest");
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
  const box = $("ny-place-suggest");
  if (!box) return;
  box.hidden = true;
}

function collectInput(): NayinInput {
  return {
    name: (($("ny-name") as HTMLInputElement).value || "").trim(),
    gender: gender(),
    calendar: calendar(),
    year: ($("ny-year") as HTMLSelectElement).value ? Number(($("ny-year") as HTMLSelectElement).value) : "",
    month: ($("ny-month") as HTMLSelectElement).value ? Number(($("ny-month") as HTMLSelectElement).value) : "",
    day: ($("ny-day") as HTMLSelectElement).value ? Number(($("ny-day") as HTMLSelectElement).value) : "",
    leapMonth: ($("ny-leap") as HTMLInputElement).checked,
    shichen: (($("ny-shichen") as HTMLSelectElement).value || "") as NayinShichen | "",
    hourUnknown: ($("ny-hour-unknown") as HTMLInputElement).checked,
    location: currentLocation
  };
}

function clearErrors() {
  ["ny-error-gender", "ny-error-date", "ny-error-time", "ny-error"].forEach((id) => {
    const node = $(id);
    if (node) node.textContent = "";
  });
}

function showHome() {
  $("ny-page")?.setAttribute("data-view", "home");
  const home = $("ny-view-home");
  const result = $("ny-view-result");
  if (home) home.hidden = false;
  if (result) result.hidden = true;
  notifySiteView("home");
}

function showResult() {
  $("ny-page")?.setAttribute("data-view", "result");
  const home = $("ny-view-home");
  const result = $("ny-view-result");
  if (home) home.hidden = true;
  if (result) result.hidden = false;
  notifySiteView("result", { fromHistory: sessionStorage.getItem("ysame-view-origin") === "history" });
}

function pillarCard(pillar: NayinPillar | null, label: string) {
  if (!pillar) {
    return `
      <div class="ny-pillar is-missing">
        <p class="ny-pillar-label">${escapeHtml(label)}</p>
        <p class="ny-pillar-ganzhi">未提供</p>
        <p class="ny-pillar-nayin">时柱纳音未排出</p>
        <p class="ny-pillar-meta">出生时辰不详，不补默认时辰。</p>
      </div>
    `;
  }
  return `
    <div class="ny-pillar">
      <p class="ny-pillar-label">${escapeHtml(pillar.label)}</p>
      <p class="ny-pillar-ganzhi">${escapeHtml(pillar.ganzhi)}</p>
      <p class="ny-pillar-nayin">${escapeHtml(pillar.nayinName)} · ${escapeHtml(pillar.nayinElement)}</p>
      <p class="ny-pillar-meta">普通干支五行：${escapeHtml(pillar.stem)}${escapeHtml(pillar.stemElement)} / ${escapeHtml(pillar.branch)}${escapeHtml(pillar.branchElement)}</p>
    </div>
  `;
}

function renderHero(chart: NayinChart, report: NayinReport) {
  const hero = $("ny-hero");
  const pillars = $("ny-pillars");
  if (hero) {
    hero.innerHTML = `
      <p class="ny-hero-day">${escapeHtml(report.headlineDayNayin)}</p>
      <p class="ny-hero-pillars">${escapeHtml(report.headlinePillars)}</p>
      <p class="ny-hero-note">${escapeHtml(report.headlineNote)}</p>
    `;
  }
  if (pillars) {
    pillars.innerHTML = [
      pillarCard(chart.yearPillar, "年柱"),
      pillarCard(chart.monthPillar, "月柱"),
      pillarCard(chart.dayPillar, "日柱"),
      pillarCard(chart.hourPillar, "时柱")
    ].join("");
  }
}

function renderSection(report: NayinReport) {
  const chapter = $("ny-chapter");
  const section = report.sections.find((item) => item.id === currentSection) || report.sections[0];
  if (!chapter || !section) return;
  const facts = (section.facts || [])
    .map((item) => `<p class="ny-fact"><span>${escapeHtml(item.label)}</span><strong>${escapeHtml(item.value)}</strong></p>`)
    .join("");
  chapter.innerHTML = `
    <h2>${escapeHtml(section.id)} ${escapeHtml(section.title)}</h2>
    ${section.paragraphs.map((text) => `<p>${escapeHtml(text)}</p>`).join("")}
    <div class="ny-facts">${facts}</div>
  `;
}

function renderRecords() {
  const records = readNayinRecords();
  const empty = $("ny-record-empty");
  const list = $("ny-record-list");
  const clear = $("ny-clear-records");
  if (!list) return;
  list.innerHTML = "";
  if (empty) empty.hidden = records.length > 0;
  if (clear) clear.hidden = records.length === 0;
  records.forEach((record) => {
    const row = document.createElement("div");
    row.className = "ny-record";
    const title = record.chart.hourUnknown
      ? `${record.chart.dayPillar.nayinName} · 时辰不详`
      : `${record.chart.dayPillar.nayinName} · ${record.chart.hourPillar?.nayinName || ""}`;
    row.innerHTML = `
      <button class="ny-record-main" type="button" data-open="${escapeHtml(record.id)}">
        <strong>${escapeHtml(title)}</strong>
        <div>${escapeHtml(record.chart.solarText)} · ${escapeHtml(record.chart.genderLabel)}</div>
      </button>
      <div class="ny-record-actions">
        <button class="df-quiet" type="button" data-delete="${escapeHtml(record.id)}">删除</button>
      </div>
    `;
    list.appendChild(row);
  });
}

function openChart(chart: NayinChart, report: NayinReport, input: NayinInput) {
  currentChart = chart;
  currentReport = report;
  currentInput = input;
  currentLocation = input.location || null;
  currentSection = "01";
  document.querySelectorAll<HTMLButtonElement>("#ny-section-nav button").forEach((button) => {
    const on = button.dataset.section === "01";
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-selected", on ? "true" : "false");
  });
  renderHero(chart, report);
  renderSection(report);
  const status = $("ny-save-status");
  if (status) status.textContent = "";
  showResult();
}

function applyInput(input: NayinInput) {
  (($("ny-name") as HTMLInputElement).value = input.name || "");
  document.querySelectorAll<HTMLButtonElement>("[data-gender]").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.gender === input.gender);
  });
  document.querySelectorAll<HTMLButtonElement>("[data-calendar]").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.calendar === input.calendar);
  });
  refreshDateControls();
  if (input.year !== "") ($("ny-year") as HTMLSelectElement).value = String(input.year);
  refreshDateControls();
  if (input.month !== "") ($("ny-month") as HTMLSelectElement).value = String(input.month);
  refreshDateControls();
  if (input.day !== "") ($("ny-day") as HTMLSelectElement).value = String(input.day);
  ($("ny-leap") as HTMLInputElement).checked = Boolean(input.leapMonth);
  ($("ny-hour-unknown") as HTMLInputElement).checked = Boolean(input.hourUnknown);
  const shichen = $("ny-shichen") as HTMLSelectElement;
  shichen.disabled = Boolean(input.hourUnknown);
  shichen.value = input.hourUnknown ? "" : input.shichen;
  const help = $("ny-hour-help");
  if (help) help.hidden = !input.hourUnknown;
  currentLocation = input.location || null;
  const search = $("ny-place-search") as HTMLInputElement | null;
  if (search) search.value = currentLocation ? formatBirthplace(currentLocation) : "";
  renderLocation();
}

export function initNayinApp() {
  refreshDateControls();
  renderRecords();
  renderLocation();
  loadCityDataset().catch((error) => {
    const status = $("ny-place-status");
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
  ["ny-year", "ny-month"].forEach((id) => {
    $(id)?.addEventListener("change", refreshDateControls);
  });
  $("ny-hour-unknown")?.addEventListener("change", () => {
    const unknown = ($("ny-hour-unknown") as HTMLInputElement).checked;
    const shichen = $("ny-shichen") as HTMLSelectElement;
    shichen.disabled = unknown;
    if (unknown) shichen.value = "";
    const help = $("ny-hour-help");
    if (help) help.hidden = !unknown;
  });

  $("ny-place-search")?.addEventListener("focus", () => {
    const input = $("ny-place-search") as HTMLInputElement | null;
    if (input?.value) renderSearchHits(input.value);
  });
  $("ny-place-search")?.addEventListener("input", () => {
    const input = $("ny-place-search") as HTMLInputElement | null;
    const value = input?.value || "";
    if (currentLocation && value !== formatBirthplace(currentLocation)) {
      currentLocation = null;
      renderLocation();
    }
    renderSearchHits(value);
  });
  $("ny-place-clear")?.addEventListener("click", () => {
    currentLocation = null;
    const search = $("ny-place-search") as HTMLInputElement | null;
    if (search) search.value = "";
    hideSearchHits();
    renderLocation();
  });
  $("ny-place-suggest")?.addEventListener("click", (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-place-hit]");
    if (!btn?.dataset.placeHit) return;
    const next = parseHitToken(btn.dataset.placeHit);
    if (!next) return;
    currentLocation = next;
    const search = $("ny-place-search") as HTMLInputElement | null;
    if (search) search.value = formatBirthplace(next);
    hideSearchHits();
    renderLocation();
  });
  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("#ny-place-search") || target?.closest("#ny-place-suggest") || target?.closest("#ny-place-clear")) return;
    hideSearchHits();
  });

  $("ny-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearErrors();
    const input = collectInput();
    const result = calculateNayin(input);
    if (!result.ok) {
      if (result.field === "gender") setFieldError("ny-error-gender", null, result.message);
      else if (result.field === "date") setFieldError("ny-error-date", $("ny-year"), result.message);
      else if (result.field === "time") setFieldError("ny-error-time", $("ny-shichen"), result.message);
      else setFieldError("ny-error", null, result.message);
      return;
    }
    openChart(result, buildNayinReport(result), input);
  });

  $("ny-reset")?.addEventListener("click", () => {
    applyInput(createEmptyNayinInput());
    clearErrors();
    hideSearchHits();
  });
  $("ny-result-home")?.addEventListener("click", showHome);
  $("ny-edit")?.addEventListener("click", () => {
    applyInput(currentInput);
    showHome();
  });
  $("ny-save")?.addEventListener("click", () => {
    if (!currentChart || !currentReport) return;
    saveNayinRecord(currentInput, currentChart, currentReport);
    renderRecords();
    const status = $("ny-save-status");
    if (status) status.textContent = "已保存到本机记录。";
  });
  $("ny-section-nav")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest("button");
    if (!button || !currentReport) return;
    currentSection = button.dataset.section || "01";
    document.querySelectorAll<HTMLButtonElement>("#ny-section-nav button").forEach((item) => {
      const on = item === button;
      item.classList.toggle("is-on", on);
      item.setAttribute("aria-selected", on ? "true" : "false");
    });
    renderSection(currentReport);
  });
  $("ny-record-list")?.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const openId = target.closest<HTMLElement>("[data-open]")?.dataset.open;
    const deleteId = target.closest<HTMLElement>("[data-delete]")?.dataset.delete;
    if (deleteId) {
      deleteNayinRecord(deleteId);
      renderRecords();
      return;
    }
    if (!openId) return;
    const record = readNayinRecords().find((item) => item.id === openId);
    if (!record) return;
    openChart(record.chart, record.report, record.input);
  });
  $("ny-clear-records")?.addEventListener("click", () => {
    clearNayinRecords();
    renderRecords();
  });
}

import { LUNAR_DAYS, LUNAR_MONTHS, lunarYearLeapMonth } from "../lib/bazi/lunar";
import { calculateChenggu, createEmptyChengguInput } from "../lib/chenggu/calculator";
import { buildChengguReport } from "../lib/chenggu/report";
import {
  clearChengguRecords,
  deleteChengguRecord,
  readChengguRecords,
  saveChengguRecord
} from "../lib/chenggu/storage";
import type { ChengguCalendar, ChengguChart, ChengguGender, ChengguInput, ChengguReport, ChengguShichen } from "../lib/chenggu/types";
import { setFieldError } from "./divination-form";
import { notifySiteView } from "./site-nav";

const YEAR_START = 1901;
const YEAR_END = 2099;

let currentInput: ChengguInput = createEmptyChengguInput();
let currentChart: ChengguChart | null = null;
let currentReport: ChengguReport | null = null;
let currentSection = "01";

function $(id: string) {
  return document.getElementById(id);
}

function calendar(): ChengguCalendar {
  return document.querySelector<HTMLButtonElement>("[data-calendar].is-on")?.dataset.calendar === "lunar" ? "lunar" : "solar";
}

function gender(): ChengguGender | "" {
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
  const yearSelect = $("cg-year") as HTMLSelectElement;
  const monthSelect = $("cg-month") as HTMLSelectElement;
  const daySelect = $("cg-day") as HTMLSelectElement;
  const leapWrap = $("cg-leap-wrap");
  const leap = $("cg-leap") as HTMLInputElement;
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

function collectInput(): ChengguInput {
  return {
    name: (($("cg-name") as HTMLInputElement).value || "").trim(),
    gender: gender(),
    calendar: calendar(),
    year: ($("cg-year") as HTMLSelectElement).value ? Number(($("cg-year") as HTMLSelectElement).value) : "",
    month: ($("cg-month") as HTMLSelectElement).value ? Number(($("cg-month") as HTMLSelectElement).value) : "",
    day: ($("cg-day") as HTMLSelectElement).value ? Number(($("cg-day") as HTMLSelectElement).value) : "",
    leapMonth: ($("cg-leap") as HTMLInputElement).checked,
    shichen: (($("cg-shichen") as HTMLSelectElement).value || "") as ChengguShichen | "",
    hourUnknown: ($("cg-hour-unknown") as HTMLInputElement).checked
  };
}

function clearErrors() {
  ["cg-error-gender", "cg-error-date", "cg-error-time", "cg-error"].forEach((id) => {
    const node = $(id);
    if (node) node.textContent = "";
  });
}

function showHome() {
  $("cg-page")?.setAttribute("data-view", "home");
  const home = $("cg-view-home");
  const result = $("cg-view-result");
  if (home) home.hidden = false;
  if (result) result.hidden = true;
  notifySiteView("home");
}

function showResult() {
  $("cg-page")?.setAttribute("data-view", "result");
  const home = $("cg-view-home");
  const result = $("cg-view-result");
  if (home) home.hidden = true;
  if (result) result.hidden = false;
  notifySiteView("result", { fromHistory: sessionStorage.getItem("ysame-view-origin") === "history" });
}

function renderHero(chart: ChengguChart, report: ChengguReport) {
  const hero = $("cg-hero");
  if (!hero) return;
  hero.innerHTML = `
    <p class="cg-hero-weight">${report.headlineWeight}</p>
    <p class="cg-hero-poem">${report.headlinePoem}</p>
    <p class="cg-hero-meaning">${report.headlineMeaning}</p>
  `;
}

function renderSection(report: ChengguReport, chart: ChengguChart) {
  const chapter = $("cg-chapter");
  const section = report.sections.find((item) => item.id === currentSection) || report.sections[0];
  if (!chapter || !section) return;
  const facts = (section.facts || [])
    .map((item) => `<p class="cg-fact"><span>${item.label}</span><strong>${item.value}</strong></p>`)
    .join("");
  const range = section.id === "02" && chart.hourUnknown && chart.hourRange
    ? `<ul class="cg-range">${chart.hourRange.items.map((item) => `<li>${item.label}：${item.totalLabel}</li>`).join("")}</ul>`
    : "";
  chapter.innerHTML = `
    <h2>${section.id} ${section.title}</h2>
    ${section.paragraphs.map((text) => `<p>${text}</p>`).join("")}
    <div class="cg-facts">${facts}</div>
    ${range}
  `;
}

function renderRecords() {
  const records = readChengguRecords();
  const empty = $("cg-record-empty");
  const list = $("cg-record-list");
  const clear = $("cg-clear-records");
  if (!list) return;
  list.innerHTML = "";
  if (empty) empty.hidden = records.length > 0;
  if (clear) clear.hidden = records.length === 0;
  records.forEach((record) => {
    const row = document.createElement("div");
    row.className = "cg-record";
    const title = record.chart.hourUnknown
      ? `${record.chart.lunarText} · 时辰不详 · 基础 ${record.chart.baseLabel}`
      : `${record.chart.lunarText} · ${record.chart.totalLabel}`;
    row.innerHTML = `
      <button class="cg-record-main" type="button" data-open="${record.id}">
        <strong>${title}</strong>
        <div>${record.chart.solarText} · ${record.chart.genderLabel}</div>
      </button>
      <div class="cg-record-actions">
        <button class="df-quiet" type="button" data-delete="${record.id}">删除</button>
      </div>
    `;
    list.appendChild(row);
  });
}

function openChart(chart: ChengguChart, report: ChengguReport, input: ChengguInput) {
  currentChart = chart;
  currentReport = report;
  currentInput = input;
  currentSection = "01";
  document.querySelectorAll<HTMLButtonElement>("#cg-section-nav button").forEach((button) => {
    const on = button.dataset.section === "01";
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-selected", on ? "true" : "false");
  });
  renderHero(chart, report);
  renderSection(report, chart);
  const status = $("cg-save-status");
  if (status) status.textContent = "";
  showResult();
}

function applyInput(input: ChengguInput) {
  (($("cg-name") as HTMLInputElement).value = input.name || "");
  document.querySelectorAll<HTMLButtonElement>("[data-gender]").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.gender === input.gender);
  });
  document.querySelectorAll<HTMLButtonElement>("[data-calendar]").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.calendar === input.calendar);
  });
  refreshDateControls();
  if (input.year !== "") ($("cg-year") as HTMLSelectElement).value = String(input.year);
  refreshDateControls();
  if (input.month !== "") ($("cg-month") as HTMLSelectElement).value = String(input.month);
  refreshDateControls();
  if (input.day !== "") ($("cg-day") as HTMLSelectElement).value = String(input.day);
  ($("cg-leap") as HTMLInputElement).checked = Boolean(input.leapMonth);
  ($("cg-hour-unknown") as HTMLInputElement).checked = Boolean(input.hourUnknown);
  const shichen = $("cg-shichen") as HTMLSelectElement;
  shichen.disabled = Boolean(input.hourUnknown);
  shichen.value = input.hourUnknown ? "" : input.shichen;
  const help = $("cg-hour-help");
  if (help) help.hidden = !input.hourUnknown;
}

export function initChengguApp() {
  refreshDateControls();
  renderRecords();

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
  ["cg-year", "cg-month"].forEach((id) => {
    $(id)?.addEventListener("change", refreshDateControls);
  });
  $("cg-hour-unknown")?.addEventListener("change", () => {
    const unknown = ($("cg-hour-unknown") as HTMLInputElement).checked;
    const shichen = $("cg-shichen") as HTMLSelectElement;
    shichen.disabled = unknown;
    if (unknown) shichen.value = "";
    const help = $("cg-hour-help");
    if (help) help.hidden = !unknown;
  });

  $("cg-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearErrors();
    const input = collectInput();
    const result = calculateChenggu(input);
    if (!result.ok) {
      if (result.field === "gender") setFieldError("cg-error-gender", null, result.message);
      else if (result.field === "date") setFieldError("cg-error-date", $("cg-year"), result.message);
      else if (result.field === "time") setFieldError("cg-error-time", $("cg-shichen"), result.message);
      else setFieldError("cg-error", null, result.message);
      return;
    }
    openChart(result, buildChengguReport(result), input);
  });

  $("cg-reset")?.addEventListener("click", () => {
    applyInput(createEmptyChengguInput());
    clearErrors();
  });
  $("cg-result-home")?.addEventListener("click", showHome);
  $("cg-edit")?.addEventListener("click", () => {
    applyInput(currentInput);
    showHome();
  });
  $("cg-save")?.addEventListener("click", () => {
    if (!currentChart || !currentReport) return;
    saveChengguRecord(currentInput, currentChart, currentReport);
    renderRecords();
    const status = $("cg-save-status");
    if (status) status.textContent = "已保存到本机记录。";
  });
  $("cg-section-nav")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest("button");
    if (!button || !currentReport || !currentChart) return;
    currentSection = button.dataset.section || "01";
    document.querySelectorAll<HTMLButtonElement>("#cg-section-nav button").forEach((item) => {
      const on = item === button;
      item.classList.toggle("is-on", on);
      item.setAttribute("aria-selected", on ? "true" : "false");
    });
    renderSection(currentReport, currentChart);
  });
  $("cg-record-list")?.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const openId = target.closest<HTMLElement>("[data-open]")?.dataset.open;
    const deleteId = target.closest<HTMLElement>("[data-delete]")?.dataset.delete;
    if (deleteId) {
      deleteChengguRecord(deleteId);
      renderRecords();
      return;
    }
    if (!openId) return;
    const record = readChengguRecords().find((item) => item.id === openId);
    if (!record) return;
    openChart(record.chart, record.report, record.input);
  });
  $("cg-clear-records")?.addEventListener("click", () => {
    clearChengguRecords();
    renderRecords();
  });
}

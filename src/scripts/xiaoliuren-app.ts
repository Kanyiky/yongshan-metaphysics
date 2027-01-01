import { LUNAR_DAYS, LUNAR_MONTHS, lunarYearLeapMonth } from "../lib/bazi/lunar";
import { PALACE_RULES } from "../lib/xiaoliuren/data/palaces";
import {
  SHICHEN_LIST,
  castByNumbers,
  castByTime,
  divine,
  hourToShichen,
  parsePositiveInteger,
  previewLunarFromSolar,
  previewSolarFromLunar,
  utcToZonedCivil
} from "../lib/xiaoliuren/calculator";
import { validateQuestion } from "../lib/xiaoliuren/question-validator";
import { buildXiaoliurenReport } from "../lib/xiaoliuren/report";
import { TOPICS, topicLabel } from "../lib/xiaoliuren/rules/topics";
import {
  clearXiaoliurenRecords,
  deleteXiaoliurenRecord,
  readXiaoliurenRecords,
  saveXiaoliurenRecord
} from "../lib/xiaoliuren/storage";
import type {
  CalendarKind,
  CastInput,
  ShichenId,
  TopicId,
  XiaoliurenChart,
  XiaoliurenReport
} from "../lib/xiaoliuren/types";
import { autosizeTextarea, detectLocalTimeZone, setFieldError } from "./divination-form";
import { notifySiteView } from "./site-nav";

const PRIMARY_TOPICS: TopicId[] = ["career", "wealth", "love", "marriage", "study", "other"];
const MORE_TOPICS: TopicId[] = ["cooperation", "travel", "find"];
const YEAR_START = 1901;
const YEAR_END = 2099;

let customTime = false;
let selectedTopic: TopicId | "" = "";
let currentChart: XiaoliurenChart | null = null;
let currentReport: XiaoliurenReport | null = null;
let currentInput: CastInput | null = null;
let currentSection = "01";

function $(id: string) {
  return document.getElementById(id);
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function currentMethod() {
  return document.querySelector<HTMLButtonElement>("[data-method].is-on")?.dataset.method === "number" ? "number" : "time";
}

function currentCalendar(): CalendarKind {
  return document.querySelector<HTMLButtonElement>("[data-calendar].is-on")?.dataset.calendar === "lunar" ? "lunar" : "solar";
}

function localTimeZone() {
  return detectLocalTimeZone();
}

function readCivilNow() {
  return utcToZonedCivil(Date.now(), localTimeZone());
}

function fillSelect(select: HTMLSelectElement, options: Array<{ value: string; label: string }>, placeholder?: string) {
  const current = select.value;
  select.innerHTML = "";
  if (placeholder) {
    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = placeholder;
    select.appendChild(empty);
  }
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
  const yearSelect = $("xlr-year") as HTMLSelectElement | null;
  const monthSelect = $("xlr-month") as HTMLSelectElement | null;
  const daySelect = $("xlr-day") as HTMLSelectElement | null;
  const leapWrap = $("xlr-leap-wrap");
  const leap = $("xlr-leap") as HTMLInputElement | null;
  if (!yearSelect || !monthSelect || !daySelect || !leap) return;

  const years = [];
  for (let year = YEAR_END; year >= YEAR_START; year -= 1) {
    years.push({ value: String(year), label: `${year}年` });
  }
  fillSelect(yearSelect, years);

  const isLunar = currentCalendar() === "lunar";
  const months = isLunar
    ? LUNAR_MONTHS.map((label, index) => ({ value: String(index + 1), label }))
    : Array.from({ length: 12 }, (_, index) => ({ value: String(index + 1), label: `${index + 1}月` }));
  fillSelect(monthSelect, months);

  const year = Number(yearSelect.value);
  const month = Number(monthSelect.value);
  let dayCount = 31;
  if (year && month) dayCount = isLunar ? 30 : daysInSolarMonth(year, month);
  const days = isLunar
    ? LUNAR_DAYS.slice(0, dayCount).map((label, index) => ({ value: String(index + 1), label }))
    : Array.from({ length: dayCount }, (_, index) => ({ value: String(index + 1), label: `${index + 1}日` }));
  fillSelect(daySelect, days);

  const leapMonth = isLunar && year ? lunarYearLeapMonth(year) : 0;
  const showLeap = Boolean(isLunar && month && leapMonth === month);
  if (leapWrap) leapWrap.hidden = !showLeap;
  if (!showLeap) leap.checked = false;
}

function applyCivilToManual(civil: { year: number; month: number; day: number; hour: number }) {
  document.querySelectorAll<HTMLButtonElement>("[data-calendar]").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.calendar === "solar");
  });
  refreshDateControls();
  const yearSelect = $("xlr-year") as HTMLSelectElement | null;
  const monthSelect = $("xlr-month") as HTMLSelectElement | null;
  const daySelect = $("xlr-day") as HTMLSelectElement | null;
  const shichen = $("xlr-shichen") as HTMLSelectElement | null;
  if (yearSelect) yearSelect.value = String(civil.year);
  refreshDateControls();
  if (monthSelect) monthSelect.value = String(civil.month);
  refreshDateControls();
  if (daySelect) daySelect.value = String(civil.day);
  if (shichen) shichen.value = hourToShichen(civil.hour).id;
}

function renderMoment() {
  const moment = $("xlr-now-label");
  const lunar = $("xlr-lunar-label");
  if (customTime) {
    const year = Number(($("xlr-year") as HTMLSelectElement).value);
    const month = Number(($("xlr-month") as HTMLSelectElement).value);
    const day = Number(($("xlr-day") as HTMLSelectElement).value);
    const shichenId = (($("xlr-shichen") as HTMLSelectElement).value || "zi") as ShichenId;
    const shichen = SHICHEN_LIST.find((item) => item.id === shichenId);
    if (moment) {
      moment.textContent = `自定义起课：${currentCalendar() === "lunar" ? "农历" : "公历"}${year}年${month}月${day}日 · ${shichen?.name || ""}`;
    }
    if (lunar) {
      if (currentCalendar() === "solar") {
        const preview = previewLunarFromSolar(year, month, day);
        lunar.textContent = preview ? `农历核对：${preview.lunarText}${preview.lunar.leapMonth ? "（闰月按本月份计课）" : ""}` : "";
      } else {
        const preview = previewSolarFromLunar(year, month, day, ($("xlr-leap") as HTMLInputElement).checked);
        lunar.textContent = preview.ok ? `公历核对：${preview.solarText}` : preview.message;
      }
    }
    return;
  }
  const civil = readCivilNow();
  const shichen = hourToShichen(civil.hour);
  if (moment) {
    moment.textContent = `当前起课时刻：${civil.year}年${civil.month}月${civil.day}日 ${pad(civil.hour)}:${pad(civil.minute)} · 本地时区 · ${shichen.name}`;
  }
  if (lunar) {
    const preview = previewLunarFromSolar(civil.year, civil.month, civil.day);
    lunar.textContent = preview
      ? `农历核对：${preview.lunarText} · ${shichen.name}${preview.lunar.leapMonth ? " · 闰月按本月份计课" : ""}`
      : "";
  }
}

function renderTopics() {
  const row = $("xlr-topics");
  const more = $("xlr-topic-more") as HTMLSelectElement | null;
  if (row) {
    row.innerHTML = PRIMARY_TOPICS.map((id) => {
      const on = selectedTopic === id ? " is-on" : "";
      return `<button class="df-seg-btn df-chip${on}" type="button" data-topic="${id}">${topicLabel(id)}</button>`;
    }).join("");
  }
  if (more) {
    more.innerHTML = `<option value="">合作、出行、寻物</option>${MORE_TOPICS.map((id) => `<option value="${id}">${topicLabel(id)}</option>`).join("")}`;
    more.value = MORE_TOPICS.includes(selectedTopic as TopicId) ? selectedTopic : "";
  }
}

function clearFieldErrors() {
  ["xlr-error-n1", "xlr-error-n2", "xlr-error-n3", "xlr-error-topic", "xlr-error-question", "xlr-error-time", "xlr-error"].forEach((id) => {
    const node = $(id);
    if (node) node.textContent = "";
  });
  ["xlr-n1", "xlr-n2", "xlr-n3", "xlr-question", "xlr-year", "xlr-month", "xlr-day"].forEach((id) => {
    $(id)?.classList.remove("is-invalid");
  });
}

function collectInput(): CastInput | { error: string } {
  clearFieldErrors();
  let firstError = "";
  if (!selectedTopic) {
    setFieldError("xlr-error-topic", null, "请先选择占问主题。");
    firstError = "请先选择占问主题。";
  }
  const question = (($("xlr-question") as HTMLTextAreaElement).value || "").trim();
  let acceptedQuestion = question;
  if (selectedTopic) {
    const checked = validateQuestion(question, selectedTopic);
    if (!checked.ok) {
      setFieldError("xlr-error-question", $("xlr-question"), checked.message);
      if (!firstError) firstError = checked.message;
    } else {
      acceptedQuestion = checked.question;
    }
  }

  if (currentMethod() === "time") {
    if (!customTime) {
      const civil = readCivilNow();
      if (firstError || !selectedTopic) return { error: firstError || "请先完成必填资料。" };
      return {
        method: "time",
        calendar: "solar",
        year: civil.year,
        month: civil.month,
        day: civil.day,
        hour: civil.hour,
        minute: civil.minute,
        timeZone: localTimeZone(),
        topic: selectedTopic,
        question: acceptedQuestion
      };
    }
    const year = Number(($("xlr-year") as HTMLSelectElement).value);
    const month = Number(($("xlr-month") as HTMLSelectElement).value);
    const day = Number(($("xlr-day") as HTMLSelectElement).value);
    const shichen = (($("xlr-shichen") as HTMLSelectElement).value || "") as ShichenId | "";
    if (!year || !month || !day || !shichen) {
      const more = $("xlr-time-more") as HTMLDetailsElement | null;
      if (more) more.open = true;
      setFieldError("xlr-error-time", $("xlr-year"), "请填写完整的日期与十二时辰。");
      if (!firstError) firstError = "请填写完整的日期与十二时辰。";
    }
    if (firstError || !selectedTopic) return { error: firstError || "请先完成必填资料。" };
    return {
      method: "time",
      calendar: currentCalendar(),
      year,
      month,
      day,
      leapMonth: currentCalendar() === "lunar" ? ($("xlr-leap") as HTMLInputElement).checked : false,
      shichen,
      timeZone: localTimeZone(),
      topic: selectedTopic,
      question: acceptedQuestion
    };
  }

  [
    { id: "xlr-n1", errorId: "xlr-error-n1", label: "第一数" },
    { id: "xlr-n2", errorId: "xlr-error-n2", label: "第二数" },
    { id: "xlr-n3", errorId: "xlr-error-n3", label: "第三数" }
  ].forEach((item) => {
    const parsed = parsePositiveInteger(($(item.id) as HTMLInputElement).value);
    if (!parsed.ok) {
      const message = `${item.label}无效：${parsed.message}`;
      setFieldError(item.errorId, $(item.id), message);
      if (!firstError) firstError = message;
    }
  });
  if (firstError || !selectedTopic) return { error: firstError || "请先完成必填资料。" };
  return {
    method: "number",
    n1: ($("xlr-n1") as HTMLInputElement).value,
    n2: ($("xlr-n2") as HTMLInputElement).value,
    n3: ($("xlr-n3") as HTMLInputElement).value,
    topic: selectedTopic,
    question: acceptedQuestion
  };
}

function showHome() {
  $("xlr-page")?.setAttribute("data-view", "home");
  const home = $("xlr-view-home");
  const result = $("xlr-view-result");
  if (home) home.hidden = false;
  if (result) result.hidden = true;
  notifySiteView("home");
}

function showResult() {
  $("xlr-page")?.setAttribute("data-view", "result");
  const home = $("xlr-view-home");
  const result = $("xlr-view-result");
  if (home) home.hidden = true;
  if (result) result.hidden = false;
  notifySiteView("result", { fromHistory: sessionStorage.getItem("ysame-view-origin") === "history" });
}

function renderPalm(chart: XiaoliurenChart) {
  const root = $("xlr-palm");
  if (!root) return;
  root.innerHTML = PALACE_RULES.map((palace) => {
    const hits = chart.steps.filter((step) => step.index === palace.index);
    const isFinal = chart.finalPalace.index === palace.index;
    const stepText = hits.map((step) => step.role.replace("（最终落点）", "")).join(" · ");
    return `
      <div class="xlr-palace${hits.length ? " is-step" : ""}${isFinal ? " is-final" : ""}" data-palace="${palace.name}">
        <p class="xlr-palace-name">${escapeHtml(palace.name)}</p>
        <p class="xlr-palace-meta">${escapeHtml(palace.element)} · ${escapeHtml(palace.spirit)}</p>
        <p class="xlr-palace-steps">${stepText ? escapeHtml(stepText) : "未落此宫"}</p>
      </div>
    `;
  }).join("");
}

function renderHero(chart: XiaoliurenChart, report: XiaoliurenReport) {
  const hero = $("xlr-hero");
  const process = $("xlr-process");
  if (hero) {
    hero.innerHTML = `
      <p class="xlr-hero-name">${escapeHtml(report.headline)}</p>
      <p class="xlr-hero-note">${escapeHtml(report.headlineNote)}</p>
    `;
  }
  if (process) process.textContent = chart.processSummary;
  renderPalm(chart);
}

function renderSection(report: XiaoliurenReport) {
  const chapter = $("xlr-chapter");
  const section = report.sections.find((item) => item.id === currentSection) || report.sections[0];
  if (!chapter || !section) return;
  chapter.innerHTML = `
    <h2>${escapeHtml(section.id)} ${escapeHtml(section.title)}</h2>
    ${section.paragraphs.map((text) => `<p>${escapeHtml(text)}</p>`).join("")}
  `;
}

function renderRecords() {
  const records = readXiaoliurenRecords();
  const empty = $("xlr-record-empty");
  const list = $("xlr-record-list");
  const clear = $("xlr-clear-records");
  if (!list) return;
  list.innerHTML = "";
  if (empty) empty.hidden = records.length > 0;
  if (clear) clear.hidden = records.length === 0;
  records.forEach((record) => {
    const row = document.createElement("div");
    row.className = "xlr-record";
    const method = record.chart.method === "time" ? "时间起课" : "数字起课";
    row.innerHTML = `
      <button class="xlr-record-main" type="button" data-open="${escapeHtml(record.id)}">
        <strong>${escapeHtml(record.chart.finalPalace.name)} · ${escapeHtml(record.chart.topicLabel)}</strong>
        <div>${escapeHtml(method)} · ${escapeHtml(record.chart.processSummary)}</div>
      </button>
      <button class="df-quiet" type="button" data-delete="${escapeHtml(record.id)}">删除</button>
    `;
    list.appendChild(row);
  });
}

function openChart(chart: XiaoliurenChart, report: XiaoliurenReport, input: CastInput) {
  currentChart = chart;
  currentReport = report;
  currentInput = input;
  currentSection = "01";
  document.querySelectorAll<HTMLButtonElement>("#xlr-section-nav button").forEach((button) => {
    const on = button.dataset.section === "01";
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-selected", on ? "true" : "false");
  });
  renderHero(chart, report);
  renderSection(report);
  const status = $("xlr-recalc-status");
  if (status) status.textContent = "";
  showResult();
}

function switchMethod(method: "time" | "number") {
  document.querySelectorAll<HTMLButtonElement>("[data-method]").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.method === method);
  });
  const timeFields = $("xlr-time-fields");
  const numberFields = $("xlr-number-fields");
  if (timeFields) timeFields.hidden = method !== "time";
  if (numberFields) numberFields.hidden = method !== "number";
}

export function initXiaoliurenApp() {
  const now = readCivilNow();
  applyCivilToManual(now);
  renderTopics();
  renderMoment();
  renderRecords();

  const question = $("xlr-question") as HTMLTextAreaElement | null;
  question?.addEventListener("input", () => {
    autosizeTextarea(question, 120);
    const scope = $("xlr-question-scope");
    if (scope) scope.hidden = Boolean(question.value.trim());
  });

  document.querySelectorAll<HTMLButtonElement>("[data-method]").forEach((button) => {
    button.addEventListener("click", () => {
      switchMethod(button.dataset.method === "number" ? "number" : "time");
    });
  });

  $("xlr-time-more")?.addEventListener("toggle", () => {
    const more = $("xlr-time-more") as HTMLDetailsElement;
    customTime = more.open;
    if (customTime) applyCivilToManual(readCivilNow());
    renderMoment();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-calendar]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll<HTMLButtonElement>("[data-calendar]").forEach((item) => item.classList.toggle("is-on", item === button));
      refreshDateControls();
      renderMoment();
    });
  });

  ["xlr-year", "xlr-month", "xlr-day", "xlr-shichen", "xlr-leap"].forEach((id) => {
    $(id)?.addEventListener("change", () => {
      if (id === "xlr-year" || id === "xlr-month") refreshDateControls();
      renderMoment();
    });
  });

  $("xlr-topics")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-topic]");
    if (!button?.dataset.topic) return;
    selectedTopic = button.dataset.topic as TopicId;
    renderTopics();
  });

  $("xlr-topic-more")?.addEventListener("change", () => {
    const value = ($("xlr-topic-more") as HTMLSelectElement).value;
    selectedTopic = (value || "") as TopicId | "";
    renderTopics();
  });

  $("xlr-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = collectInput();
    if ("error" in input) {
      const error = $("xlr-error");
      if (error) error.textContent = input.error;
      return;
    }
    const chart = divine(input);
    if (!chart.ok) {
      const error = $("xlr-error");
      if (error) error.textContent = chart.message;
      return;
    }
    const report = buildXiaoliurenReport(chart);
    saveXiaoliurenRecord(chart, report);
    renderRecords();
    openChart(chart, report, input);
  });

  $("xlr-reset")?.addEventListener("click", () => {
    selectedTopic = "";
    customTime = false;
    const more = $("xlr-time-more") as HTMLDetailsElement | null;
    if (more) more.open = false;
    switchMethod("time");
    (["xlr-n1", "xlr-n2", "xlr-n3", "xlr-question"] as const).forEach((id) => {
      const node = $(id) as HTMLInputElement | HTMLTextAreaElement | null;
      if (node) node.value = "";
    });
    applyCivilToManual(readCivilNow());
    renderTopics();
    renderMoment();
    clearFieldErrors();
  });

  $("xlr-result-home")?.addEventListener("click", showHome);
  $("xlr-again")?.addEventListener("click", showHome);
  $("xlr-recalc")?.addEventListener("click", () => {
    if (!currentInput || !currentChart) return;
    const chart = currentInput.method === "time" ? castByTime(currentInput) : castByNumbers(currentInput);
    const status = $("xlr-recalc-status");
    if (!chart.ok) {
      if (status) status.textContent = chart.message;
      return;
    }
    const same = chart.processSummary === currentChart.processSummary && chart.finalPalace.name === currentChart.finalPalace.name;
    if (status) status.textContent = same ? "复核一致：落宫过程与最终落宫没有变化。" : "复核结果与当前展示不一致，请重新起课。";
  });

  $("xlr-section-nav")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest("button");
    if (!button || !currentReport) return;
    currentSection = button.dataset.section || "01";
    document.querySelectorAll<HTMLButtonElement>("#xlr-section-nav button").forEach((item) => {
      const on = item === button;
      item.classList.toggle("is-on", on);
      item.setAttribute("aria-selected", on ? "true" : "false");
    });
    renderSection(currentReport);
  });

  $("xlr-record-list")?.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const openId = target.closest<HTMLElement>("[data-open]")?.dataset.open;
    const deleteId = target.closest<HTMLElement>("[data-delete]")?.dataset.delete;
    if (deleteId) {
      deleteXiaoliurenRecord(deleteId);
      renderRecords();
      return;
    }
    if (!openId) return;
    const record = readXiaoliurenRecords().find((item) => item.id === openId);
    if (!record) return;
    const input: CastInput = record.chart.method === "time" && record.chart.cast.method === "time"
      ? {
          method: "time",
          calendar: record.chart.cast.calendar,
          year: record.chart.cast.calendar === "lunar" ? record.chart.cast.lunar.year : record.chart.cast.solar.year,
          month: record.chart.cast.calendar === "lunar" ? record.chart.cast.lunar.month : record.chart.cast.solar.month,
          day: record.chart.cast.calendar === "lunar" ? record.chart.cast.lunar.day : record.chart.cast.solar.day,
          leapMonth: record.chart.cast.lunar.leapMonth,
          shichen: record.chart.cast.shichen.id,
          topic: record.chart.topic,
          question: record.chart.questionCheck.question
        }
      : {
          method: "number",
          n1: record.chart.cast.method === "number" ? record.chart.cast.numbers[0] : 1,
          n2: record.chart.cast.method === "number" ? record.chart.cast.numbers[1] : 1,
          n3: record.chart.cast.method === "number" ? record.chart.cast.numbers[2] : 1,
          topic: record.chart.topic,
          question: record.chart.questionCheck.question
        };
    openChart(record.chart, record.report, input);
  });

  $("xlr-clear-records")?.addEventListener("click", () => {
    clearXiaoliurenRecords();
    renderRecords();
  });

  window.setInterval(() => {
    if (!customTime && currentMethod() === "time" && $("xlr-page")?.getAttribute("data-view") === "home") {
      renderMoment();
    }
  }, 30000);
}

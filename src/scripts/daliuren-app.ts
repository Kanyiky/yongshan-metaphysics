import { utcToZonedCivil } from "../lib/daliuren/calendar";
import { castDaliuren } from "../lib/daliuren/engine";
import { topicLabel, validateQuestion } from "../lib/daliuren/question-validator";
import { buildDaliurenReport } from "../lib/daliuren/report";
import {
  clearDaliurenRecords,
  deleteDaliurenRecord,
  readDaliurenRecords,
  saveDaliurenRecord
} from "../lib/daliuren/storage";
import type {
  DaliurenChart,
  DaliurenInput,
  DaliurenReport,
  Gender,
  TopicId
} from "../lib/daliuren/types";
import { autosizeTextarea, detectLocalTimeZone, setFieldError } from "./divination-form";
import { notifySiteView } from "./site-nav";

const TOPICS: TopicId[] = ["career", "wealth", "love", "cooperation", "travel", "study", "other"];
const BOARD_LAYOUT = ["巳", "午", "未", "申", "辰", "", "", "酉", "卯", "", "", "戌", "寅", "丑", "子", "亥"] as const;

let customTime = false;
let selectedTopic: TopicId | "" = "";
let selectedGender: Gender = "";
let currentChart: DaliurenChart | null = null;
let currentReport: DaliurenReport | null = null;
let currentInput: DaliurenInput | null = null;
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

function localZone() {
  return detectLocalTimeZone();
}

function localNow() {
  return utcToZonedCivil(Date.now(), localZone());
}

function fillNowInputs() {
  const now = localNow();
  const date = $("dlr-date") as HTMLInputElement | null;
  const time = $("dlr-time") as HTMLInputElement | null;
  if (date) date.value = `${now.year}-${pad(now.month)}-${pad(now.day)}`;
  if (time) time.value = `${pad(now.hour)}:${pad(now.minute)}`;
}

function renderMoment() {
  const moment = $("dlr-now-label");
  const zone = $("dlr-zone-label");
  if (customTime) {
    const date = ($("dlr-date") as HTMLInputElement).value;
    const time = ($("dlr-time") as HTMLInputElement).value;
    if (moment) moment.textContent = `重新指定的起课时间：${date} ${time}`;
    if (zone) zone.textContent = `时区 ${localZone()}`;
    return;
  }
  const now = localNow();
  if (moment) {
    moment.textContent = `当前起课时间：${now.year}年${now.month}月${now.day}日 ${pad(now.hour)}:${pad(now.minute)}`;
  }
  if (zone) zone.textContent = `当前本地时区 ${localZone()}`;
}

function renderTopics() {
  const row = $("dlr-topics");
  if (!row) return;
  row.innerHTML = TOPICS.map((id) => {
    const on = selectedTopic === id ? " is-on" : "";
    return `<button class="df-seg-btn df-chip${on}" type="button" data-topic="${id}">${topicLabel(id)}</button>`;
  }).join("");
}

function renderGender() {
  document.querySelectorAll<HTMLButtonElement>("[data-gender]").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.gender === selectedGender);
  });
}

function clearFieldErrors() {
  ["dlr-error-topic", "dlr-error-question", "dlr-error-time", "dlr-error"].forEach((id) => {
    const node = $(id);
    if (node) node.textContent = "";
  });
  ["dlr-question", "dlr-date", "dlr-time"].forEach((id) => $(id)?.classList.remove("is-invalid"));
}

function collectInput(): DaliurenInput | { error: string } {
  clearFieldErrors();
  let firstError = "";
  if (!selectedTopic) {
    setFieldError("dlr-error-topic", null, "请先选择占问主题。");
    firstError = "请先选择占问主题。";
  }
  const question = (($("dlr-question") as HTMLTextAreaElement).value || "").trim();
  let acceptedQuestion = question;
  if (selectedTopic) {
    const checked = validateQuestion(question, selectedTopic);
    if (!checked.ok) {
      setFieldError("dlr-error-question", $("dlr-question"), checked.message);
      if (!firstError) firstError = checked.message;
    } else {
      acceptedQuestion = checked.question;
    }
  }

  let year: number;
  let month: number;
  let day: number;
  let hour: number;
  let minute: number;
  if (!customTime) {
    const now = localNow();
    year = now.year;
    month = now.month;
    day = now.day;
    hour = now.hour;
    minute = now.minute;
  } else {
    const date = ($("dlr-date") as HTMLInputElement).value;
    const time = ($("dlr-time") as HTMLInputElement).value;
    if (!date || !time) {
      const more = $("dlr-time-more") as HTMLDetailsElement | null;
      if (more) more.open = true;
      setFieldError("dlr-error-time", $("dlr-date"), "请填写完整的起课日期与时间。");
      if (!firstError) firstError = "请填写完整的起课日期与时间。";
    }
    const [y, m, d] = date.split("-").map(Number);
    const [hh, mm] = time.split(":").map(Number);
    year = y;
    month = m;
    day = d;
    hour = hh;
    minute = mm;
  }

  if (firstError || !selectedTopic) return { error: firstError || "请先完成必填资料。" };
  return {
    year,
    month,
    day,
    hour,
    minute,
    timeZone: localZone(),
    customTime,
    topic: selectedTopic,
    question: acceptedQuestion,
    gender: selectedGender,
    natalYear: (($("dlr-natal-year") as HTMLInputElement).value || "").trim(),
    natalNote: (($("dlr-natal-note") as HTMLInputElement).value || "").trim()
  };
}

function showHome() {
  $("dlr-page")?.setAttribute("data-view", "home");
  const home = $("dlr-view-home");
  const result = $("dlr-view-result");
  if (home) home.hidden = false;
  if (result) result.hidden = true;
  notifySiteView("home");
}

function showResult() {
  $("dlr-page")?.setAttribute("data-view", "result");
  const home = $("dlr-view-home");
  const result = $("dlr-view-result");
  if (home) home.hidden = true;
  if (result) result.hidden = false;
  notifySiteView("result", { fromHistory: sessionStorage.getItem("ysame-view-origin") === "history" });
}

function renderCore(chart: DaliurenChart) {
  const root = $("dlr-core");
  if (!root) return;
  const sike = chart.sike.items
    .map(
      (item) => `
        <div class="dlr-card">
          <span>${escapeHtml(item.label)}</span>
          <strong>${escapeHtml(item.upper)}</strong>
          <em>下 ${escapeHtml(item.lower)} · ${escapeHtml(item.relation)}</em>
        </div>`
    )
    .join("");
  const sanchuan = chart.sanchuan.items
    .map(
      (item) => `
        <div class="dlr-card">
          <span>${escapeHtml(item.role)}</span>
          <strong>${escapeHtml(item.branch)}</strong>
          <em>${escapeHtml(item.liuQin)} · ${escapeHtml(item.tianJiang)}${item.xunKong ? " · 旬空" : ""}</em>
        </div>`
    )
    .join("");
  root.innerHTML = `
    <div class="dlr-sike" aria-label="四课">${sike}</div>
    <div class="dlr-sanchuan" aria-label="三传">${sanchuan}</div>
  `;
}

function renderBoard(chart: DaliurenChart) {
  const root = $("dlr-board");
  if (!root) return;
  root.innerHTML = BOARD_LAYOUT.map((earth) => {
    if (!earth) return `<div class="dlr-cell" aria-hidden="true"></div>`;
    const heaven = chart.tiandipan.earthToHeaven[earth];
    const general = chart.tianjiang.heavenToGeneral[heaven];
    const kong = chart.calendar.xunKong.includes(heaven) ? " is-kong" : "";
    return `
      <div class="dlr-cell${kong}" data-earth="${earth}">
        <b>${escapeHtml(heaven)}</b>
        <span>地 ${escapeHtml(earth)}</span>
        <em>${escapeHtml(general)}${kong ? " · 空" : ""}</em>
      </div>
    `;
  }).join("");
}

function renderHero(chart: DaliurenChart, report: DaliurenReport) {
  const hero = $("dlr-hero");
  const summary = $("dlr-summary");
  if (hero) {
    hero.innerHTML = `
      <p class="dlr-hero-name">${escapeHtml(report.headline)}</p>
      <p class="dlr-hero-note">${escapeHtml(report.headlineNote)}</p>
    `;
  }
  if (summary) {
    const timeLabel = chart.input.customTime ? "重新指定的起课时间" : "当前起课时间";
    summary.textContent = `${timeLabel} ${chart.calendar.solarText} ${chart.calendar.clockText} · ${chart.calendar.pillars.year} ${chart.calendar.pillars.month} ${chart.calendar.pillars.day} ${chart.calendar.pillars.hour} · ${chart.calendar.yueJiang.zhongqi}${chart.calendar.yueJiang.branch}将 · ${chart.calendar.occupyHour}时 · ${chart.calendar.dayNight}贵`;
  }
  renderCore(chart);
  renderBoard(chart);
}

function renderSection(report: DaliurenReport) {
  const chapter = $("dlr-chapter");
  const section = report.sections.find((item) => item.id === currentSection) || report.sections[0];
  if (!chapter || !section) return;
  chapter.innerHTML = `
    <h2>${escapeHtml(section.id)} ${escapeHtml(section.title)}</h2>
    ${section.paragraphs.map((text) => `<p>${escapeHtml(text)}</p>`).join("")}
  `;
  document.querySelectorAll<HTMLButtonElement>("#dlr-section-nav button").forEach((button) => {
    const on = button.dataset.section === section.id;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-selected", on ? "true" : "false");
  });
}

function renderRecords() {
  const list = $("dlr-record-list");
  const empty = $("dlr-record-empty");
  const clear = $("dlr-clear-records");
  const records = readDaliurenRecords();
  if (!list || !empty || !clear) return;
  empty.hidden = records.length > 0;
  clear.hidden = records.length === 0;
  list.innerHTML = records
    .map((item) => {
      const time = item.chart.input.customTime ? "重新指定的起课时间" : "当前起课时间";
      return `
        <div class="dlr-record">
          <button class="dlr-record-main" type="button" data-record="${escapeHtml(item.id)}">
            <strong>${escapeHtml(item.report.headline)}</strong><br />
            ${escapeHtml(time)} ${escapeHtml(item.chart.calendar.solarText)} ${escapeHtml(item.chart.calendar.clockText)} · ${escapeHtml(item.chart.analysis.topicLabel)}
          </button>
          <button class="df-quiet" type="button" data-delete="${escapeHtml(item.id)}">删除</button>
        </div>
      `;
    })
    .join("");
}

function openChart(chart: DaliurenChart, report: DaliurenReport, input: DaliurenInput) {
  currentChart = chart;
  currentReport = report;
  currentInput = input;
  currentSection = "01";
  showResult();
  renderHero(chart, report);
  renderSection(report);
}

function runCast(input: DaliurenInput) {
  const chart = castDaliuren(input);
  if (!chart.ok) {
    const error = $("dlr-error");
    if (error) error.textContent = chart.message;
    return;
  }
  const report = buildDaliurenReport(chart);
  saveDaliurenRecord(chart, report);
  renderRecords();
  openChart(chart, report, input);
}

export function initDaliurenApp() {
  fillNowInputs();
  renderMoment();
  renderTopics();
  renderGender();
  renderRecords();
  window.setInterval(() => {
    if (!customTime) renderMoment();
  }, 30000);

  $("dlr-topics")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-topic]");
    if (!button?.dataset.topic) return;
    selectedTopic = button.dataset.topic as TopicId;
    renderTopics();
  });

  document.querySelector("#dlr-natal-more")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-gender]");
    if (!button?.dataset.gender) return;
    selectedGender = selectedGender === button.dataset.gender ? "" : (button.dataset.gender as Gender);
    renderGender();
  });

  $("dlr-time-more")?.addEventListener("toggle", () => {
    const more = $("dlr-time-more") as HTMLDetailsElement;
    if (more.open) {
      const date = $("dlr-date") as HTMLInputElement | null;
      const time = $("dlr-time") as HTMLInputElement | null;
      if (!date?.value || !time?.value) fillNowInputs();
    }
    if (!more.open) customTime = false;
    renderMoment();
  });
  ["dlr-date", "dlr-time"].forEach((id) => {
    $(id)?.addEventListener("input", () => {
      customTime = true;
      renderMoment();
    });
    $(id)?.addEventListener("change", () => {
      customTime = true;
      renderMoment();
    });
  });

  const question = $("dlr-question") as HTMLTextAreaElement | null;
  question?.addEventListener("input", () => autosizeTextarea(question));

  $("dlr-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = collectInput();
    if ("error" in input) {
      const error = $("dlr-error");
      if (error) error.textContent = input.error;
      return;
    }
    runCast(input);
  });

  $("dlr-reset")?.addEventListener("click", () => {
    selectedTopic = "";
    selectedGender = "";
    customTime = false;
    const more = $("dlr-time-more") as HTMLDetailsElement | null;
    const natal = $("dlr-natal-more") as HTMLDetailsElement | null;
    if (more) more.open = false;
    if (natal) natal.open = false;
    ($("dlr-question") as HTMLTextAreaElement).value = "";
    ($("dlr-natal-year") as HTMLInputElement).value = "";
    ($("dlr-natal-note") as HTMLInputElement).value = "";
    fillNowInputs();
    renderMoment();
    renderTopics();
    renderGender();
    clearFieldErrors();
  });

  $("dlr-result-home")?.addEventListener("click", () => {
    showHome();
    renderRecords();
  });
  $("dlr-again")?.addEventListener("click", () => showHome());
  $("dlr-recalc")?.addEventListener("click", () => {
    if (!currentInput) return;
    const chart = castDaliuren(currentInput);
    const status = $("dlr-recalc-status");
    if (!chart.ok) {
      if (status) status.textContent = chart.message;
      return;
    }
    const report = buildDaliurenReport(chart);
    const same = currentReport?.headline === report.headline && currentChart?.sanchuan.chu === chart.sanchuan.chu;
    currentChart = chart;
    currentReport = report;
    renderHero(chart, report);
    renderSection(report);
    if (status) status.textContent = same ? "复核一致：四柱、月将、四课三传与报告均未变化。" : "复核结果与上次不同，已按同一输入重排。";
  });

  $("dlr-section-nav")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-section]");
    if (!button?.dataset.section || !currentReport) return;
    currentSection = button.dataset.section;
    renderSection(currentReport);
  });

  $("dlr-record-list")?.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const open = target.closest<HTMLButtonElement>("[data-record]");
    const del = target.closest<HTMLButtonElement>("[data-delete]");
    if (del?.dataset.delete) {
      deleteDaliurenRecord(del.dataset.delete);
      renderRecords();
      return;
    }
    if (open?.dataset.record) {
      const record = readDaliurenRecords().find((item) => item.id === open.dataset.record);
      if (record) openChart(record.chart, record.report, record.chart.input);
    }
  });

  $("dlr-clear-records")?.addEventListener("click", () => {
    clearDaliurenRecords();
    renderRecords();
  });
}

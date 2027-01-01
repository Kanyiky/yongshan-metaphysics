import { BOARD_GRID } from "../lib/qimen/data/palaces";
import { DEFAULT_TIME_ZONE, utcToZonedCivil } from "../lib/qimen/calendar";
import { castQimen } from "../lib/qimen/engine";
import { careerSubtypeLabel, topicLabel, validateQuestion } from "../lib/qimen/question-validator";
import { buildQimenReport } from "../lib/qimen/report";
import {
  clearQimenRecords,
  deleteQimenRecord,
  readQimenRecords,
  saveQimenRecord
} from "../lib/qimen/storage";
import type {
  CareerSubtype,
  PalaceId,
  QimenChart,
  QimenInput,
  QimenReport,
  TopicId,
  TravelDirection
} from "../lib/qimen/types";
import { autosizeTextarea, setFieldError } from "./divination-form";
import { notifySiteView } from "./site-nav";

const TOPICS: TopicId[] = ["career", "wealth", "love", "cooperation", "travel", "study", "other"];
const CAREER_SUBTYPES: CareerSubtype[] = ["job", "promotion", "jump", "startup", "business"];

let customTime = false;
let selectedTopic: TopicId | "" = "";
let selectedCareer: CareerSubtype | "" = "";
let currentChart: QimenChart | null = null;
let currentReport: QimenReport | null = null;
let currentInput: QimenInput | null = null;
let currentSection = "01";
let selectedPalace: PalaceId = 2;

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

function shanghaiNow() {
  return utcToZonedCivil(Date.now(), DEFAULT_TIME_ZONE);
}

function fillNowInputs() {
  const now = shanghaiNow();
  const date = $("qm-date") as HTMLInputElement | null;
  const time = $("qm-time") as HTMLInputElement | null;
  if (date) date.value = `${now.year}-${pad(now.month)}-${pad(now.day)}`;
  if (time) time.value = `${pad(now.hour)}:${pad(now.minute)}`;
}

function renderMoment() {
  const moment = $("qm-now-label");
  const zone = $("qm-zone-label");
  if (customTime) {
    const date = ($("qm-date") as HTMLInputElement).value;
    const time = ($("qm-time") as HTMLInputElement).value;
    if (moment) moment.textContent = `重新指定的起局时间：${date} ${time}`;
    if (zone) zone.textContent = `时区 ${DEFAULT_TIME_ZONE}`;
    return;
  }
  const now = shanghaiNow();
  if (moment) {
    moment.textContent = `当前起局时间：${now.year}年${now.month}月${now.day}日 ${pad(now.hour)}:${pad(now.minute)}`;
  }
  if (zone) zone.textContent = `默认时区 ${DEFAULT_TIME_ZONE}`;
}

function renderTopics() {
  const row = $("qm-topics");
  if (!row) return;
  row.innerHTML = TOPICS.map((id) => {
    const on = selectedTopic === id ? " is-on" : "";
    return `<button class="df-seg-btn df-chip${on}" type="button" data-topic="${id}">${topicLabel(id)}</button>`;
  }).join("");
}

function renderCareer() {
  const wrap = $("qm-career-wrap");
  const row = $("qm-career");
  if (wrap) wrap.hidden = selectedTopic !== "career";
  if (!row) return;
  row.innerHTML = CAREER_SUBTYPES.map((id) => {
    const on = selectedCareer === id ? " is-on" : "";
    return `<button class="df-seg-btn df-chip${on}" type="button" data-career="${id}">${careerSubtypeLabel(id)}</button>`;
  }).join("");
  const travel = $("qm-travel-wrap");
  if (travel) travel.hidden = selectedTopic !== "travel";
}

function clearFieldErrors() {
  ["qm-error-topic", "qm-error-career", "qm-error-question", "qm-error-time", "qm-error"].forEach((id) => {
    const node = $(id);
    if (node) node.textContent = "";
  });
  ["qm-question", "qm-date", "qm-time"].forEach((id) => $(id)?.classList.remove("is-invalid"));
}

function collectInput(): QimenInput | { error: string } {
  clearFieldErrors();
  let firstError = "";
  if (!selectedTopic) {
    setFieldError("qm-error-topic", null, "请先选择占问主题。");
    firstError = "请先选择占问主题。";
  }
  if (selectedTopic === "career" && !selectedCareer) {
    setFieldError("qm-error-career", null, "请选择事业细分子项。");
    if (!firstError) firstError = "请选择事业细分子项。";
  }
  const question = (($("qm-question") as HTMLTextAreaElement).value || "").trim();
  let acceptedQuestion = question;
  if (selectedTopic) {
    const checked = validateQuestion(question, selectedTopic);
    if (!checked.ok) {
      setFieldError("qm-error-question", $("qm-question"), checked.message);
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
    const now = shanghaiNow();
    year = now.year;
    month = now.month;
    day = now.day;
    hour = now.hour;
    minute = now.minute;
  } else {
    const date = ($("qm-date") as HTMLInputElement).value;
    const time = ($("qm-time") as HTMLInputElement).value;
    if (!date || !time) {
      const more = $("qm-time-more") as HTMLDetailsElement | null;
      if (more) more.open = true;
      setFieldError("qm-error-time", $("qm-date"), "请填写完整的起局日期与时间。");
      if (!firstError) firstError = "请填写完整的起局日期与时间。";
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
    timeZone: DEFAULT_TIME_ZONE,
    customTime,
    topic: selectedTopic,
    careerSubtype: selectedTopic === "career" ? selectedCareer : "",
    travelDirection: selectedTopic === "travel" ? ((($("qm-direction") as HTMLSelectElement).value || "") as TravelDirection | "") : "",
    question: acceptedQuestion
  };
}

function showHome() {
  $("qm-page")?.setAttribute("data-view", "home");
  const home = $("qm-view-home");
  const result = $("qm-view-result");
  if (home) home.hidden = false;
  if (result) result.hidden = true;
  notifySiteView("home");
}

function showResult() {
  $("qm-page")?.setAttribute("data-view", "result");
  const home = $("qm-view-home");
  const result = $("qm-view-result");
  if (home) home.hidden = true;
  if (result) result.hidden = false;
  notifySiteView("result", { fromHistory: sessionStorage.getItem("ysame-view-origin") === "history" });
}

function palaceMarks(chart: QimenChart, id: PalaceId) {
  const palace = chart.board.palaces[id];
  return [palace.kongWang ? "空" : "", palace.yiMa ? "马" : "", ...palace.patternMarks].filter(Boolean).join(" ");
}

function renderBoard(chart: QimenChart) {
  const root = $("qm-board");
  if (!root) return;
  root.innerHTML = BOARD_GRID.flat()
    .map((id) => {
      const palace = chart.board.palaces[id];
      const star = palace.hostedStar ? `${palace.star}·${palace.hostedStar}` : palace.star || "—";
      const stems = `天${palace.heavenStem || "—"}${palace.hostedStem && id !== 5 ? ` 寄${palace.hostedStem}` : ""} 地${palace.earthStem}`;
      return `
        <button class="qm-cell${id === 5 ? " is-center" : ""}${selectedPalace === id ? " is-on" : ""}" type="button" data-palace="${id}">
          <p class="qm-cell-name">${escapeHtml(palace.name)} · ${escapeHtml(palace.direction)}</p>
          <p class="qm-cell-god">${escapeHtml(palace.god || "寄宫")}</p>
          <p class="qm-cell-star">${escapeHtml(star)}</p>
          <p class="qm-cell-door">${escapeHtml(palace.door || "无门")}</p>
          <p class="qm-cell-stems">${escapeHtml(stems)}</p>
          <p class="qm-cell-marks">${escapeHtml(palaceMarks(chart, id) || "　")}</p>
        </button>
      `;
    })
    .join("");
}

function renderPalaceDetail(chart: QimenChart, id: PalaceId) {
  const detail = $("qm-board-detail");
  const palace = chart.board.palaces[id];
  if (!detail) return;
  const hosted = palace.hostedStem ? `中宫寄干 ${palace.hostedStem}。` : "";
  const hostedStar = palace.hostedStar ? `并见${palace.hostedStar}。` : "";
  detail.innerHTML = `
    <p><strong>${escapeHtml(palace.name)}</strong> · ${escapeHtml(palace.gua)} · ${escapeHtml(palace.direction)} · ${escapeHtml(palace.element)}</p>
    <p>八神 ${escapeHtml(palace.god || "—")}，九星 ${escapeHtml(palace.star || "—")}${escapeHtml(hostedStar)}，八门 ${escapeHtml(palace.door || "—")}。</p>
    <p>天盘干 ${escapeHtml(palace.heavenStem || "—")}，地盘干 ${escapeHtml(palace.earthStem)}。${escapeHtml(hosted)}</p>
    <p>${palace.kongWang ? "本宫逢旬空。" : "本宫不在旬空。"}${palace.yiMa ? "本宫临驿马。" : ""}${palace.patternMarks.length ? `格局：${escapeHtml(palace.patternMarks.join("、"))}。` : "本宫无额外格局标记。"}</p>
    ${id === 5 ? "<p>中五宫不入转盘环，天禽与中宫地盘干寄随坤二宫转动。</p>" : ""}
  `;
}

function renderHero(chart: QimenChart, report: QimenReport) {
  const hero = $("qm-hero");
  const summary = $("qm-summary");
  if (hero) {
    hero.innerHTML = `
      <p class="qm-hero-name">${escapeHtml(report.headline)}</p>
      <p class="qm-hero-note">${escapeHtml(report.headlineNote)}</p>
    `;
  }
  if (summary) {
    const timeLabel = chart.input.customTime ? "重新指定的起局时间" : "当前起局时间";
    summary.textContent = `${timeLabel} ${chart.calendar.solarText} ${chart.calendar.clockText} · ${chart.calendar.pillars.year} ${chart.calendar.pillars.month} ${chart.calendar.pillars.day} ${chart.calendar.pillars.hour} · ${chart.chaibu.jieqiName}${chart.chaibu.yuanLabel} · ${chart.chaibu.juLabel}`;
  }
  renderBoard(chart);
  renderPalaceDetail(chart, selectedPalace);
}

function renderSection(report: QimenReport) {
  const chapter = $("qm-chapter");
  const section = report.sections.find((item) => item.id === currentSection) || report.sections[0];
  if (!chapter || !section) return;
  chapter.innerHTML = `
    <h2>${escapeHtml(section.id)} ${escapeHtml(section.title)}</h2>
    ${section.paragraphs.map((text) => `<p>${escapeHtml(text)}</p>`).join("")}
  `;
  document.querySelectorAll<HTMLButtonElement>("#qm-section-nav button").forEach((button) => {
    const on = button.dataset.section === section.id;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-selected", on ? "true" : "false");
  });
}

function renderRecords() {
  const list = $("qm-record-list");
  const empty = $("qm-record-empty");
  const clear = $("qm-clear-records");
  const records = readQimenRecords();
  if (!list || !empty || !clear) return;
  empty.hidden = records.length > 0;
  clear.hidden = records.length === 0;
  list.innerHTML = records
    .map((item) => {
      const time = item.chart.input.customTime ? "重新指定的起局时间" : "当前起局时间";
      return `
        <div class="qm-record">
          <button class="qm-record-main" type="button" data-record="${escapeHtml(item.id)}">
            <strong>${escapeHtml(item.report.headline)}</strong><br />
            ${escapeHtml(time)} ${escapeHtml(item.chart.calendar.solarText)} ${escapeHtml(item.chart.calendar.clockText)} · ${escapeHtml(item.chart.analysis.topicLabel)}
          </button>
          <button class="df-quiet" type="button" data-delete="${escapeHtml(item.id)}">删除</button>
        </div>
      `;
    })
    .join("");
}

function openChart(chart: QimenChart, report: QimenReport, input: QimenInput) {
  currentChart = chart;
  currentReport = report;
  currentInput = input;
  currentSection = "03";
  selectedPalace = chart.board.zhi.zhiFuPalace;
  showResult();
  renderHero(chart, report);
  renderSection(report);
}

function runCast(input: QimenInput) {
  const chart = castQimen(input);
  if (!chart.ok) {
    const error = $("qm-error");
    if (error) error.textContent = chart.message;
    return;
  }
  const report = buildQimenReport(chart);
  saveQimenRecord(chart, report);
  renderRecords();
  openChart(chart, report, input);
}

export function initQimenApp() {
  fillNowInputs();
  renderMoment();
  renderTopics();
  renderCareer();
  renderRecords();
  window.setInterval(() => {
    if (!customTime) renderMoment();
  }, 30000);

  $("qm-topics")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-topic]");
    if (!button?.dataset.topic) return;
    selectedTopic = button.dataset.topic as TopicId;
    if (selectedTopic !== "career") selectedCareer = "";
    renderTopics();
    renderCareer();
  });

  $("qm-career")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-career]");
    if (!button?.dataset.career) return;
    selectedCareer = button.dataset.career as CareerSubtype;
    renderCareer();
  });

  $("qm-time-more")?.addEventListener("toggle", () => {
    const more = $("qm-time-more") as HTMLDetailsElement;
    if (more.open) {
      const date = $("qm-date") as HTMLInputElement | null;
      const time = $("qm-time") as HTMLInputElement | null;
      if (!date?.value || !time?.value) fillNowInputs();
    }
    if (!more.open) customTime = false;
    renderMoment();
  });
  ["qm-date", "qm-time"].forEach((id) => {
    $(id)?.addEventListener("input", () => {
      customTime = true;
      renderMoment();
    });
    $(id)?.addEventListener("change", () => {
      customTime = true;
      renderMoment();
    });
  });

  const question = $("qm-question") as HTMLTextAreaElement | null;
  question?.addEventListener("input", () => autosizeTextarea(question));

  $("qm-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = collectInput();
    if ("error" in input) {
      const error = $("qm-error");
      if (error) error.textContent = input.error;
      return;
    }
    runCast(input);
  });

  $("qm-reset")?.addEventListener("click", () => {
    selectedTopic = "";
    selectedCareer = "";
    customTime = false;
    const more = $("qm-time-more") as HTMLDetailsElement | null;
    if (more) more.open = false;
    ($("qm-question") as HTMLTextAreaElement).value = "";
    fillNowInputs();
    renderMoment();
    renderTopics();
    renderCareer();
    clearFieldErrors();
  });

  $("qm-result-home")?.addEventListener("click", () => {
    showHome();
    renderRecords();
  });
  $("qm-again")?.addEventListener("click", () => showHome());
  $("qm-recalc")?.addEventListener("click", () => {
    if (!currentInput) return;
    const chart = castQimen(currentInput);
    const status = $("qm-recalc-status");
    if (!chart.ok) {
      if (status) status.textContent = chart.message;
      return;
    }
    const report = buildQimenReport(chart);
    const same = currentReport?.plainText === report.plainText;
    currentChart = chart;
    currentReport = report;
    renderHero(chart, report);
    renderSection(report);
    if (status) status.textContent = same ? "复核一致：四柱、局数、值符值使与报告均未变化。" : "复核结果与上次不同，已按同一输入重排。";
  });

  $("qm-section-nav")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-section]");
    if (!button?.dataset.section || !currentReport) return;
    currentSection = button.dataset.section;
    renderSection(currentReport);
  });

  $("qm-board")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-palace]");
    if (!button?.dataset.palace || !currentChart) return;
    selectedPalace = Number(button.dataset.palace) as PalaceId;
    renderBoard(currentChart);
    renderPalaceDetail(currentChart, selectedPalace);
  });

  $("qm-record-list")?.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const open = target.closest<HTMLButtonElement>("[data-record]");
    const del = target.closest<HTMLButtonElement>("[data-delete]");
    if (del?.dataset.delete) {
      deleteQimenRecord(del.dataset.delete);
      renderRecords();
      return;
    }
    if (open?.dataset.record) {
      const record = readQimenRecords().find((item) => item.id === open.dataset.record);
      if (record) openChart(record.chart, record.report, record.chart.input);
    }
  });

  $("qm-clear-records")?.addEventListener("click", () => {
    clearQimenRecords();
    renderRecords();
  });
}

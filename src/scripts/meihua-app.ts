import { TOPICS, topicLabel, parsePositiveInteger } from "../lib/meihua/casting";
import { resolveCastingLunar, utcToZonedCivil } from "../lib/meihua/calendar";
import { divine } from "../lib/meihua/engine";
import { validateQuestion } from "../lib/meihua/question-validator";
import { readRecords, saveReading, verifyRecord } from "../lib/meihua/storage";
import type { CastInput, CastMethod, MeihuaReading, SavedMeihuaRecord, TopicId, Yao } from "../lib/meihua/types";
import { autosizeTextarea, detectLocalTimeZone, setFieldError } from "./divination-form";
import { notifySiteView } from "./site-nav";

const YAO_NAMES = ["初", "二", "三", "四", "五", "上"];
const PRIMARY_TOPICS: TopicId[] = ["career", "wealth", "love", "marriage", "study", "other"];
const MORE_TOPICS: TopicId[] = ["cooperation", "travel", "job", "business"];

let customTime = false;
let selectedTopic: TopicId | "" = "";

function $(id: string) {
  return document.getElementById(id);
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function currentMethod(): CastMethod {
  return document.querySelector<HTMLButtonElement>("[data-method].is-on")?.dataset.method === "number" ? "number" : "time";
}

function currentTopic(): TopicId | "" {
  return selectedTopic;
}

function localTimeZone() {
  return detectLocalTimeZone();
}

function readCivilNow() {
  return utcToZonedCivil(Date.now(), localTimeZone());
}

function fillNow() {
  const now = readCivilNow();
  const date = `${now.year}-${pad(now.month)}-${pad(now.day)}`;
  const time = `${pad(now.hour)}:${pad(now.minute)}`;
  const dateInput = $("mh-date") as HTMLInputElement | null;
  const timeInput = $("mh-time") as HTMLInputElement | null;
  if (dateInput) dateInput.value = date;
  if (timeInput) timeInput.value = time;
  renderMoment();
}

function parseDateTime(dateValue: string, timeValue: string) {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeValue);
  if (!dateMatch || !timeMatch) return null;
  return {
    year: Number(dateMatch[1]),
    month: Number(dateMatch[2]),
    day: Number(dateMatch[3]),
    hour: Number(timeMatch[1]),
    minute: Number(timeMatch[2])
  };
}

function activeCivil() {
  if (customTime) {
    return parseDateTime(($("mh-date") as HTMLInputElement).value, ($("mh-time") as HTMLInputElement).value);
  }
  return readCivilNow();
}

function renderMoment() {
  const civil = activeCivil() || readCivilNow();
  const zone = localTimeZone();
  const moment = $("mh-now-label");
  const lunar = $("mh-lunar-label");
  if (moment) {
    moment.textContent = customTime
      ? `自定义起卦时刻：${civil.year}年${civil.month}月${civil.day}日 ${pad(civil.hour)}:${pad(civil.minute)} · ${zone}`
      : `当前起卦时刻：${civil.year}年${civil.month}月${civil.day}日 ${pad(civil.hour)}:${pad(civil.minute)} · 本地时区`;
  }
  if (lunar) {
    try {
      const resolved = resolveCastingLunar(civil);
      lunar.textContent = `农历核对：${resolved.lunar.lunarText}${resolved.ziHourCrossed ? "（夜子时按次日取农历日）" : ""}`;
    } catch {
      lunar.textContent = "";
    }
  }
}

function clearFieldErrors() {
  ["mh-error-n1", "mh-error-n2", "mh-error-n3", "mh-error-topic", "mh-error-question", "mh-error-time", "mh-error"].forEach((id) => {
    const node = $(id);
    if (node) node.textContent = "";
  });
  ["mh-n1", "mh-n2", "mh-n3", "mh-question", "mh-date", "mh-time"].forEach((id) => {
    $(id)?.classList.remove("is-invalid");
  });
}

function composedQuestion() {
  const question = (($("mh-question") as HTMLTextAreaElement).value || "").trim();
  const custom = (($("mh-topic-custom") as HTMLInputElement | null)?.value || "").trim();
  if (selectedTopic === "other" && custom) {
    return question ? `${custom}。${question}` : custom;
  }
  return question;
}

function collectInput(): CastInput | { error: string; field?: string } {
  clearFieldErrors();
  let firstError = "";
  const topic = currentTopic();
  if (!topic) {
    setFieldError("mh-error-topic", null, "请先选择占问主题。");
    firstError = "请先选择占问主题。";
  }
  const question = composedQuestion();
  let acceptedQuestion = question;
  if (topic) {
    const checked = validateQuestion(question, topic);
    if (!checked.ok) {
      setFieldError("mh-error-question", $("mh-question"), checked.message);
      if (!firstError) firstError = checked.message;
    } else {
      acceptedQuestion = checked.question;
    }
  }
  const timeZone = localTimeZone();
  if (currentMethod() === "time") {
    if (!customTime) fillNow();
    const parsed = customTime
      ? parseDateTime(($("mh-date") as HTMLInputElement).value, ($("mh-time") as HTMLInputElement).value)
      : readCivilNow();
    if (!parsed) {
      const more = $("mh-time-more") as HTMLDetailsElement | null;
      if (more) more.open = true;
      setFieldError("mh-error-time", $("mh-date"), "请填写完整的公历日期和时间。");
      if (!firstError) firstError = "请填写完整的公历日期和时间。";
    }
    if (firstError || !parsed || !topic) return { error: firstError || "请先完成必填资料。", field: "time" };
    return {
      method: "time",
      ...parsed,
      timeZone,
      topic,
      question: acceptedQuestion
    };
  }
  const numbers = [
    { id: "mh-n1", errorId: "mh-error-n1", label: "上卦数字" },
    { id: "mh-n2", errorId: "mh-error-n2", label: "下卦数字" },
    { id: "mh-n3", errorId: "mh-error-n3", label: "动爻数字" }
  ] as const;
  numbers.forEach((item) => {
    const parsedNumber = parsePositiveInteger(($(item.id) as HTMLInputElement).value);
    if (!parsedNumber.ok) {
      const message = `${item.label}无效：${parsedNumber.message}`;
      setFieldError(item.errorId, $(item.id), message);
      if (!firstError) firstError = message;
    }
  });
  if (firstError || !topic) return { error: firstError || "请先完成必填资料。", field: "number" };
  const parsed = readCivilNow();
  return {
    method: "number",
    n1: ($("mh-n1") as HTMLInputElement).value,
    n2: ($("mh-n2") as HTMLInputElement).value,
    n3: ($("mh-n3") as HTMLInputElement).value,
    ...parsed,
    timeZone,
    topic,
    question: acceptedQuestion
  };
}

function yaoHtml(lines: Yao[], movingLine?: number) {
  return `<div class="mh-yao" aria-hidden="true">${lines
    .map((yao, index) => {
      const moving = movingLine === index + 1;
      const bar =
        yao === 1
          ? `<span class="mh-yao-line"></span>`
          : `<span class="mh-yao-yin"><span class="mh-yao-line"></span><span class="mh-yao-gap"></span><span class="mh-yao-line"></span></span>`;
      return `<div class="mh-yao-row${moving ? " is-moving" : ""}"><span class="mh-yao-label">${YAO_NAMES[index]}</span>${bar}<span class="mh-yao-mark">${moving ? "动" : ""}</span></div>`;
    })
    .join("")}</div>`;
}

function hexBoardHtml(reading: MeihuaReading) {
  const items = [
    { title: "本卦", hex: reading.ben, moving: reading.movingLine },
    { title: "互卦", hex: reading.hu, moving: undefined },
    { title: "变卦", hex: reading.bian, moving: undefined }
  ];
  return `<div class="mh-hex-board">${items
    .map(
      (item) => `
      <article class="mh-hex">
        <h3>${item.title} · ${item.hex.fullName}</h3>
        ${yaoHtml(item.hex.lines, item.moving)}
        <p>上${item.hex.upper.name}${item.hex.upper.symbol} ${item.hex.upper.element} · 下${item.hex.lower.name}${item.hex.lower.symbol} ${item.hex.lower.element}</p>
      </article>`
    )
    .join("")}</div>`;
}

function chapterBody(reading: MeihuaReading, chapterId: string) {
  const chapter = reading.report.chapters.find((item) => item.id === chapterId) || reading.report.chapters[0];
  const paragraphs = chapter.paragraphs.map((text) => `<p>${text}</p>`).join("");
  if (chapter.id !== "01") {
    return `<h2>${chapter.id} ${chapter.title}</h2><div class="mh-prose${chapter.id === "02" ? " is-core" : ""}${chapter.id === "05" ? " is-advice" : ""}">${paragraphs}</div>`;
  }
  return `
    <h2>${chapter.id} ${chapter.title}</h2>
    <div class="mh-facts">${paragraphs}</div>
    ${hexBoardHtml(reading)}
  `;
}

function renderChapter(reading: MeihuaReading, chapterId: string) {
  const chapter = reading.report.chapters.find((item) => item.id === chapterId) || reading.report.chapters[0];
  const root = $("mh-chapter");
  if (!root || !chapter) return;
  root.dataset.chapter = chapter.id;
  root.innerHTML = chapterBody(reading, chapter.id);
  document.querySelectorAll<HTMLButtonElement>("#mh-section-nav button").forEach((button) => {
    const on = button.dataset.chapter === chapter.id;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-selected", on ? "true" : "false");
  });
}

function renderPrint(reading: MeihuaReading) {
  const root = $("mh-print-doc");
  if (!root) return;
  root.innerHTML = `
    <h1>梅花易数报告</h1>
    <p>${reading.ben.fullName} · 互 ${reading.hu.fullName} · 变 ${reading.bian.fullName}</p>
    ${reading.report.chapters
      .map((chapter) => {
        const extra = chapter.id === "01" ? hexBoardHtml(reading) : "";
        return `<h2>${chapter.id} ${chapter.title}</h2>${chapter.paragraphs.map((text) => `<p>${text}</p>`).join("")}${extra}`;
      })
      .join("")}
    <p>${reading.report.disclaimer}</p>
  `;
}

let currentReading: MeihuaReading | null = null;

function showResult(reading: MeihuaReading) {
  currentReading = reading;
  ($("mh-page") as HTMLElement).dataset.view = "result";
  ($("mh-view-home") as HTMLElement).hidden = true;
  ($("mh-view-result") as HTMLElement).hidden = false;
  renderChapter(reading, "01");
  renderPrint(reading);
  const disclaimer = $("mh-disclaimer");
  if (disclaimer) disclaimer.textContent = reading.report.disclaimer;
  const status = $("mh-recalc-status");
  if (status) status.textContent = "";
  window.scrollTo(0, 0);
  notifySiteView("result", { fromHistory: sessionStorage.getItem("ysame-view-origin") === "history" });
}

function showHome() {
  ($("mh-page") as HTMLElement).dataset.view = "home";
  ($("mh-view-home") as HTMLElement).hidden = false;
  ($("mh-view-result") as HTMLElement).hidden = true;
  renderRecords();
  notifySiteView("home");
}

function renderRecords() {
  const list = $("mh-record-list");
  const empty = $("mh-record-empty");
  if (!list || !empty) return;
  const records = readRecords();
  empty.hidden = records.length > 0;
  list.innerHTML = records
    .map(
      (record) => `
      <button class="mh-record" type="button" data-record="${record.id}">
        <span>${record.reading.ben.fullName} · ${topicLabel(record.reading.input.topic)}</span>
        <span>${record.reading.input.method === "time" ? "时间起卦" : "数字起卦"}</span>
      </button>`
    )
    .join("");
}

function openRecord(id: string) {
  const record = readRecords().find((item) => item.id === id);
  if (record) showResult(record.reading);
}

function renderTopicControls() {
  const topics = $("mh-topics");
  const more = $("mh-topic-more") as HTMLSelectElement | null;
  if (topics) {
    topics.innerHTML = PRIMARY_TOPICS.map((id) => {
      const item = TOPICS.find((topic) => topic.id === id);
      return `<button class="mh-topic df-chip" type="button" data-topic="${id}">${item?.label || id}</button>`;
    }).join("");
  }
  if (more) {
    more.innerHTML =
      `<option value="">合作、出行、求职、经营</option>` +
      MORE_TOPICS.map((id) => {
        const item = TOPICS.find((topic) => topic.id === id);
        return `<option value="${id}">${item?.label || id}</option>`;
      }).join("");
  }
}

function syncTopicUi() {
  document.querySelectorAll<HTMLButtonElement>(".mh-topic").forEach((item) => {
    item.classList.toggle("is-on", item.dataset.topic === selectedTopic);
  });
  const more = $("mh-topic-more") as HTMLSelectElement | null;
  if (more) more.value = MORE_TOPICS.includes(selectedTopic as TopicId) ? selectedTopic : "";
  const customWrap = $("mh-topic-custom-wrap");
  if (customWrap) customWrap.hidden = selectedTopic !== "other";
}

function syncQuestionScope() {
  const question = (($("mh-question") as HTMLTextAreaElement | null)?.value || "").trim();
  const scope = $("mh-question-scope");
  if (scope) scope.hidden = Boolean(question);
}

export function initMeihuaApp() {
  renderTopicControls();
  fillNow();
  renderRecords();
  syncQuestionScope();

  document.querySelectorAll<HTMLButtonElement>("[data-method]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-method]").forEach((item) => item.classList.remove("is-on"));
      button.classList.add("is-on");
      const numberMode = button.dataset.method === "number";
      ($("mh-time-fields") as HTMLElement).hidden = numberMode;
      ($("mh-number-fields") as HTMLElement).hidden = !numberMode;
    });
  });

  $("mh-topics")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(".mh-topic");
    if (!button?.dataset.topic) return;
    selectedTopic = button.dataset.topic as TopicId;
    syncTopicUi();
    setFieldError("mh-error-topic", null, "");
  });

  $("mh-topic-more")?.addEventListener("change", () => {
    const more = $("mh-topic-more") as HTMLSelectElement;
    selectedTopic = (more.value as TopicId) || "";
    syncTopicUi();
    setFieldError("mh-error-topic", null, "");
  });

  const markCustomTime = () => {
    customTime = true;
    renderMoment();
  };
  $("mh-date")?.addEventListener("change", markCustomTime);
  $("mh-time")?.addEventListener("change", markCustomTime);
  $("mh-time-more")?.addEventListener("toggle", () => {
    const more = $("mh-time-more") as HTMLDetailsElement;
    if (more.open && !customTime) fillNow();
  });

  const question = $("mh-question") as HTMLTextAreaElement | null;
  question?.addEventListener("input", () => {
    autosizeTextarea(question);
    syncQuestionScope();
    setFieldError("mh-error-question", question, "");
  });

  $("mh-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = $("mh-error");
    const input = collectInput();
    if ("error" in input) {
      if (error) error.textContent = "";
      return;
    }
    const result = divine(input);
    if (!result.ok) {
      if (error) error.textContent = result.message;
      return;
    }
    if (error) error.textContent = "";
    saveReading(result.reading);
    showResult(result.reading);
  });

  $("mh-reset")?.addEventListener("click", () => {
    ($("mh-form") as HTMLFormElement).reset();
    selectedTopic = "";
    customTime = false;
    const more = $("mh-time-more") as HTMLDetailsElement | null;
    if (more) more.open = false;
    syncTopicUi();
    fillNow();
    clearFieldErrors();
    const questionBox = $("mh-question") as HTMLTextAreaElement | null;
    if (questionBox) {
      questionBox.style.height = "";
      autosizeTextarea(questionBox);
    }
    syncQuestionScope();
    document.querySelectorAll("[data-method]").forEach((item) => item.classList.toggle("is-on", (item as HTMLElement).dataset.method === "time"));
    ($("mh-time-fields") as HTMLElement).hidden = false;
    ($("mh-number-fields") as HTMLElement).hidden = true;
  });

  $("mh-result-home")?.addEventListener("click", showHome);
  $("mh-section-nav")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-chapter]");
    if (!button || !currentReading) return;
    renderChapter(currentReading, button.dataset.chapter || "01");
  });
  $("mh-print")?.addEventListener("click", () => window.print());
  $("mh-recalc")?.addEventListener("click", () => {
    if (!currentReading) return;
    const result = divine(currentReading.input);
    const status = $("mh-recalc-status");
    if (!result.ok) {
      if (status) status.textContent = result.message;
      return;
    }
    const record: SavedMeihuaRecord = { id: "recalc", savedAt: "", reading: currentReading };
    const same = verifyRecord(record, result.reading);
    if (same) showResult(result.reading);
    if (status) status.textContent = same ? "重新计算与当前记录一致。" : "重新计算结果与当前记录不一致。";
  });
  $("mh-record-list")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-record]");
    if (button?.dataset.record) openRecord(button.dataset.record);
  });
}

import { TOPICS, topicLabel } from "../lib/meihua/casting";
import { utcToZonedCivil } from "../lib/meihua/calendar";
import { divine } from "../lib/meihua/engine";
import { validateQuestion } from "../lib/meihua/question-validator";
import { readRecords, saveReading, verifyRecord } from "../lib/meihua/storage";
import type { CastInput, CastMethod, MeihuaReading, SavedMeihuaRecord, TopicId, Yao } from "../lib/meihua/types";

const YAO_NAMES = ["初", "二", "三", "四", "五", "上"];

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
  return (document.querySelector<HTMLButtonElement>(".mh-topic.is-on")?.dataset.topic as TopicId) || "";
}

function fillNow() {
  const timeZone = (($("mh-timezone") as HTMLSelectElement | null)?.value) || "Asia/Shanghai";
  const now = utcToZonedCivil(Date.now(), timeZone);
  const date = `${now.year}-${pad(now.month)}-${pad(now.day)}`;
  const time = `${pad(now.hour)}:${pad(now.minute)}`;
  (($("mh-date") as HTMLInputElement).value = date);
  (($("mh-time") as HTMLInputElement).value = time);
  (($("mh-num-date") as HTMLInputElement).value = date);
  (($("mh-num-time") as HTMLInputElement).value = time);
  (($("mh-num-timezone") as HTMLSelectElement).value = timeZone);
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

function collectInput(): CastInput | { error: string } {
  const topic = currentTopic();
  if (!topic) return { error: "请先选择占问主题。" };
  const question = (($("mh-question") as HTMLTextAreaElement).value || "").trim();
  const checked = validateQuestion(question, topic);
  if (!checked.ok) return { error: checked.message };
  if (currentMethod() === "time") {
    const parsed = parseDateTime(($("mh-date") as HTMLInputElement).value, ($("mh-time") as HTMLInputElement).value);
    if (!parsed) return { error: "请填写完整的公历日期和时间。" };
    return {
      method: "time",
      ...parsed,
      timeZone: ($("mh-timezone") as HTMLSelectElement).value,
      topic,
      question
    };
  }
  const parsed = parseDateTime(($("mh-num-date") as HTMLInputElement).value, ($("mh-num-time") as HTMLInputElement).value);
  if (!parsed) return { error: "数字起卦仍需填写占问日期和时间，以便判断旺衰。" };
  return {
    method: "number",
    n1: ($("mh-n1") as HTMLInputElement).value,
    n2: ($("mh-n2") as HTMLInputElement).value,
    n3: ($("mh-n3") as HTMLInputElement).value,
    ...parsed,
    timeZone: ($("mh-num-timezone") as HTMLSelectElement).value,
    topic,
    question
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
}

function showHome() {
  ($("mh-page") as HTMLElement).dataset.view = "home";
  ($("mh-view-home") as HTMLElement).hidden = false;
  ($("mh-view-result") as HTMLElement).hidden = true;
  renderRecords();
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

export function initMeihuaApp() {
  const topics = $("mh-topics");
  if (topics) {
    topics.innerHTML = TOPICS.map(
      (item) => `<button class="mh-topic" type="button" data-topic="${item.id}">${item.label}</button>`
    ).join("");
  }
  fillNow();
  renderRecords();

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
    if (!button) return;
    document.querySelectorAll(".mh-topic").forEach((item) => item.classList.remove("is-on"));
    button.classList.add("is-on");
  });

  $("mh-now")?.addEventListener("click", fillNow);

  $("mh-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = $("mh-error");
    const input = collectInput();
    if ("error" in input) {
      if (error) error.textContent = input.error;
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
    document.querySelectorAll(".mh-topic").forEach((item) => item.classList.remove("is-on"));
    fillNow();
    const error = $("mh-error");
    if (error) error.textContent = "";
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

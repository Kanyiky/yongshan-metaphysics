import { resolveLiuyaoCalendar, utcToZonedCivil } from "../lib/liuyao/calendar";
import { LINE_LABELS, tossCoins } from "../lib/liuyao/casting";
import { divine } from "../lib/liuyao/engine";
import { validateQuestion } from "../lib/liuyao/question-validator";
import { readRecords, saveReading, verifyRecord } from "../lib/liuyao/storage";
import { TOPICS, topicLabel } from "../lib/liuyao/topics";
import type { CastMethod, CoinFace, GenderHint, LineValue, LiuyaoInput, LiuyaoReading, TopicId } from "../lib/liuyao/types";
import { autosizeTextarea, detectLocalTimeZone, setFieldError } from "./divination-form";
import { notifySiteView } from "./site-nav";

const YAO_NAMES = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];
/** 视觉自上而下：上爻在顶、初爻在底。底层数组仍是 [初爻 … 上爻]。 */
const VISUAL_YAO_INDEXES = [5, 4, 3, 2, 1, 0];
const PRIMARY_TOPICS: TopicId[] = ["career", "wealth", "love", "marriage", "study", "other"];
const MORE_TOPICS: TopicId[] = ["job", "cooperation", "travel", "health", "find"];
const MANUAL_OPTIONS: LineValue[] = [6, 7, 8, 9];

let customTime = false;
let selectedTopic: TopicId | "" = "";
let coinLines: Array<{ value: LineValue; coins: [CoinFace, CoinFace, CoinFace] } | null> = [null, null, null, null, null, null];
let currentReading: LiuyaoReading | null = null;

function $(id: string) {
  return document.getElementById(id);
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function currentMethod(): CastMethod {
  return document.querySelector<HTMLButtonElement>("[data-method].is-on")?.dataset.method === "manual" ? "manual" : "coins";
}

function localTimeZone() {
  return detectLocalTimeZone();
}

function readCivilNow() {
  return utcToZonedCivil(Date.now(), localTimeZone());
}

function fillNow() {
  const now = readCivilNow();
  const dateInput = $("ly-date") as HTMLInputElement | null;
  const timeInput = $("ly-time") as HTMLInputElement | null;
  if (dateInput) dateInput.value = `${now.year}-${pad(now.month)}-${pad(now.day)}`;
  if (timeInput) timeInput.value = `${pad(now.hour)}:${pad(now.minute)}`;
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
    return parseDateTime(($("ly-date") as HTMLInputElement).value, ($("ly-time") as HTMLInputElement).value);
  }
  return readCivilNow();
}

function renderMoment() {
  const civil = activeCivil() || readCivilNow();
  const zone = localTimeZone();
  const moment = $("ly-now-label");
  const lunar = $("ly-lunar-label");
  if (moment) {
    moment.textContent = customTime
      ? `自定义起卦时刻：${civil.year}年${civil.month}月${civil.day}日 ${pad(civil.hour)}:${pad(civil.minute)} · ${zone}`
      : `当前起卦时刻：${civil.year}年${civil.month}月${civil.day}日 ${pad(civil.hour)}:${pad(civil.minute)} · 本地时区`;
  }
  if (lunar) {
    try {
      const resolved = resolveLiuyaoCalendar(civil, zone);
      lunar.textContent = `历法核对：${resolved.lunarText} · ${resolved.monthJie}后${resolved.monthBranch}月 · 日${resolved.dayGanZhi}`;
    } catch {
      lunar.textContent = "";
    }
  }
}

function completedCount() {
  return coinLines.filter(Boolean).length;
}

function nextOpenIndex(values: Array<LineValue | null>) {
  return values.findIndex((item) => item == null);
}

function renderPreview(revealIndex: number | null = null) {
  const root = $("ly-preview");
  const step = $("ly-coin-step");
  if (!root) return;
  const method = currentMethod();
  const values = method === "coins" ? coinLines.map((item) => item?.value ?? null) : readManualValues();
  const done = values.filter((item) => item != null).length;
  const currentIndex = method === "coins" ? (done < 6 ? done : -1) : nextOpenIndex(values);
  if (step) {
    step.textContent = done >= 6 ? "六爻已齐，可以开始排盘。" : `当前：${YAO_NAMES[done]}（自下而上，已完成 ${done} / 6）`;
  }
  root.innerHTML = VISUAL_YAO_INDEXES.map((index) => {
    const name = YAO_NAMES[index];
    const value = values[index];
    const state = value == null ? (index === currentIndex ? "is-current" : "is-pending") : "is-done";
    const reveal = revealIndex === index ? " is-reveal" : "";
    const yin = value === 6 || value === 8;
    const bar = value == null ? "未定" : `<span class="ly-yao-mini${yin ? " is-yin" : ""}"></span>`;
    const label = value == null ? "未完成" : LINE_LABELS[value];
    return `<div class="ly-preview-row ${state}${reveal}" data-yao="${index}" data-yao-name="${name}"><span>${name}</span>${bar}<span>${label}</span></div>`;
  }).join("");
}

function renderManual() {
  const root = $("ly-manual");
  if (!root) return;
  root.innerHTML = VISUAL_YAO_INDEXES.map((index) => {
    const name = YAO_NAMES[index];
    return `
      <label class="ly-manual-row" data-yao="${index}">
        <span>${name}</span>
        <select class="df-control" data-manual="${index}">
          <option value="">请选择</option>
          ${MANUAL_OPTIONS.map((value) => `<option value="${value}">${LINE_LABELS[value]}</option>`).join("")}
        </select>
        <span></span>
      </label>`;
  }).join("");
}

function readManualValues(): Array<LineValue | null> {
  return YAO_NAMES.map((_, index) => {
    const select = document.querySelector<HTMLSelectElement>(`[data-manual="${index}"]`);
    const value = Number(select?.value);
    return value === 6 || value === 7 || value === 8 || value === 9 ? value : null;
  });
}

function renderCoins(coins?: [CoinFace, CoinFace, CoinFace]) {
  document.querySelectorAll<HTMLElement>(".ly-coin").forEach((coin, index) => {
    const face = coins?.[index];
    coin.classList.toggle("is-back", face === 2);
    coin.querySelector("span")!.textContent = face === 2 ? "背" : "文";
  });
}

function clearFieldErrors() {
  ["ly-error-topic", "ly-error-question", "ly-error-time", "ly-error"].forEach((id) => {
    const node = $(id);
    if (node) node.textContent = "";
  });
  ["ly-question", "ly-date", "ly-time"].forEach((id) => $(id)?.classList.remove("is-invalid"));
}

function composedQuestion() {
  const question = (($("ly-question") as HTMLTextAreaElement).value || "").trim();
  const custom = (($("ly-topic-custom") as HTMLInputElement | null)?.value || "").trim();
  if (selectedTopic === "other" && custom) return question ? `${custom}。${question}` : custom;
  return question;
}

function collectLines(): { ok: true; lines: LineValue[]; coins?: Array<[CoinFace, CoinFace, CoinFace] | null> } | { ok: false; message: string } {
  if (currentMethod() === "coins") {
    if (coinLines.some((item) => !item)) return { ok: false, message: "请先完成六次摇卦，再开始排盘。" };
    return {
      ok: true,
      lines: coinLines.map((item) => item!.value),
      coins: coinLines.map((item) => item!.coins)
    };
  }
  const values = readManualValues();
  if (values.some((item) => item == null)) return { ok: false, message: "请按初爻到上爻完成六爻选择。" };
  return { ok: true, lines: values as LineValue[] };
}

function collectInput(): LiuyaoInput | { error: string } {
  clearFieldErrors();
  let firstError = "";
  const packed = collectLines();
  if (!packed.ok) firstError = packed.message;
  const topic = selectedTopic;
  if (!topic) {
    setFieldError("ly-error-topic", null, "请先选择占问主题。");
    if (!firstError) firstError = "请先选择占问主题。";
  }
  const question = composedQuestion();
  let acceptedQuestion = question;
  if (topic) {
    const checked = validateQuestion(question, topic);
    if (!checked.ok) {
      setFieldError("ly-error-question", $("ly-question"), checked.message);
      if (!firstError) firstError = checked.message;
    } else {
      acceptedQuestion = checked.question;
    }
  }
  if (!customTime) fillNow();
  const parsed = customTime
    ? parseDateTime(($("ly-date") as HTMLInputElement).value, ($("ly-time") as HTMLInputElement).value)
    : readCivilNow();
  if (!parsed) {
    const more = $("ly-time-more") as HTMLDetailsElement | null;
    if (more) more.open = true;
    setFieldError("ly-error-time", $("ly-date"), "请填写完整的公历日期和时间。");
    if (!firstError) firstError = "请填写完整的公历日期和时间。";
  }
  if (firstError || !packed.ok || !topic || !parsed) return { error: firstError || "请先完成必填资料。" };
  return {
    method: currentMethod(),
    lines: packed.lines,
    coins: packed.coins,
    ...parsed,
    timeZone: localTimeZone(),
    topic,
    question: acceptedQuestion,
    gender: (($("ly-gender") as HTMLSelectElement | null)?.value as GenderHint) || "unspecified"
  };
}

function chartHtml(reading: LiuyaoReading) {
  const rows = reading.chart
    .slice()
    .reverse()
    .map((line) => {
      const marks = [line.shi ? "世" : "", line.ying ? "应" : "", line.moving ? "动" : ""].filter(Boolean).join(" ");
      const change = line.moving ? `${line.changedGanZhi}${line.changedRelative}` : "—";
      return `<tr>
        <td>${line.positionName}</td>
        <td>${line.yinYang}${line.moving ? "动" : ""}</td>
        <td>${line.spirit}</td>
        <td>${line.relative}</td>
        <td>${line.ganZhi}${line.element}</td>
        <td>${marks || "—"}</td>
        <td>${change}</td>
      </tr>`;
    })
    .join("");
  const hidden = reading.hidden.length
    ? `<p>伏神：${reading.hidden.map((item) => `${item.positionName}伏${item.ganZhi}${item.relative}，飞神${item.flyingGanZhi}${item.flyingRelative}，${item.relation}`).join("；")}</p>`
    : "";
  return `
    <p>${reading.ben.fullName} · ${reading.palace.palaceName}${reading.palace.palaceElement} · ${reading.palace.rank}</p>
    <p>月建${reading.calendar.monthBranch} · 日辰${reading.calendar.dayGanZhi} · 旬空${reading.calendar.voidBranches.join("、")} · 月破${reading.calendar.monthBreak}</p>
    <table class="ly-chart-table">
      <thead><tr><th>爻位</th><th>爻象</th><th>六神</th><th>六亲</th><th>纳甲</th><th>世应</th><th>变爻</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    ${hidden}
  `;
}

function chapterBody(reading: LiuyaoReading, chapterId: string) {
  const chapter = reading.report.chapters.find((item) => item.id === chapterId) || reading.report.chapters[0];
  const paragraphs = chapter.paragraphs.map((text) => `<p>${text}</p>`).join("");
  return `<h2>${chapter.id} ${chapter.title}</h2><div class="ly-prose${chapter.id === "02" ? " is-core" : ""}">${paragraphs}</div>`;
}

function renderChapter(reading: LiuyaoReading, chapterId: string) {
  const chapter = reading.report.chapters.find((item) => item.id === chapterId) || reading.report.chapters[0];
  const root = $("ly-chapter");
  if (!root || !chapter) return;
  root.dataset.chapter = chapter.id;
  root.innerHTML = chapterBody(reading, chapter.id);
  document.querySelectorAll<HTMLButtonElement>("#ly-section-nav button").forEach((button) => {
    const on = button.dataset.chapter === chapter.id;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-selected", on ? "true" : "false");
  });
}

function renderPrint(reading: LiuyaoReading) {
  const root = $("ly-print-doc");
  if (!root) return;
  root.innerHTML = `
    <h1>六爻预测报告</h1>
    <p>${reading.ben.fullName}${reading.movingPositions.length ? ` · 变 ${reading.bian.fullName}` : ""}</p>
    ${reading.report.chapters.map((chapter) => `<h2>${chapter.id} ${chapter.title}</h2>${chapter.paragraphs.map((text) => `<p>${text}</p>`).join("")}`).join("")}
    <h2>完整卦盘</h2>
    ${chartHtml(reading)}
    <p>${reading.report.disclaimer}</p>
  `;
}

function showResult(reading: LiuyaoReading) {
  currentReading = reading;
  ($("ly-page") as HTMLElement).dataset.view = "result";
  ($("ly-view-home") as HTMLElement).hidden = true;
  ($("ly-view-result") as HTMLElement).hidden = false;
  renderChapter(reading, "01");
  const board = $("ly-chart-board");
  if (board) board.innerHTML = chartHtml(reading);
  renderPrint(reading);
  const disclaimer = $("ly-disclaimer");
  if (disclaimer) disclaimer.textContent = reading.report.disclaimer;
  const status = $("ly-recalc-status");
  if (status) status.textContent = "";
  window.scrollTo(0, 0);
  notifySiteView("result", { fromHistory: sessionStorage.getItem("ysame-view-origin") === "history" });
}

function showHome() {
  ($("ly-page") as HTMLElement).dataset.view = "home";
  ($("ly-view-home") as HTMLElement).hidden = false;
  ($("ly-view-result") as HTMLElement).hidden = true;
  renderRecords();
  notifySiteView("home");
}

function renderRecords() {
  const list = $("ly-record-list");
  const empty = $("ly-record-empty");
  if (!list || !empty) return;
  const records = readRecords();
  empty.hidden = records.length > 0;
  list.innerHTML = records
    .map(
      (record) => `
      <button class="ly-record" type="button" data-record="${record.id}">
        <span>${record.reading.ben.fullName} · ${topicLabel(record.reading.input.topic)}</span>
        <span>${record.reading.input.method === "coins" ? "铜钱摇卦" : "手动录入"}</span>
      </button>`
    )
    .join("");
}

function renderTopicControls() {
  const topics = $("ly-topics");
  const more = $("ly-topic-more") as HTMLSelectElement | null;
  if (topics) {
    topics.innerHTML = PRIMARY_TOPICS.map((id) => {
      const item = TOPICS.find((topic) => topic.id === id);
      return `<button class="ly-topic df-chip" type="button" data-topic="${id}">${item?.label || id}</button>`;
    }).join("");
  }
  if (more) {
    more.innerHTML =
      `<option value="">求职、合作、出行、健康、寻人失物</option>` +
      MORE_TOPICS.map((id) => {
        const item = TOPICS.find((topic) => topic.id === id);
        return `<option value="${id}">${item?.label || id}</option>`;
      }).join("");
  }
}

function syncTopicUi() {
  document.querySelectorAll<HTMLButtonElement>(".ly-topic").forEach((item) => {
    item.classList.toggle("is-on", item.dataset.topic === selectedTopic);
  });
  const more = $("ly-topic-more") as HTMLSelectElement | null;
  if (more) more.value = MORE_TOPICS.includes(selectedTopic as TopicId) ? selectedTopic : "";
  const customWrap = $("ly-topic-custom-wrap");
  if (customWrap) customWrap.hidden = selectedTopic !== "other";
}

function syncQuestionScope() {
  const question = (($("ly-question") as HTMLTextAreaElement | null)?.value || "").trim();
  const scope = $("ly-question-scope");
  if (scope) scope.hidden = Boolean(question);
}

function resetCasting() {
  coinLines = [null, null, null, null, null, null];
  renderCoins();
  const result = $("ly-coin-result");
  if (result) result.textContent = "尚未摇卦。正面为字面朝上，反面为背。";
  document.querySelectorAll<HTMLSelectElement>("[data-manual]").forEach((select) => {
    select.value = "";
  });
  renderPreview();
}

export function initLiuyaoApp() {
  renderTopicControls();
  renderManual();
  fillNow();
  renderRecords();
  renderPreview();
  syncQuestionScope();

  document.querySelectorAll<HTMLButtonElement>("[data-method]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-method]").forEach((item) => item.classList.remove("is-on"));
      button.classList.add("is-on");
      const manual = button.dataset.method === "manual";
      ($("ly-coin-fields") as HTMLElement).hidden = manual;
      ($("ly-manual-fields") as HTMLElement).hidden = !manual;
      renderPreview();
    });
  });

  $("ly-toss")?.addEventListener("click", () => {
    const index = completedCount();
    if (index >= 6) return;
    const coins = tossCoins();
    document.querySelectorAll(".ly-coin").forEach((coin) => {
      coin.classList.remove("is-flip");
      void (coin as HTMLElement).offsetWidth;
      coin.classList.add("is-flip");
    });
    window.setTimeout(() => {
      const value = (coins[0] + coins[1] + coins[2]) as LineValue;
      coinLines[index] = { value, coins };
      renderCoins(coins);
      const result = $("ly-coin-result");
      if (result) {
        result.textContent = `${YAO_NAMES[index]}：${coins.map((face) => (face === 3 ? "正" : "反")).join("、")}，合计 ${value}，${LINE_LABELS[value]}。`;
      }
      renderPreview(index);
    }, 280);
  });

  $("ly-recast")?.addEventListener("click", () => {
    if (completedCount() === 0) return;
    if (!window.confirm("重新起卦会清除已完成的爻象，确定继续吗？")) return;
    resetCasting();
  });

  $("ly-manual")?.addEventListener("change", renderPreview);

  $("ly-topics")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(".ly-topic");
    if (!button?.dataset.topic) return;
    selectedTopic = button.dataset.topic as TopicId;
    syncTopicUi();
    setFieldError("ly-error-topic", null, "");
  });

  $("ly-topic-more")?.addEventListener("change", () => {
    selectedTopic = (($("ly-topic-more") as HTMLSelectElement).value as TopicId) || "";
    syncTopicUi();
    setFieldError("ly-error-topic", null, "");
  });

  const markCustomTime = () => {
    customTime = true;
    renderMoment();
  };
  $("ly-date")?.addEventListener("change", markCustomTime);
  $("ly-time")?.addEventListener("change", markCustomTime);
  $("ly-time-more")?.addEventListener("toggle", () => {
    const more = $("ly-time-more") as HTMLDetailsElement;
    if (more.open && !customTime) fillNow();
  });

  const question = $("ly-question") as HTMLTextAreaElement | null;
  question?.addEventListener("input", () => {
    autosizeTextarea(question);
    syncQuestionScope();
    setFieldError("ly-error-question", question, "");
  });

  $("ly-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = $("ly-error");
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

  $("ly-reset")?.addEventListener("click", () => {
    ($("ly-form") as HTMLFormElement).reset();
    selectedTopic = "";
    customTime = false;
    const more = $("ly-time-more") as HTMLDetailsElement | null;
    if (more) more.open = false;
    syncTopicUi();
    fillNow();
    clearFieldErrors();
    resetCasting();
    document.querySelectorAll("[data-method]").forEach((item) => item.classList.toggle("is-on", (item as HTMLElement).dataset.method === "coins"));
    ($("ly-coin-fields") as HTMLElement).hidden = false;
    ($("ly-manual-fields") as HTMLElement).hidden = true;
    syncQuestionScope();
  });

  $("ly-result-home")?.addEventListener("click", showHome);
  $("ly-section-nav")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-chapter]");
    if (!button || !currentReading) return;
    renderChapter(currentReading, button.dataset.chapter || "01");
  });
  $("ly-print")?.addEventListener("click", () => window.print());
  $("ly-recalc")?.addEventListener("click", () => {
    if (!currentReading) return;
    const result = divine(currentReading.input);
    const status = $("ly-recalc-status");
    if (!result.ok) {
      if (status) status.textContent = result.message;
      return;
    }
    const same = verifyRecord({ id: "recalc", savedAt: "", reading: currentReading }, result.reading);
    if (same) showResult(result.reading);
    if (status) status.textContent = same ? "重新计算与当前记录一致。" : "重新计算结果与当前记录不一致。";
  });
  $("ly-record-list")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-record]");
    if (!button?.dataset.record) return;
    const record = readRecords().find((item) => item.id === button.dataset.record);
    if (record) showResult(record.reading);
  });
}

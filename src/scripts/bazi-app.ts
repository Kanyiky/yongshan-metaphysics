import { BAZI_DRAFT_KEY, BAZI_STORAGE_KEY, YEAR_END, YEAR_START, escapeHtml, formatSavedAt } from "../data/bazi/constants";
import {
  daysInSolarMonth,
  formatShichen
} from "../lib/bazi/core";
import { baziEngine, createEmptyProfile } from "../lib/bazi/engine";
import { formatBirthplace, normalizeBirthplace } from "../lib/bazi/location";
import { LUNAR_DAYS, LUNAR_MONTHS, formatLunarDate, formatSolarDate, lunarYearLeapMonth } from "../lib/bazi/lunar";
import { PENDING_RULES } from "../lib/bazi/rules";
import type { BaziChartResult, BaziProfile, SavedBaziRecord } from "../lib/bazi/types";
import { $, $all, genderLabel } from "./bazi/dom";
import {
  firstCityIfSingle,
  hideSearchHits,
  loadCityDataset,
  locationFromSelection,
  parseHitToken,
  renderLocationControls,
  renderSearchHits
} from "./bazi/location-picker";
import { buildPrintDoc } from "./bazi/print-doc";
import { bindResultNav, createResultUiState, renderResultView } from "./bazi/result-view";

type ViewName = "home" | "result";
type HomeScroll = "top" | "form" | "records";
type PickerKind = "year" | "month" | "day";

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

function formatProfileDate(profile: BaziProfile) {
  if (profile.year === "" || profile.month === "" || profile.day === "") return "未填写";
  if (profile.calendar === "lunar") {
    return formatLunarDate(Number(profile.year), Number(profile.month), Number(profile.day), profile.leapMonth);
  }
  return formatSolarDate(Number(profile.year), Number(profile.month), Number(profile.day));
}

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
    hourUnknown: Boolean(raw.hourUnknown),
    location: normalizeBirthplace(raw.location)
  };
}

function pillarSummary(result: BaziChartResult) {
  const hour = result.pillars.hour ? `${result.pillars.hour.stem}${result.pillars.hour.branch}` : "未提供";
  return `${result.pillars.year.stem}${result.pillars.year.branch} ${result.pillars.month.stem}${result.pillars.month.branch} ${result.pillars.day.stem}${result.pillars.day.branch} ${hour}`;
}

function monthOptions(profile: BaziProfile) {
  if (profile.calendar === "solar") {
    return Array.from({ length: 12 }, (_, index) => ({ value: String(index + 1), leap: false, label: `${index + 1}月` }));
  }
  const leap = profile.year === "" ? 0 : lunarYearLeapMonth(Number(profile.year));
  const options: Array<{ value: string; leap: boolean; label: string }> = [];
  LUNAR_MONTHS.forEach((label, index) => {
    options.push({ value: String(index + 1), leap: false, label });
    if (leap === index + 1) options.push({ value: String(index + 1), leap: true, label: `闰${label}` });
  });
  return options;
}

function dayOptions(profile: BaziProfile) {
  if (profile.calendar === "lunar") {
    return LUNAR_DAYS.map((label, index) => ({ value: String(index + 1), label }));
  }
  const maxDay = daysInSolarMonth(Number(profile.year) || YEAR_END, Number(profile.month) || 1);
  return Array.from({ length: maxDay }, (_, index) => ({ value: String(index + 1), label: `${index + 1}日` }));
}

export function initBaziApp() {
  const page = $("#bz-page");
  if (!page) return;

  let view: ViewName = "home";
  let profile = createEmptyProfile();
  let result: BaziChartResult | null = null;
  let pendingAction: null | (() => void) = null;
  let pendingCalendar: BaziProfile["calendar"] | null = null;
  let submitting = false;
  let pickerKind: PickerKind | null = null;
  const ui = createResultUiState();
  let refreshNav: (() => void) | undefined;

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
    $(selector)?.scrollIntoView({ behavior: "smooth", block: "start" });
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

  function renderShichen() {
    const select = $("#bz-shichen") as HTMLSelectElement | null;
    if (!select) return;
    select.disabled = profile.hourUnknown;
    select.value = profile.hourUnknown ? "" : (profile.shichen || "");
  }

  function renderDateBoard() {
    const yearValue = $("#bz-year-value");
    const monthValue = $("#bz-month-value");
    const dayValue = $("#bz-day-value");
    const yearLabel = $("#bz-year-label");
    const monthLabel = $("#bz-month-label");
    const dayLabel = $("#bz-day-label");
    if (yearLabel) yearLabel.textContent = profile.calendar === "lunar" ? "农历年" : "年";
    if (monthLabel) monthLabel.textContent = profile.calendar === "lunar" ? "农历月" : "月";
    if (dayLabel) dayLabel.textContent = profile.calendar === "lunar" ? "农历日" : "日";
    if (yearValue) yearValue.textContent = profile.year === "" ? "请选择" : `${profile.year}年`;
    if (monthValue) {
      if (profile.month === "") monthValue.textContent = "请选择";
      else if (profile.calendar === "lunar") {
        monthValue.textContent = `${profile.leapMonth ? "闰" : ""}${LUNAR_MONTHS[Number(profile.month) - 1]}`;
      } else monthValue.textContent = `${profile.month}月`;
    }
    if (dayValue) {
      if (profile.day === "") dayValue.textContent = "请选择";
      else if (profile.calendar === "lunar") dayValue.textContent = LUNAR_DAYS[Number(profile.day) - 1] || String(profile.day);
      else dayValue.textContent = `${profile.day}日`;
    }
    $all(".bz-date-cell").forEach((cell) => {
      const kind = cell.dataset.picker;
      const filled = kind === "year" ? profile.year !== "" : kind === "month" ? profile.month !== "" : profile.day !== "";
      cell.classList.toggle("is-filled", filled);
    });
    const status = $("#bz-date-status");
    if (status) {
      const ready = profile.year !== "" && profile.month !== "" && profile.day !== "";
      status.hidden = !ready;
      status.textContent = ready ? `已选定 ${formatProfileDate(profile)}` : "";
    }
  }

  function renderRules() {
    const board = $("#bz-rule-board");
    if (!board || board.childElementCount) return;
    const rows = [
      ["真太阳时", "尚未接入", "当前不按出生地经度或均时差校正。"],
      ["子时换日", "待确认", "夜半子时是否提前更换日柱，规则尚未选定。"],
      ["年柱分界", "待确认", "立春换年或正月初一换年，尚未选定。"],
      ["月柱分界", "待确认", "十二节交接时刻如何取用，尚未选定。"],
      ["大运起运折算", "待确认", "三天折一年或细推时辰，尚未选定。"]
    ];
    board.innerHTML = rows.map(([name, status, note]) => `
      <div>
        <dt>${name}</dt>
        <dd><strong>${status}</strong><span>${note}</span></dd>
      </div>
    `).join("") + PENDING_RULES.filter((rule) => !["trueSolarTime", "ziHourDayChange", "yearPillarBoundary", "monthPillarJieqi", "dayunStartAge"].includes(rule.id)).map((rule) => `
      <div>
        <dt>${rule.name}</dt>
        <dd><strong>待确认</strong><span>${rule.note}</span></dd>
      </div>
    `).join("");
  }

  function renderPreview() {
    const title = $("#bz-preview-title");
    const body = $("#bz-preview-body");
    if (!body) return;
    const preview = baziEngine.previewSummary(profile);
    if (title) title.textContent = preview.ready ? "资料已齐 · 四柱待排" : "四柱待定";
    const dateReady = profile.year !== "" && profile.month !== "" && profile.day !== "";
    const dateText = dateReady ? formatProfileDate(profile) : "未填写";
    const timeText = profile.hourUnknown ? "时辰不详，时柱未提供" : formatShichen(profile.shichen, profile.hourUnknown);
    const hourPillar = $("#bz-preview-hour");
    if (hourPillar) hourPillar.textContent = profile.hourUnknown ? "未提供" : "待定";
    body.innerHTML = `
      <div><dt>称呼</dt><dd>${escapeHtml(profile.name || "未填写")}</dd></div>
      <div><dt>性别</dt><dd>${genderLabel(profile.gender)}</dd></div>
      <div><dt>历法与日期</dt><dd>${profile.calendar === "lunar" ? "农历" : "公历"} · ${dateText}</dd></div>
      <div><dt>出生时辰</dt><dd>${timeText}</dd></div>
      <div><dt>出生地</dt><dd>${escapeHtml(formatBirthplace(profile.location))}</dd></div>
      <p class="bz-preview-note">${escapeHtml(preview.lines[preview.lines.length - 1] || "")}</p>
    `;
  }

  function fillForm() {
    const nameInput = $("#bz-name") as HTMLInputElement | null;
    if (nameInput) nameInput.value = profile.name;
    $all("[data-gender]").forEach((btn) => btn.classList.toggle("is-on", btn.dataset.gender === profile.gender));
    $all("[data-calendar]").forEach((btn) => btn.classList.toggle("is-on", btn.dataset.calendar === profile.calendar));
    renderDateBoard();
    renderShichen();
    renderRules();
    renderLocationControls(profile.location || null);
    const placeSearch = $("#bz-place-search") as HTMLInputElement | null;
    if (placeSearch && !profile.location) placeSearch.value = "";
    const unknown = $("#bz-hour-unknown") as HTMLInputElement | null;
    if (unknown) unknown.checked = profile.hourUnknown;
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
    profile.name = nameInput?.value.trim() || "";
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
    setError("#bz-error-submit", "");
    const issues = baziEngine.validate(profile);
    issues.forEach((issue) => {
      if (issue.field === "gender") setError("#bz-error-gender", issue.message);
      if (issue.field === "date") setError("#bz-error-date", issue.message);
      if (issue.field === "time") setError("#bz-error-time", issue.message);
    });
    if (issues.length) setError("#bz-error-submit", "请先完成必填资料后再开始排盘。");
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
          <span>${genderLabel(record.profile.gender)} · ${formatProfileDate(normalizeProfile(record.profile))} · ${formatShichen(record.profile.shichen, record.profile.hourUnknown)} · ${escapeHtml(formatBirthplace(normalizeBirthplace(record.profile.location)))}</span>
          <em>最近排盘 ${formatSavedAt(record.savedAt)} · ${pillarSummary(record.result)}</em>
        </div>
        <button class="bz-text-link" type="button" data-open-record="${record.id}">打开</button>
        <button class="bz-text-link" type="button" data-del-record="${record.id}">删除</button>
      `;
      list.append(item);
    });
  }

  function renderResult() {
    if (!result) return;
    renderResultView(profile, result, ui);
    persistDraft();
    refreshNav?.();
  }

  function openPicker(kind: PickerKind) {
    pickerKind = kind;
    const picker = $("#bz-picker");
    const title = $("#bz-picker-title");
    const list = $("#bz-picker-list");
    if (!picker || !title || !list) return;
    title.textContent = kind === "year" ? "选择年份" : kind === "month" ? "选择月份" : "选择日期";
    if (kind === "year") {
      list.innerHTML = Array.from({ length: YEAR_END - YEAR_START + 1 }, (_, index) => {
        const year = YEAR_END - index;
        return `<button type="button" data-pick-year="${year}" class="${profile.year === year ? "is-on" : ""}">${year}年</button>`;
      }).join("");
    } else if (kind === "month") {
      list.innerHTML = monthOptions(profile).map((item) => {
        const on = profile.month === Number(item.value) && profile.leapMonth === item.leap;
        return `<button type="button" data-pick-month="${item.value}" data-leap="${item.leap ? "1" : "0"}" class="${on ? "is-on" : ""}">${item.label}</button>`;
      }).join("");
    } else {
      list.innerHTML = dayOptions(profile).map((item) => `
        <button type="button" data-pick-day="${item.value}" class="${profile.day === Number(item.value) ? "is-on" : ""}">${item.label}</button>
      `).join("");
    }
    picker.hidden = false;
  }

  function closePicker() {
    const picker = $("#bz-picker");
    if (picker) picker.hidden = true;
    pickerKind = null;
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

  function shiftDayun(step: number) {
    if (!result) return;
    const index = result.dayun.findIndex((item) => item.id === ui.selectedDayun);
    const next = result.dayun[Math.max(0, Math.min(result.dayun.length - 1, index + step))];
    if (!next) return;
    ui.selectedDayun = next.id;
    ui.selectedLiunian = "";
    renderResult();
  }

  function bind() {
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

    $("#bz-date-board")?.addEventListener("click", (event) => {
      const cell = (event.target as HTMLElement).closest("[data-picker]") as HTMLElement | null;
      if (!cell?.dataset.picker) return;
      openPicker(cell.dataset.picker as PickerKind);
    });

    $("#bz-picker-close")?.addEventListener("click", closePicker);
    $("#bz-picker")?.addEventListener("click", (event) => {
      if (event.target === $("#bz-picker")) closePicker();
      const yearBtn = (event.target as HTMLElement).closest("[data-pick-year]") as HTMLElement | null;
      if (yearBtn?.dataset.pickYear) {
        profile.year = Number(yearBtn.dataset.pickYear);
        if (profile.calendar === "lunar") {
          const leap = lunarYearLeapMonth(Number(profile.year));
          if (profile.leapMonth && leap !== Number(profile.month)) profile.leapMonth = false;
        }
        closePicker();
        fillForm();
        return;
      }
      const monthBtn = (event.target as HTMLElement).closest("[data-pick-month]") as HTMLElement | null;
      if (monthBtn?.dataset.pickMonth) {
        profile.month = Number(monthBtn.dataset.pickMonth);
        profile.leapMonth = monthBtn.dataset.leap === "1";
        const maxDay = profile.calendar === "lunar" ? 30 : daysInSolarMonth(Number(profile.year) || YEAR_END, Number(profile.month));
        if (profile.day !== "" && Number(profile.day) > maxDay) profile.day = "";
        closePicker();
        fillForm();
        return;
      }
      const dayBtn = (event.target as HTMLElement).closest("[data-pick-day]") as HTMLElement | null;
      if (dayBtn?.dataset.pickDay) {
        profile.day = Number(dayBtn.dataset.pickDay);
        closePicker();
        fillForm();
      }
    });

    $("#bz-shichen")?.addEventListener("change", () => {
      if (profile.hourUnknown) return;
      const select = $("#bz-shichen") as HTMLSelectElement | null;
      profile.shichen = select?.value || "";
      fillForm();
    });

    $("#bz-hour-unknown")?.addEventListener("change", () => {
      const unknown = $("#bz-hour-unknown") as HTMLInputElement | null;
      profile.hourUnknown = Boolean(unknown?.checked);
      if (profile.hourUnknown) profile.shichen = "";
      fillForm();
    });

    $("#bz-place-country")?.addEventListener("change", () => {
      const countryId = ($("#bz-place-country") as HTMLSelectElement | null)?.value || "";
      profile.location = countryId
        ? { country: "", countryId, province: "", provinceId: "", city: "", label: "" }
        : null;
      if (profile.location) {
        const country = ($("#bz-place-country") as HTMLSelectElement | null)?.selectedOptions[0]?.textContent || "";
        profile.location.country = country;
        profile.location.label = country;
      }
      fillForm();
    });

    $("#bz-place-region")?.addEventListener("change", () => {
      const countryId = ($("#bz-place-country") as HTMLSelectElement | null)?.value || "";
      const regionId = ($("#bz-place-region") as HTMLSelectElement | null)?.value || "";
      if (!countryId || !regionId) {
        if (profile.location) {
          profile.location.province = "";
          profile.location.provinceId = "";
          profile.location.city = "";
          profile.location.label = profile.location.country || "";
        }
        fillForm();
        return;
      }
      const single = firstCityIfSingle(countryId, regionId);
      if (single) {
        profile.location = single;
      } else {
        const country = ($("#bz-place-country") as HTMLSelectElement | null)?.selectedOptions[0]?.textContent || "";
        const region = ($("#bz-place-region") as HTMLSelectElement | null)?.selectedOptions[0]?.textContent || "";
        profile.location = {
          country,
          countryId,
          province: region,
          provinceId: regionId,
          city: "",
          label: `${country} · ${region}`
        };
      }
      fillForm();
    });

    $("#bz-place-city")?.addEventListener("change", () => {
      const countryId = ($("#bz-place-country") as HTMLSelectElement | null)?.value || "";
      const regionId = ($("#bz-place-region") as HTMLSelectElement | null)?.value || "";
      const cityIndex = ($("#bz-place-city") as HTMLSelectElement | null)?.value || "";
      profile.location = cityIndex === "" ? profile.location : locationFromSelection(countryId, regionId, Number(cityIndex));
      fillForm();
    });

    $("#bz-place-search")?.addEventListener("input", () => {
      const input = $("#bz-place-search") as HTMLInputElement | null;
      renderSearchHits(input?.value || "");
    });

    $("#bz-place-suggest")?.addEventListener("click", (event) => {
      const btn = (event.target as HTMLElement).closest("[data-place-hit]") as HTMLElement | null;
      if (!btn?.dataset.placeHit) return;
      const next = parseHitToken(btn.dataset.placeHit);
      if (!next) return;
      profile.location = next;
      const search = $("#bz-place-search") as HTMLInputElement | null;
      if (search) search.value = next.city;
      hideSearchHits();
      fillForm();
    });

    $("#bz-rules-toggle")?.addEventListener("click", () => {
      const panel = $("#bz-rules-panel");
      const toggle = $("#bz-rules-toggle");
      if (!panel || !toggle) return;
      const open = panel.hidden;
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    $("#bz-submit")?.addEventListener("click", () => {
      if (submitting) return;
      if (!validateForm()) return;
      submitting = true;
      const submit = $("#bz-submit") as HTMLButtonElement | null;
      if (submit) submit.disabled = true;
      const calc = $("#bz-calc");
      if (calc) calc.hidden = false;
      window.setTimeout(() => {
        const conversion = baziEngine.convertCalendar(profile);
        if (conversion) {
          profile.convertedSolar = conversion.solar;
          profile.convertedLunar = conversion.lunar;
        }
        result = baziEngine.assembleDemoChart(profile);
        Object.assign(ui, createResultUiState());
        persistDraft();
        if (calc) calc.hidden = true;
        submitting = false;
        if (submit) submit.disabled = false;
        go("result");
      }, 420);
    });

    $("#bz-reset")?.addEventListener("click", () => {
      openModal("重置后已填写的出生资料将清空。是否确认？", () => {
        profile = createEmptyProfile();
        fillForm();
        showToast("资料已重置。");
      });
    });

    $("#bz-result-home")?.addEventListener("click", () => go("home"));
    $("#bz-modal-cancel")?.addEventListener("click", () => closeModal(false));
    $("#bz-modal-ok")?.addEventListener("click", () => closeModal(true));

    page.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      if (target.closest("#bz-edit") || target.closest("#bz-again")) {
        go("home", false, "form");
        return;
      }
      if (target.closest("#bz-save") && result) {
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
        return;
      }
      if (target.closest("#bz-export") && result) {
        buildPrintDoc(profile, result);
        window.print();
        return;
      }
      const openId = target.closest("[data-open-record]") as HTMLElement | null;
      if (openId) {
        const record = readRecords().find((item) => item.id === openId.dataset.openRecord);
        if (!record) return;
        profile = normalizeProfile(record.profile);
        result = record.result;
        Object.assign(ui, createResultUiState());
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
        ui.openGanzhi = ui.openGanzhi === ganzhiBtn.dataset.ganzhi ? "" : ganzhiBtn.dataset.ganzhi;
        renderResult();
        return;
      }
      const wxBtn = target.closest("[data-wuxing]") as HTMLElement | null;
      if (wxBtn?.dataset.wuxing) {
        ui.openWuxing = ui.openWuxing === wxBtn.dataset.wuxing ? "" : wxBtn.dataset.wuxing;
        renderResult();
        return;
      }
      const godBtn = target.closest("[data-god]") as HTMLElement | null;
      if (godBtn?.dataset.god) {
        ui.openGod = ui.openGod === godBtn.dataset.god ? "" : godBtn.dataset.god;
        renderResult();
        return;
      }
      const relBtn = target.closest("[data-relation]") as HTMLElement | null;
      if (relBtn?.dataset.relation) {
        ui.openRelation = ui.openRelation === relBtn.dataset.relation ? "" : relBtn.dataset.relation;
        renderResult();
        return;
      }
      const toggle = target.closest("[data-toggle]") as HTMLElement | null;
      if (toggle?.dataset.toggle === "strength") {
        ui.strengthOpen = !ui.strengthOpen;
        renderResult();
        return;
      }
      if (toggle?.dataset.toggle === "pattern") {
        ui.patternOpen = !ui.patternOpen;
        renderResult();
        return;
      }
      const domainBtn = target.closest("[data-domain]") as HTMLElement | null;
      if (domainBtn?.dataset.domain) {
        ui.openDomain = domainBtn.dataset.domain;
        renderResult();
        return;
      }
      const dayunBtn = target.closest("[data-dayun]") as HTMLElement | null;
      if (dayunBtn?.dataset.dayun) {
        ui.selectedDayun = dayunBtn.dataset.dayun;
        ui.selectedLiunian = "";
        renderResult();
        return;
      }
      const shift = target.closest("[data-dayun-shift]") as HTMLElement | null;
      if (shift?.dataset.dayunShift) {
        shiftDayun(Number(shift.dataset.dayunShift));
        return;
      }
      const liunianBtn = target.closest("[data-liunian]") as HTMLElement | null;
      if (liunianBtn?.dataset.liunian) {
        ui.selectedLiunian = Number(liunianBtn.dataset.liunian);
        renderResult();
      }
    });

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
  refreshNav = bindResultNav();
  loadCityDataset()
    .then(() => {
      renderLocationControls(profile.location || null);
      const status = $("#bz-place-status");
      if (status && !profile.location?.city) {
        status.textContent = profile.location?.label
          ? `已选出生地：${formatBirthplace(profile.location)}`
          : "已选出生地：未填写";
      }
    })
    .catch((error) => {
      const status = $("#bz-place-status");
      const errorNode = $("#bz-error-place");
      if (status) status.textContent = "出生地数据未能加载，仍可继续排盘。";
      if (errorNode) errorNode.textContent = error instanceof Error ? error.message : "出生地数据加载失败。";
    });
  const hash = location.hash.replace("#", "");
  if (hash === "result" && result) {
    renderView("result");
  } else if (hash === "form" || hash === "records") {
    go("home", true, homeScrollFromHash(hash));
  } else {
    go("home", true);
  }
}

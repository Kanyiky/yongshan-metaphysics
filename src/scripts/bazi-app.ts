import {
  BAZI_DRAFT_KEY,
  BAZI_STORAGE_KEY,
  BRANCH_TERMS,
  LUNAR_DAYS,
  LUNAR_MONTHS,
  REPORT_CHAPTERS,
  STEM_TERMS,
  WUXING_EXPLAIN,
  daysInSolarMonth,
  formatSavedAt
} from "../data/bazi";
import { searchBaziRegions } from "../data/bazi-regions";
import {
  createEmptyProfile,
  getBaziPreviewResult,
  type BaziChartResult,
  type BaziPillar,
  type BaziProfile,
  type WuXing
} from "../lib/bazi-engine";

type ViewName = "home" | "form" | "result";

type SavedRecord = {
  id: string;
  savedAt: string;
  profile: BaziProfile;
  result: BaziChartResult;
};

const YEAR_START = 1920;
const YEAR_END = 2026;

function $(selector: string, root: ParentNode = document) {
  return root.querySelector(selector) as HTMLElement | null;
}

function $all(selector: string, root: ParentNode = document) {
  return Array.from(root.querySelectorAll(selector)) as HTMLElement[];
}

function cloneProfile(profile: BaziProfile): BaziProfile {
  return { ...profile };
}

function profilesEqual(a: BaziProfile, b: BaziProfile) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function readRecords(): SavedRecord[] {
  try {
    const raw = localStorage.getItem(BAZI_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRecords(records: SavedRecord[]) {
  localStorage.setItem(BAZI_STORAGE_KEY, JSON.stringify(records));
}

function genderLabel(gender: BaziProfile["gender"]) {
  if (gender === "male") return "男";
  if (gender === "female") return "女";
  return "未选择";
}

function calendarLabel(calendar: BaziProfile["calendar"]) {
  return calendar === "lunar" ? "农历" : "公历";
}

function formatProfileDate(profile: BaziProfile) {
  if (profile.year === "" || profile.month === "" || profile.day === "") return "未填写";
  if (profile.calendar === "lunar") {
    const leap = profile.leapMonth ? "闰" : "";
    return `农历 ${profile.year}年 ${leap}${LUNAR_MONTHS[Number(profile.month) - 1]} ${LUNAR_DAYS[Number(profile.day) - 1]}`;
  }
  return `公历 ${profile.year}年${profile.month}月${profile.day}日`;
}

function formatProfileTime(profile: BaziProfile) {
  if (profile.hourUnknown) return "时辰不详";
  if (profile.hour === "" || profile.minute === "") return "未填写";
  return `${String(profile.hour).padStart(2, "0")}时${String(profile.minute).padStart(2, "0")}分`;
}

function elementClass(element: string) {
  return `bz-${element}`;
}

export function initBaziApp() {
  const page = $("#bz-page");
  if (!page) return;

  let view: ViewName = "home";
  let profile = createEmptyProfile();
  let baseline = createEmptyProfile();
  let result: BaziChartResult | null = null;
  let dirtyFromResult = false;
  let pendingAction: null | (() => void) = null;
  let selectedDayun = "dy-4";
  let hiddenOpen = false;

  const views = {
    home: $("#bz-view-home"),
    form: $("#bz-view-form"),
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

  function setHash(next: ViewName, replace = false) {
    const hash = next === "home" ? "#home" : `#${next}`;
    if (replace) history.replaceState({ view: next }, "", hash);
    else history.pushState({ view: next }, "", hash);
  }

  function renderView(next: ViewName) {
    view = next;
    (Object.keys(views) as ViewName[]).forEach((key) => {
      const node = views[key];
      if (node) node.hidden = key !== next;
    });
    window.scrollTo(0, 0);
    if (toastEl) toastEl.hidden = true;
    if (next === "home") renderRecords();
    if (next === "form") fillForm();
    if (next === "result") renderResult();
  }

  function go(next: ViewName, replace = false) {
    setHash(next, replace);
    renderView(next);
  }

  function isDirty() {
    return !profilesEqual(profile, baseline);
  }

  function confirmIfDirty(message: string, action: () => void) {
    if (!isDirty()) {
      action();
      return;
    }
    pendingAction = action;
    if (modalText) modalText.textContent = message;
    if (modal) modal.hidden = false;
  }

  function closeModal(runPending: boolean) {
    if (modal) modal.hidden = true;
    const action = pendingAction;
    pendingAction = null;
    if (runPending && action) action();
  }

  function fillYearOptions() {
    const yearSelect = $("#bz-year") as HTMLSelectElement | null;
    if (!yearSelect || yearSelect.options.length > 1) return;
    for (let year = YEAR_END; year >= YEAR_START; year -= 1) {
      const option = document.createElement("option");
      option.value = String(year);
      option.textContent = `${year}年`;
      yearSelect.append(option);
    }
  }

  function fillMonthDayOptions() {
    const monthSelect = $("#bz-month") as HTMLSelectElement | null;
    const daySelect = $("#bz-day") as HTMLSelectElement | null;
    const monthLabel = $("#bz-month-label");
    const dayLabel = $("#bz-day-label");
    if (!monthSelect || !daySelect) return;

    const currentMonth = profile.month;
    const currentDay = profile.day;
    monthSelect.innerHTML = `<option value="">请选择</option>`;
    daySelect.innerHTML = `<option value="">请选择</option>`;

    if (profile.calendar === "lunar") {
      if (monthLabel) monthLabel.textContent = "农历月";
      if (dayLabel) dayLabel.textContent = "农历日";
      LUNAR_MONTHS.forEach((label, index) => {
        const option = document.createElement("option");
        option.value = String(index + 1);
        option.textContent = label;
        monthSelect.append(option);
      });
      LUNAR_DAYS.forEach((label, index) => {
        const option = document.createElement("option");
        option.value = String(index + 1);
        option.textContent = label;
        daySelect.append(option);
      });
    } else {
      if (monthLabel) monthLabel.textContent = "公历月";
      if (dayLabel) dayLabel.textContent = "公历日";
      for (let month = 1; month <= 12; month += 1) {
        const option = document.createElement("option");
        option.value = String(month);
        option.textContent = `${month}月`;
        monthSelect.append(option);
      }
      const year = Number(profile.year) || YEAR_END;
      const month = Number(profile.month) || 1;
      const maxDay = daysInSolarMonth(year, month);
      for (let day = 1; day <= maxDay; day += 1) {
        const option = document.createElement("option");
        option.value = String(day);
        option.textContent = `${day}日`;
        daySelect.append(option);
      }
    }

    monthSelect.value = currentMonth === "" ? "" : String(currentMonth);
    const maxDay = profile.calendar === "lunar" ? 30 : daysInSolarMonth(Number(profile.year) || YEAR_END, Number(profile.month) || 1);
    if (currentDay !== "" && Number(currentDay) > maxDay) profile.day = "";
    daySelect.value = profile.day === "" ? "" : String(profile.day);
  }

  function fillTimeOptions() {
    const hourSelect = $("#bz-hour") as HTMLSelectElement | null;
    const minuteSelect = $("#bz-minute") as HTMLSelectElement | null;
    if (!hourSelect || !minuteSelect) return;
    if (hourSelect.options.length <= 1) {
      for (let hour = 0; hour <= 23; hour += 1) {
        const option = document.createElement("option");
        option.value = String(hour);
        option.textContent = `${String(hour).padStart(2, "0")}时`;
        hourSelect.append(option);
      }
    }
    if (minuteSelect.options.length <= 1) {
      for (let minute = 0; minute <= 59; minute += 1) {
        const option = document.createElement("option");
        option.value = String(minute);
        option.textContent = `${String(minute).padStart(2, "0")}分`;
        minuteSelect.append(option);
      }
    }
  }

  function fillForm() {
    fillYearOptions();
    fillTimeOptions();
    const nameInput = $("#bz-name") as HTMLInputElement | null;
    if (nameInput) nameInput.value = profile.name;
    $all("[data-gender]").forEach((btn) => btn.classList.toggle("is-on", btn.dataset.gender === profile.gender));
    $all("[data-calendar]").forEach((btn) => btn.classList.toggle("is-on", btn.dataset.calendar === profile.calendar));
    const yearSelect = $("#bz-year") as HTMLSelectElement | null;
    if (yearSelect) yearSelect.value = profile.year === "" ? "" : String(profile.year);
    fillMonthDayOptions();
    const leapWrap = $("#bz-leap-wrap");
    const leapInput = $("#bz-leap") as HTMLInputElement | null;
    if (leapWrap) leapWrap.hidden = profile.calendar !== "lunar";
    if (leapInput) leapInput.checked = profile.leapMonth;
    const hourUnknown = $("#bz-hour-unknown") as HTMLInputElement | null;
    if (hourUnknown) hourUnknown.checked = profile.hourUnknown;
    const timeFields = $("#bz-time-fields");
    if (timeFields) timeFields.hidden = profile.hourUnknown;
    const hourSelect = $("#bz-hour") as HTMLSelectElement | null;
    const minuteSelect = $("#bz-minute") as HTMLSelectElement | null;
    if (hourSelect) {
      hourSelect.disabled = profile.hourUnknown;
      hourSelect.value = profile.hour === "" ? "" : String(profile.hour);
    }
    if (minuteSelect) {
      minuteSelect.disabled = profile.hourUnknown;
      minuteSelect.value = profile.minute === "" ? "" : String(profile.minute);
    }
    const hourStatus = $("#bz-hour-status");
    if (hourStatus) hourStatus.hidden = !profile.hourUnknown;
    const locationInput = $("#bz-location") as HTMLInputElement | null;
    if (locationInput) locationInput.value = profile.location;
    const selected = $("#bz-selected-place");
    if (selected) selected.textContent = profile.location ? `已选择：${profile.location}` : "尚未选择出生地点";
    const calendarNote = $("#bz-calendar-note");
    if (calendarNote) {
      calendarNote.textContent = profile.calendar === "lunar"
        ? "当前为农历记录。此处只做表单历法记录与结构校验，真实农历转干支规则待排盘引擎接入后统一配置。"
        : "当前为公历记录。日期将按公历闰年与每月天数校验。";
    }
    persistDraft();
  }

  function persistDraft() {
    sessionStorage.setItem(BAZI_DRAFT_KEY, JSON.stringify({ profile, result, dirtyFromResult, view }));
  }

  function collectForm() {
    const nameInput = $("#bz-name") as HTMLInputElement | null;
    const yearSelect = $("#bz-year") as HTMLSelectElement | null;
    const monthSelect = $("#bz-month") as HTMLSelectElement | null;
    const daySelect = $("#bz-day") as HTMLSelectElement | null;
    const hourSelect = $("#bz-hour") as HTMLSelectElement | null;
    const minuteSelect = $("#bz-minute") as HTMLSelectElement | null;
    const leapInput = $("#bz-leap") as HTMLInputElement | null;
    const hourUnknown = $("#bz-hour-unknown") as HTMLInputElement | null;
    const locationInput = $("#bz-location") as HTMLInputElement | null;
    profile.name = nameInput?.value.trim() || "";
    profile.year = yearSelect?.value ? Number(yearSelect.value) : "";
    profile.month = monthSelect?.value ? Number(monthSelect.value) : "";
    profile.day = daySelect?.value ? Number(daySelect.value) : "";
    profile.leapMonth = Boolean(leapInput?.checked);
    profile.hourUnknown = Boolean(hourUnknown?.checked);
    profile.hour = profile.hourUnknown || !hourSelect?.value ? "" : Number(hourSelect.value);
    profile.minute = profile.hourUnknown || !minuteSelect?.value ? "" : Number(minuteSelect.value);
    if (locationInput) profile.location = locationInput.value.trim() || profile.location;
  }

  function setError(id: string, message: string) {
    const node = $(id);
    if (node) node.textContent = message;
  }

  function validateForm() {
    collectForm();
    let ok = true;
    setError("#bz-error-gender", "");
    setError("#bz-error-date", "");
    setError("#bz-error-time", "");
    if (!profile.gender) {
      setError("#bz-error-gender", "请选择性别。");
      ok = false;
    }
    if (profile.year === "" || profile.month === "" || profile.day === "") {
      setError("#bz-error-date", "请完整选择出生年、月、日。");
      ok = false;
    } else if (profile.calendar === "solar") {
      const maxDay = daysInSolarMonth(Number(profile.year), Number(profile.month));
      if (Number(profile.month) < 1 || Number(profile.month) > 12 || Number(profile.day) < 1 || Number(profile.day) > maxDay) {
        setError("#bz-error-date", "公历日期不合法，请检查闰年与当月天数。");
        ok = false;
      }
    } else if (Number(profile.month) < 1 || Number(profile.month) > 12 || Number(profile.day) < 1 || Number(profile.day) > 30) {
      setError("#bz-error-date", "农历日期超出正月至腊月、初一至三十的范围。");
      ok = false;
    }
    if (!profile.hourUnknown && (profile.hour === "" || profile.minute === "")) {
      setError("#bz-error-time", "请选择出生时间，或勾选时辰不详。");
      ok = false;
    }
    return ok;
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
        <button class="bz-record-open" type="button" data-open-record="${record.id}">
          <strong>${record.profile.name || "未填写称呼"}</strong>
          <span>${genderLabel(record.profile.gender)} · ${formatProfileDate(record.profile)}</span>
          <em>保存于 ${formatSavedAt(record.savedAt)}</em>
        </button>
        <button class="bz-record-del" type="button" data-del-record="${record.id}">删除</button>
      `;
      list.append(item);
    });
  }

  function pillarCell(pillar: BaziPillar | null, field: "stem" | "branch" | "tenGod" | "hidden" | "nayin") {
    if (!pillar) return `<span class="bz-muted">时辰不详<br />未排时柱</span>`;
    if (field === "stem") {
      return `<button class="bz-pillar-btn ${elementClass(pillar.stemElement)}" type="button" data-term="stem:${pillar.stem}">${pillar.stem}</button>`;
    }
    if (field === "branch") {
      return `<button class="bz-pillar-btn ${elementClass(pillar.branchElement)}" type="button" data-term="branch:${pillar.branch}">${pillar.branch}</button>`;
    }
    if (field === "tenGod") return `${pillar.stemTenGod}<br />${pillar.branchTenGod}`;
    if (field === "hidden") {
      const text = pillar.hiddenStems.map((item) => `${item.stem}${item.tenGod}`).join(" ");
      return hiddenOpen ? text : "—";
    }
    return pillar.nayin;
  }

  function renderWuxingSvg(chart: BaziChartResult) {
    const total = chart.wuxing.reduce((sum, item) => sum + item.count, 0) || 1;
    const cx = 140;
    const cy = 140;
    const rings = chart.wuxing.map((item, index) => {
      const radius = 38 + index * 16;
      const ratio = item.count / total;
      const circ = 2 * Math.PI * radius;
      const dash = Math.max(8, circ * ratio);
      return `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${item.color}" stroke-opacity="0.9" stroke-width="7" stroke-dasharray="${dash} ${circ}" transform="rotate(-90 ${cx} ${cy})" />`;
    }).join("");
    return `<svg class="bz-wx-svg" viewBox="0 0 280 280" aria-hidden="true">${rings}<circle cx="${cx}" cy="${cy}" r="24" fill="#10243a" stroke="#c8ab76" stroke-opacity="0.4" /><text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="#f0ebdd" font-size="14">五行</text></svg>`;
  }

  function renderResult() {
    if (!result) {
      result = getBaziPreviewResult(profile);
    }
    const chart = result;
    const summary = $("#bz-summary");
    if (summary) {
      summary.innerHTML = `
        <div class="bz-summary-row"><span>姓名或称呼</span><strong>${profile.name || "未填写"}</strong></div>
        <div class="bz-summary-row"><span>性别</span><strong>${genderLabel(profile.gender)}</strong></div>
        <div class="bz-summary-row"><span>出生日期</span><strong>${formatProfileDate(profile)}</strong></div>
        <div class="bz-summary-row"><span>出生时间</span><strong>${formatProfileTime(profile)}</strong></div>
        <div class="bz-summary-row"><span>出生地点</span><strong>${profile.location || "未选择"}</strong></div>
      `;
    }

    const hiddenToggle = $("#bz-hidden-toggle");
    if (hiddenToggle) hiddenToggle.textContent = hiddenOpen ? "收起藏干" : "展开藏干";
    const hiddenDetail = $("#bz-hidden-detail");
    if (hiddenDetail) {
      hiddenDetail.hidden = !hiddenOpen;
      hiddenDetail.textContent = hiddenOpen ? "藏干已展开。演示结构中的藏干与十神仅用于展示层次，并非真实排盘结果。" : "";
    }

    const table = $("#bz-chart-body");
    if (table) {
      const hour = chart.pillars.hour;
      table.innerHTML = `
        <tr>
          <th>天干</th>
          <td>${pillarCell(chart.pillars.year, "stem")}</td>
          <td>${pillarCell(chart.pillars.month, "stem")}</td>
          <td class="is-day">${pillarCell(chart.pillars.day, "stem")}</td>
          <td>${pillarCell(hour, "stem")}</td>
        </tr>
        <tr>
          <th>地支</th>
          <td>${pillarCell(chart.pillars.year, "branch")}</td>
          <td>${pillarCell(chart.pillars.month, "branch")}</td>
          <td class="is-day">${pillarCell(chart.pillars.day, "branch")}</td>
          <td>${pillarCell(hour, "branch")}</td>
        </tr>
        <tr>
          <th>十神</th>
          <td>${pillarCell(chart.pillars.year, "tenGod")}</td>
          <td>${pillarCell(chart.pillars.month, "tenGod")}</td>
          <td class="is-day">${pillarCell(chart.pillars.day, "tenGod")}</td>
          <td>${pillarCell(hour, "tenGod")}</td>
        </tr>
        <tr>
          <th>藏干</th>
          <td>${pillarCell(chart.pillars.year, "hidden")}</td>
          <td>${pillarCell(chart.pillars.month, "hidden")}</td>
          <td class="is-day">${pillarCell(chart.pillars.day, "hidden")}</td>
          <td>${pillarCell(hour, "hidden")}</td>
        </tr>
        <tr>
          <th>纳音</th>
          <td>${pillarCell(chart.pillars.year, "nayin")}</td>
          <td>${pillarCell(chart.pillars.month, "nayin")}</td>
          <td class="is-day">${pillarCell(chart.pillars.day, "nayin")}</td>
          <td>${pillarCell(hour, "nayin")}</td>
        </tr>
      `;
    }

    const wx = $("#bz-wuxing");
    if (wx) {
      const max = Math.max(...chart.wuxing.map((item) => item.count), 1);
      wx.innerHTML = `
        ${renderWuxingSvg(chart)}
        <div class="bz-wx-list">
          ${chart.wuxing.map((item) => `
            <button class="bz-wx-btn" type="button" data-wuxing="${item.key}">
              <strong class="${elementClass(item.key)}">${item.name}</strong>
              <span class="bz-wx-bar"><i style="width:${(item.count / max) * 100}%;background:${item.color}"></i></span>
              <em>${item.count}</em>
            </button>
          `).join("")}
        </div>
      `;
    }

    const dayun = $("#bz-dayun-track");
    if (dayun) {
      dayun.innerHTML = chart.dayun.map((stage) => `
        <button class="bz-dayun-btn${stage.id === selectedDayun ? " is-on" : ""}" type="button" data-dayun="${stage.id}">
          <strong>${stage.ganzhi}</strong>
          <span>起运 ${stage.startAge} 岁</span>
          <span>${stage.startYear}–${stage.endYear}</span>
          <span>${stage.status === "current" ? "当前阶段（演示）" : stage.status === "past" ? "已过（演示）" : "未至（演示）"}</span>
        </button>
      `).join("");
    }
    renderLiunian(chart);
    renderOther(chart);
    renderReport();
  }

  function renderLiunian(chart: BaziChartResult) {
    const box = $("#bz-liunian");
    const stage = chart.dayun.find((item) => item.id === selectedDayun) || chart.dayun[0];
    if (!box || !stage) return;
    box.innerHTML = stage.liunian.map((item) => `
      <div>${item.year}年 · ${item.ganzhi}<br />${item.age} 岁（演示）</div>
    `).join("");
  }

  function renderOther(chart: BaziChartResult) {
    const box = $("#bz-other");
    if (!box) return;
    box.innerHTML = `
      <article>
        <h3>十神配置一览</h3>
        <ul>${chart.tenGods.map((item) => `<li>${item.pillar}：天干 ${item.stem}；地支 ${item.branch}</li>`).join("")}</ul>
      </article>
      <article>
        <h3>藏干明细</h3>
        <ul>${chart.hiddenStemDetails.map((item) => `<li>${item.pillar}：${item.items.map((stem) => `${stem.stem}（${stem.tenGod}）`).join("、")}</li>`).join("")}</ul>
      </article>
      <article>
        <h3>五行生克关系</h3>
        <ul>${chart.relations.map((item) => `<li>${item.title}：${item.detail}</li>`).join("")}</ul>
      </article>
      <article>
        <h3>四柱纳音</h3>
        <ul>${chart.nayin.map((item) => `<li>${item.pillar}：${item.value}</li>`).join("")}</ul>
      </article>
    `;
  }

  function renderReport() {
    const box = $("#bz-report");
    if (!box) return;
    box.innerHTML = REPORT_CHAPTERS.map((chapter) => `
      <section class="bz-report-chapter" id="bz-report-${chapter.id}">
        <h2>${chapter.id} ${chapter.title}</h2>
        ${chapter.body.map((paragraph) => `<p>${paragraph}</p>`).join("")}
      </section>
    `).join("");
  }

  function showTerm(kind: "stem" | "branch", name: string) {
    const term = kind === "stem" ? STEM_TERMS[name] : BRANCH_TERMS[name];
    const panel = $("#bz-term");
    if (!term || !panel) return;
    panel.hidden = false;
    panel.innerHTML = `<strong>${term.name}</strong> · ${term.kind === "stem" ? "天干" : "地支"} · ${term.yinyang}${term.elementName}<br />方位：${term.direction}　季节：${term.season}<br />${term.summary}`;
  }

  function bind() {
    $("#bz-start")?.addEventListener("click", () => {
      baseline = cloneProfile(profile);
      dirtyFromResult = false;
      go("form");
    });

    $("#bz-back-home")?.addEventListener("click", (event) => {
      if (view === "form" && isDirty()) {
        event.preventDefault();
        confirmIfDirty("出生资料已修改但尚未确认排盘，离开后未保存的修改将丢失。是否继续返回？", () => {
          window.location.href = "/divination/";
        });
      }
    });

    $("#bz-form-back")?.addEventListener("click", () => {
      confirmIfDirty("出生资料已修改但尚未确认排盘，返回后未保存的修改将丢失。是否继续？", () => go("home"));
    });

    $("#bz-name")?.addEventListener("input", () => {
      collectForm();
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
        const next = (btn.dataset.calendar as BaziProfile["calendar"]) || "solar";
        if (next !== profile.calendar) {
          profile.calendar = next;
          profile.month = "";
          profile.day = "";
          profile.leapMonth = false;
          showToast("历法已切换，请重新选择月、日。当前不会自动换算公历与农历。");
        }
        fillForm();
      });
    });

    $("#bz-year")?.addEventListener("change", () => {
      collectForm();
      fillMonthDayOptions();
      persistDraft();
    });
    $("#bz-month")?.addEventListener("change", () => {
      collectForm();
      fillMonthDayOptions();
      persistDraft();
    });
    $("#bz-day")?.addEventListener("change", () => {
      collectForm();
      persistDraft();
    });
    $("#bz-leap")?.addEventListener("change", () => {
      collectForm();
      persistDraft();
    });
    $("#bz-hour")?.addEventListener("change", () => {
      collectForm();
      persistDraft();
    });
    $("#bz-minute")?.addEventListener("change", () => {
      collectForm();
      persistDraft();
    });
    $("#bz-hour-unknown")?.addEventListener("change", () => {
      collectForm();
      if (profile.hourUnknown) {
        profile.hour = "";
        profile.minute = "";
      }
      fillForm();
    });

    const locationInput = $("#bz-location") as HTMLInputElement | null;
    const suggest = $("#bz-suggest-list");
    locationInput?.addEventListener("input", () => {
      const matches = searchBaziRegions(locationInput.value, 10);
      if (!suggest) return;
      suggest.hidden = matches.length === 0;
      suggest.innerHTML = matches.map((item) => `<button type="button" data-place="${item.label}">${item.label}</button>`).join("");
    });
    locationInput?.addEventListener("focus", () => {
      const matches = searchBaziRegions(locationInput.value, 10);
      if (!suggest) return;
      suggest.hidden = false;
      suggest.innerHTML = matches.map((item) => `<button type="button" data-place="${item.label}">${item.label}</button>`).join("");
    });
    suggest?.addEventListener("click", (event) => {
      const target = (event.target as HTMLElement).closest("[data-place]") as HTMLElement | null;
      if (!target || !locationInput) return;
      profile.location = target.dataset.place || "";
      locationInput.value = profile.location;
      suggest.hidden = true;
      fillForm();
    });
    $("#bz-confirm-place")?.addEventListener("click", () => {
      collectForm();
      const typed = locationInput?.value.trim() || "";
      if (!typed) {
        showToast("请先输入或选择出生地点。");
        return;
      }
      profile.location = typed;
      fillForm();
      showToast("出生地点已记录。地点仅作记录，不换算经纬度。");
    });

    $("#bz-submit")?.addEventListener("click", () => {
      if (!validateForm()) return;
      result = getBaziPreviewResult(profile);
      baseline = cloneProfile(profile);
      dirtyFromResult = false;
      selectedDayun = "dy-4";
      hiddenOpen = false;
      persistDraft();
      go("result");
    });

    $("#bz-clear")?.addEventListener("click", () => {
      confirmIfDirty("清空后已填写的出生资料将丢失。是否确认清空？", () => {
        profile = createEmptyProfile();
        baseline = createEmptyProfile();
        fillForm();
        showToast("资料已清空。");
      });
      if (!isDirty()) {
        profile = createEmptyProfile();
        baseline = createEmptyProfile();
        fillForm();
        showToast("资料已清空。");
      }
    });

    $("#bz-edit")?.addEventListener("click", () => {
      baseline = cloneProfile(profile);
      dirtyFromResult = true;
      go("form");
    });

    $("#bz-save")?.addEventListener("click", () => {
      if (!result) result = getBaziPreviewResult(profile);
      const records = readRecords();
      records.unshift({
        id: `bz-${Date.now()}`,
        savedAt: new Date().toISOString(),
        profile: cloneProfile(profile),
        result
      });
      writeRecords(records);
      showToast("命盘已保存，可在「我的排盘记录」中重新打开。");
    });

    $("#bz-again")?.addEventListener("click", () => {
      baseline = cloneProfile(profile);
      go("form");
    });

    $("#bz-result-home")?.addEventListener("click", () => go("home"));

    page.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      const openId = target.closest("[data-open-record]") as HTMLElement | null;
      if (openId) {
        const record = readRecords().find((item) => item.id === openId.dataset.openRecord);
        if (!record) return;
        profile = cloneProfile(record.profile);
        result = record.result;
        baseline = cloneProfile(profile);
        go("result");
        return;
      }
      const delId = target.closest("[data-del-record]") as HTMLElement | null;
      if (delId) {
        writeRecords(readRecords().filter((item) => item.id !== delId.dataset.delRecord));
        renderRecords();
        showToast("已删除该条排盘记录。");
        return;
      }
      const termBtn = target.closest("[data-term]") as HTMLElement | null;
      if (termBtn?.dataset.term) {
        const [kind, name] = termBtn.dataset.term.split(":");
        showTerm(kind as "stem" | "branch", name);
        return;
      }
      if (target.closest("[data-toggle-hidden]")) {
        hiddenOpen = !hiddenOpen;
        renderResult();
        const toggle = $("#bz-hidden-toggle");
        if (toggle) toggle.textContent = hiddenOpen ? "收起藏干" : "展开藏干";
        const detail = $("#bz-hidden-detail");
        if (detail) {
          detail.hidden = !hiddenOpen;
          detail.textContent = hiddenOpen ? "藏干已展开。演示结构中的藏干与十神仅用于展示层次，并非真实排盘结果。" : "";
        }
        return;
      }
      const wxBtn = target.closest("[data-wuxing]") as HTMLElement | null;
      if (wxBtn?.dataset.wuxing) {
        const info = WUXING_EXPLAIN[wxBtn.dataset.wuxing as WuXing];
        const panel = $("#bz-wx-detail");
        if (panel && info) {
          panel.hidden = false;
          panel.innerHTML = `<strong>${info.name}</strong>　季节：${info.season}　方位：${info.direction}<br />${info.nature}<br />相生：${info.generate}　相克：${info.restrain}<br />旺衰信息将在真实排盘计算模块接入后显示。`;
        }
        return;
      }
      const dayunBtn = target.closest("[data-dayun]") as HTMLElement | null;
      if (dayunBtn?.dataset.dayun && result) {
        selectedDayun = dayunBtn.dataset.dayun;
        renderResult();
      }
    });

    $("#bz-modal-cancel")?.addEventListener("click", () => closeModal(false));
    $("#bz-modal-ok")?.addEventListener("click", () => closeModal(true));

    window.addEventListener("popstate", () => {
      const hash = location.hash.replace("#", "") as ViewName | "";
      const next: ViewName = hash === "form" || hash === "result" ? hash : "home";
      if (view === "form" && next !== "form" && isDirty()) {
        history.pushState({ view: "form" }, "", "#form");
        confirmIfDirty("出生资料已修改但尚未确认排盘，离开后未保存的修改将丢失。是否继续？", () => renderView(next));
        return;
      }
      renderView(next);
    });
  }

  function restoreDraft() {
    try {
      const raw = sessionStorage.getItem(BAZI_DRAFT_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.profile) profile = { ...createEmptyProfile(), ...parsed.profile };
      if (parsed.result) result = parsed.result;
      dirtyFromResult = Boolean(parsed.dirtyFromResult);
    } catch {
      /* ignore broken draft */
    }
  }

  restoreDraft();
  bind();
  const hash = location.hash.replace("#", "");
  if (hash === "form") renderView("form");
  else if (hash === "result" && (result || profile.gender)) {
    if (!result) result = getBaziPreviewResult(profile);
    renderView("result");
  } else {
    go("home", true);
  }
}

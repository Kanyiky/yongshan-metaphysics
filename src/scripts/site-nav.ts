import {
  HOME_BROWSER_TITLE,
  browserTitleFor,
  getSitePage,
  normalizePath,
  resolveSitePage,
  type SitePageMeta
} from "../lib/site-pages";

const STACK_KEY = "ysame-nav-stack";
const STATE_KEY = "ysame-page-states";
const INTENT_KEY = "ysame-nav-intent";
const VIEW_KEY = "ysame-view-origin";

type NavIntent = "internal" | "back" | "reload" | "direct";

type StackEntry = {
  path: string;
  title: string;
  level: number;
  section: string;
  pageId: string;
};

type PageState = {
  scrollY: number;
  fields: Record<string, string | boolean>;
  details: Record<string, boolean>;
  toggles: Record<string, string>;
};

type ViewName = "home" | "result" | "unknown";

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  sessionStorage.setItem(key, JSON.stringify(value));
}

function currentPath() {
  return normalizePath(location.pathname);
}

function headerEl() {
  return document.querySelector<HTMLElement>("[data-site-page-header]:not([hidden])")
    || document.querySelector<HTMLElement>("[data-site-page-header]");
}

function visibleHeader(): HTMLElement | null {
  const headers = [...document.querySelectorAll<HTMLElement>("[data-site-page-header]")];
  return headers.find((node) => !node.closest("[hidden]")) || headers[0] || null;
}

function pageFromDom(): SitePageMeta {
  const header = visibleHeader();
  const resolved = resolveSitePage(location.pathname);
  if (!header) return resolved;
  const title = header.dataset.pageTitle || resolved.title;
  const next = {
    ...resolved,
    id: header.dataset.pageId || resolved.id,
    title,
    level: Number(header.dataset.pageLevel || resolved.level) as SitePageMeta["level"],
    section: (header.dataset.pageSection as SitePageMeta["section"]) || resolved.section,
    sectionLabel: header.dataset.pageSectionLabel || resolved.sectionLabel,
    defaultBackPath: header.dataset.defaultBack || resolved.defaultBackPath,
    defaultBackLabel: header.dataset.defaultBackLabel || resolved.defaultBackLabel
  };
  next.browserTitle = header.dataset.browserTitle || browserTitleFor(next);
  return next;
}

function detectIntent(): NavIntent {
  const stored = sessionStorage.getItem(INTENT_KEY) as NavIntent | null;
  sessionStorage.removeItem(INTENT_KEY);
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (nav?.type === "reload") return "reload";
  if (nav?.type === "back_forward") return "back";
  if (stored === "internal" || stored === "back") return stored;
  const referrer = document.referrer;
  if (referrer) {
    try {
      const url = new URL(referrer);
      if (url.origin === location.origin) return "internal";
    } catch {
      /* ignore */
    }
  }
  return "direct";
}

function readStack(): StackEntry[] {
  return readJson<StackEntry[]>(STACK_KEY, []);
}

function writeStack(stack: StackEntry[]) {
  writeJson(STACK_KEY, stack.slice(-24));
}

function snapshotState(): PageState {
  const fields: Record<string, string | boolean> = {};
  document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input[id], select[id], textarea[id]").forEach((el) => {
    if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) {
      fields[el.id] = el.checked;
    } else {
      fields[el.id] = el.value;
    }
  });
  const details: Record<string, boolean> = {};
  document.querySelectorAll<HTMLDetailsElement>("details[id]").forEach((el) => {
    details[el.id] = el.open;
  });
  const toggles: Record<string, string> = {};
  document.querySelectorAll<HTMLElement>("[data-gender].is-on, [data-calendar].is-on, [data-method].is-on").forEach((el) => {
    if (el.dataset.gender) toggles.gender = el.dataset.gender;
    if (el.dataset.calendar) toggles.calendar = el.dataset.calendar;
    if (el.dataset.method) toggles.method = el.dataset.method;
  });
  const wrongStage = document.querySelector<HTMLSelectElement>("#wrong-stage");
  const wrongLesson = document.querySelector<HTMLSelectElement>("#wrong-lesson");
  if (wrongStage) fields["wrong-stage"] = wrongStage.value;
  if (wrongLesson) fields["wrong-lesson"] = wrongLesson.value;
  return {
    scrollY: window.scrollY || window.pageYOffset || 0,
    fields,
    details,
    toggles
  };
}

function saveCurrentState() {
  const states = readJson<Record<string, PageState>>(STATE_KEY, {});
  states[currentPath()] = snapshotState();
  writeJson(STATE_KEY, states);
}

function restoreCurrentState() {
  const intent = sessionStorage.getItem("ysame-restore-state");
  if (intent !== currentPath()) return;
  sessionStorage.removeItem("ysame-restore-state");
  const states = readJson<Record<string, PageState>>(STATE_KEY, {});
  const state = states[currentPath()];
  if (!state) return;

  Object.entries(state.fields).forEach(([id, value]) => {
    const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
    if (!el) return;
    if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) {
      el.checked = Boolean(value);
    } else if (typeof value === "string") {
      el.value = value;
    }
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });

  Object.entries(state.details).forEach(([id, open]) => {
    const el = document.getElementById(id) as HTMLDetailsElement | null;
    if (el) el.open = open;
  });

  if (state.toggles.gender) {
    document.querySelectorAll<HTMLElement>("[data-gender]").forEach((el) => {
      el.classList.toggle("is-on", el.dataset.gender === state.toggles.gender);
    });
  }
  if (state.toggles.calendar) {
    document.querySelectorAll<HTMLElement>("[data-calendar]").forEach((el) => {
      el.classList.toggle("is-on", el.dataset.calendar === state.toggles.calendar);
    });
  }
  if (state.toggles.method) {
    document.querySelectorAll<HTMLElement>("[data-method]").forEach((el) => {
      el.classList.toggle("is-on", el.dataset.method === state.toggles.method);
    });
  }

  const applyScroll = () => window.scrollTo(0, state.scrollY);
  applyScroll();
  requestAnimationFrame(applyScroll);
  window.setTimeout(applyScroll, 60);
  window.setTimeout(applyScroll, 180);
  window.addEventListener("load", applyScroll, { once: true });
}

function currentView(): ViewName {
  const page = document.querySelector<HTMLElement>("[data-view]");
  const view = page?.dataset.view;
  if (view === "result" || view === "unknown") return view;
  return "home";
}

function viewOrigin(): "input" | "history" {
  return sessionStorage.getItem(VIEW_KEY) === "history" ? "history" : "input";
}

function setViewOrigin(origin: "input" | "history") {
  sessionStorage.setItem(VIEW_KEY, origin);
}

function resultMeta(base: SitePageMeta, view: ViewName): SitePageMeta {
  if (view === "unknown") return getSitePage("ziwei-unknown");
  if (view === "result" && base.resultId) return getSitePage(base.resultId);
  if (view === "result") {
    const resultId = `${base.id}-result`;
    try {
      return getSitePage(resultId);
    } catch {
      return base;
    }
  }
  return base;
}

function parentFallback(page: SitePageMeta): { path: string; label: string } {
  return { path: page.defaultBackPath, label: page.defaultBackLabel };
}

function resolveBackTarget(page: SitePageMeta): { path: string; label: string } {
  const view = currentView();
  if (view === "result" || view === "unknown") {
    if (viewOrigin() === "history") {
      return { path: page.path, label: "返回历史记录" };
    }
    const input = resolveSitePage(page.path);
    return { path: input.path, label: `返回${input.title}` };
  }

  const stack = readStack();
  const here = currentPath();
  for (let i = stack.length - 1; i >= 0; i -= 1) {
    const entry = stack[i];
    if (!entry || normalizePath(entry.path) === here) continue;
    if (entry.section !== page.section && page.level > 2) continue;
    if (entry.level > page.level) continue;
    if (entry.level === page.level && entry.pageId === page.id) continue;
    const label = entry.level === 1 ? "返回首页" : `返回${entry.title}`;
    return { path: normalizePath(entry.path), label };
  }
  return parentFallback(page);
}

function applyBackButton(page: SitePageMeta) {
  const target = resolveBackTarget(page);
  document.querySelectorAll<HTMLElement>("[data-site-back]").forEach((node) => {
    const header = node.closest("[data-site-page-header]");
    if (header?.closest("[hidden]")) return;
    const labelNode = node.querySelector("[data-site-back-label]");
    if (labelNode) labelNode.textContent = target.label;
    node.setAttribute("aria-label", target.label);
    if (node instanceof HTMLAnchorElement) {
      node.href = target.path;
    }
    node.dataset.backPath = target.path;
    node.dataset.backLabel = target.label;
  });
}

function applyTitle(page: SitePageMeta) {
  const view = currentView();
  const meta = view === "home" ? page : resultMeta(resolveSitePage(location.pathname), view);
  document.title = meta.section === "home" ? HOME_BROWSER_TITLE : meta.browserTitle;
}

function syncChrome() {
  const page = pageFromDom();
  applyTitle(page);
  applyBackButton(page);
}

function pushStack(entry: StackEntry) {
  const stack = readStack().filter((item) => normalizePath(item.path) !== normalizePath(entry.path) || item.pageId !== entry.pageId);
  const last = stack[stack.length - 1];
  if (last && normalizePath(last.path) === normalizePath(entry.path) && last.pageId === entry.pageId) {
    writeStack(stack);
    return;
  }
  stack.push(entry);
  writeStack(stack);
}

function recordVisit(page: SitePageMeta, intent: NavIntent) {
  const stack = readStack();
  const here = currentPath();
  if (intent === "reload") {
    if (!stack.length) {
      writeStack([{ path: here, title: page.title, level: page.level, section: page.section, pageId: page.id }]);
    }
    return;
  }
  if (intent === "back") {
    while (stack.length && normalizePath(stack[stack.length - 1].path) !== here) stack.pop();
    if (!stack.length || normalizePath(stack[stack.length - 1].path) !== here) {
      stack.push({ path: here, title: page.title, level: page.level, section: page.section, pageId: page.id });
    }
    writeStack(stack);
    return;
  }
  if (intent === "direct") {
    writeStack([{ path: here, title: page.title, level: page.level, section: page.section, pageId: page.id }]);
    return;
  }
  const last = stack[stack.length - 1];
  if (!last || normalizePath(last.path) !== here) {
    stack.push({ path: here, title: page.title, level: page.level, section: page.section, pageId: page.id });
  } else {
    stack[stack.length - 1] = { path: here, title: page.title, level: page.level, section: page.section, pageId: page.id };
  }
  writeStack(stack);
}

function markInternalNavigation() {
  saveCurrentState();
  const page = pageFromDom();
  pushStack({
    path: currentPath(),
    title: page.title,
    level: page.level,
    section: page.section,
    pageId: page.id
  });
  sessionStorage.setItem(INTENT_KEY, "internal");
}

function goBack() {
  const page = pageFromDom();
  const view = currentView();
  if (view === "result" || view === "unknown") {
    leaveResultView();
    return;
  }
  const target = resolveBackTarget(page);
  saveCurrentState();
  sessionStorage.setItem(INTENT_KEY, "back");
  sessionStorage.setItem("ysame-restore-state", normalizePath(target.path));
  const stack = readStack();
  while (stack.length && normalizePath(stack[stack.length - 1].path) === currentPath()) stack.pop();
  writeStack(stack);
  location.assign(target.path);
}

function leaveResultView() {
  const origin = viewOrigin();
  const homeButton =
    currentView() === "unknown"
      ? document.querySelector<HTMLButtonElement>("#zw-unknown-home")
      : document.querySelector<HTMLButtonElement>("[id$='-result-home']");
  if (homeButton) homeButton.click();
  else {
    document.querySelectorAll<HTMLElement>("[id$='-view-result'], #zw-view-unknown").forEach((node) => {
      node.hidden = true;
    });
    document.querySelectorAll<HTMLElement>("[id$='-view-home']").forEach((node) => {
      node.hidden = false;
    });
    document.querySelector<HTMLElement>("[data-view]")?.setAttribute("data-view", "home");
  }
  if (origin === "history") {
    const records = document.querySelector<HTMLDetailsElement>("details[id$='records'], #records");
    if (records) records.open = true;
    const states = readJson<Record<string, PageState>>(STATE_KEY, {});
    const state = states[`${currentPath()}#records`];
    window.setTimeout(() => {
      records?.scrollIntoView({ block: "start" });
      if (state) window.scrollTo(0, state.scrollY);
    }, 40);
  }
  setViewOrigin("input");
  if (location.hash === "#result" || location.hash === "#unknown") {
    history.replaceState({ view: "home" }, "", `${location.pathname}${location.search}`);
  }
  syncChrome();
}

export function notifySiteView(view: ViewName, options?: { fromHistory?: boolean; replace?: boolean }) {
  if (view === "result" || view === "unknown") {
    setViewOrigin(options?.fromHistory ? "history" : "input");
    if (options?.fromHistory) {
      const states = readJson<Record<string, PageState>>(STATE_KEY, {});
      states[`${currentPath()}#records`] = snapshotState();
      writeJson(STATE_KEY, states);
    }
    const hash = view === "unknown" ? "#unknown" : "#result";
    if (location.hash !== hash) {
      if (options?.replace) history.replaceState({ view }, "", hash);
      else history.pushState({ view }, "", hash);
    }
  } else if (location.hash === "#result" || location.hash === "#unknown") {
    history.replaceState({ view: "home" }, "", `${location.pathname}${location.search}`);
  }
  window.setTimeout(syncChrome, 0);
}

function bindHistoryOpenTracking() {
  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (target.closest("[data-record], [data-open-record], [data-open]")) {
      setViewOrigin("history");
    }
    if (target.closest("[id$='-submit'], #bz-submit")) {
      setViewOrigin("input");
    }
  }, true);
}

function bindInternalLinks() {
  document.addEventListener("click", (event) => {
    const link = (event.target as HTMLElement | null)?.closest("a[href]") as HTMLAnchorElement | null;
    if (!link) return;
    if (link.dataset.siteBack != null) return;
    const href = link.getAttribute("href") || "";
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("javascript:")) return;
    try {
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin) return;
      markInternalNavigation();
    } catch {
      /* ignore */
    }
  });
}

function bindBackButtons() {
  document.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement | null)?.closest("[data-site-back]") as HTMLElement | null;
    if (!button) return;
    event.preventDefault();
    goBack();
  });
}

export function initSiteNav() {
  if (typeof window === "undefined") return;
  if (document.documentElement.dataset.siteNavReady === "true") {
    syncChrome();
    return;
  }
  document.documentElement.dataset.siteNavReady = "true";

  const page = pageFromDom();
  const intent = detectIntent();
  recordVisit(page, intent);
  window.setTimeout(() => restoreCurrentState(), 0);
  syncChrome();

  bindInternalLinks();
  bindBackButtons();
  bindHistoryOpenTracking();

  window.addEventListener("pagehide", saveCurrentState);
  window.addEventListener("pageshow", () => {
    restoreCurrentState();
    syncChrome();
  });
  window.addEventListener("popstate", () => {
    const view = currentView();
    if ((location.hash === "#result" || location.hash === "#unknown") && view === "home") {
      /* app handlers restore result views when present */
    }
    if (!location.hash && (view === "result" || view === "unknown")) {
      leaveResultView();
      return;
    }
    syncChrome();
  });

  const observer = new MutationObserver(() => syncChrome());
  document.querySelectorAll("[data-view]").forEach((node) => {
    observer.observe(node, { attributes: true, attributeFilter: ["data-view", "hidden"] });
  });
}

if (typeof window !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSiteNav, { once: true });
  } else {
    initSiteNav();
  }
}

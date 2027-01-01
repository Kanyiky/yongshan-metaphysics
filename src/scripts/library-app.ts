import {
  LIBRARY_CATEGORIES,
  LIBRARY_RESOURCES,
  type LibraryCategoryId,
  type LibraryResource
} from "../data/library-resources";

const PAGE_SIZE = 24;
const STORAGE_KEY = "ysame-library-state";
const CATEGORY_IDS = new Set(LIBRARY_CATEGORIES.map((item) => item.id));

type LibraryState = {
  cat: LibraryCategoryId;
  q: string;
  page: number;
};

const ICONS = {
  copy: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="11" height="11" rx="1.2"/><path d="M6.5 16H5.2A1.2 1.2 0 0 1 4 14.8V5.2A1.2 1.2 0 0 1 5.2 4h9.6A1.2 1.2 0 0 1 16 5.2V6.5"/></svg>`,
  link: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 7H7.2A2.2 2.2 0 0 0 5 9.2v7.6A2.2 2.2 0 0 0 7.2 19h7.6A2.2 2.2 0 0 0 17 16.8V14"/><path d="M13 5h6v6"/><path d="M11 13 19 5"/></svg>`
};

function isCategoryId(value: string | null): value is LibraryCategoryId {
  return Boolean(value && CATEGORY_IDS.has(value as LibraryCategoryId));
}

function readStoredState(): Partial<LibraryState> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<LibraryState>) : {};
  } catch {
    return {};
  }
}

function writeStoredState(state: LibraryState) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function readUrlState(): Partial<LibraryState> | null {
  const params = new URLSearchParams(location.search);
  if (![...params.keys()].some((key) => key === "cat" || key === "q" || key === "page")) {
    return null;
  }
  const cat = params.get("cat");
  const page = Number(params.get("page") || "1");
  return {
    cat: isCategoryId(cat) ? cat : "all",
    q: params.get("q") ?? "",
    page: Number.isFinite(page) && page > 0 ? Math.floor(page) : 1
  };
}

function normalizeState(input: Partial<LibraryState>): LibraryState {
  return {
    cat: isCategoryId(input.cat ?? null) ? (input.cat as LibraryCategoryId) : "all",
    q: typeof input.q === "string" ? input.q : "",
    page: typeof input.page === "number" && input.page > 0 ? Math.floor(input.page) : 1
  };
}

function matchesQuery(resource: LibraryResource, query: string) {
  if (!query) return true;
  const haystack = `${resource.title}\n${resource.desc}\n${resource.categoryName}`.toLowerCase();
  return haystack.includes(query);
}

function categoryById(id: LibraryCategoryId) {
  return LIBRARY_CATEGORIES.find((item) => item.id === id) ?? LIBRARY_CATEGORIES[0]!;
}

async function copyText(text: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fallback below */
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

export function initLibraryApp() {
  const root = document.querySelector<HTMLElement>("[data-library-app]");
  if (!root || root.dataset.ready === "true") return;
  root.dataset.ready = "true";

  const searchInput = root.querySelector<HTMLInputElement>("#library-search");
  const clearBtn = root.querySelector<HTMLButtonElement>("[data-library-clear]");
  const hitEl = root.querySelector<HTMLElement>("[data-library-hit]");
  const introTitle = root.querySelector<HTMLElement>("[data-library-intro-title]");
  const introText = root.querySelector<HTMLElement>("[data-library-intro-text]");
  const grid = root.querySelector<HTMLElement>("[data-library-grid]");
  const empty = root.querySelector<HTMLElement>("[data-library-empty]");
  const emptyText = root.querySelector<HTMLElement>("[data-library-empty-text]");
  const searchAllBtn = root.querySelector<HTMLButtonElement>("[data-library-search-all]");
  const pager = root.querySelector<HTMLElement>("[data-library-pager]");
  const topBtn = root.querySelector<HTMLButtonElement>("[data-library-top]");
  const catButtons = [...root.querySelectorAll<HTMLButtonElement>("[data-library-cat]")];

  if (!searchInput || !clearBtn || !hitEl || !introTitle || !introText || !grid || !empty || !emptyText || !searchAllBtn || !pager || !topBtn) {
    return;
  }

  let restoring = false;
  let state = normalizeState(readUrlState() ?? readStoredState());

  const persist = () => {
    writeStoredState(state);
    const params = new URLSearchParams();
    if (state.cat !== "all") params.set("cat", state.cat);
    if (state.q.trim()) params.set("q", state.q.trim());
    if (state.page > 1) params.set("page", String(state.page));
    const query = params.toString();
    const next = `${location.pathname}${query ? `?${query}` : ""}${location.hash}`;
    history.replaceState(history.state, "", next);
  };

  const filteredResources = (cat: LibraryCategoryId, query: string) =>
    LIBRARY_RESOURCES.filter((item) => (cat === "all" || item.category === cat) && matchesQuery(item, query));

  const renderCounts = (query: string) => {
    for (const button of catButtons) {
      const id = button.dataset.libraryCat;
      if (!isCategoryId(id ?? null)) continue;
      const count = filteredResources(id as LibraryCategoryId, query).length;
      const countEl = button.querySelector("[data-library-count]");
      if (countEl) countEl.textContent = String(count);
      button.classList.toggle("is-on", id === state.cat);
      button.setAttribute("aria-pressed", id === state.cat ? "true" : "false");
    }
  };

  const renderIntro = () => {
    const category = categoryById(state.cat);
    introTitle.textContent = category.title;
    introText.textContent = category.intro;
  };

  const bindCardExpand = (card: HTMLElement) => {
    const desc = card.querySelector<HTMLElement>("[data-library-desc]");
    const expand = card.querySelector<HTMLButtonElement>("[data-library-expand]");
    if (!desc || !expand) return;
    desc.classList.add("is-clamp");
    const overflowing = desc.scrollHeight - desc.clientHeight > 2;
    expand.hidden = !overflowing;
    expand.textContent = "展开全文";
    expand.addEventListener("click", () => {
      const open = desc.classList.toggle("is-clamp") === false;
      expand.textContent = open ? "收起" : "展开全文";
    });
  };

  const renderCard = (resource: LibraryResource) => {
    const card = document.createElement("article");
    card.className = "library-card";
    card.dataset.uid = resource.uid;
    card.dataset.category = resource.category;

    const tag = document.createElement("span");
    tag.className = "library-card-tag";
    tag.textContent = resource.categoryName;

    const title = document.createElement("h3");
    title.textContent = resource.title;

    const desc = document.createElement("p");
    desc.className = "library-card-desc is-clamp";
    desc.dataset.libraryDesc = "";
    desc.textContent = resource.desc;

    const expand = document.createElement("button");
    expand.type = "button";
    expand.className = "library-expand";
    expand.dataset.libraryExpand = "";
    expand.hidden = true;
    expand.textContent = "展开全文";

    const actions = document.createElement("div");
    actions.className = "library-card-actions";

    const open = document.createElement("a");
    open.className = "library-btn is-primary";
    open.href = resource.link;
    open.target = "_blank";
    open.rel = "noopener noreferrer";
    open.innerHTML = `${ICONS.link}<span>前往获取</span>`;

    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "library-btn";
    copy.dataset.libraryCopy = resource.link;
    copy.innerHTML = `${ICONS.copy}<span>复制链接</span>`;

    actions.append(open, copy);
    card.append(tag, title, desc, expand, actions);
    return card;
  };

  const renderPager = (total: number, pageCount: number) => {
    pager.replaceChildren();
    if (total === 0 || pageCount <= 1) {
      pager.hidden = true;
      return;
    }
    pager.hidden = false;

    const makeBtn = (label: string, page: number, disabled = false, current = false) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `library-page-btn${current ? " is-on" : ""}`;
      button.textContent = label;
      button.disabled = disabled;
      if (current) button.setAttribute("aria-current", "page");
      button.addEventListener("click", () => {
        if (disabled || page === state.page) return;
        state.page = page;
        persist();
        render();
        root.querySelector("[data-library-grid]")?.scrollIntoView({ block: "start", behavior: "smooth" });
      });
      return button;
    };

    pager.append(makeBtn("上一页", state.page - 1, state.page <= 1));

    const windowSize = window.matchMedia("(max-width: 760px)").matches ? 5 : 9;
    let start = Math.max(1, state.page - Math.floor(windowSize / 2));
    let end = Math.min(pageCount, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);
    if (start > 1) pager.append(makeBtn("1", 1, false, state.page === 1));
    if (start > 2) {
      const gap = document.createElement("span");
      gap.className = "library-page-status";
      gap.style.width = "auto";
      gap.textContent = "…";
      pager.append(gap);
    }
    for (let page = start; page <= end; page += 1) {
      pager.append(makeBtn(String(page), page, false, page === state.page));
    }
    if (end < pageCount - 1) {
      const gap = document.createElement("span");
      gap.className = "library-page-status";
      gap.style.width = "auto";
      gap.textContent = "…";
      pager.append(gap);
    }
    if (end < pageCount) pager.append(makeBtn(String(pageCount), pageCount, false, state.page === pageCount));

    pager.append(makeBtn("下一页", state.page + 1, state.page >= pageCount));

    const status = document.createElement("p");
    status.className = "library-page-status";
    status.textContent = `第 ${state.page} / ${pageCount} 页`;
    pager.append(status);
  };

  const render = () => {
    const query = state.q.trim().toLowerCase();
    const matched = filteredResources(state.cat, query);
    const pageCount = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
    if (state.page > pageCount) state.page = pageCount;
    const start = (state.page - 1) * PAGE_SIZE;
    const pageItems = matched.slice(start, start + PAGE_SIZE);

    searchInput.value = state.q;
    clearBtn.hidden = !state.q.trim();
    renderCounts(query);
    renderIntro();

    hitEl.textContent = query
      ? `当前命中 ${matched.length} 条`
      : `共 ${matched.length} 条`;

    grid.replaceChildren();
    if (pageItems.length === 0) {
      grid.hidden = true;
      empty.hidden = false;
      const globalHits = filteredResources("all", query).length;
      if (query && state.cat !== "all" && globalHits > 0) {
        emptyText.textContent = "此分类下暂无相符典藏。";
        searchAllBtn.hidden = false;
      } else {
        emptyText.textContent = query ? "未找到相符典藏。" : "此分类暂无典藏。";
        searchAllBtn.hidden = true;
      }
    } else {
      empty.hidden = true;
      grid.hidden = false;
      for (const item of pageItems) {
        const card = renderCard(item);
        grid.append(card);
        bindCardExpand(card);
      }
    }

    renderPager(matched.length, pageCount);
    persist();
  };

  const applyState = (next: Partial<LibraryState>, resetPage = false) => {
    state = normalizeState({ ...state, ...next, page: resetPage ? 1 : (next.page ?? state.page) });
    render();
  };

  catButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.libraryCat;
      if (!isCategoryId(id ?? null)) return;
      applyState({ cat: id }, true);
    });
  });

  searchInput.addEventListener("input", () => {
    if (restoring) return;
    if (searchInput.value === state.q) return;
    applyState({ q: searchInput.value }, true);
  });

  clearBtn.addEventListener("click", () => {
    applyState({ q: "" }, true);
    searchInput.focus();
  });

  searchAllBtn.addEventListener("click", () => {
    applyState({ cat: "all" }, true);
  });

  grid.addEventListener("click", async (event) => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("[data-library-copy]");
    if (!button) return;
    const link = button.dataset.libraryCopy || "";
    const label = button.querySelector("span");
    const ok = await copyText(link);
    if (!label) return;
    const original = "复制链接";
    label.textContent = ok ? "已复制" : "复制失败";
    button.classList.toggle("is-copied", ok);
    window.setTimeout(() => {
      label.textContent = original;
      button.classList.remove("is-copied");
    }, 1600);
  });

  const syncTop = () => {
    topBtn.hidden = (window.scrollY || window.pageYOffset || 0) < 360;
  };
  topBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  window.addEventListener("scroll", syncTop, { passive: true });

  const restoreFromEnvironment = () => {
    restoring = true;
    const urlState = readUrlState();
    state = normalizeState(urlState ?? readStoredState());
    render();
    restoring = false;
  };

  restoreFromEnvironment();
  syncTop();

  window.setTimeout(restoreFromEnvironment, 0);
  window.setTimeout(restoreFromEnvironment, 80);
  window.addEventListener("pageshow", restoreFromEnvironment);
  window.addEventListener("pagehide", () => writeStoredState(state));
}

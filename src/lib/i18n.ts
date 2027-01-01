export type Locale = "zh" | "en";

export const DEFAULT_LOCALE: Locale = "zh";
export const LOCALE_STORAGE_KEY = "ysame_lang";
export const SUPPORTED_LOCALES: readonly Locale[] = ["zh", "en"];

export type HomeCopy = {
  htmlLang: string;
  title: string;
  description: string;
  brandName: string;
  brandAria: string;
  eyebrow: string;
  headlineFirst: string;
  headlineSecond: string;
  subtitle: string;
  stageAria: string;
  imageAlt: string;
  navAria: string;
  studyTitle: string;
  studySub: string;
  divinationTitle: string;
  divinationSub: string;
  libraryTitle: string;
  librarySub: string;
  langCurrent: string;
  langAria: string;
  langOptionZh: string;
  langOptionEn: string;
};

export const homeCopy: Record<Locale, HomeCopy> = {
  zh: {
    htmlLang: "zh-CN",
    title: "YSAME CULTURE｜知命而行，观式而为",
    description: "探五术之理、寻万法之源",
    brandName: "庸善文化",
    brandAria: "庸善文化首页",
    eyebrow: "THE ART OF ORIENTAL WISDOM",
    headlineFirst: "知命而行，",
    headlineSecond: "观式而为。",
    subtitle: "探五术之理、寻万法之源",
    stageAria: "东方天象艺术主视觉",
    imageAlt: "金色月轮、古铜色天体轨迹与水墨群山构成的东方天象图",
    navAria: "主要栏目",
    studyTitle: "诸术研修",
    studySub: "融会诸法 · 穷理探源",
    divinationTitle: "观星演命",
    divinationSub: "观象取数 · 察变知机",
    libraryTitle: "术数典籍",
    librarySub: "溯源经典 · 参详古义",
    langCurrent: "中文",
    langAria: "选择语言",
    langOptionZh: "中文",
    langOptionEn: "English",
  },
  en: {
    htmlLang: "en",
    title: "YSAME CULTURE｜Understand Your Destiny",
    description: "Ancient Wisdom. Timeless Knowledge.",
    brandName: "YSAME CULTURE",
    brandAria: "YSAME CULTURE home",
    eyebrow: "THE ART OF ORIENTAL WISDOM",
    headlineFirst: "Understand Your Destiny.",
    headlineSecond: "Act with Wisdom.",
    subtitle: "Ancient Wisdom. Timeless Knowledge.",
    stageAria: "Oriental celestial artwork",
    imageAlt: "A golden moon, bronze celestial orbits, and ink-wash mountains",
    navAria: "Main sections",
    studyTitle: "WISDOM PATH",
    studySub: "Explore Ancient Wisdom",
    divinationTitle: "CELESTIAL ORACLE",
    divinationSub: "Explore Celestial Arts & Divination",
    libraryTitle: "ANCIENT ARCHIVE",
    librarySub: "Discover Classical Texts",
    langCurrent: "English",
    langAria: "Choose language",
    langOptionZh: "中文",
    langOptionEn: "English",
  },
};

type LocaleListener = (locale: Locale) => void;

const listeners = new Set<LocaleListener>();

export function isLocale(value: unknown): value is Locale {
  return value === "zh" || value === "en";
}

export function getHomeCopy(locale: Locale = DEFAULT_LOCALE): HomeCopy {
  return homeCopy[locale] ?? homeCopy[DEFAULT_LOCALE];
}

export function readStoredLocale(): Locale {
  if (typeof localStorage === "undefined") return DEFAULT_LOCALE;
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(stored) ? stored : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function writeStoredLocale(locale: Locale): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore private-mode or quota errors; the in-memory locale still applies.
  }
}

export function subscribeLocale(listener: LocaleListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyLocale(locale: Locale): void {
  listeners.forEach((listener) => listener(locale));
}

export function getLocale(): Locale {
  return readStoredLocale();
}

export function setLocale(locale: Locale): Locale {
  const next = isLocale(locale) ? locale : DEFAULT_LOCALE;
  writeStoredLocale(next);
  notifyLocale(next);
  return next;
}

export function applyDocumentLocale(locale: Locale, copy: HomeCopy = getHomeCopy(locale)): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = copy.htmlLang;
  document.documentElement.dataset.locale = locale;
  document.title = copy.title;
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute("content", copy.description);
}

export function applyHomeCopy(locale: Locale): HomeCopy {
  const copy = getHomeCopy(locale);
  applyDocumentLocale(locale, copy);

  if (typeof document === "undefined") return copy;

  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((element) => {
    const key = element.dataset.i18n as keyof HomeCopy | undefined;
    if (!key) return;
    const value = copy[key];
    if (typeof value === "string") element.textContent = value;
  });

  document.querySelectorAll<HTMLElement>("[data-i18n-aria]").forEach((element) => {
    const key = element.dataset.i18nAria as keyof HomeCopy | undefined;
    if (!key) return;
    const value = copy[key];
    if (typeof value === "string") element.setAttribute("aria-label", value);
  });

  document.querySelectorAll<HTMLElement>("[data-i18n-alt]").forEach((element) => {
    const key = element.dataset.i18nAlt as keyof HomeCopy | undefined;
    if (!key) return;
    const value = copy[key];
    if (typeof value === "string") element.setAttribute("alt", value);
  });

  document.documentElement.dataset.i18nReady = "true";
  return copy;
}

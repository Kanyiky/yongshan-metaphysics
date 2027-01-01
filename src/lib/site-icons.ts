export type SiteIconName =
  | "back"
  | "home"
  | "study"
  | "divination"
  | "library"
  | "zhouyi"
  | "catalog"
  | "stage"
  | "lesson"
  | "exams"
  | "exam"
  | "bookmarks"
  | "records"
  | "wrong"
  | "bazi"
  | "liuyao"
  | "meihua"
  | "ziwei"
  | "qimen"
  | "xiaoliuren"
  | "chenggu"
  | "daliuren"
  | "nayin"
  | "result";

const STROKE = "1.45";

function svg(inner: string): string {
  return `<svg class="site-icon-svg" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

export const SITE_ICONS: Record<SiteIconName, string> = {
  back: svg(`<path d="M28.5 12.5 16 24l12.5 11.5"/><path d="M17 24h16"/>`),
  home: svg(`<circle cx="24" cy="24" r="15.5"/><circle cx="24" cy="24" r="9.5"/><path d="M24 8.5v31M8.5 24h31"/><circle cx="24" cy="24" r="2.2" fill="currentColor" stroke="none"/>`),
  study: svg(`<path d="M10 14.5c4.2-2.4 8.4-2.4 14 0 5.6-2.4 9.8-2.4 14 0v20.2c-4.2-2.2-8.4-2.2-14 0-5.6-2.2-9.8-2.2-14 0z"/><path d="M24 14.5v20.2"/><path d="M14.5 19.2h6.2M14.5 23.4h6.2M27.3 19.2h6.2M27.3 23.4h6.2"/>`),
  divination: svg(`<circle cx="24" cy="24" r="15.5"/><circle cx="24" cy="24" r="9.2"/><path d="M24 8.5v4.2M24 35.3v4.2M8.5 24h4.2M35.3 24h4.2"/><path d="M24 14.8 26.4 21.6 33.4 21.6 27.8 25.8 29.8 32.6 24 28.6 18.2 32.6 20.2 25.8 14.6 21.6 21.6 21.6Z"/><circle cx="24" cy="24" r="1.8" fill="currentColor" stroke="none"/>`),
  library: svg(`<path d="M11 16.2c0-2 1.6-3.4 3.4-3.4H34c2.2 0 3.8 1.6 3.8 3.6v16.8c0 1.8-1.5 3.2-3.4 3.2H14.2c-1.8 0-3.2-1.4-3.2-3.2z"/><path d="M16.2 12.8v23.4"/><path d="M20.4 18.4h12.2M20.4 23h12.2M20.4 27.6h8.4"/><path d="M11 16.2c2.4 1.4 4.2 1.4 5.2 0"/>`),
  zhouyi: svg(`<rect x="12" y="10" width="24" height="28" rx="2"/><path d="M18 17h12M18 22h12M18 27h8"/><path d="M16 10v28"/>`),
  catalog: svg(`<path d="M12 13h24M12 24h24M12 35h24"/><circle cx="12" cy="13" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="24" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="35" r="1.4" fill="currentColor" stroke="none"/>`),
  stage: svg(`<path d="M10 34.5 18.5 16l6.2 10.4L30 18.5 38 34.5z"/><path d="M10 34.5h28"/>`),
  lesson: svg(`<path d="M13 11.5h16.5L35 17v19.5H13z"/><path d="M29.5 11.5V17H35"/><path d="M18 23h12M18 28h9"/>`),
  exams: svg(`<rect x="12" y="10" width="24" height="28" rx="2"/><path d="M18 18.5h12M18 24h12M18 29.5h7"/><path d="M28.8 29.2 31 31.4 35.2 26.6"/>`),
  exam: svg(`<path d="M15 12h18v24H15z"/><path d="M19 18h10M19 23h10M19 28h6"/><path d="M27.5 30.2 29.4 32l4.2-4.6"/>`),
  bookmarks: svg(`<path d="M16 10.5h16v27L24 32.2 16 37.5z"/>`),
  records: svg(`<circle cx="24" cy="24" r="14.5"/><path d="M24 15.5V24l6 3.6"/>`),
  wrong: svg(`<circle cx="24" cy="24" r="14.5"/><path d="M18.2 18.2 29.8 29.8M29.8 18.2 18.2 29.8"/>`),
  bazi: svg(`<rect x="8.5" y="12" width="6.4" height="24" rx="1"/><rect x="16.7" y="12" width="6.4" height="24" rx="1"/><rect x="24.9" y="12" width="6.4" height="24" rx="1"/><rect x="33.1" y="12" width="6.4" height="24" rx="1"/><path d="M10.2 18h3M18.4 18h3M26.6 18h3M34.8 18h3M10.2 24h3M18.4 24h3M26.6 24h3M34.8 24h3M10.2 30h3M18.4 30h3M26.6 30h3M34.8 30h3"/>`),
  liuyao: svg(`<path d="M12 12.5h24"/><path d="M12 17.5h9.2M26.8 17.5H36"/><path d="M12 22.5h24"/><path d="M12 27.5h9.2M26.8 27.5H36"/><path d="M12 32.5h24"/><path d="M12 37.5h9.2M26.8 37.5H36"/>`),
  meihua: svg(`<circle cx="24" cy="24" r="3.1"/><path d="M24 11.2c2.8 3.6 2.8 7.2 0 10.2-2.8-3-2.8-6.6 0-10.2z"/><path d="M35.4 18.2c-4.4.8-7.2 3.2-8.4 7.2 4.2-.6 7.2-2.8 8.4-7.2z"/><path d="M32.2 33.6c-2.6-3.6-6-5-10.2-4.4 2.2 3.8 5.6 5.4 10.2 4.4z"/><path d="M15.8 33.6c4.6 1 8-0.6 10.2-4.4-4.2-.6-7.6.8-10.2 4.4z"/><path d="M12.6 18.2c1.2 4.4 4.2 6.6 8.4 7.2-1.2-4-4-6.4-8.4-7.2z"/><path d="M16.5 16.2 24 12.8 31.5 16.2 34.2 24 31.5 31.8 24 35.2 16.5 31.8 13.8 24Z" opacity=".55"/>`),
  ziwei: svg(`<circle cx="24" cy="24" r="14.5"/><circle cx="24" cy="24" r="8.4" stroke-dasharray="1.6 3.2"/><path d="M24 11.2v25.6M11.2 24h25.6M15.2 15.2l17.6 17.6M32.8 15.2 15.2 32.8"/><circle cx="24" cy="9.8" r="1.3" fill="currentColor" stroke="none"/><circle cx="34.8" cy="16.2" r="1.3" fill="currentColor" stroke="none"/><circle cx="38.2" cy="24" r="1.3" fill="currentColor" stroke="none"/><circle cx="34.8" cy="31.8" r="1.3" fill="currentColor" stroke="none"/><circle cx="24" cy="38.2" r="1.3" fill="currentColor" stroke="none"/><circle cx="13.2" cy="31.8" r="1.3" fill="currentColor" stroke="none"/><circle cx="9.8" cy="24" r="1.3" fill="currentColor" stroke="none"/><circle cx="13.2" cy="16.2" r="1.3" fill="currentColor" stroke="none"/>`),
  qimen: svg(`<rect x="10" y="10" width="28" height="28"/><path d="M19.3 10v28M28.7 10v28M10 19.3h28M10 28.7h28"/><circle cx="24" cy="24" r="4.2"/>`),
  xiaoliuren: svg(`<circle cx="24" cy="24" r="14.2"/><circle cx="24" cy="11.6" r="2.3"/><circle cx="34.8" cy="17.8" r="2.3"/><circle cx="34.8" cy="30.2" r="2.3"/><circle cx="24" cy="36.4" r="2.3"/><circle cx="13.2" cy="30.2" r="2.3"/><circle cx="13.2" cy="17.8" r="2.3"/><circle cx="24" cy="24" r="3.2"/>`),
  chenggu: svg(`<path d="M24 9.5v6.2"/><path d="M10 18.2h28"/><path d="M14.5 18.2 11.2 30.4M14.5 18.2 17.8 30.4"/><path d="M33.5 18.2 30.2 30.4M33.5 18.2 36.8 30.4"/><path d="M9.4 30.4h9.8c0 4.4-9.8 4.4-9.8 0z"/><path d="M28.8 30.4h9.8c0 4.4-9.8 4.4-9.8 0z"/><path d="M24 18.2v16.4"/><circle cx="24" cy="37.2" r="2"/>`),
  daliuren: svg(`<circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="10.4"/><path d="M24 9v4.2M24 34.8V39M9 24h4.2M34.8 24H39"/><rect x="17.2" y="17.2" width="13.6" height="13.6"/><path d="M24 17.2v13.6M17.2 24h13.6"/>`),
  nayin: svg(`<circle cx="24" cy="24" r="14.5"/><path d="M24 10.8 27.2 20.4 37.2 20.4 29.2 26.2 32.2 35.8 24 30.2 15.8 35.8 18.8 26.2 10.8 20.4 20.8 20.4Z"/><circle cx="24" cy="24" r="2.2"/>`),
  result: svg(`<rect x="12" y="9.5" width="24" height="29" rx="2"/><path d="M17.5 17h13M17.5 22.5h13M17.5 28h8.5"/><circle cx="31.5" cy="32.2" r="4.2"/><path d="M34.4 35.2 38 38.8"/>`)
};

export function getSiteIconMarkup(name: string): string {
  return SITE_ICONS[(name as SiteIconName) in SITE_ICONS ? (name as SiteIconName) : "study"];
}

export function isSiteIconName(name: string): name is SiteIconName {
  return name in SITE_ICONS;
}

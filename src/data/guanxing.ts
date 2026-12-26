export type GuanxingIcon =
  | "bazi"
  | "liuyao"
  | "meihua"
  | "ziwei"
  | "qimen"
  | "xiaoliuren";

export type GuanxingEntry = {
  slug: string;
  name: string;
  summary: string;
  icon: GuanxingIcon;
};

export const GUANXING_SCROLL_KEY = "guanxing-scroll-y";

export const guanxingEntries: GuanxingEntry[] = [
  {
    slug: "bazi",
    name: "八字命理",
    summary: "四柱排盘 · 五行生克",
    icon: "bazi"
  },
  {
    slug: "liuyao",
    name: "六爻测算",
    summary: "六爻起卦 · 卦象推演",
    icon: "liuyao"
  },
  {
    slug: "meihua",
    name: "梅花易数",
    summary: "象数起卦 · 体用推演",
    icon: "meihua"
  },
  {
    slug: "ziwei",
    name: "紫微斗数",
    summary: "星曜排盘 · 十二宫位",
    icon: "ziwei"
  },
  {
    slug: "qimen",
    name: "奇门遁甲",
    summary: "九宫排局 · 时空推演",
    icon: "qimen"
  },
  {
    slug: "xiaoliuren",
    name: "小六壬",
    summary: "六宫起课 · 六神推断",
    icon: "xiaoliuren"
  }
];

export function getGuanxingEntry(slug: string) {
  return guanxingEntries.find((entry) => entry.slug === slug);
}

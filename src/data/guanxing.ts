export type GuanxingIcon =
  | "hexagram"
  | "plum"
  | "numbers"
  | "luopan"
  | "mansions"
  | "armillary";

export type GuanxingEntry = {
  slug: string;
  name: string;
  summary: string;
  icon: GuanxingIcon;
};

export const GUANXING_SCROLL_KEY = "guanxing-scroll-y";

export const guanxingEntries: GuanxingEntry[] = [
  {
    slug: "yi",
    name: "术数入口 · 壹",
    summary: "循卦爻，观阴阳消长",
    icon: "hexagram"
  },
  {
    slug: "er",
    name: "术数入口 · 贰",
    summary: "取时象，察体用生克",
    icon: "plum"
  },
  {
    slug: "san",
    name: "术数入口 · 叁",
    summary: "以数入象，推演变化",
    icon: "numbers"
  },
  {
    slug: "si",
    name: "术数入口 · 肆",
    summary: "按方位，辨天时地利",
    icon: "luopan"
  },
  {
    slug: "wu",
    name: "术数入口 · 伍",
    summary: "观星宿，察气运流转",
    icon: "mansions"
  },
  {
    slug: "liu",
    name: "术数入口 · 陆",
    summary: "合天地之数，探命理",
    icon: "armillary"
  }
];

export function getGuanxingEntry(slug: string) {
  return guanxingEntries.find((entry) => entry.slug === slug);
}

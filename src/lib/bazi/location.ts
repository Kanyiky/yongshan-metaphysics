import type { BaziLocation } from "./types";

export function displayCityName(cityZh?: string, cityEn?: string) {
  const zh = (cityZh || "").trim();
  const en = (cityEn || "").trim();
  return zh || en;
}

export function cityNameMatches(cityZh: string, cityEn: string, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return false;
  const zh = (cityZh || "").trim().toLowerCase();
  const en = (cityEn || "").trim().toLowerCase();
  return Boolean((zh && zh.includes(needle)) || (en && en.includes(needle)));
}

export function cityMatchRank(cityZh: string, cityEn: string, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return Number.POSITIVE_INFINITY;
  const names = [cityZh, cityEn].map((item) => (item || "").trim().toLowerCase()).filter(Boolean);
  if (names.some((name) => name === needle)) return 0;
  if (names.some((name) => name.startsWith(needle))) return 1;
  if (names.some((name) => name.includes(needle))) return 2;
  return Number.POSITIVE_INFINITY;
}

export function formatBirthplace(location?: BaziLocation | null) {
  if (!location) return "未填写";
  const city = displayCityName(location.city, location.cityEn);
  if (city) return city;
  const district = (location.district || "").trim();
  if (district) return district;
  return "未填写";
}

export function normalizeBirthplace(raw: unknown): BaziLocation | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Partial<BaziLocation> & { district?: string };
  const country = typeof item.country === "string" ? item.country : "";
  const province = typeof item.province === "string" ? item.province : "";
  const city = typeof item.city === "string" ? item.city : "";
  const cityEn = typeof item.cityEn === "string" ? item.cityEn : "";
  const district = typeof item.district === "string" ? item.district : "";
  const display = displayCityName(city, cityEn) || district;
  if (!display && !country && !province && !city) return null;
  const lat = typeof item.lat === "number" && Number.isFinite(item.lat) ? item.lat : null;
  const lng = typeof item.lng === "number" && Number.isFinite(item.lng) ? item.lng : null;
  return {
    country,
    countryId: typeof item.countryId === "string" ? item.countryId : "",
    province,
    provinceId: typeof item.provinceId === "string" ? item.provinceId : "",
    city,
    cityEn,
    district,
    lat,
    lng,
    label: display || "未填写"
  };
}

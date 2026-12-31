import type { BaziLocation } from "./types";

export function formatBirthplace(location?: BaziLocation | null) {
  if (!location) return "未填写";
  if (!location.city && !location.district && !(location.label && location.province)) return "未填写";
  if (location.label && (location.city || location.district || location.province)) return location.label;
  const parts = [location.country, location.province, location.city, location.district]
    .map((item) => (item || "").trim())
    .filter(Boolean);
  const unique: string[] = [];
  for (const part of parts) {
    if (!unique.includes(part)) unique.push(part);
  }
  return unique.join(" · ") || "未填写";
}

export function normalizeBirthplace(raw: unknown): BaziLocation | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Partial<BaziLocation> & { district?: string };
  const country = typeof item.country === "string" ? item.country : "";
  const province = typeof item.province === "string" ? item.province : "";
  const city = typeof item.city === "string" ? item.city : "";
  const district = typeof item.district === "string" ? item.district : "";
  const label = typeof item.label === "string" && item.label.trim()
    ? item.label.trim()
    : [country, province, city, district].filter(Boolean).join(" · ");
  if (!label && !country && !province && !city) return null;
  const lat = typeof item.lat === "number" && Number.isFinite(item.lat) ? item.lat : null;
  const lng = typeof item.lng === "number" && Number.isFinite(item.lng) ? item.lng : null;
  return {
    country,
    countryId: typeof item.countryId === "string" ? item.countryId : "",
    province,
    provinceId: typeof item.provinceId === "string" ? item.provinceId : "",
    city,
    cityEn: typeof item.cityEn === "string" ? item.cityEn : "",
    district,
    lat,
    lng,
    label: label || "未填写"
  };
}

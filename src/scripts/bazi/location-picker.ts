import type { BaziLocation } from "../../lib/bazi/types";
import { formatBirthplace } from "../../lib/bazi/location";
import { $ } from "./dom";

type CityTuple = [string, string, number?, number?];
type RegionTuple = [string, string, string, CityTuple[]];
type CountryTuple = [string, string, string, RegionTuple[]];

type CityDataset = {
  countries: CountryTuple[];
};

type SearchHit = {
  countryId: string;
  regionId: string;
  cityIndex: number;
  label: string;
  haystack: string;
};

const DATA_URL = "/data/bazi-cities.json";

let dataset: CityDataset | null = null;
let loadPromise: Promise<CityDataset> | null = null;
let searchIndex: SearchHit[] = [];

function countryById(id: string) {
  return dataset?.countries.find((item) => item[0] === id) || null;
}

function regionById(countryId: string, regionId: string) {
  return countryById(countryId)?.[3].find((item) => item[0] === regionId) || null;
}

function fillSelect(select: HTMLSelectElement | null, placeholder: string, options: Array<{ value: string; label: string }>, current: string) {
  if (!select) return;
  select.innerHTML = [`<option value="">${placeholder}</option>`]
    .concat(options.map((item) => `<option value="${item.value}">${item.label}</option>`))
    .join("");
  select.value = options.some((item) => item.value === current) ? current : "";
}

function cityLabel(city: CityTuple) {
  return city[0] && city[1] && city[0] !== city[1] ? `${city[0]} · ${city[1]}` : (city[0] || city[1]);
}

function buildSearchIndex() {
  searchIndex = [];
  if (!dataset) return;
  dataset.countries.forEach((country) => {
    country[3].forEach((region) => {
      region[3].forEach((city, cityIndex) => {
        const label = `${country[1]} · ${region[1]} · ${city[0] || city[1]}`;
        searchIndex.push({
          countryId: country[0],
          regionId: region[0],
          cityIndex,
          label,
          haystack: `${country[1]} ${country[2]} ${region[1]} ${region[2]} ${city[0]} ${city[1]}`.toLowerCase()
        });
      });
    });
  });
}

export async function loadCityDataset() {
  if (dataset) return dataset;
  if (!loadPromise) {
    loadPromise = fetch(DATA_URL).then(async (response) => {
      if (!response.ok) throw new Error(`出生地数据加载失败（${response.status}）`);
      const parsed = await response.json() as CityDataset;
      if (!Array.isArray(parsed?.countries)) throw new Error("出生地数据格式无效");
      dataset = parsed;
      buildSearchIndex();
      return parsed;
    });
  }
  return loadPromise;
}

export function locationFromSelection(countryId: string, regionId: string, cityIndex: number): BaziLocation | null {
  const country = countryById(countryId);
  const region = regionById(countryId, regionId);
  const city = region?.[3][cityIndex];
  if (!country || !region || !city) return null;
  const cityName = city[0] || city[1];
  const label = [country[1], region[1], cityName].filter(Boolean).join(" · ");
  return {
    country: country[1],
    countryId: country[0],
    province: region[1],
    provinceId: region[0],
    city: cityName,
    cityEn: city[1] || "",
    lat: typeof city[2] === "number" ? city[2] : null,
    lng: typeof city[3] === "number" ? city[3] : null,
    label
  };
}

export function renderLocationControls(location: BaziLocation | null) {
  const countrySelect = $("#bz-place-country") as HTMLSelectElement | null;
  const regionSelect = $("#bz-place-region") as HTMLSelectElement | null;
  const citySelect = $("#bz-place-city") as HTMLSelectElement | null;
  const status = $("#bz-place-status");
  if (!dataset) {
    if (status) status.textContent = "出生地数据加载中…";
    return;
  }

  fillSelect(
    countrySelect,
    "请选择国家/地区",
    dataset.countries.map((item) => ({ value: item[0], label: item[1] })),
    location?.countryId || ""
  );

  const country = location?.countryId ? countryById(location.countryId) : null;
  fillSelect(
    regionSelect,
    country ? "请选择省/州" : "请先选择国家/地区",
    (country?.[3] || []).map((item) => ({ value: item[0], label: item[1] })),
    location?.provinceId || ""
  );
  if (regionSelect) regionSelect.disabled = !country;

  const region = location?.countryId && location.provinceId ? regionById(location.countryId, location.provinceId) : null;
  fillSelect(
    citySelect,
    region ? "请选择城市" : "请先选择省/州",
    (region?.[3] || []).map((item, index) => ({ value: String(index), label: cityLabel(item) })),
    location && region
      ? String(region[3].findIndex((city) => (city[0] || city[1]) === location.city && (!location.cityEn || city[1] === location.cityEn)))
      : ""
  );
  if (citySelect) {
    citySelect.disabled = !region;
    if (location && region && citySelect.value === "") {
      const fallback = region[3].findIndex((city) => (city[0] || city[1]) === location.city);
      if (fallback >= 0) citySelect.value = String(fallback);
    }
  }

  if (status) {
    status.textContent = location?.city ? `已选出生地：${formatBirthplace(location)}` : "已选出生地：未填写";
  }
}

export function searchCities(query: string, limit = 12) {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const hits: SearchHit[] = [];
  for (const item of searchIndex) {
    if (item.haystack.includes(needle)) {
      hits.push(item);
      if (hits.length >= limit) break;
    }
  }
  return hits;
}

export function renderSearchHits(query: string) {
  const box = $("#bz-place-suggest");
  if (!box) return;
  const hits = searchCities(query);
  if (!query.trim()) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  box.hidden = false;
  box.innerHTML = hits.length
    ? hits.map((item) => `<button type="button" data-place-hit="${item.countryId}|${item.regionId}|${item.cityIndex}">${item.label}</button>`).join("")
    : `<p class="bz-help">没有匹配的城市，请改用下拉选择。</p>`;
}

export function hideSearchHits() {
  const box = $("#bz-place-suggest");
  if (!box) return;
  box.hidden = true;
}

export function parseHitToken(token: string) {
  const [countryId, regionId, cityIndex] = token.split("|");
  return locationFromSelection(countryId, regionId, Number(cityIndex));
}

export function firstCityIfSingle(countryId: string, regionId: string) {
  const region = regionById(countryId, regionId);
  if (region && region[3].length === 1) return locationFromSelection(countryId, regionId, 0);
  return null;
}

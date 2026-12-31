import type { BaziLocation } from "../../lib/bazi/types";
import { cityMatchRank, cityNameMatches, displayCityName, formatBirthplace } from "../../lib/bazi/location";
import { escapeHtml } from "../../data/bazi/constants";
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
  cityZh: string;
  cityEn: string;
  label: string;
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

function buildSearchIndex() {
  searchIndex = [];
  if (!dataset) return;
  dataset.countries.forEach((country) => {
    country[3].forEach((region) => {
      region[3].forEach((city, cityIndex) => {
        const cityZh = city[0] || "";
        const cityEn = city[1] || "";
        const label = displayCityName(cityZh, cityEn);
        if (!label) return;
        searchIndex.push({
          countryId: country[0],
          regionId: region[0],
          cityIndex,
          cityZh,
          cityEn,
          label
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
    }).catch((error) => {
      loadPromise = null;
      throw error;
    });
  }
  return loadPromise;
}

export function locationFromSelection(countryId: string, regionId: string, cityIndex: number): BaziLocation | null {
  const country = countryById(countryId);
  const region = regionById(countryId, regionId);
  const city = region?.[3][cityIndex];
  if (!country || !region || !city) return null;
  const cityName = displayCityName(city[0], city[1]);
  return {
    country: country[1],
    countryId: country[0],
    province: region[1],
    provinceId: region[0],
    city: city[0] || cityName,
    cityEn: city[1] || "",
    lat: typeof city[2] === "number" ? city[2] : null,
    lng: typeof city[3] === "number" ? city[3] : null,
    label: cityName
  };
}

export function renderLocationControls(location: BaziLocation | null) {
  const status = $("#bz-place-status");
  const input = $("#bz-place-search") as HTMLInputElement | null;
  const clearBtn = $("#bz-place-clear") as HTMLButtonElement | null;
  const selected = formatBirthplace(location);
  const hasCity = selected !== "未填写";
  if (input && hasCity && document.activeElement !== input) {
    input.value = selected;
  }
  if (clearBtn) clearBtn.hidden = !hasCity;
  if (status) {
    status.hidden = !hasCity;
    status.textContent = hasCity ? `已选出生地：${selected}` : "";
  }
}

export function searchCities(query: string, limit = 12) {
  const needle = query.trim();
  if (!needle) return [];
  const ranked: Array<SearchHit & { rank: number; order: number }> = [];
  searchIndex.forEach((item, order) => {
    if (!cityNameMatches(item.cityZh, item.cityEn, needle)) return;
    ranked.push({
      ...item,
      rank: cityMatchRank(item.cityZh, item.cityEn, needle),
      order
    });
  });
  ranked.sort((a, b) => a.rank - b.rank || a.label.length - b.label.length || a.order - b.order);
  const hits: SearchHit[] = [];
  const seen = new Set<string>();
  for (const item of ranked) {
    const key = item.label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    hits.push(item);
    if (hits.length >= limit) break;
  }
  return hits;
}

export function renderSearchHits(query: string) {
  const box = $("#bz-place-suggest");
  if (!box) return;
  if (!query.trim()) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  const hits = searchCities(query);
  box.hidden = false;
  box.innerHTML = hits.length
    ? hits.map((item) => `<button type="button" data-place-hit="${escapeHtml(item.countryId)}|${escapeHtml(item.regionId)}|${item.cityIndex}">${escapeHtml(item.label)}</button>`).join("")
    : `<p class="bz-help">没有匹配的城市，请换一个市名再试。</p>`;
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

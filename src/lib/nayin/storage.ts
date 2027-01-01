/**
 * 纳音论命本地历史。只使用 localStorage。
 */
import type { NayinChart, NayinInput, NayinReport, SavedNayinRecord } from "./types";

export const NAYIN_STORAGE_KEY = "ys_nayin_history_v1";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage) return storage;
  if (typeof localStorage === "undefined") return null;
  return localStorage;
}

export function readNayinRecords(storage?: StorageLike | null): SavedNayinRecord[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(NAYIN_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item) => item?.id && item?.chart?.ok && item?.report?.sections?.length === 6)
      : [];
  } catch {
    return [];
  }
}

export function writeNayinRecords(records: SavedNayinRecord[], storage?: StorageLike | null) {
  const store = resolveStorage(storage);
  if (!store) return;
  store.setItem(NAYIN_STORAGE_KEY, JSON.stringify(records));
}

export function saveNayinRecord(
  input: NayinInput,
  chart: NayinChart,
  report: NayinReport,
  storage?: StorageLike | null
): SavedNayinRecord {
  const hourTag = chart.hourUnknown ? "unknown" : chart.hourPillar?.ganzhi || "hour";
  const record: SavedNayinRecord = {
    id: `ny-${Date.now()}-${chart.dayPillar.ganzhi}-${hourTag}`,
    savedAt: new Date().toISOString(),
    input,
    chart,
    report
  };
  const records = readNayinRecords(storage);
  writeNayinRecords([record, ...records].slice(0, 40), storage);
  return record;
}

export function deleteNayinRecord(id: string, storage?: StorageLike | null) {
  writeNayinRecords(
    readNayinRecords(storage).filter((item) => item.id !== id),
    storage
  );
}

export function clearNayinRecords(storage?: StorageLike | null) {
  const store = resolveStorage(storage);
  if (!store) return;
  store.removeItem(NAYIN_STORAGE_KEY);
}

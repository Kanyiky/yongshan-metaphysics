/**
 * 紫微斗数本地历史。只使用 localStorage。
 */
import type { SavedZiweiRecord, ZiweiChart, ZiweiInput, ZiweiReport } from "./types";

export const ZIWEI_STORAGE_KEY = "ys_ziwei_history_v1";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage) return storage;
  if (typeof localStorage === "undefined") return null;
  return localStorage;
}

export function readZiweiRecords(storage?: StorageLike | null): SavedZiweiRecord[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(ZIWEI_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item) => item?.id && item?.chart?.ok && item?.chart?.hourUnknown === false && item?.report?.sections?.length === 7)
      : [];
  } catch {
    return [];
  }
}

export function writeZiweiRecords(records: SavedZiweiRecord[], storage?: StorageLike | null) {
  const store = resolveStorage(storage);
  if (!store) return;
  store.setItem(ZIWEI_STORAGE_KEY, JSON.stringify(records));
}

export function saveZiweiRecord(
  input: ZiweiInput,
  chart: ZiweiChart,
  report: ZiweiReport,
  storage?: StorageLike | null
): SavedZiweiRecord {
  const record: SavedZiweiRecord = {
    id: `zw-${Date.now()}-${chart.mingPalace.ganzhi}-${chart.shichen}`,
    savedAt: new Date().toISOString(),
    input,
    chart,
    report
  };
  const records = readZiweiRecords(storage);
  writeZiweiRecords([record, ...records].slice(0, 40), storage);
  return record;
}

export function deleteZiweiRecord(id: string, storage?: StorageLike | null) {
  writeZiweiRecords(
    readZiweiRecords(storage).filter((item) => item.id !== id),
    storage
  );
}

export function clearZiweiRecords(storage?: StorageLike | null) {
  const store = resolveStorage(storage);
  if (!store) return;
  store.removeItem(ZIWEI_STORAGE_KEY);
}

/**
 * 小六壬本地历史。只使用 localStorage，key 固定为 ys_xiaoliuren_history_v1。
 */
import type { SavedXiaoliurenRecord, XiaoliurenChart, XiaoliurenReport } from "./types";

export const XIAOLIUREN_STORAGE_KEY = "ys_xiaoliuren_history_v1";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage) return storage;
  if (typeof localStorage === "undefined") return null;
  return localStorage;
}

export function readXiaoliurenRecords(storage?: StorageLike | null): SavedXiaoliurenRecord[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(XIAOLIUREN_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item) => item?.id && item?.chart?.ok && item?.report?.sections?.length === 5)
      : [];
  } catch {
    return [];
  }
}

export function writeXiaoliurenRecords(records: SavedXiaoliurenRecord[], storage?: StorageLike | null) {
  const store = resolveStorage(storage);
  if (!store) return;
  store.setItem(XIAOLIUREN_STORAGE_KEY, JSON.stringify(records));
}

export function saveXiaoliurenRecord(
  chart: XiaoliurenChart,
  report: XiaoliurenReport,
  storage?: StorageLike | null
): SavedXiaoliurenRecord {
  const tag = chart.cast.method === "time" ? chart.cast.lunarText : chart.cast.numbers.join("-");
  const record: SavedXiaoliurenRecord = {
    id: `xlr-${Date.now()}-${chart.finalPalace.name}-${tag}`,
    savedAt: new Date().toISOString(),
    chart,
    report
  };
  const records = readXiaoliurenRecords(storage);
  writeXiaoliurenRecords([record, ...records].slice(0, 40), storage);
  return record;
}

export function deleteXiaoliurenRecord(id: string, storage?: StorageLike | null) {
  writeXiaoliurenRecords(
    readXiaoliurenRecords(storage).filter((item) => item.id !== id),
    storage
  );
}

export function clearXiaoliurenRecords(storage?: StorageLike | null) {
  const store = resolveStorage(storage);
  if (!store) return;
  store.removeItem(XIAOLIUREN_STORAGE_KEY);
}

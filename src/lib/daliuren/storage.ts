/**
 * 大六壬本地历史。只使用 localStorage，key 固定为 ys_daliuren_history_v1。
 */
import type { DaliurenChart, DaliurenReport, SavedDaliurenRecord } from "./types";

export const DALIUREN_STORAGE_KEY = "ys_daliuren_history_v1";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage) return storage;
  if (typeof localStorage === "undefined") return null;
  return localStorage;
}

export function readDaliurenRecords(storage?: StorageLike | null): SavedDaliurenRecord[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(DALIUREN_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item) => item?.id && item?.chart?.ok && item?.report?.sections?.length === 7)
      : [];
  } catch {
    return [];
  }
}

export function writeDaliurenRecords(records: SavedDaliurenRecord[], storage?: StorageLike | null) {
  const store = resolveStorage(storage);
  if (!store) return;
  store.setItem(DALIUREN_STORAGE_KEY, JSON.stringify(records));
}

export function saveDaliurenRecord(
  chart: DaliurenChart,
  report: DaliurenReport,
  storage?: StorageLike | null
): SavedDaliurenRecord {
  const record: SavedDaliurenRecord = {
    id: `dlr-${Date.now()}-${chart.calendar.pillars.day}-${chart.sanchuan.chu}${chart.sanchuan.zhong}${chart.sanchuan.mo}`,
    savedAt: new Date().toISOString(),
    chart,
    report
  };
  writeDaliurenRecords([record, ...readDaliurenRecords(storage)].slice(0, 40), storage);
  return record;
}

export function deleteDaliurenRecord(id: string, storage?: StorageLike | null) {
  writeDaliurenRecords(
    readDaliurenRecords(storage).filter((item) => item.id !== id),
    storage
  );
}

export function clearDaliurenRecords(storage?: StorageLike | null) {
  const store = resolveStorage(storage);
  if (!store) return;
  store.removeItem(DALIUREN_STORAGE_KEY);
}

/**
 * 奇门遁甲本地历史。只使用 localStorage，key 固定为 ys_qimen_history_v1。
 */
import type { QimenChart, QimenReport, SavedQimenRecord } from "./types";

export const QIMEN_STORAGE_KEY = "ys_qimen_history_v1";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage) return storage;
  if (typeof localStorage === "undefined") return null;
  return localStorage;
}

export function readQimenRecords(storage?: StorageLike | null): SavedQimenRecord[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(QIMEN_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item) => item?.id && item?.chart?.ok && item?.report?.sections?.length === 6)
      : [];
  } catch {
    return [];
  }
}

export function writeQimenRecords(records: SavedQimenRecord[], storage?: StorageLike | null) {
  const store = resolveStorage(storage);
  if (!store) return;
  store.setItem(QIMEN_STORAGE_KEY, JSON.stringify(records));
}

export function saveQimenRecord(chart: QimenChart, report: QimenReport, storage?: StorageLike | null): SavedQimenRecord {
  const record: SavedQimenRecord = {
    id: `qm-${Date.now()}-${chart.chaibu.juLabel}-${chart.calendar.pillars.hour}`,
    savedAt: new Date().toISOString(),
    chart,
    report
  };
  writeQimenRecords([record, ...readQimenRecords(storage)].slice(0, 40), storage);
  return record;
}

export function deleteQimenRecord(id: string, storage?: StorageLike | null) {
  writeQimenRecords(
    readQimenRecords(storage).filter((item) => item.id !== id),
    storage
  );
}

export function clearQimenRecords(storage?: StorageLike | null) {
  const store = resolveStorage(storage);
  if (!store) return;
  store.removeItem(QIMEN_STORAGE_KEY);
}

/**
 * 称骨本地历史。只使用 localStorage。
 */
import type { ChengguChart, ChengguInput, ChengguReport, SavedChengguRecord } from "./types";

export const CHENGGU_STORAGE_KEY = "ys_chenggu_history_v1";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage) return storage;
  if (typeof localStorage === "undefined") return null;
  return localStorage;
}

export function readChengguRecords(storage?: StorageLike | null): SavedChengguRecord[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(CHENGGU_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item) => item?.id && item?.chart?.ok && item?.report?.sections?.length === 5)
      : [];
  } catch {
    return [];
  }
}

export function writeChengguRecords(records: SavedChengguRecord[], storage?: StorageLike | null) {
  const store = resolveStorage(storage);
  if (!store) return;
  store.setItem(CHENGGU_STORAGE_KEY, JSON.stringify(records));
}

export function saveChengguRecord(
  input: ChengguInput,
  chart: ChengguChart,
  report: ChengguReport,
  storage?: StorageLike | null
): SavedChengguRecord {
  const record: SavedChengguRecord = {
    id: `cg-${Date.now()}-${chart.yearGanzhi}-${chart.totalQian ?? "unknown"}`,
    savedAt: new Date().toISOString(),
    input,
    chart,
    report
  };
  const records = readChengguRecords(storage);
  writeChengguRecords([record, ...records].slice(0, 40), storage);
  return record;
}

export function deleteChengguRecord(id: string, storage?: StorageLike | null) {
  writeChengguRecords(
    readChengguRecords(storage).filter((item) => item.id !== id),
    storage
  );
}

export function clearChengguRecords(storage?: StorageLike | null) {
  const store = resolveStorage(storage);
  if (!store) return;
  store.removeItem(CHENGGU_STORAGE_KEY);
}

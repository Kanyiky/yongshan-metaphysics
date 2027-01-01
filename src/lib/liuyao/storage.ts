/**
 * 本地保存完整结构化起卦数据。只使用 localStorage。
 */
import type { LiuyaoReading, SavedLiuyaoRecord } from "./types";

export const LIUYAO_STORAGE_KEY = "ys-liuyao-records-v1";

export function readRecords(storage: Pick<Storage, "getItem"> | null = typeof localStorage === "undefined" ? null : localStorage): SavedLiuyaoRecord[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(LIUYAO_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item?.id && item?.reading?.ben?.lines) : [];
  } catch {
    return [];
  }
}

export function writeRecords(
  records: SavedLiuyaoRecord[],
  storage: Pick<Storage, "setItem"> | null = typeof localStorage === "undefined" ? null : localStorage
) {
  if (!storage) return;
  storage.setItem(LIUYAO_STORAGE_KEY, JSON.stringify(records));
}

export function saveReading(
  reading: LiuyaoReading,
  storage: Pick<Storage, "getItem" | "setItem"> | null = typeof localStorage === "undefined" ? null : localStorage
): SavedLiuyaoRecord {
  const record: SavedLiuyaoRecord = {
    id: `ly-${Date.now()}-${reading.ben.kingWen}-${reading.movingPositions.join("") || "0"}`,
    savedAt: new Date().toISOString(),
    reading
  };
  const records = readRecords(storage);
  writeRecords([record, ...records].slice(0, 40), storage);
  return record;
}

export function verifyRecord(record: SavedLiuyaoRecord, recomputed: LiuyaoReading): boolean {
  return (
    record.reading.ben.fullName === recomputed.ben.fullName &&
    record.reading.bian.fullName === recomputed.bian.fullName &&
    JSON.stringify(record.reading.castLines.map((line) => line.value)) === JSON.stringify(recomputed.castLines.map((line) => line.value)) &&
    record.reading.palace.shi === recomputed.palace.shi &&
    record.reading.calendar.dayGanZhi === recomputed.calendar.dayGanZhi
  );
}

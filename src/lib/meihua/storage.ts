/**
 * 本地保存。只使用 localStorage，不引入账号或外部数据库。
 */
import type { MeihuaReading, SavedMeihuaRecord } from "./types";

export const MEIHUA_STORAGE_KEY = "ys-meihua-records-v1";

export function readRecords(storage: Pick<Storage, "getItem"> | null = typeof localStorage === "undefined" ? null : localStorage): SavedMeihuaRecord[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(MEIHUA_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item?.id && item?.reading?.ben?.lines) : [];
  } catch {
    return [];
  }
}

export function writeRecords(
  records: SavedMeihuaRecord[],
  storage: Pick<Storage, "setItem"> | null = typeof localStorage === "undefined" ? null : localStorage
) {
  if (!storage) return;
  storage.setItem(MEIHUA_STORAGE_KEY, JSON.stringify(records));
}

export function saveReading(
  reading: MeihuaReading,
  storage: Pick<Storage, "getItem" | "setItem"> | null = typeof localStorage === "undefined" ? null : localStorage
): SavedMeihuaRecord {
  const record: SavedMeihuaRecord = {
    id: `mh-${Date.now()}-${reading.ben.kingWen}-${reading.movingLine}`,
    savedAt: new Date().toISOString(),
    reading
  };
  const records = readRecords(storage);
  writeRecords([record, ...records].slice(0, 40), storage);
  return record;
}

export function verifyRecord(record: SavedMeihuaRecord, recomputed: MeihuaReading): boolean {
  return (
    record.reading.ben.fullName === recomputed.ben.fullName &&
    record.reading.hu.fullName === recomputed.hu.fullName &&
    record.reading.bian.fullName === recomputed.bian.fullName &&
    record.reading.movingLine === recomputed.movingLine &&
    record.reading.analysis.tiYong.ti.name === recomputed.analysis.tiYong.ti.name &&
    record.reading.analysis.tiYong.yong.name === recomputed.analysis.tiYong.yong.name &&
    JSON.stringify(record.reading.ben.lines) === JSON.stringify(recomputed.ben.lines)
  );
}

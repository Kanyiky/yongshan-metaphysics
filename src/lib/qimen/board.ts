/**
 * 时家转盘排局。中五宫一律寄坤二宫，转盘环不含五宫。
 */
import {
  GODS,
  OUTER_RING,
  PALACES,
  PALACE_IDS,
  SANQI_LIUYI,
  flyPalace,
  hostPalace,
  hourIndexInXun,
  originalDoor,
  originalStar,
  palaceOfBranch,
  rotateRing
} from "./data/palaces";
import type {
  ChaibuResult,
  EarthPlate,
  OuterPalaceId,
  PalaceBoard,
  PalaceId,
  QimenBoard,
  QimenCalendarSnapshot,
  ZhiFuZhiShi
} from "./types";

export function buildEarthPlate(dun: "yang" | "yin", ju: number): EarthPlate {
  if (!Number.isInteger(ju) || ju < 1 || ju > 9) throw new Error(`局数无效：${ju}`);
  const earth = {} as EarthPlate;
  let palace = ju as PalaceId;
  SANQI_LIUYI.forEach((stem) => {
    earth[palace] = stem;
    palace = flyPalace(palace, 1, dun === "yang");
  });
  PALACE_IDS.forEach((id) => {
    if (!earth[id]) throw new Error(`地盘缺宫：${id}`);
  });
  return earth;
}

export function findStemPalace(earth: EarthPlate, stem: string): PalaceId {
  const hit = PALACE_IDS.find((id) => earth[id] === stem);
  if (!hit) throw new Error(`地盘找不到天干：${stem}`);
  return hit;
}

function emptyPalace(id: PalaceId, earthStem: string): PalaceBoard {
  const config = PALACES[id];
  return {
    id,
    name: config.name,
    gua: config.gua,
    direction: config.direction,
    element: config.element,
    earthStem,
    heavenStem: null,
    hostedStem: null,
    star: null,
    hostedStar: null,
    door: null,
    god: null,
    isCenterHost: id === 5,
    kongWang: false,
    yiMa: false,
    patternMarks: []
  };
}

export function buildQimenBoard(calendar: QimenCalendarSnapshot, chaibu: ChaibuResult): QimenBoard {
  const earth = buildEarthPlate(chaibu.dun, chaibu.ju);
  const yang = chaibu.dun === "yang";
  const hourStem = calendar.pillars.hourStem;
  const lookupStem = hourStem === "甲" ? calendar.xunYi : hourStem;
  const xunPalace = findStemPalace(earth, calendar.xunYi);
  const hourStemPalace = hourStem === "甲" ? xunPalace : findStemPalace(earth, lookupStem);
  const xunPalaceHosted = hostPalace(xunPalace);
  const hourStemPalaceHosted = hostPalace(hourStemPalace);
  const zhiFuStar = originalStar(xunPalace);
  const zhiShiDoor = originalDoor(xunPalace);
  const zhiShiSteps = hourIndexInXun(calendar.pillars.hour);
  const flown = flyPalace(xunPalace, zhiShiSteps, yang);
  const zhiShiPalace = hostPalace(flown);

  const starFrom = rotateRing(xunPalaceHosted, hourStemPalaceHosted);
  const doorFrom = rotateRing(xunPalaceHosted, zhiShiPalace);
  const palaces = {} as Record<PalaceId, PalaceBoard>;
  PALACE_IDS.forEach((id) => {
    palaces[id] = emptyPalace(id, earth[id]);
  });

  OUTER_RING.forEach((dest) => {
    const starHome = starFrom[dest];
    const doorHome = doorFrom[dest];
    palaces[dest].star = originalStar(starHome);
    palaces[dest].heavenStem = earth[starHome];
    palaces[dest].door = originalDoor(doorHome);
    if (starHome === 2) {
      palaces[dest].hostedStar = "天禽";
      palaces[dest].hostedStem = earth[5];
    }
  });

  const ruiPalace = OUTER_RING.find((id) => palaces[id].star === "天芮") || 2;
  palaces[5].star = "天禽";
  palaces[5].heavenStem = earth[5];
  palaces[5].hostedStem = earth[5];
  palaces[5].door = palaces[ruiPalace].door;
  palaces[5].god = palaces[ruiPalace].god;

  const godStart = OUTER_RING.indexOf(hourStemPalaceHosted);
  GODS.forEach((god, index) => {
    const ringPos = yang ? (godStart + index) % 8 : (godStart - index + 8) % 8;
    palaces[OUTER_RING[ringPos]].god = god;
  });
  palaces[5].god = palaces[ruiPalace].god;
  palaces[5].door = palaces[ruiPalace].door;

  const kongPalaces = new Set(calendar.xunKong.map((branch) => palaceOfBranch(branch)));
  OUTER_RING.forEach((id) => {
    palaces[id].kongWang = kongPalaces.has(id);
    palaces[id].yiMa = id === calendar.yiMaPalace;
  });

  const starFuYin = OUTER_RING.every((id) => palaces[id].star === originalStar(id));
  const doorFuYin = OUTER_RING.every((id) => palaces[id].door === originalDoor(id));
  const starFanYin = OUTER_RING.every((id) => palaces[id].star === originalStar(id === 1 ? 9 : id === 9 ? 1 : id === 2 ? 8 : id === 8 ? 2 : id === 3 ? 7 : id === 7 ? 3 : id === 4 ? 6 : 4));
  const doorFanYin = OUTER_RING.every((id) => palaces[id].door === originalDoor(id === 1 ? 9 : id === 9 ? 1 : id === 2 ? 8 : id === 8 ? 2 : id === 3 ? 7 : id === 7 ? 3 : id === 4 ? 6 : 4));

  const zhi: ZhiFuZhiShi = {
    xunShou: calendar.xunShou,
    xunYi: calendar.xunYi,
    xunPalace,
    xunPalaceHosted,
    zhiFuStar,
    zhiFuPalace: hourStemPalaceHosted,
    zhiShiDoor,
    zhiShiPalace,
    hourStemPalace,
    hourStemPalaceHosted,
    zhiShiSteps
  };

  return { earth, palaces, zhi, starFuYin, doorFuYin, starFanYin, doorFanYin };
}

export function palaceHeavenStems(palace: PalaceBoard): string[] {
  return [palace.heavenStem, palace.hostedStem].filter((item): item is string => Boolean(item));
}

export function findHeavenStemPalace(board: QimenBoard, stem: string): OuterPalaceId | null {
  for (const id of OUTER_RING) {
    if (palaceHeavenStems(board.palaces[id]).includes(stem)) return id;
  }
  return null;
}

export function findDoorPalace(board: QimenBoard, door: string): OuterPalaceId | null {
  for (const id of OUTER_RING) {
    if (board.palaces[id].door === door) return id;
  }
  return null;
}

export function findGodPalace(board: QimenBoard, god: string): OuterPalaceId | null {
  for (const id of OUTER_RING) {
    if (board.palaces[id].god === god) return id;
  }
  return null;
}

export function findStarPalace(board: QimenBoard, star: string): OuterPalaceId | null {
  for (const id of OUTER_RING) {
    if (board.palaces[id].star === star || board.palaces[id].hostedStar === star) return id;
  }
  return null;
}

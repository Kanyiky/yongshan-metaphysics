/**
 * 称骨算命采用单一通行版本，不与其他抄本拼接。
 *
 * 选定版本：《袁天罡称骨歌》百度百科通行本
 * 条目：https://baike.baidu.com/item/袁天罡称骨歌
 *
 * 取舍说明：
 * 1. 骨重表与「评骨格歌诀」同出这一条目，避免年表取甲本、歌诀取乙本。
 * 2. 年表癸亥作七钱。另有抄本作六钱，本系统不混用。
 * 3. 日表二十作一两五钱。另有抄本作一两，本系统不混用。
 * 4. 歌诀采用该条目「评骨格歌诀」正文四句，不收录寿数、死期一类注解。
 * 5. 该通行本正文不分男女。同条目另附「评骨格歌诀（2）」男女分列，文字出入较大，本系统不混入。
 * 6. 歌诀收到七两二钱；按本表四项相加，实际可达范围为二两一钱至七两一钱。七两二钱保留备查，正常排盘不会落到这一档。
 */

export const CHENGGU_ALGORITHM_VERSION = "chenggu-engine-1.0.0";
export const CHENGGU_RULE_VERSION = "yuantian-gang-baike-tongxing-v1";

export const CHENGGU_SOURCE = "《袁天罡称骨歌》百度百科通行本";
export const CHENGGU_SOURCE_DETAIL =
  "骨重表与称骨歌诀均取自百度百科「袁天罡称骨歌」条目所录通行本。年表癸亥作七钱，日表二十作一两五钱。歌诀采用该条目「评骨格歌诀」正文，不分男女。";

export const CHENGGU_VERSION_NOTE =
  "本系统只采用《袁天罡称骨歌》百度百科通行本。癸亥年按七钱计，二十日按一两五钱计。另本或作癸亥六钱、二十日一两，此处不混用。";

export const CHENGGU_SCOPE =
  "适用于按农历年、月、日、时查表相加的民间称骨简法。结果属于传统文化文本对照，不是科学测定，也不能单独决定一个人的现实际遇。";

export const CHENGGU_LEAP_NOTE =
  "农历闰月按当月本月份计重。例如闰四月仍查四月骨重，不改查下一月。";

export const CHENGGU_YEAR_NOTE =
  "年骨重按农历干支年查表，以正月初一换年，与本地农历库按春节纪年的干支年一致。立春前后若尚未过春节，仍用上一年干支。";

export const CHENGGU_HOUR_UNKNOWN_NOTICE =
  "出生时辰不详，无法确定最终总骨重与歌诀落点。下面只给出年、月、日三项基础骨重，以及十二时辰各自对应的总骨重范围，供对照，不生成单一歌诀。";

export const CHENGGU_BANNED_PHRASES = [
  "从传统命理来看",
  "需要结合实际情况",
  "整体来看有利也有不利",
  "具有一定的参考价值"
] as const;

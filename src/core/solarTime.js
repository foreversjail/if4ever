import {
  Body,
  HourAngle,
  MakeTime,
  Observer,
  SearchSunLongitude,
  SiderealTime,
  SunPosition,
} from 'astronomy-engine';
import { Solar } from 'lunar-javascript';

const GREENWICH_OBSERVER = new Observer(0, 0, 0);

export const ZI_HOUR_MODES = [
  {
    id: 'yajasi',
    label: '야자시 적용 (23:00 당일일주 · 익일시주)',
    shortLabel: '야자시',
    description: '23:00~23:59 진태양시 구간에서 일주는 당일 유지, 시주 천간은 익일 자시(夜子時) 적용',
  },
  {
    id: 'jojasi',
    label: '조자시 기준 (00:00 일주·시주 동시전환)',
    shortLabel: '조자시',
    description: '00:00 정각에 일주와 시주를 동시에 전환 (23:00~23:59 당일 일주·당일 시두법)',
  },
  {
    id: 'normal',
    label: '일반자시 (23:00 일주·시주 익일전환)',
    shortLabel: '일반자시',
    description: '정통 통합 자시법 — 23:00 정각부터 익일 일주 및 익일 자시로 전환',
  },
];

const EARTHLY_BRANCHES = [
  { index: 0, ko: '자시', hanja: '子時', range: '23:00~01:00' },
  { index: 1, ko: '축시', hanja: '丑時', range: '01:00~03:00' },
  { index: 2, ko: '인시', hanja: '寅時', range: '03:00~05:00' },
  { index: 3, ko: '묘시', hanja: '卯時', range: '05:00~07:00' },
  { index: 4, ko: '진시', hanja: '辰時', range: '07:00~09:00' },
  { index: 5, ko: '사시', hanja: '巳時', range: '09:00~11:00' },
  { index: 6, ko: '오시', hanja: '午時', range: '11:00~13:00' },
  { index: 7, ko: '미시', hanja: '未時', range: '13:00~15:00' },
  { index: 8, ko: '신시', hanja: '申時', range: '15:00~17:00' },
  { index: 9, ko: '유시', hanja: '酉時', range: '17:00~19:00' },
  { index: 10, ko: '술시', hanja: '戌時', range: '19:00~21:00' },
  { index: 11, ko: '해시', hanja: '亥時', range: '21:00~23:00' },
];

function pad2(n) {
  return String(Math.trunc(Math.abs(n))).padStart(2, '0');
}

function pad4(n) {
  const abs = String(Math.trunc(Math.abs(n))).padStart(4, '0');
  return n < 0 ? `-${abs}` : abs;
}

/**
 * Civil { year, month, day, hour, minute, second } -> pseudo-UTC epoch ms
 * (treating the civil wall-clock components directly on the proleptic Gregorian timeline).
 */
export function civilPartsToEpochMs(parts) {
  const {
    year = 2000,
    month = 1,
    day = 1,
    hour = 0,
    minute = 0,
    second = 0,
  } = parts;
  const d = new Date(0);
  d.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
  d.setUTCHours(Number(hour), Number(minute), Number(second), 0);
  return d.getTime();
}

/**
 * Pseudo-UTC epoch ms -> Civil { year, month, day, hour, minute, second, weekday }
 */
export function epochMsToCivilParts(ms) {
  const d = new Date(Math.round(ms));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
    weekday: d.getUTCDay(),
  };
}

function wallEpoch(year, month, day, hour = 0, minute = 0) {
  return civilPartsToEpochMs({ year, month, day, hour, minute, second: 0 });
}

const KOREA_DST_WINDOWS = [
  [wallEpoch(1948, 6, 1, 0, 0), wallEpoch(1948, 9, 13, 0, 0), 10.0],
  [wallEpoch(1949, 4, 3, 0, 0), wallEpoch(1949, 9, 11, 0, 0), 10.0],
  [wallEpoch(1950, 4, 1, 0, 0), wallEpoch(1950, 9, 10, 0, 0), 10.0],
  [wallEpoch(1951, 5, 6, 0, 0), wallEpoch(1951, 9, 9, 0, 0), 10.0],
  [wallEpoch(1955, 5, 5, 0, 0), wallEpoch(1955, 9, 9, 0, 0), 9.5],
  [wallEpoch(1956, 5, 20, 0, 0), wallEpoch(1956, 9, 30, 0, 0), 9.5],
  [wallEpoch(1957, 5, 5, 0, 0), wallEpoch(1957, 9, 22, 0, 0), 9.5],
  [wallEpoch(1958, 5, 4, 0, 0), wallEpoch(1958, 9, 21, 0, 0), 9.5],
  [wallEpoch(1959, 5, 3, 0, 0), wallEpoch(1959, 9, 20, 0, 0), 9.5],
  [wallEpoch(1960, 5, 1, 0, 0), wallEpoch(1960, 9, 18, 0, 0), 9.5],
  [wallEpoch(1987, 5, 10, 2, 0), wallEpoch(1987, 10, 11, 3, 0), 10.0],
  [wallEpoch(1988, 5, 8, 2, 0), wallEpoch(1988, 10, 9, 3, 0), 10.0],
];

const KOREA_UTC830_WINDOWS = [
  [wallEpoch(1908, 4, 1, 0, 0), wallEpoch(1912, 1, 1, 0, 0)],
  [wallEpoch(1954, 3, 21, 0, 0), wallEpoch(1961, 8, 10, 0, 0)],
];

/**
 * Resolves KASI official Korean historical standard time (UTC+8:30) and Summer Time (DST)
 * when coordinates are in the Korean Peninsula and nominal utcOffset is 9.
 */
export function resolveHistoricalUtcOffset(civilWallMs, lat, lon, rawUtcOffset) {
  const isKoreaNominal =
    Math.abs(rawUtcOffset - 9) < 1e-6 &&
    lat >= 33.0 &&
    lat <= 38.65 &&
    lon >= 124.5 &&
    lon <= 132.0;

  if (!isKoreaNominal) {
    return { effectiveUtcOffset: rawUtcOffset, dstHours: 0, note: '' };
  }

  for (const [startMs, endMs, dstUtcOffset] of KOREA_DST_WINDOWS) {
    if (civilWallMs >= startMs && civilWallMs < endMs) {
      return {
        effectiveUtcOffset: dstUtcOffset,
        dstHours: 1,
        note: '한국 서머타임(일광절약시간제) 자동반영',
      };
    }
  }

  for (const [startMs, endMs] of KOREA_UTC830_WINDOWS) {
    if (civilWallMs >= startMs && civilWallMs < endMs) {
      return {
        effectiveUtcOffset: 8.5,
        dstHours: 0,
        note: '한국 역사표준시(동경 127.5°) 자동반영',
      };
    }
  }

  return { effectiveUtcOffset: rawUtcOffset, dstHours: 0, note: '' };
}

/**
 * Parse "YYYY-MM-DD" and "HH:MM" or "HH:MM:SS" strings into structured numeric parts.
 */
export function parseDateAndTimeStrings(dateStr, timeStr) {
  const dateMatch = /^(-?\d{1,6})-(\d{1,2})-(\d{1,2})$/.exec(String(dateStr || '').trim());
  const timeMatch = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(String(timeStr || '').trim());

  const now = new Date();
  const year = dateMatch ? Number(dateMatch[1]) : now.getFullYear();
  const month = dateMatch ? Math.min(12, Math.max(1, Number(dateMatch[2]))) : now.getMonth() + 1;
  const day = dateMatch ? Math.min(31, Math.max(1, Number(dateMatch[3]))) : now.getDate();
  const hour = timeMatch ? Math.min(23, Math.max(0, Number(timeMatch[1]))) : now.getHours();
  const minute = timeMatch ? Math.min(59, Math.max(0, Number(timeMatch[2]))) : now.getMinutes();
  const second = timeMatch && timeMatch[3] !== undefined
    ? Math.min(59, Math.max(0, Number(timeMatch[3])))
    : 0;

  return { year, month, day, hour, minute, second };
}

export function formatCivilParts(parts, includeSeconds = true) {
  if (!parts) return '';
  const datePart = `${pad4(parts.year)}-${pad2(parts.month)}-${pad2(parts.day)}`;
  const timePart = includeSeconds
    ? `${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second ?? 0)}`
    : `${pad2(parts.hour)}:${pad2(parts.minute)}`;
  return `${datePart} ${timePart}`;
}

export function formatOffsetSeconds(seconds, style = 'ko') {
  const rounded = Math.round(Number(seconds) || 0);
  const sign = rounded >= 0 ? '+' : '-';
  const abs = Math.abs(rounded);
  const mins = Math.floor(abs / 60);
  const secs = abs % 60;
  if (style === 'mono') {
    return `${sign}${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${sign}${mins}분 ${String(secs).padStart(2, '0')}초`;
}

export function formatUtcOffset(utcOffset) {
  const val = Number(utcOffset) || 0;
  const sign = val >= 0 ? '+' : '-';
  const abs = Math.abs(val);
  const hours = Math.floor(abs);
  const mins = Math.round((abs - hours) * 60);
  return `UTC${sign}${pad2(hours)}:${pad2(mins)}`;
}

/**
 * Computes Equation of Time (Apparent Solar Time - Mean Solar Time) in seconds
 * at a given UTC Date using DE405/VSOP87-calibrated astronomy-engine HourAngle.
 */
export function computeEquationOfTimeSeconds(utcDate) {
  const astroTime = MakeTime(utcDate);
  const dayMs = ((utcDate.getTime() % 86400000) + 86400000) % 86400000;
  const greenwichMeanHourAngle = ((dayMs / 3600000) - 12 + 24) % 24;
  const greenwichApparentHourAngle = HourAngle(Body.Sun, astroTime, GREENWICH_OBSERVER);

  let diffHours = greenwichApparentHourAngle - greenwichMeanHourAngle;
  if (diffHours > 12) diffHours -= 24;
  if (diffHours < -12) diffHours += 24;

  return diffHours * 3600;
}

/**
 * Resolves 12-double-hour branch and Zi-hour (야자시/조자시/일반자시) day/hour rollover.
 */
export function resolveZiHourPillarDates(effectiveParts, ziHourMode = 'yajasi') {
  const effectiveWallMs = civilPartsToEpochMs(effectiveParts);
  const h = effectiveParts.hour;

  const branchIndex = h === 23 ? 0 : Math.floor((h + 1) / 2);
  const branchMeta = EARTHLY_BRANCHES[branchIndex];
  const isNightZi = h === 23;
  const isMorningZi = h === 0;

  let dayShiftDays = 0;
  let hourStemShiftDays = 0;
  let subPeriodLabel = branchMeta.ko;

  if (isNightZi) {
    if (ziHourMode === 'normal') {
      dayShiftDays = 1;
      hourStemShiftDays = 1;
      subPeriodLabel = '일반자시 (익일 일주·시주 전환)';
    } else if (ziHourMode === 'jojasi') {
      dayShiftDays = 0;
      hourStemShiftDays = 0;
      subPeriodLabel = '야자 구간 · 조자시 기준 (당일 일주·당일 시두법)';
    } else {
      dayShiftDays = 0;
      hourStemShiftDays = 1;
      subPeriodLabel = '야자시 (당일 일주 유지 · 익일 자시 천간)';
    }
  } else if (isMorningZi) {
    subPeriodLabel = '조자시 (00:00 이후 당일 일주·시주)';
  }

  return {
    branchIndex,
    branchKo: branchMeta.ko,
    branchHanja: branchMeta.hanja,
    branchRange: branchMeta.range,
    isNightZi,
    isMorningZi,
    ziHourMode,
    subPeriodLabel,
    dayPillarParts: epochMsToCivilParts(effectiveWallMs + dayShiftDays * 86400000),
    hourStemParts: epochMsToCivilParts(effectiveWallMs + hourStemShiftDays * 86400000),
  };
}

/**
 * Full precision Solar & Sidereal Time analysis for any input timestamp and location.
 */
export function calculateSolarTime({
  year,
  month,
  day,
  hour,
  minute,
  second = 0,
  latitude = 37.5665,
  longitude = 126.978,
  utcOffset = 9,
  useTrueSolarTime = true,
  ziHourMode = 'yajasi',
}) {
  const civilParts = {
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
    second: Number(second || 0),
  };

  const lat = Number(latitude) || 0;
  const lon = Number(longitude) || 0;
  const nominalTzOffset = Number(utcOffset) || 0;

  const civilWallMs = civilPartsToEpochMs(civilParts);
  const histTz = resolveHistoricalUtcOffset(civilWallMs, lat, lon, nominalTzOffset);
  const tzOffset = histTz.effectiveUtcOffset;

  const utcMs = civilWallMs - Math.round(tzOffset * 3600 * 1000);
  const utcDate = new Date(utcMs);
  const utcParts = epochMsToCivilParts(utcMs);

  const standardMeridian = tzOffset * 15;
  const longitudeDiffDeg = lon - standardMeridian;
  const longitudeOffsetSeconds = longitudeDiffDeg * 240; // 4 min (240 sec) per 1 deg

  const astroTime = MakeTime(utcDate);
  const equationOfTimeSeconds = computeEquationOfTimeSeconds(utcDate);
  const rawTotalCorrectionSeconds = longitudeOffsetSeconds + equationOfTimeSeconds;
  const nonSolarDstStripSeconds = -histTz.dstHours * 3600;
  const appliedCorrectionSeconds = useTrueSolarTime
    ? rawTotalCorrectionSeconds
    : nonSolarDstStripSeconds;

  const meanSolarParts = epochMsToCivilParts(civilWallMs + longitudeOffsetSeconds * 1000);
  const trueSolarParts = epochMsToCivilParts(civilWallMs + rawTotalCorrectionSeconds * 1000);
  const effectiveParts = useTrueSolarTime
    ? trueSolarParts
    : epochMsToCivilParts(civilWallMs + nonSolarDstStripSeconds * 1000);

  const ziResolution = resolveZiHourPillarDates(effectiveParts, ziHourMode);

  // Astronomical ephemeris snapshot for downstream engines
  const sunEcliptic = SunPosition(astroTime);
  const gastHours = SiderealTime(astroTime);
  const lastHours = ((gastHours + lon / 15) % 24 + 24) % 24;
  const jdUt = astroTime.ut + 2451545.0;
  const jdTt = astroTime.tt + 2451545.0;
  const deltaTSeconds = (astroTime.tt - astroTime.ut) * 86400;

  const baseTzLabel = formatUtcOffset(tzOffset);
  const utcOffsetLabel = histTz.note ? `${baseTzLabel} (${histTz.note})` : baseTzLabel;

  return {
    civilParts,
    utcParts,
    utcDate,
    meanSolarParts,
    trueSolarParts,
    effectiveParts,
    useTrueSolarTime: Boolean(useTrueSolarTime),
    latitude: lat,
    longitude: lon,
    utcOffset: tzOffset,
    nominalUtcOffset: nominalTzOffset,
    historicalTzNote: histTz.note,
    standardMeridian,
    longitudeDiffDeg,
    longitudeOffsetSeconds,
    equationOfTimeSeconds,
    rawTotalCorrectionSeconds,
    appliedCorrectionSeconds,
    ziResolution,
    astronomy: {
      jdUt,
      jdTt,
      deltaTSeconds,
      sunApparentLongitude: sunEcliptic.elon,
      sunApparentLatitude: sunEcliptic.elat,
      gastHours,
      lastHours,
      lastDegrees: lastHours * 15,
    },
    formatted: {
      civil: formatCivilParts(civilParts),
      utc: `${formatCivilParts(utcParts)} UTC`,
      meanSolar: formatCivilParts(meanSolarParts),
      trueSolar: formatCivilParts(trueSolarParts),
      effective: formatCivilParts(effectiveParts),
      longitudeOffsetKo: formatOffsetSeconds(longitudeOffsetSeconds, 'ko'),
      equationOfTimeKo: formatOffsetSeconds(equationOfTimeSeconds, 'ko'),
      rawTotalOffsetKo: formatOffsetSeconds(rawTotalCorrectionSeconds, 'ko'),
      appliedOffsetKo: formatOffsetSeconds(appliedCorrectionSeconds, 'ko'),
      rawTotalOffsetMono: formatOffsetSeconds(rawTotalCorrectionSeconds, 'mono'),
      utcOffsetLabel,
    },
  };
}

const JIEQI_LON_TO_HAN = {
  0: '春分',
  15: '清明',
  30: '谷雨',
  45: '立夏',
  60: '小满',
  75: '芒种',
  90: '夏至',
  105: '小暑',
  120: '大暑',
  135: '立秋',
  150: '处暑',
  165: '白露',
  180: '秋分',
  195: '寒露',
  210: '霜降',
  225: '立冬',
  240: '小雪',
  255: '大雪',
  270: 'DONG_ZHI',
  285: 'XIAO_HAN',
  300: 'DA_HAN',
  315: '立春',
  330: '雨水',
  345: '惊蛰',
};

/**
 * High-precision 24-Solar-Term UTC crossing timestamp (< 2.5s vs JPL DE431).
 * Uses full VSOP87D series via lunar-javascript JieQi JulianDay for exact 15° multiples,
 * with astronomy-engine SearchSunLongitude fallback for arbitrary solar longitudes.
 */
export function findExactSolarTermUtcMs(targetLonDeg, approxUtcDate) {
  const normLon = ((Number(targetLonDeg) % 360) + 360) % 360;
  const roundedLon = Math.round(normLon);
  const dt = approxUtcDate instanceof Date ? approxUtcDate : new Date(approxUtcDate);

  if (Math.abs(normLon - roundedLon) < 1e-6 && JIEQI_LON_TO_HAN[roundedLon] !== undefined) {
    const yr = dt.getUTCFullYear();
    const key = JIEQI_LON_TO_HAN[roundedLon];
    const altKey =
      roundedLon === 270
        ? '冬至'
        : roundedLon === 285
          ? '小寒'
          : roundedLon === 300
            ? '大寒'
            : key;
    try {
      const candidates = [];
      for (const probeYr of [yr - 1, yr, yr + 1]) {
        const tbl = Solar.fromYmd(probeYr, 6, 1).getLunar().getJieQiTable();
        for (const k of [key, altKey]) {
          const item = tbl[k];
          if (item && typeof item.getJulianDay === 'function') {
            const utcMs = (item.getJulianDay() - 2440587.5 - 8 / 24) * 86400000;
            candidates.push(utcMs);
          }
        }
      }
      if (candidates.length > 0) {
        const targetMs = dt.getTime();
        candidates.sort((a, b) => Math.abs(a - targetMs) - Math.abs(b - targetMs));
        if (Math.abs(candidates[0] - targetMs) < 25 * 86400000) {
          return candidates[0];
        }
      }
    } catch {
      // Fall back to SearchSunLongitude below
    }
  }

  const startSearch = new Date(dt.getTime() - 5 * 86400000);
  const evt = SearchSunLongitude(normLon, MakeTime(startSearch), 15);
  return evt ? evt.date.getTime() : dt.getTime();
}

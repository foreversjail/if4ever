/**
 * Offline Multilingual Geographic & IANA Timezone Engine
 * - Method A: 30 Korean + 20 World quick presets & Browser Geolocation GPS
 * - Method B: Lazy-loaded offline static city DB (`src/data/offlineCities.json`, 19,600+ global & Korean admin regions)
 *   Zero external network / Nominatim API calls; 100% offline capable (< 5ms in-memory search).
 */

export const KOREA_CITIES = [
  { id: 'kr-seoul', name: '서울특별시 (중구·종로)', region: 'KR', lat: 37.5665, lon: 126.9780, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-seoul-gangnam', name: '서울특별시 강남구', region: 'KR', lat: 37.5172, lon: 127.0473, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-busan', name: '부산광역시', region: 'KR', lat: 35.1796, lon: 129.0756, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-daegu', name: '대구광역시', region: 'KR', lat: 35.8714, lon: 128.6014, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-incheon', name: '인천광역시', region: 'KR', lat: 37.4563, lon: 126.7052, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-gwangju', name: '광주광역시', region: 'KR', lat: 35.1595, lon: 126.8526, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-daejeon', name: '대전광역시', region: 'KR', lat: 36.3504, lon: 127.3845, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-ulsan', name: '울산광역시', region: 'KR', lat: 35.5384, lon: 129.3114, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-sejong', name: '세종특별자치시', region: 'KR', lat: 36.4800, lon: 127.2890, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-suwon', name: '경기 수원시', region: 'KR', lat: 37.2636, lon: 127.0286, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-seongnam', name: '경기 성남시', region: 'KR', lat: 37.4200, lon: 127.1267, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-goyang', name: '경기 고양시', region: 'KR', lat: 37.6584, lon: 126.8320, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-yongin', name: '경기 용인시', region: 'KR', lat: 37.2411, lon: 127.1776, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-bucheon', name: '경기 부천시', region: 'KR', lat: 37.5034, lon: 126.7660, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-ansan', name: '경기 안산시', region: 'KR', lat: 37.3219, lon: 126.8309, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-anyang', name: '경기 안양시', region: 'KR', lat: 37.3943, lon: 126.9568, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-namyangju', name: '경기 남양주시', region: 'KR', lat: 37.6360, lon: 127.2165, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-hwaseong', name: '경기 화성시', region: 'KR', lat: 37.1995, lon: 126.8313, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-pyeongtaek', name: '경기 평택시', region: 'KR', lat: 36.9921, lon: 127.1129, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-chuncheon', name: '강원 춘천시', region: 'KR', lat: 37.8813, lon: 127.7298, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-gangneung', name: '강원 강릉시', region: 'KR', lat: 37.7519, lon: 128.8761, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-wonju', name: '강원 원주시', region: 'KR', lat: 37.3422, lon: 127.9202, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-cheongju', name: '충북 청주시', region: 'KR', lat: 36.6424, lon: 127.4890, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-cheonan', name: '충남 천안시', region: 'KR', lat: 36.8151, lon: 127.1139, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-jeonju', name: '전북 전주시', region: 'KR', lat: 35.8242, lon: 127.1480, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-mokpo', name: '전남 목포시', region: 'KR', lat: 34.8118, lon: 126.3922, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-yeosu', name: '전남 여수시', region: 'KR', lat: 34.7604, lon: 127.6622, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-pohang', name: '경북 포항시', region: 'KR', lat: 36.0190, lon: 129.3435, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-changwon', name: '경남 창원시', region: 'KR', lat: 35.2280, lon: 128.6811, utcOffset: 9, ianaTz: 'Asia/Seoul' },
  { id: 'kr-jeju', name: '제주특별자치도 제주시', region: 'KR', lat: 33.4996, lon: 126.5312, utcOffset: 9, ianaTz: 'Asia/Seoul' },
];

export const WORLD_CITIES = [
  { id: 'wd-tokyo', name: '도쿄 (Tokyo, JP)', region: 'WORLD', lat: 35.6762, lon: 139.6503, utcOffset: 9, ianaTz: 'Asia/Tokyo' },
  { id: 'wd-osaka', name: '오사카 (Osaka, JP)', region: 'WORLD', lat: 34.6937, lon: 135.5023, utcOffset: 9, ianaTz: 'Asia/Tokyo' },
  { id: 'wd-beijing', name: '베이징 (Beijing, CN)', region: 'WORLD', lat: 39.9042, lon: 116.4074, utcOffset: 8, ianaTz: 'Asia/Shanghai' },
  { id: 'wd-shanghai', name: '상하이 (Shanghai, CN)', region: 'WORLD', lat: 31.2304, lon: 121.4737, utcOffset: 8, ianaTz: 'Asia/Shanghai' },
  { id: 'wd-hongkong', name: '홍콩 (Hong Kong, HK)', region: 'WORLD', lat: 22.3193, lon: 114.1694, utcOffset: 8, ianaTz: 'Asia/Hong_Kong' },
  { id: 'wd-taipei', name: '타이베이 (Taipei, TW)', region: 'WORLD', lat: 25.0330, lon: 121.5654, utcOffset: 8, ianaTz: 'Asia/Taipei' },
  { id: 'wd-singapore', name: '싱가포르 (Singapore, SG)', region: 'WORLD', lat: 1.3521, lon: 103.8198, utcOffset: 8, ianaTz: 'Asia/Singapore' },
  { id: 'wd-bangkok', name: '방콕 (Bangkok, TH)', region: 'WORLD', lat: 13.7563, lon: 100.5018, utcOffset: 7, ianaTz: 'Asia/Bangkok' },
  { id: 'wd-delhi', name: '뉴델리 (New Delhi, IN)', region: 'WORLD', lat: 28.6139, lon: 77.2090, utcOffset: 5.5, ianaTz: 'Asia/Kolkata' },
  { id: 'wd-dubai', name: '두바이 (Dubai, AE)', region: 'WORLD', lat: 25.2048, lon: 55.2708, utcOffset: 4, ianaTz: 'Asia/Dubai' },
  { id: 'wd-moscow', name: '모스크바 (Moscow, RU)', region: 'WORLD', lat: 55.7558, lon: 37.6173, utcOffset: 3, ianaTz: 'Europe/Moscow' },
  { id: 'wd-london', name: '런던 (London, UK)', region: 'WORLD', lat: 51.5074, lon: -0.1278, utcOffset: 0, ianaTz: 'Europe/London' },
  { id: 'wd-paris', name: '파리 (Paris, FR)', region: 'WORLD', lat: 48.8566, lon: 2.3522, utcOffset: 1, ianaTz: 'Europe/Paris' },
  { id: 'wd-berlin', name: '베를린 (Berlin, DE)', region: 'WORLD', lat: 52.5200, lon: 13.4050, utcOffset: 1, ianaTz: 'Europe/Berlin' },
  { id: 'wd-rome', name: '로마 (Rome, IT)', region: 'WORLD', lat: 41.9028, lon: 12.4964, utcOffset: 1, ianaTz: 'Europe/Rome' },
  { id: 'wd-newyork', name: '뉴욕 (New York, US)', region: 'WORLD', lat: 40.7128, lon: -74.0060, utcOffset: -5, ianaTz: 'America/New_York' },
  { id: 'wd-chicago', name: '시카고 (Chicago, US)', region: 'WORLD', lat: 41.8781, lon: -87.6298, utcOffset: -6, ianaTz: 'America/Chicago' },
  { id: 'wd-losangeles', name: '로스앤젤레스 (Los Angeles, US)', region: 'WORLD', lat: 34.0522, lon: -118.2437, utcOffset: -8, ianaTz: 'America/Los_Angeles' },
  { id: 'wd-toronto', name: '토론토 (Toronto, CA)', region: 'WORLD', lat: 43.6532, lon: -79.3832, utcOffset: -5, ianaTz: 'America/Toronto' },
  { id: 'wd-sydney', name: '시드니 (Sydney, AU)', region: 'WORLD', lat: -33.8688, lon: 151.2093, utcOffset: 10, ianaTz: 'Australia/Sydney' },
];

export const PRESET_CITIES = [...KOREA_CITIES, ...WORLD_CITIES];

export function findPresetCityById(id) {
  return PRESET_CITIES.find((c) => c.id === id) || null;
}

const SINGLE_TIMEZONE_COUNTRIES = {
  kr: 9,
  kp: 9,
  jp: 9,
  cn: 8,
  tw: 8,
  hk: 8,
  mo: 8,
  sg: 8,
  my: 8,
  ph: 8,
  bn: 8,
  vn: 7,
  th: 7,
  kh: 7,
  la: 7,
  mm: 6.5,
  bd: 6,
  np: 5.75,
  in: 5.5,
  lk: 5.5,
  pk: 5,
  uz: 5,
  af: 4.5,
  ae: 4,
  om: 4,
  ge: 4,
  am: 4,
  az: 4,
  ir: 3.5,
  sa: 3,
  qa: 3,
  kw: 3,
  iq: 3,
  tr: 3,
  il: 2,
  eg: 2,
  gr: 2,
  fi: 2,
  ro: 2,
  bg: 2,
  ua: 2,
  za: 2,
  de: 1,
  fr: 1,
  it: 1,
  es: 1,
  nl: 1,
  be: 1,
  ch: 1,
  at: 1,
  pl: 1,
  cz: 1,
  hu: 1,
  se: 1,
  no: 1,
  dk: 1,
  gb: 0,
  ie: 0,
  pt: 0,
  is: 0,
  ar: -3,
  uy: -3,
  cl: -4,
  pe: -5,
  co: -5,
  nz: 12,
};

/**
 * Fallback geographic UTC offset estimator (hours) when IANA timezone is absent.
 */
export function estimateUtcOffsetFromPlace(lat, lon, countryCode = '') {
  const cc = String(countryCode || '').toLowerCase();
  if (Object.prototype.hasOwnProperty.call(SINGLE_TIMEZONE_COUNTRIES, cc)) {
    return SINGLE_TIMEZONE_COUNTRIES[cc];
  }

  const numLon = Number(lon) || 0;

  if (cc === 'us' || cc === 'ca') {
    if (numLon < -150) return -10;
    if (numLon < -130) return -9;
    if (numLon < -114) return -8;
    if (numLon < -101) return -7;
    if (numLon < -85) return -6;
    if (numLon < -67) return -5;
    return -4;
  }

  if (cc === 'au') {
    if (numLon < 129) return 8;
    if (numLon < 141) return 9.5;
    return 10;
  }

  const approx = Math.round(numLon / 15);
  return Math.max(-12, Math.min(14, approx));
}

const dtfCache = new Map();

function getTzFormatter(ianaTz) {
  let fmt = dtfCache.get(ianaTz);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: ianaTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    dtfCache.set(ianaTz, fmt);
  }
  return fmt;
}

function formatUtcToTzWallMs(fmt, utcMs) {
  const parts = fmt.formatToParts(new Date(utcMs));
  let y = 2000;
  let m = 1;
  let d = 1;
  let hh = 0;
  let mm = 0;
  let ss = 0;
  for (let i = 0; i < parts.length; i += 1) {
    const p = parts[i];
    if (p.type === 'year') y = Number(p.value);
    else if (p.type === 'month') m = Number(p.value);
    else if (p.type === 'day') d = Number(p.value);
    else if (p.type === 'hour') hh = Number(p.value) % 24;
    else if (p.type === 'minute') mm = Number(p.value);
    else if (p.type === 'second') ss = Number(p.value);
  }
  return Date.UTC(y, m - 1, d, hh, mm, ss);
}

/**
 * Resolves exact UTC offset (in decimal hours, including DST and :30/:45 zones) from an IANA timezone
 * at a given local wall-clock date/time (`YYYY-MM-DD`, `HH:MM:SS`).
 *
 * Note: For `Asia/Seoul`, returns nominal `9` because `solarTime.js` (`resolveHistoricalUtcOffset`)
 * handles KASI historical `UTC+8.5` (1908-1911, 1954-1961) & Korean Summer Time windows directly!
 */
export function resolveIanaUtcOffset(ianaTz, dateStr = '', timeStr = '', fallbackOffset = 9) {
  const tz = String(ianaTz || '').trim();
  if (!tz) return fallbackOffset;
  if (tz === 'Asia/Seoul') return 9;

  try {
    const fmt = getTzFormatter(tz);
    const dMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
    const tMatch = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(timeStr || '').trim());

    const year = dMatch ? Number(dMatch[1]) : new Date().getFullYear();
    const month = dMatch ? Number(dMatch[2]) : new Date().getMonth() + 1;
    const day = dMatch ? Number(dMatch[3]) : new Date().getDate();
    const hour = tMatch ? Number(tMatch[1]) : 12;
    const minute = tMatch ? Number(tMatch[2]) : 0;
    const second = tMatch && tMatch[3] ? Number(tMatch[3]) : 0;

    // Intl IANA historical rules are reliable for modern Gregorian years
    const safeYear = Math.max(1900, Math.min(2100, year));
    const wallGuessMs = Date.UTC(safeYear, month - 1, day, hour, minute, second);

    const offsetMs1 = formatUtcToTzWallMs(fmt, wallGuessMs) - wallGuessMs;
    const refinedUtcMs = wallGuessMs - offsetMs1;
    const offsetMs2 = formatUtcToTzWallMs(fmt, refinedUtcMs) - refinedUtcMs;

    const quarterHours = Math.round((offsetMs2 / 3600000) * 4) / 4;
    if (Number.isFinite(quarterHours) && quarterHours >= -12 && quarterHours <= 14) {
      return quarterHours;
    }
  } catch {
    // Fallback below if unknown IANA identifier in older runtime
  }
  return fallbackOffset;
}

/**
 * Browser / Capacitor GPS detection via navigator.geolocation.
 */
export function detectGpsLocation(
  options = { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
  lang = 'ko'
) {
  const isEn = lang === 'en';
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(
        new Error(
          isEn
            ? 'Geolocation is not supported in this environment.'
            : '현재 환경에서 GPS 위치 정보를 지원하지 않습니다.'
        )
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const localUtcOffset = -(new Date().getTimezoneOffset() / 60);
        const sysTz = Intl.DateTimeFormat().resolvedOptions()?.timeZone || '';
        resolve({
          id: 'custom-gps',
          name: isEn
            ? `GPS Current Location (${lat.toFixed(4)}, ${lon.toFixed(4)})`
            : `GPS 현재 위치 (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
          lat,
          lon,
          utcOffset: sysTz === 'Asia/Seoul' ? 9 : localUtcOffset,
          ianaTz: sysTz,
          accuracyMeters: Math.round(pos.coords.accuracy || 0),
        });
      },
      (err) => {
        const messages = isEn
          ? {
              1: 'Location permission denied. Please check your permission settings.',
              2: 'Unable to determine current GPS position.',
              3: 'GPS location request timed out.',
            }
          : {
              1: '위치 정보 접근 권한이 거부되었습니다. 권한 설정을 확인해 주세요.',
              2: '현재 위치 신호를 확인할 수 없습니다.',
              3: 'GPS 위치 요청 시간이 초과되었습니다.',
            };
        reject(new Error(messages[err.code] || (isEn ? `GPS Error: ${err.message}` : `GPS 오류: ${err.message}`)));
      },
      options
    );
  });
}

/* ==========================================================================
   LAZY-LOADED OFFLINE MULTILINGUAL CITY & IANA TIMEZONE SEARCH ENGINE
   ========================================================================== */

let offlineDbPromise = null;
let regionNamesKo = null;
let regionNamesEn = null;

function getRegionDisplayName(cc, lang = 'ko') {
  try {
    if (lang === 'en') {
      if (!regionNamesEn) regionNamesEn = new Intl.DisplayNames(['en'], { type: 'region' });
      return regionNamesEn.of(cc) || cc;
    }
    if (!regionNamesKo) regionNamesKo = new Intl.DisplayNames(['ko'], { type: 'region' });
    return regionNamesKo.of(cc) || cc;
  } catch {
    return cc;
  }
}

export function normalizeSearchText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .replace(/[øØ]/g, 'o')
    .replace(/[ß]/g, 'ss')
    .replace(/[æÆ]/g, 'ae')
    .replace(/[łŁ]/g, 'l')
    .replace(/[đĐ]/g, 'd')
    .replace(/['’`]/g, '')
    .toLowerCase()
    .trim();
}

function stripKoreanAdminSuffix(token) {
  if (!token || token.length < 2) return token;
  return token.replace(/(특별시|광역시|특별자치시|특별자치도|자치구|시|군|구|읍|면|동)$/, '') || token;
}

function stripEnglishAdminSuffix(token) {
  if (!token || token.length < 3) return token;
  return token.replace(/-(si|gun|gu|eup|do|shi|ku)$/, '') || token;
}

const KR_UPPER_ADMIN_PREFIX_MAP = {
  서울: '서울특별시',
  부산: '부산광역시',
  대구: '대구광역시',
  인천: '인천광역시',
  광주: '광주광역시',
  대전: '대전광역시',
  울산: '울산광역시',
  세종: '세종특별자치시',
  경기: '경기도',
  강원: '강원특별자치도',
  충북: '충청북도',
  충남: '충청남도',
  전북: '전북특별자치도',
  전남: '전라남도',
  경북: '경상북도',
  경남: '경상남도',
  제주: '제주특별자치도',
};

function expandKrOfficialName(koRaw) {
  const spaceIdx = koRaw.indexOf(' ');
  if (spaceIdx <= 0) return koRaw;
  const head = koRaw.slice(0, spaceIdx);
  const fullHead = KR_UPPER_ADMIN_PREFIX_MAP[head];
  return fullHead ? `${fullHead}${koRaw.slice(spaceIdx)}` : koRaw;
}

function compileOfflineIndex(rawPayload) {
  // Pre-warm ICU region display tables & timezone formatter during idle preload
  getRegionDisplayName('KR', 'ko');
  getRegionDisplayName('US', 'en');
  try {
    formatUtcToTzWallMs(getTzFormatter('UTC'), 946684800000);
  } catch {
    // Ignore in minimal runtimes
  }

  const tzList = rawPayload.tz || [];
  const tuples = rawPayload.cities || [];
  const entries = new Array(tuples.length);

  for (let i = 0; i < tuples.length; i += 1) {
    const row = tuples[i];
    const en = row[0];
    const rawKo = row[1];
    const cc = row[2];
    const ko = cc === 'KR' && rawKo ? expandKrOfficialName(rawKo) : rawKo;
    const lat = row[3];
    const lon = row[4];
    const ianaTz = tzList[row[5]] || 'UTC';
    const rank = row[6] || 999;

    const enLower = normalizeSearchText(en);
    const commaIdx = enLower.indexOf(',');
    const enPrimary = commaIdx >= 0 ? enLower.slice(0, commaIdx).trim() : enLower;
    const enRoot = stripEnglishAdminSuffix(enPrimary);

    let koNoSpace = '';
    let koShortNoSpace = '';
    let koLeaf = '';
    let koLeafRoot = '';
    let koTokens = null;

    if (ko) {
      const koClean = ko.replace(/[()]/g, ' ').trim();
      koNoSpace = koClean.replace(/\s+/g, '');
      koShortNoSpace = rawKo ? rawKo.replace(/[()\s]+/g, '') : koNoSpace;
      koTokens = koClean.split(/\s+/).filter(Boolean);
      koLeaf = koTokens[koTokens.length - 1] || '';
      koLeafRoot = stripKoreanAdminSuffix(koLeaf);
    }

    entries[i] = {
      en,
      ko,
      cc,
      lat,
      lon,
      ianaTz,
      rank,
      enLower,
      enPrimary,
      enRoot,
      koNoSpace,
      koShortNoSpace,
      koLeaf,
      koLeafRoot,
      koTokens,
    };
  }

  return entries;
}

/**
 * Lazily loads `src/data/offlineCities.json` via dynamic `import()` and caches the compiled index in memory.
 * Safe to call on input `focus` / `pointerenter` so the first search responds in < 2ms.
 */
export function preloadOfflineCityDb() {
  if (!offlineDbPromise) {
    offlineDbPromise = import('../data/offlineCities.json').then((mod) => {
      const payload = mod.default || mod;
      return compileOfflineIndex(payload);
    });
  }
  return offlineDbPromise;
}

/**
 * Offline sub-5ms multilingual city & administrative region search.
 * Supports Korean substrings ("강남", "수원", "해운대", "광주", "분당") and
 * Latin case/diacritic-insensitive queries ("São Paulo" <-> "sao paulo", "Zürich" <-> "zurich").
 *
 * Sorting priority:
 *   Tier 0 (Exact city/district/root match) > Tier 1 (Prefix match) > Tier 2 (Token prefix) > Tier 3 (Substring)
 *   Tie-broken by population rank (`rank` ascending, KR boost when Korean Hangul query).
 */
export async function searchOfflineCities(
  query,
  { lang = 'ko', limit = 8, refDate = '', refTime = '' } = {}
) {
  const rawQ = String(query || '').trim();
  if (!rawQ) return [];

  const entries = await preloadOfflineCityDb();
  const isEn = lang === 'en';
  const hasHangul = /[가-힣]/.test(rawQ);
  const qNorm = normalizeSearchText(rawQ);
  const qNoSpace = qNorm.replace(/\s+/g, '');
  const qKoRoot = hasHangul ? stripKoreanAdminSuffix(qNoSpace) : '';
  const qUpper = rawQ.toUpperCase();

  const matches = [];

  for (let i = 0; i < entries.length; i += 1) {
    const e = entries[i];
    let tier = -1;

    if (hasHangul) {
      if (!e.koNoSpace) continue;
      if (
        e.koNoSpace === qNoSpace ||
        e.koShortNoSpace === qNoSpace ||
        e.koLeaf === qNoSpace ||
        (qKoRoot.length >= 2 && e.koLeafRoot === qKoRoot)
      ) {
        tier = 0;
      } else if (
        e.koLeaf.startsWith(qNoSpace) ||
        e.koNoSpace.startsWith(qNoSpace) ||
        e.koShortNoSpace.startsWith(qNoSpace) ||
        (qKoRoot.length >= 2 && e.koLeafRoot.startsWith(qKoRoot))
      ) {
        tier = 1;
      } else if (
        e.koTokens &&
        e.koTokens.some(
          (tok) =>
            tok === qNoSpace ||
            (qKoRoot.length >= 2 && stripKoreanAdminSuffix(tok) === qKoRoot) ||
            tok.startsWith(qNoSpace)
        )
      ) {
        tier = 2;
      } else if (
        e.koNoSpace.includes(qNoSpace) ||
        e.koShortNoSpace.includes(qNoSpace) ||
        (qKoRoot.length >= 2 && e.koNoSpace.includes(qKoRoot))
      ) {
        tier = 3;
      }
    } else {
      if (
        e.enLower === qNorm ||
        e.enPrimary === qNorm ||
        (qNorm.length >= 3 && e.enRoot === qNorm)
      ) {
        tier = 0;
      } else if (e.enPrimary.startsWith(qNorm) || e.enLower.startsWith(qNorm)) {
        tier = 1;
      } else if (e.enLower.includes(` ${qNorm}`) || e.enLower.includes(`-${qNorm}`)) {
        tier = 2;
      } else if (e.enLower.includes(qNorm) || (qUpper.length === 2 && e.cc === qUpper)) {
        tier = 3;
      }
    }

    if (tier >= 0) {
      // Slight tie-breaker boost for domestic KR entries when searching in Hangul
      const effectiveRank = hasHangul && e.cc === 'KR' ? e.rank - 0.5 : e.rank;
      matches.push({ entry: e, tier, effectiveRank });
    }
  }

  matches.sort((a, b) => a.tier - b.tier || a.effectiveRank - b.effectiveRank);

  const top = matches.slice(0, limit);
  return top.map(({ entry }) => {
    const utcOffset = resolveIanaUtcOffset(
      entry.ianaTz,
      refDate,
      refTime,
      estimateUtcOffsetFromPlace(entry.lat, entry.lon, entry.cc)
    );
    const countryLabel = getRegionDisplayName(entry.cc, lang);

    let shortName;
    let displayName;
    if (isEn) {
      shortName = entry.cc === 'KR' ? `${entry.en}, KR` : `${entry.en}, ${entry.cc}`;
      displayName = entry.ko
        ? `${entry.en} (${entry.ko}) — ${countryLabel}`
        : `${entry.en} — ${countryLabel}`;
    } else if (entry.cc === 'KR') {
      shortName = entry.ko || entry.en;
      displayName = `${entry.ko} (${entry.en})`;
    } else {
      shortName = entry.ko ? `${entry.ko} (${entry.en}, ${entry.cc})` : `${entry.en} (${countryLabel})`;
      displayName = entry.ko
        ? `${entry.ko} (${entry.en}, ${countryLabel})`
        : `${entry.en} (${countryLabel})`;
    }

    return {
      shortName,
      displayName,
      enName: entry.en,
      koName: entry.ko,
      countryCode: entry.cc,
      lat: entry.lat,
      lon: entry.lon,
      ianaTz: entry.ianaTz,
      utcOffset,
      rank: entry.rank,
    };
  });
}

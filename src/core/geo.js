/**
 * Built-in Geographic Database (Method A: 30 Korean Cities/Districts + 20 Global Cities)
 * + Browser Geolocation GPS + OpenStreetMap Nominatim Search (Method B)
 */

export const KOREA_CITIES = [
  { id: 'kr-seoul', name: '서울특별시 (중구·종로)', region: 'KR', lat: 37.5665, lon: 126.9780, utcOffset: 9 },
  { id: 'kr-seoul-gangnam', name: '서울특별시 강남구', region: 'KR', lat: 37.5172, lon: 127.0473, utcOffset: 9 },
  { id: 'kr-busan', name: '부산광역시', region: 'KR', lat: 35.1796, lon: 129.0756, utcOffset: 9 },
  { id: 'kr-daegu', name: '대구광역시', region: 'KR', lat: 35.8714, lon: 128.6014, utcOffset: 9 },
  { id: 'kr-incheon', name: '인천광역시', region: 'KR', lat: 37.4563, lon: 126.7052, utcOffset: 9 },
  { id: 'kr-gwangju', name: '광주광역시', region: 'KR', lat: 35.1595, lon: 126.8526, utcOffset: 9 },
  { id: 'kr-daejeon', name: '대전광역시', region: 'KR', lat: 36.3504, lon: 127.3845, utcOffset: 9 },
  { id: 'kr-ulsan', name: '울산광역시', region: 'KR', lat: 35.5384, lon: 129.3114, utcOffset: 9 },
  { id: 'kr-sejong', name: '세종특별자치시', region: 'KR', lat: 36.4800, lon: 127.2890, utcOffset: 9 },
  { id: 'kr-suwon', name: '경기 수원시', region: 'KR', lat: 37.2636, lon: 127.0286, utcOffset: 9 },
  { id: 'kr-seongnam', name: '경기 성남시', region: 'KR', lat: 37.4200, lon: 127.1267, utcOffset: 9 },
  { id: 'kr-goyang', name: '경기 고양시', region: 'KR', lat: 37.6584, lon: 126.8320, utcOffset: 9 },
  { id: 'kr-yongin', name: '경기 용인시', region: 'KR', lat: 37.2411, lon: 127.1776, utcOffset: 9 },
  { id: 'kr-bucheon', name: '경기 부천시', region: 'KR', lat: 37.5034, lon: 126.7660, utcOffset: 9 },
  { id: 'kr-ansan', name: '경기 안산시', region: 'KR', lat: 37.3219, lon: 126.8309, utcOffset: 9 },
  { id: 'kr-anyang', name: '경기 안양시', region: 'KR', lat: 37.3943, lon: 126.9568, utcOffset: 9 },
  { id: 'kr-namyangju', name: '경기 남양주시', region: 'KR', lat: 37.6360, lon: 127.2165, utcOffset: 9 },
  { id: 'kr-hwaseong', name: '경기 화성시', region: 'KR', lat: 37.1995, lon: 126.8313, utcOffset: 9 },
  { id: 'kr-pyeongtaek', name: '경기 평택시', region: 'KR', lat: 36.9921, lon: 127.1129, utcOffset: 9 },
  { id: 'kr-chuncheon', name: '강원 춘천시', region: 'KR', lat: 37.8813, lon: 127.7298, utcOffset: 9 },
  { id: 'kr-gangneung', name: '강원 강릉시', region: 'KR', lat: 37.7519, lon: 128.8761, utcOffset: 9 },
  { id: 'kr-wonju', name: '강원 원주시', region: 'KR', lat: 37.3422, lon: 127.9202, utcOffset: 9 },
  { id: 'kr-cheongju', name: '충북 청주시', region: 'KR', lat: 36.6424, lon: 127.4890, utcOffset: 9 },
  { id: 'kr-cheonan', name: '충남 천안시', region: 'KR', lat: 36.8151, lon: 127.1139, utcOffset: 9 },
  { id: 'kr-jeonju', name: '전북 전주시', region: 'KR', lat: 35.8242, lon: 127.1480, utcOffset: 9 },
  { id: 'kr-mokpo', name: '전남 목포시', region: 'KR', lat: 34.8118, lon: 126.3922, utcOffset: 9 },
  { id: 'kr-yeosu', name: '전남 여수시', region: 'KR', lat: 34.7604, lon: 127.6622, utcOffset: 9 },
  { id: 'kr-pohang', name: '경북 포항시', region: 'KR', lat: 36.0190, lon: 129.3435, utcOffset: 9 },
  { id: 'kr-changwon', name: '경남 창원시', region: 'KR', lat: 35.2280, lon: 128.6811, utcOffset: 9 },
  { id: 'kr-jeju', name: '제주특별자치도 제주시', region: 'KR', lat: 33.4996, lon: 126.5312, utcOffset: 9 },
];

export const WORLD_CITIES = [
  { id: 'wd-tokyo', name: '도쿄 (Tokyo, JP)', region: 'WORLD', lat: 35.6762, lon: 139.6503, utcOffset: 9 },
  { id: 'wd-osaka', name: '오사카 (Osaka, JP)', region: 'WORLD', lat: 34.6937, lon: 135.5023, utcOffset: 9 },
  { id: 'wd-beijing', name: '베이징 (Beijing, CN)', region: 'WORLD', lat: 39.9042, lon: 116.4074, utcOffset: 8 },
  { id: 'wd-shanghai', name: '상하이 (Shanghai, CN)', region: 'WORLD', lat: 31.2304, lon: 121.4737, utcOffset: 8 },
  { id: 'wd-hongkong', name: '홍콩 (Hong Kong, HK)', region: 'WORLD', lat: 22.3193, lon: 114.1694, utcOffset: 8 },
  { id: 'wd-taipei', name: '타이베이 (Taipei, TW)', region: 'WORLD', lat: 25.0330, lon: 121.5654, utcOffset: 8 },
  { id: 'wd-singapore', name: '싱가포르 (Singapore, SG)', region: 'WORLD', lat: 1.3521, lon: 103.8198, utcOffset: 8 },
  { id: 'wd-bangkok', name: '방콕 (Bangkok, TH)', region: 'WORLD', lat: 13.7563, lon: 100.5018, utcOffset: 7 },
  { id: 'wd-delhi', name: '뉴델리 (New Delhi, IN)', region: 'WORLD', lat: 28.6139, lon: 77.2090, utcOffset: 5.5 },
  { id: 'wd-dubai', name: '두바이 (Dubai, AE)', region: 'WORLD', lat: 25.2048, lon: 55.2708, utcOffset: 4 },
  { id: 'wd-moscow', name: '모스크바 (Moscow, RU)', region: 'WORLD', lat: 55.7558, lon: 37.6173, utcOffset: 3 },
  { id: 'wd-london', name: '런던 (London, UK)', region: 'WORLD', lat: 51.5074, lon: -0.1278, utcOffset: 0 },
  { id: 'wd-paris', name: '파리 (Paris, FR)', region: 'WORLD', lat: 48.8566, lon: 2.3522, utcOffset: 1 },
  { id: 'wd-berlin', name: '베를린 (Berlin, DE)', region: 'WORLD', lat: 52.5200, lon: 13.4050, utcOffset: 1 },
  { id: 'wd-rome', name: '로마 (Rome, IT)', region: 'WORLD', lat: 41.9028, lon: 12.4964, utcOffset: 1 },
  { id: 'wd-newyork', name: '뉴욕 (New York, US)', region: 'WORLD', lat: 40.7128, lon: -74.0060, utcOffset: -5 },
  { id: 'wd-chicago', name: '시카고 (Chicago, US)', region: 'WORLD', lat: 41.8781, lon: -87.6298, utcOffset: -6 },
  { id: 'wd-losangeles', name: '로스앤젤레스 (Los Angeles, US)', region: 'WORLD', lat: 34.0522, lon: -118.2437, utcOffset: -8 },
  { id: 'wd-toronto', name: '토론토 (Toronto, CA)', region: 'WORLD', lat: 43.6532, lon: -79.3832, utcOffset: -5 },
  { id: 'wd-sydney', name: '시드니 (Sydney, AU)', region: 'WORLD', lat: -33.8688, lon: 151.2093, utcOffset: 10 },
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
 * Estimates standard civil UTC offset (hours) from countryCode + coordinates.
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

/**
 * Browser GPS detection via navigator.geolocation.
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
            ? 'Browser Geolocation (navigator.geolocation) is not supported in this environment.'
            : '현재 브라우저 환경에서 GPS 위치 정보(navigator.geolocation)를 지원하지 않습니다.'
        )
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const localUtcOffset = -(new Date().getTimezoneOffset() / 60);
        resolve({
          id: 'custom-gps',
          name: isEn
            ? `GPS Current Location (${lat.toFixed(4)}, ${lon.toFixed(4)})`
            : `GPS 현재 위치 (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
          lat,
          lon,
          utcOffset: localUtcOffset,
          accuracyMeters: Math.round(pos.coords.accuracy || 0),
        });
      },
      (err) => {
        const messages = isEn
          ? {
              1: 'Location permission denied. Please check your browser permission settings.',
              2: 'Unable to determine current GPS position.',
              3: 'GPS location request timed out.',
            }
          : {
              1: '위치 정보 접근 권한이 거부되었습니다. 브라우저 권한 설정을 확인해 주세요.',
              2: '현재 위치 신호를 확인할 수 없습니다.',
              3: 'GPS 위치 요청 시간이 초과되었습니다.',
            };
        reject(new Error(messages[err.code] || (isEn ? `GPS Error: ${err.message}` : `GPS 오류: ${err.message}`)));
      },
      options
    );
  });
}

/**
 * OpenStreetMap Nominatim Geocoding Search (Method B).
 */
export async function searchNominatim(query, lang = 'ko') {
  const isEn = lang === 'en';
  const trimmed = String(query || '').trim();
  if (!trimmed) {
    return [];
  }

  const endpoint = new URL('https://nominatim.openstreetmap.org/search');
  endpoint.searchParams.set('format', 'jsonv2');
  endpoint.searchParams.set('addressdetails', '1');
  endpoint.searchParams.set('limit', '6');
  endpoint.searchParams.set('q', trimmed);

  const response = await fetch(endpoint.toString(), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'Accept-Language': isEn ? 'en,ko;q=0.6' : 'ko,en;q=0.8',
    },
  });

  if (!response.ok) {
    throw new Error(
      isEn
        ? `Nominatim geocoding request failed (HTTP ${response.status})`
        : `Nominatim 검색 응답 오류 (HTTP ${response.status})`
    );
  }

  const rawList = await response.json();
  if (!Array.isArray(rawList)) {
    return [];
  }

  return rawList.map((item) => {
    const lat = Number(Number(item.lat).toFixed(4));
    const lon = Number(Number(item.lon).toFixed(4));
    const countryCode = item.address?.country_code || '';
    const utcOffset = estimateUtcOffsetFromPlace(lat, lon, countryCode);
    const shortParts = [
      item.name || item.address?.city || item.address?.town || item.address?.county || '',
      item.address?.state || '',
      item.address?.country || countryCode.toUpperCase(),
    ].filter(Boolean);

    return {
      placeId: String(item.place_id),
      displayName: item.display_name,
      shortName: shortParts.join(', ') || item.display_name,
      lat,
      lon,
      utcOffset,
      countryCode: countryCode.toUpperCase(),
    };
  });
}

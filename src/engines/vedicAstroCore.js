import {
  Body,
  MakeTime,
  Observer,
  SearchRiseSet,
  SiderealTime,
  e_tilt,
} from 'astronomy-engine';
import {
  PLANET_META,
  computeHousesSpherical,
  computePlanetaryDayAndHour,
  computeUtcJulianDay,
  computeWesternChart,
  formatDMS,
  formatOrbDM,
  getSwissEphSingleton,
  norm360,
  shortestSignedDiff,
  splitDMS,
} from './westAstroCore.js';

/**
 * 12 Sidereal Rashis (항성황도 12별자리 — Mesha ~ Meena)
 */
export const RASHIS = [
  { index: 0, skt: 'Mesha', en: 'Aries', ko: '양자리', symbol: '♈', lord: 'Mars', element: 'Fire', modality: 'Chara(활동)' },
  { index: 1, skt: 'Vrishabha', en: 'Taurus', ko: '황소자리', symbol: '♉', lord: 'Venus', element: 'Earth', modality: 'Sthira(고정)' },
  { index: 2, skt: 'Mithuna', en: 'Gemini', ko: '쌍둥이자리', symbol: '♊', lord: 'Mercury', element: 'Air', modality: 'Dwiswabhava(변통)' },
  { index: 3, skt: 'Karka', en: 'Cancer', ko: '게자리', symbol: '♋', lord: 'Moon', element: 'Water', modality: 'Chara(활동)' },
  { index: 4, skt: 'Simha', en: 'Leo', ko: '사자자리', symbol: '♌', lord: 'Sun', element: 'Fire', modality: 'Sthira(고정)' },
  { index: 5, skt: 'Kanya', en: 'Virgo', ko: '처녀자리', symbol: '♍', lord: 'Mercury', element: 'Earth', modality: 'Dwiswabhava(변통)' },
  { index: 6, skt: 'Tula', en: 'Libra', ko: '천칭자리', symbol: '♎', lord: 'Venus', element: 'Air', modality: 'Chara(활동)' },
  { index: 7, skt: 'Vrishchika', en: 'Scorpio', ko: '전갈자리', symbol: '♏', lord: 'Mars', element: 'Water', modality: 'Sthira(고정)' },
  { index: 8, skt: 'Dhanu', en: 'Sagittarius', ko: '사수자리', symbol: '♐', lord: 'Jupiter', element: 'Fire', modality: 'Dwiswabhava(변통)' },
  { index: 9, skt: 'Makara', en: 'Capricorn', ko: '염소자리', symbol: '♑', lord: 'Saturn', element: 'Earth', modality: 'Chara(활동)' },
  { index: 10, skt: 'Kumbha', en: 'Aquarius', ko: '물병자리', symbol: '♒', lord: 'Saturn', element: 'Air', modality: 'Sthira(고정)' },
  { index: 11, skt: 'Meena', en: 'Pisces', ko: '물고기자리', symbol: '♓', lord: 'Jupiter', element: 'Water', modality: 'Dwiswabhava(변통)' },
];

export const GRAHA_META = {
  Sun: { id: 'Sun', skt: 'Surya', ko: '태양', symbol: '☉', combustOrb: 0, deeptamsha: 15 },
  Moon: { id: 'Moon', skt: 'Chandra', ko: '달', symbol: '☽', combustOrb: 12, deeptamsha: 12 },
  Mars: { id: 'Mars', skt: 'Mangala', ko: '화성', symbol: '♂', combustOrb: 17, deeptamsha: 8 },
  Mercury: { id: 'Mercury', skt: 'Budha', ko: '수성', symbol: '☿', combustOrb: 14, combustRxOrb: 12, deeptamsha: 7 },
  Jupiter: { id: 'Jupiter', skt: 'Guru', ko: '목성', symbol: '♃', combustOrb: 11, deeptamsha: 9 },
  Venus: { id: 'Venus', skt: 'Shukra', ko: '금성', symbol: '♀', combustOrb: 10, combustRxOrb: 8, deeptamsha: 7 },
  Saturn: { id: 'Saturn', skt: 'Shani', ko: '토성', symbol: '♄', combustOrb: 15, deeptamsha: 9 },
  Rahu: { id: 'Rahu', skt: 'Rahu', ko: '라후(북교점)', symbol: '☊', combustOrb: 0, deeptamsha: 8 },
  Ketu: { id: 'Ketu', skt: 'Ketu', ko: '케투(남교점)', symbol: '☋', combustOrb: 0, deeptamsha: 8 },
};

export const NINE_GRAHAS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

export const SEVEN_CHARA_GRAHAS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

export const CHARA_KARAKA_TITLES = [
  { code: 'AK', skt: 'Atmakaraka', ko: '아트마카라카(영혼·자아)' },
  { code: 'AmK', skt: 'Amatyakaraka', ko: '아마티야카라카(직업·수행)' },
  { code: 'BK', skt: 'Bhratrikaraka', ko: '브라트리카라카(형제·구루)' },
  { code: 'MK', skt: 'Matrikaraka', ko: '마트리카라카(모친·정서)' },
  { code: 'PK', skt: 'Putrakaraka', ko: '푸트라카라카(자녀·지성)' },
  { code: 'GK', skt: 'Gnatikaraka', ko: '그나티카라카(경쟁·시련)' },
  { code: 'DK', skt: 'Darakaraka', ko: '다라카라카(배우자·동반자)' },
];

/**
 * Vimshottari Dasha Sequence & Years (Total = 120 Years)
 */
export const VIMSHOTTARI_LORDS = [
  { lord: 'Ketu', years: 7 },
  { lord: 'Venus', years: 20 },
  { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 10 },
  { lord: 'Mars', years: 7 },
  { lord: 'Rahu', years: 18 },
  { lord: 'Jupiter', years: 16 },
  { lord: 'Saturn', years: 19 },
  { lord: 'Mercury', years: 17 },
];

/**
 * 27 Nakshatras (Ashwini ~ Revati, 13°20' each)
 */
const NAKSHATRA_RAW = [
  ['Ashwini', '아슈위니', 'Deva', 'Ashwini Kumaras'],
  ['Bharani', '바라니', 'Manushya', 'Yama'],
  ['Krittika', '크리티카', 'Rakshasa', 'Agni'],
  ['Rohini', '로히니', 'Manushya', 'Brahma/Prajapati'],
  ['Mrigashira', '므리가시라', 'Deva', 'Soma'],
  ['Ardra', '아르드라', 'Manushya', 'Rudra'],
  ['Punarvasu', '푸나르바수', 'Deva', 'Aditi'],
  ['Pushya', '푸슈야', 'Deva', 'Brihaspati'],
  ['Ashlesha', '아슐레샤', 'Rakshasa', 'Nagas'],
  ['Magha', '마가', 'Rakshasa', 'Pitris'],
  ['Purva Phalguni', '푸르바 팔구니', 'Manushya', 'Bhaga'],
  ['Uttara Phalguni', '우타라 팔구니', 'Manushya', 'Aryaman'],
  ['Hasta', '하스타', 'Deva', 'Savitar'],
  ['Chitra', '치트라', 'Rakshasa', 'Vishwakarma'],
  ['Swati', '스와티', 'Deva', 'Vayu'],
  ['Vishakha', '비샤카', 'Rakshasa', 'Indra-Agni'],
  ['Anuradha', '아누라다', 'Deva', 'Mitra'],
  ['Jyeshtha', '제슈타', 'Rakshasa', 'Indra'],
  ['Mula', '물라', 'Rakshasa', 'Nirriti'],
  ['Purva Ashadha', '푸르바 아샤다', 'Manushya', 'Apas'],
  ['Uttara Ashadha', '우타라 아샤다', 'Manushya', 'Vishvadevas'],
  ['Shravana', '슈라바나', 'Deva', 'Vishnu'],
  ['Dhanishta', '다니슈타', 'Rakshasa', 'Ashta Vasus'],
  ['Shatabhisha', '샤타비샤', 'Rakshasa', 'Varuna'],
  ['Purva Bhadrapada', '푸르바 바드라파다', 'Manushya', 'Aja Ekapada'],
  ['Uttara Bhadrapada', '우타라 바드라파다', 'Manushya', 'Ahir Budhnya'],
  ['Revati', '레바티', 'Deva', 'Pushan'],
];

export const NAKSHATRAS = NAKSHATRA_RAW.map(([skt, ko, gana, deity], idx) => {
  const vim = VIMSHOTTARI_LORDS[idx % 9];
  return {
    index: idx,
    no: idx + 1,
    skt,
    ko,
    gana,
    deity,
    lord: vim.lord,
    dashaYears: vim.years,
  };
});

const TITHI_NAMES_15 = [
  'Pratipada(1)',
  'Dwitiya(2)',
  'Tritiya(3)',
  'Chaturthi(4)',
  'Panchami(5)',
  'Shashthi(6)',
  'Saptami(7)',
  'Ashtami(8)',
  'Navami(9)',
  'Dashami(10)',
  'Ekadashi(11)',
  'Dwadashi(12)',
  'Trayodashi(13)',
  'Chaturdashi(14)',
];

const NITYA_YOGAS_27 = [
  'Vishkumbha(비슈쿰바)', 'Priti(프리티)', 'Ayushman(아유슈만)',
  'Saubhagya(사우바기야)', 'Shobhana(쇼바나)', 'Atiganda(아티간다)',
  'Sukarma(수카르마)', 'Dhriti(드리티)', 'Shula(슐라)',
  'Ganda(간다)', 'Vriddhi(브리디)', 'Dhruva(드루바)',
  'Vyaghata(뱌가타)', 'Harshana(하르샤나)', 'Vajra(바즈라)',
  'Siddhi(시디)', 'Vyatipata(뱌티파타)', 'Variyan(바리얀)',
  'Parigha(파리가)', 'Shiva(시바)', 'Siddha(시다)',
  'Sadhya(사디야)', 'Shubha(슈바)', 'Shukla(슈클라)',
  'Brahma(브라흐마)', 'Indra(인드라)', 'Vaidhriti(바이드리티)',
];

const CHARA_KARANAS_7 = [
  'Bava(바바)',
  'Balava(발라바)',
  'Kaulava(카울라바)',
  'Taitila(타이틸라)',
  'Gara(가라)',
  'Vanija(바니자)',
  'Vishti/Bhadra(비슈티·바드라 — 주의)',
];

const VARA_NAMES = {
  Sun: 'Ravivara (일요일 · Surya)',
  Moon: 'Somavara (월요일 · Chandra)',
  Mars: 'Mangalavara (화요일 · Mangala)',
  Mercury: 'Budhavara (수요일 · Budha)',
  Jupiter: 'Guruvara (목요일 · Guru)',
  Venus: 'Shukravara (금요일 · Shukra)',
  Saturn: 'Shanivara (토요일 · Shani)',
};

/**
 * Parashara Naisargika Maitri (자연 우호/중립/적대 테이블)
 */
const NAISARGIKA_MAITRI = {
  Sun: { friends: ['Moon', 'Mars', 'Jupiter'], neutral: ['Mercury'], enemies: ['Venus', 'Saturn'] },
  Moon: { friends: ['Sun', 'Mercury'], neutral: ['Mars', 'Jupiter', 'Venus', 'Saturn'], enemies: [] },
  Mars: { friends: ['Sun', 'Moon', 'Jupiter'], neutral: ['Venus', 'Saturn'], enemies: ['Mercury'] },
  Mercury: { friends: ['Sun', 'Venus'], neutral: ['Mars', 'Jupiter', 'Saturn'], enemies: ['Moon'] },
  Jupiter: { friends: ['Sun', 'Moon', 'Mars'], neutral: ['Saturn'], enemies: ['Mercury', 'Venus'] },
  Venus: { friends: ['Mercury', 'Saturn'], neutral: ['Mars', 'Jupiter'], enemies: ['Sun', 'Moon'] },
  Saturn: { friends: ['Mercury', 'Venus'], neutral: ['Jupiter'], enemies: ['Sun', 'Moon', 'Mars'] },
  Rahu: { friends: ['Venus', 'Saturn', 'Mercury'], neutral: ['Jupiter'], enemies: ['Sun', 'Moon', 'Mars'] },
  Ketu: { friends: ['Mars', 'Jupiter', 'Venus'], neutral: ['Mercury', 'Saturn'], enemies: ['Sun', 'Moon'] },
};

/**
 * Exaltation (Uccha), Debilitation (Neecha), Moolatrikona, Swakshetra Rules (BPHS)
 */
const VEDIC_DIGNITY_RULES = {
  Sun: { ucchaSign: 0, ucchaPeak: 10, neechaSign: 6, moolaSign: 4, moolaStart: 0, moolaEnd: 20, ownSigns: [4] },
  Moon: { ucchaSign: 1, ucchaPeak: 3, neechaSign: 7, moolaSign: 1, moolaStart: 3, moolaEnd: 30, ownSigns: [3] },
  Mars: { ucchaSign: 9, ucchaPeak: 28, neechaSign: 3, moolaSign: 0, moolaStart: 0, moolaEnd: 12, ownSigns: [0, 7] },
  Mercury: { ucchaSign: 5, ucchaPeak: 15, neechaSign: 11, moolaSign: 5, moolaStart: 15, moolaEnd: 20, ownSigns: [2, 5] },
  Jupiter: { ucchaSign: 3, ucchaPeak: 5, neechaSign: 9, moolaSign: 8, moolaStart: 0, moolaEnd: 10, ownSigns: [8, 11] },
  Venus: { ucchaSign: 11, ucchaPeak: 27, neechaSign: 5, moolaSign: 6, moolaStart: 0, moolaEnd: 15, ownSigns: [1, 6] },
  Saturn: { ucchaSign: 6, ucchaPeak: 20, neechaSign: 0, moolaSign: 10, moolaStart: 0, moolaEnd: 20, ownSigns: [9, 10] },
  Rahu: { ucchaSign: 1, ucchaPeak: 20, neechaSign: 7, moolaSign: 2, moolaStart: 0, moolaEnd: 30, ownSigns: [10] },
  Ketu: { ucchaSign: 7, ucchaPeak: 20, neechaSign: 1, moolaSign: 8, moolaStart: 0, moolaEnd: 30, ownSigns: [7] },
};

const DIGBALA_HOUSE = {
  Jupiter: 1,
  Mercury: 1,
  Moon: 4,
  Venus: 4,
  Saturn: 7,
  Sun: 10,
  Mars: 10,
};

export function grahaLabel(id) {
  const g = GRAHA_META[id];
  if (!g) return id;
  return `${g.id}/${g.skt}(${g.ko}${g.symbol})`;
}

export function formatSiderealRashi(lon) {
  const normalized = norm360(lon);
  let rashiIdx = Math.floor(normalized / 30);
  const inSign = normalized - rashiIdx * 30;
  let { deg, min, sec } = splitDMS(inSign);
  if (deg === 30) {
    deg = 0;
    rashiIdx = (rashiIdx + 1) % 12;
  }
  const rashi = RASHIS[rashiIdx];
  const dms = `${String(deg).padStart(2, '0')}°${String(min).padStart(2, '0')}'${String(sec).padStart(2, '0')}"`;
  return {
    longitude: normalized,
    rashiIndex: rashiIdx,
    rashi,
    degInSign: inSign,
    dmsInSign: dms,
    fullLabel: `${rashi.skt}/${rashi.en}(${rashi.ko}${rashi.symbol}) ${dms}`,
  };
}

/**
 * Computes Nakshatra (1..27), Pada (1..4), Lord, and fractional progress
 */
export function resolveNakshatra(siderealLon) {
  const lon = norm360(siderealLon);
  const span = 360 / 27; // 13.333333333333334°
  const padaSpan = span / 4; // 3.3333333333333335°
  const nakIdx = Math.min(26, Math.floor(lon / span));
  const offsetInNak = lon - nakIdx * span;
  const pada = Math.min(4, Math.floor(offsetInNak / padaSpan) + 1);
  const elapsedFraction = Math.min(1, Math.max(0, offsetInNak / span));
  const remainingFraction = 1 - elapsedFraction;
  const nak = NAKSHATRAS[nakIdx];

  return {
    ...nak,
    pada,
    offsetInNak,
    elapsedPct: (elapsedFraction * 100).toFixed(2),
    remainingPct: (remainingFraction * 100).toFixed(2),
    remainingFraction,
  };
}

/**
 * Computes Navamsha (D9) Rashi, Vargottama, and Pushkara Navamsha
 */
export function resolveNavamsha(siderealLon, d1RashiIdx) {
  const lon = norm360(siderealLon);
  const inSign = lon - d1RashiIdx * 30;
  const navamshaSlice0To8 = Math.min(8, Math.floor(inSign / (30 / 9)));
  const d9RashiIdx = Math.floor(lon / (30 / 9)) % 12;
  const d9Rashi = RASHIS[d9RashiIdx];
  const isVargottama = d1RashiIdx === d9RashiIdx;

  // Pushkara Navamsha check (0-indexed slice within 30° sign)
  const el = RASHIS[d1RashiIdx].element;
  let isPushkara = false;
  if (el === 'Fire' && (navamshaSlice0To8 === 6 || navamshaSlice0To8 === 8)) isPushkara = true;
  else if (el === 'Earth' && (navamshaSlice0To8 === 2 || navamshaSlice0To8 === 4)) isPushkara = true;
  else if (el === 'Air' && (navamshaSlice0To8 === 5 || navamshaSlice0To8 === 7)) isPushkara = true;
  else if (el === 'Water' && (navamshaSlice0To8 === 0 || navamshaSlice0To8 === 2)) isPushkara = true;

  return {
    d9RashiIndex: d9RashiIdx,
    d9Rashi,
    navamshaPadaInSign: navamshaSlice0To8 + 1,
    isVargottama,
    isPushkara,
  };
}

/**
 * Evaluates Vedic Dignity (Uccha / Moolatrikona / Swakshetra / Panchadha Maitri / Neecha)
 */
export function evaluateVedicDignity(grahaId, rashiIdx, degInSign, allRashiMap = null) {
  const rule = VEDIC_DIGNITY_RULES[grahaId];
  const rashiLord = RASHIS[rashiIdx].lord;

  if (grahaId === 'Mercury' && rashiIdx === 5) {
    // Virgo special ranges: 0~15 Uccha, 15~20 Moolatrikona, 20~30 Swakshetra
    if (degInSign < 15) return { code: 'Uccha', label: 'Uccha(고양 · 최고품위)' };
    if (degInSign < 20) return { code: 'Moolatrikona', label: 'Moolatrikona(물라트리코나)' };
    return { code: 'Swakshetra', label: 'Swakshetra(본집)' };
  }

  if (grahaId === 'Moon' && rashiIdx === 1) {
    if (degInSign <= 3) return { code: 'Uccha', label: 'Uccha(고양 · 최고품위)' };
    return { code: 'Moolatrikona', label: 'Moolatrikona(물라트리코나)' };
  }

  if (rule.ucchaSign === rashiIdx) {
    return { code: 'Uccha', label: 'Uccha(고양 · 최고품위)' };
  }
  if (rule.neechaSign === rashiIdx) {
    return { code: 'Neecha', label: 'Neecha(추락 · 손상)' };
  }
  if (
    rule.moolaSign === rashiIdx &&
    degInSign >= rule.moolaStart &&
    degInSign < rule.moolaEnd
  ) {
    return { code: 'Moolatrikona', label: 'Moolatrikona(물라트리코나)' };
  }
  if (rule.ownSigns.includes(rashiIdx)) {
    return { code: 'Swakshetra', label: 'Swakshetra(본집)' };
  }

  // Evaluate Naisargika + Tatkalika Maitri (Panchadha Maitri) if allRashiMap provided
  const naisargika = NAISARGIKA_MAITRI[grahaId];
  let natScore = 0;
  if (naisargika.friends.includes(rashiLord)) natScore = 1;
  else if (naisargika.enemies.includes(rashiLord)) natScore = -1;

  if (!allRashiMap || allRashiMap[rashiLord] === undefined) {
    if (natScore === 1) return { code: 'Mitra', label: `Mitra(자연우호 — 로드:${rashiLord})` };
    if (natScore === -1) return { code: 'Shatru', label: `Shatru(자연적대 — 로드:${rashiLord})` };
    return { code: 'Sama', label: `Sama(자연중립 — 로드:${rashiLord})` };
  }

  // Tatkalika Maitri: planets in 2, 3, 4, 10, 11, 12 from graha are temporary friends (+1), else enemies (-1)
  const distToLord = ((allRashiMap[rashiLord] - rashiIdx + 12) % 12) + 1;
  const tempScore = [2, 3, 4, 10, 11, 12].includes(distToLord) ? 1 : -1;
  const total = natScore + tempScore;

  if (total === 2) return { code: 'Adhimitra', label: `Adhimitra(극우호 · 복합우호 — 로드:${rashiLord})` };
  if (total === 1) return { code: 'Mitra', label: `Mitra(우호 — 로드:${rashiLord})` };
  if (total === 0) return { code: 'Sama', label: `Sama(중립 — 로드:${rashiLord})` };
  if (total === -1) return { code: 'Shatru', label: `Shatru(적대 — 로드:${rashiLord})` };
  return { code: 'Adhishatru', label: `Adhishatru(극적대 — 로드:${rashiLord})` };
}

/**
 * Computes exact Lahiri Ayanamsa (Chitrapaksha) in degrees
 */
export async function getLahiriAyanamsa(jdUt) {
  const swe = await getSwissEphSingleton();
  if (swe) {
    swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
    return swe.get_ayanamsa_ut(jdUt);
  }
  // High-precision analytical Lahiri Chitrapaksha fallback
  const yearsFromJ2000 = (jdUt - 2451545.0) / 365.25;
  return 23.85709235 + 0.013968878 * yearsFromJ2000;
}

/**
 * Computes Gulika & Mandi Sidereal Rising Degree via BPHS 1/8th Day/Night Khanda
 */
function computeGulikaSidereal(utcDate, latitude, longitude, ayanamsa, swe = null) {
  const obs = new Observer(Number(latitude), Number(longitude), 0);
  const nowMs = utcDate.getTime();
  const searchBeforeMs = nowMs - 36 * 3600000;
  const r1 = SearchRiseSet(Body.Sun, obs, +1, new Date(searchBeforeMs), 3);
  const r2 = r1 ? SearchRiseSet(Body.Sun, obs, +1, new Date(r1.date.getTime() + 60000), 3) : null;
  const r3 = r2 ? SearchRiseSet(Body.Sun, obs, +1, new Date(r2.date.getTime() + 60000), 3) : null;

  const sunrises = [r1, r2, r3].filter(Boolean).map((x) => x.date.getTime());
  let activeSunriseMs = null;
  let nextSunriseMs = null;
  for (let i = 0; i < sunrises.length; i += 1) {
    if (sunrises[i] <= nowMs) {
      activeSunriseMs = sunrises[i];
      nextSunriseMs = sunrises[i + 1] || null;
    }
  }

  let gulikaUtcDate = utcDate;
  let partNote = '균등시 대체';

  if (activeSunriseMs && nextSunriseMs) {
    const sunsetEvt = SearchRiseSet(Body.Sun, obs, -1, new Date(activeSunriseMs + 60000), 2);
    const activeSunsetMs = sunsetEvt ? sunsetEvt.date.getTime() : (activeSunriseMs + nextSunriseMs) / 2;

    // Determine Hindu weekday (0=Sun..6=Sat) at active sunrise in observer's longitude mean time
    const localSunriseApprox = new Date(activeSunriseMs + (Number(longitude) / 15) * 3600000);
    const wday = localSunriseApprox.getUTCDay();

    if (nowMs < activeSunsetMs) {
      const part1Based = 7 - wday; // Sun(0)->7, Mon(1)->6, ..., Sat(6)->1
      const khandaMs = (activeSunsetMs - activeSunriseMs) / 8;
      gulikaUtcDate = new Date(activeSunriseMs + (part1Based - 1) * khandaMs);
      partNote = `주간 제${part1Based}/8분할(토성 칸다 시작점)`;
    } else {
      const part1Based = ((2 - wday + 7) % 7) + 1; // Sun(0)->3, Mon(1)->2, Tue(2)->1, Wed(3)->7...
      const khandaMs = (nextSunriseMs - activeSunsetMs) / 8;
      gulikaUtcDate = new Date(activeSunsetMs + (part1Based - 1) * khandaMs);
      partNote = `야간 제${part1Based}/8분할(토성 칸다 시작점)`;
    }
  }

  let gulikaSidLon;
  if (swe && typeof swe.houses_ex === 'function') {
    swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
    const gJdUt = computeUtcJulianDay(gulikaUtcDate, swe);
    const gHouses = swe.houses_ex(gJdUt, swe.SEFLG_SIDEREAL, Number(latitude), Number(longitude), 'W');
    gulikaSidLon = norm360(gHouses.ascmc[0]);
  } else {
    const tG = MakeTime(gulikaUtcDate);
    const tilt = e_tilt(tG);
    const gast = SiderealTime(tG);
    const ramcDeg = (((gast + Number(longitude) / 15) % 24 + 24) % 24) * 15;
    const h = computeHousesSpherical(ramcDeg, latitude, tilt.tobl, 'W');
    gulikaSidLon = norm360(h.asc - ayanamsa);
  }

  return {
    longitude: gulikaSidLon,
    rashiInfo: formatSiderealRashi(gulikaSidLon),
    nakshatra: resolveNakshatra(gulikaSidLon),
    partNote,
  };
}

/**
 * Computes Panchanga (5 Limbs: Vara/Hora, Tithi, Nakshatra, Yoga, Karana)
 */
function computePanchanga(sunSidLon, moonSidLon, utcDate, latitude, longitude, utcOffset, lagnaLord) {
  const pdh = computePlanetaryDayAndHour(utcDate, latitude, longitude, utcOffset, lagnaLord);

  // Tithi
  const phaseDiff = norm360(moonSidLon - sunSidLon);
  const tithiIdx = Math.floor(phaseDiff / 12); // 0..29
  const tithiElapsed = ((phaseDiff - tithiIdx * 12) / 12) * 100;
  const tithiRemaining = 100 - tithiElapsed;
  const isShukla = tithiIdx < 15;
  const pakshaLabel = isShukla ? 'Shukla Paksha(백반월 · 상현)' : 'Krishna Paksha(흑반월 · 하현)';

  let tithiName;
  if (tithiIdx === 14) tithiName = 'Purnima(보름 · 만월 15)';
  else if (tithiIdx === 29) tithiName = 'Amavasya(그믐 · 삭월 30)';
  else tithiName = TITHI_NAMES_15[tithiIdx % 15];

  // Nakshatra
  const moonNak = resolveNakshatra(moonSidLon);

  // Yoga (Nitya Yoga)
  const sumLon = norm360(sunSidLon + moonSidLon);
  const yogaSpan = 360 / 27;
  const yogaIdx = Math.min(26, Math.floor(sumLon / yogaSpan));
  const yogaRemaining = (1 - (sumLon - yogaIdx * yogaSpan) / yogaSpan) * 100;

  // Karana (Half-Tithi 6°)
  const karanaIdx = Math.floor(phaseDiff / 6); // 0..59
  const karanaRemaining = (1 - (phaseDiff - karanaIdx * 6) / 6) * 100;
  let karanaName;
  if (karanaIdx === 0) karanaName = 'Kimstughna(킴스투그나 · 고정)';
  else if (karanaIdx === 57) karanaName = 'Shakuni(샤쿠니 · 고정)';
  else if (karanaIdx === 58) karanaName = 'Chatushpada(차투슈파다 · 고정)';
  else if (karanaIdx === 59) karanaName = 'Naga(나가 · 고정)';
  else karanaName = CHARA_KARANAS_7[(karanaIdx - 1) % 7];

  return {
    vara: VARA_NAMES[pdh.dayRuler] || pdh.dayWeekdayLabel,
    hora: `${grahaLabel(pdh.hourRuler)} [${pdh.isDayHour ? '주간' : '야간'} 제${pdh.hourIndex1Based}호라 | 일출 ${pdh.sunriseLocal} ~ 일몰 ${pdh.sunsetLocal}]`,
    tithi: {
      pakshaLabel,
      name: tithiName,
      number1To30: tithiIdx + 1,
      elapsedPct: tithiElapsed.toFixed(1),
      remainingPct: tithiRemaining.toFixed(1),
      label: `${pakshaLabel} ${tithiName} [경과 ${tithiElapsed.toFixed(1)}% / 잔여 ${tithiRemaining.toFixed(1)}%]`,
    },
    nakshatra: moonNak,
    yoga: {
      no: yogaIdx + 1,
      name: NITYA_YOGAS_27[yogaIdx],
      remainingPct: yogaRemaining.toFixed(1),
      label: `#${yogaIdx + 1} ${NITYA_YOGAS_27[yogaIdx]} [잔여 ${yogaRemaining.toFixed(1)}%]`,
    },
    karana: {
      no: karanaIdx + 1,
      name: karanaName,
      remainingPct: karanaRemaining.toFixed(1),
      label: `${karanaName} [잔여 ${karanaRemaining.toFixed(1)}%]`,
    },
  };
}

function formatIsoDate(ms) {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Computes 120-Year Vimshottari Dasha + Active Mahadasha / Antardasha / Pratyantardasha
 */
export function computeVimshottariDasha(moonNakshatra, startUtcDate, targetUtcDate) {
  const DAYS_PER_YEAR = 365.2425;
  const MS_PER_YEAR = DAYS_PER_YEAR * 86400000;

  const startVimIdx = VIMSHOTTARI_LORDS.findIndex((v) => v.lord === moonNakshatra.lord);
  const firstFullYears = VIMSHOTTARI_LORDS[startVimIdx].years;
  const firstRemYears = firstFullYears * moonNakshatra.remainingFraction;
  const firstElapsedYears = firstFullYears - firstRemYears;

  const birthMs = startUtcDate.getTime();
  // Virtual start of the first Mahadasha (before birth) so Antardasha proportions stay 100% authentic!
  let cursorVirtualStartMs = birthMs - firstElapsedYears * MS_PER_YEAR;

  const mahadashas = [];
  for (let i = 0; i < 9; i += 1) {
    const v = VIMSHOTTARI_LORDS[(startVimIdx + i) % 9];
    const mStartMs = cursorVirtualStartMs;
    const mEndMs = mStartMs + v.years * MS_PER_YEAR;
    mahadashas.push({
      lord: v.lord,
      years: v.years,
      virtualStartMs: mStartMs,
      displayStartMs: i === 0 ? birthMs : mStartMs,
      endMs: mEndMs,
      startStr: formatIsoDate(i === 0 ? birthMs : mStartMs),
      endStr: formatIsoDate(mEndMs),
    });
    cursorVirtualStartMs = mEndMs;
  }

  // Clamp targetMs inside the 120-year window (or wrap if >120y)
  const targetMs = targetUtcDate.getTime();
  const activeMaha =
    mahadashas.find((m) => targetMs >= m.displayStartMs && targetMs < m.endMs) ||
    (targetMs < birthMs ? mahadashas[0] : mahadashas[mahadashas.length - 1]);

  // Build all 9 Antardashas inside activeMaha
  const mahaVimIdx = VIMSHOTTARI_LORDS.findIndex((v) => v.lord === activeMaha.lord);
  let adCursorMs = activeMaha.virtualStartMs;
  const antardashas = [];
  for (let j = 0; j < 9; j += 1) {
    const sub = VIMSHOTTARI_LORDS[(mahaVimIdx + j) % 9];
    const durYears = (activeMaha.years * sub.years) / 120;
    const aStartMs = adCursorMs;
    const aEndMs = aStartMs + durYears * MS_PER_YEAR;
    antardashas.push({
      mahaLord: activeMaha.lord,
      lord: sub.lord,
      years: durYears,
      virtualStartMs: aStartMs,
      endMs: aEndMs,
      startStr: formatIsoDate(aStartMs),
      endStr: formatIsoDate(aEndMs),
      inChartLife: aEndMs > birthMs,
    });
    adCursorMs = aEndMs;
  }

  const activeAntar =
    antardashas.find((a) => targetMs >= a.virtualStartMs && targetMs < a.endMs) ||
    antardashas.find((a) => a.endMs > birthMs) ||
    antardashas[0];

  // Build all 9 Pratyantardashas inside activeAntar
  const antarVimIdx = VIMSHOTTARI_LORDS.findIndex((v) => v.lord === activeAntar.lord);
  let pdCursorMs = activeAntar.virtualStartMs;
  const pratyantardashas = [];
  for (let k = 0; k < 9; k += 1) {
    const sub2 = VIMSHOTTARI_LORDS[(antarVimIdx + k) % 9];
    const durYears = (activeAntar.years * sub2.years) / 120;
    const pStartMs = pdCursorMs;
    const pEndMs = pStartMs + durYears * MS_PER_YEAR;
    pratyantardashas.push({
      mahaLord: activeMaha.lord,
      antarLord: activeAntar.lord,
      lord: sub2.lord,
      startMs: pStartMs,
      endMs: pEndMs,
      startStr: formatIsoDate(pStartMs),
      endStr: formatIsoDate(pEndMs),
    });
    pdCursorMs = pEndMs;
  }

  const activePratyantar =
    pratyantardashas.find((p) => targetMs >= p.startMs && targetMs < p.endMs) ||
    pratyantardashas[0];

  return {
    firstBalanceYears: firstRemYears.toFixed(3),
    mahadashas,
    activeMaha,
    antardashas,
    activeAntar,
    pratyantardashas,
    activePratyantar,
  };
}

/**
 * Computes Graha Drishti (베딕 특수 시선) for all 9 Grahas
 */
function computeGrahaDrishti(grahas, lagnaRashiIdx) {
  const specialOffsets = {
    Sun: [7],
    Moon: [7],
    Mars: [4, 7, 8],
    Mercury: [7],
    Jupiter: [5, 7, 9],
    Venus: [7],
    Saturn: [3, 7, 10],
    Rahu: [5, 7, 9],
    Ketu: [5, 7, 9],
  };

  // Pre-group occupants per Rashi
  const occupantsByRashi = Array.from({ length: 12 }, () => []);
  occupantsByRashi[lagnaRashiIdx].push('Lagna(ASC)');
  for (const id of NINE_GRAHAS) {
    occupantsByRashi[grahas[id].d1.rashiIndex].push(grahas[id].meta.skt);
  }

  const drishtiList = [];
  const aspectedByMatrix = {}; // grahaB -> Set of grahaA casting drishti on grahaB
  for (const id of NINE_GRAHAS) aspectedByMatrix[id] = new Set();

  for (const id of NINE_GRAHAS) {
    const g = grahas[id];
    const offsets = specialOffsets[id];
    const targets = offsets.map((nth) => {
      const targetRashiIdx = (g.d1.rashiIndex + nth - 1) % 12;
      const targetHouse = ((targetRashiIdx - lagnaRashiIdx + 12) % 12) + 1;
      const occ = occupantsByRashi[targetRashiIdx];

      for (const otherId of NINE_GRAHAS) {
        if (otherId !== id && grahas[otherId].d1.rashiIndex === targetRashiIdx) {
          aspectedByMatrix[otherId].add(id);
        }
      }

      return {
        nthSign: nth,
        isSpecial: nth !== 7,
        rashi: RASHIS[targetRashiIdx],
        house: targetHouse,
        occupants: occ,
      };
    });

    drishtiList.push({
      grahaId: id,
      targets,
    });
  }

  return { drishtiList, aspectedByMatrix };
}

/**
 * Evaluates Classical Vedic Yogas & Parivartanas (라자/다나/마하푸루샤/가자케사리/케마드루마/니차방가/파리바르타나)
 */
function detectVedicYogasAndParivartanas(grahas, lagnaRashiIdx, aspectedByMatrix) {
  const yogas = [];
  const parivartanas = [];

  const houseOf = (id) => grahas[id].d1House;
  const rashiOf = (id) => grahas[id].d1.rashiIndex;
  const isKendra = (h) => [1, 4, 7, 10].includes(h);
  const houseFromMoon = (id) => ((rashiOf(id) - rashiOf('Moon') + 12) % 12) + 1;

  // Map house 1..12 -> Lord
  const houseLord = {};
  const housesOwnedBy = {};
  for (const id of SEVEN_CHARA_GRAHAS) housesOwnedBy[id] = [];
  for (let h = 1; h <= 12; h += 1) {
    const rIdx = (lagnaRashiIdx + h - 1) % 12;
    const lord = RASHIS[rIdx].lord;
    houseLord[h] = lord;
    housesOwnedBy[lord].push(h);
  }

  // 1. Parivartana Yogas (상호교환 — Maha / Kahala / Dainya)
  for (let i = 0; i < SEVEN_CHARA_GRAHAS.length; i += 1) {
    for (let j = i + 1; j < SEVEN_CHARA_GRAHAS.length; j += 1) {
      const pA = SEVEN_CHARA_GRAHAS[i];
      const pB = SEVEN_CHARA_GRAHAS[j];
      const rA = rashiOf(pA);
      const rB = rashiOf(pB);
      if (RASHIS[rA].lord === pB && RASHIS[rB].lord === pA && rA !== rB) {
        const hA = houseOf(pA);
        const hB = houseOf(pB);
        let pType = 'Maha Parivartana Yoga (마하 파리바르타나 — 대길 상호교환)';
        if ([6, 8, 12].includes(hA) || [6, 8, 12].includes(hB)) {
          pType = 'Dainya Parivartana Yoga (다이냐 파리바르타나 — 두스타나 개입 시련·역전 교환)';
        } else if (hA === 3 || hB === 3) {
          pType = 'Kahala Parivartana Yoga (카할라 파리바르타나 — 3H 분투·결단 교환)';
        }
        parivartanas.push(
          `${pType}: ${grahaLabel(pA)}[${RASHIS[rA].skt}/${hA}H] ↔ ${grahaLabel(pB)}[${RASHIS[rB].skt}/${hB}H]`
        );
      }
    }
  }

  // 2. Pancha Mahapurusha Yogas (Mars, Mercury, Jupiter, Venus, Saturn in Kendra + Own/Moola/Uccha)
  const mahapurushaDefs = [
    ['Mars', 'Ruchaka Yoga (루차카 요가 — 용기·통솔·돌파력)'],
    ['Mercury', 'Bhadra Yoga (바드라 요가 — 지성·언변·분석력)'],
    ['Jupiter', 'Hamsa Yoga (함사 요가 — 지혜·덕망·영성)'],
    ['Venus', 'Malavya Yoga (말라비야 요가 — 예술·품격·번영)'],
    ['Saturn', 'Shasha Yoga (샤샤 요가 — 권위·조직·인내)'],
  ];
  for (const [id, title] of mahapurushaDefs) {
    const g = grahas[id];
    if (
      isKendra(g.d1House) &&
      ['Uccha', 'Moolatrikona', 'Swakshetra'].includes(g.d1Dignity.code)
    ) {
      yogas.push(`Pancha Mahapurusha · ${title}: ${grahaLabel(id)} (${g.d1.rashi.skt} ${g.d1House}H · ${g.d1Dignity.code})`);
    }
  }

  // 3. Gajakesari Yoga (Jupiter in Kendra 1,4,7,10 from Moon)
  const jupFromMoon = houseFromMoon('Jupiter');
  if (isKendra(jupFromMoon)) {
    yogas.push(`Gajakesari Yoga (가자케사리 요가 — 달 대비 목성 ${jupFromMoon}번째 Kendra 위치, 명예·보호·지혜)`);
  }

  // 4. Budhaditya Yoga (Sun + Mercury in same Rashi)
  if (rashiOf('Sun') === rashiOf('Mercury')) {
    yogas.push(`Budhaditya Yoga (부다디티야 요가 — 태양·수성 ${grahas.Sun.d1House}H 동궁, 총명·전문성)`);
  }

  // 5. Chandra-Mangala Yoga (Moon + Mars conjoined or mutually aspecting)
  if (
    rashiOf('Moon') === rashiOf('Mars') ||
    (aspectedByMatrix.Moon.has('Mars') && aspectedByMatrix.Mars.has('Moon'))
  ) {
    yogas.push(`Chandra-Mangala Yoga (찬드라-망갈라 요가 — 달·화성 결합/상호시선, 재물·실행력)`);
  }

  // 6. Kemadruma Yoga & Kemadruma Bhanga
  const r2FromMoon = (rashiOf('Moon') + 1) % 12;
  const r12FromMoon = (rashiOf('Moon') + 11) % 12;
  const flankingPlanets = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].filter(
    (id) => rashiOf(id) === r2FromMoon || rashiOf(id) === r12FromMoon
  );
  if (flankingPlanets.length === 0) {
    const moonConjOrKendra = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].filter(
      (id) => isKendra(houseOf(id)) || isKendra(houseFromMoon(id))
    );
    if (moonConjOrKendra.length > 0) {
      yogas.push(
        `Kemadruma Bhanga (케마드루마 상쇄 — 달 전후 2·12궁 공백이나 켄드라 행성[${moonConjOrKendra.join(', ')}]으로 고립 해소)`
      );
    } else {
      yogas.push('Kemadruma Yoga (케마드루마 요가 — 달 전후 2·12궁 행성 부재, 자수성가·심리적 독립 요구)');
    }
  }

  // 7. Raja Yogas (Kendra [1,4,7,10] + Trikona [1,5,9] Lords) & Yogakaraka
  for (const id of SEVEN_CHARA_GRAHAS) {
    const owned = housesOwnedBy[id];
    const hasKendraNon1 = owned.some((h) => [4, 7, 10].includes(h));
    const hasTrikonaNon1 = owned.some((h) => [5, 9].includes(h));
    if (hasKendraNon1 && hasTrikonaNon1) {
      yogas.push(
        `Yogakaraka Graha (요가카라카 단독 라자요가 주성): ${grahaLabel(id)} (${owned.join('·')}H 동시 지배 → 현재 ${houseOf(id)}H 배치)`
      );
    }
  }

  const kendraLords = new Set([houseLord[1], houseLord[4], houseLord[7], houseLord[10]]);
  const trikonaLords = new Set([houseLord[1], houseLord[5], houseLord[9]]);
  for (let i = 0; i < SEVEN_CHARA_GRAHAS.length; i += 1) {
    for (let j = i + 1; j < SEVEN_CHARA_GRAHAS.length; j += 1) {
      const pA = SEVEN_CHARA_GRAHAS[i];
      const pB = SEVEN_CHARA_GRAHAS[j];
      const validPair =
        (kendraLords.has(pA) && trikonaLords.has(pB)) ||
        (trikonaLords.has(pA) && kendraLords.has(pB));
      if (!validPair) continue;

      const sameSign = rashiOf(pA) === rashiOf(pB);
      const mutualDrishti = aspectedByMatrix[pA].has(pB) && aspectedByMatrix[pB].has(pA);
      if (sameSign || mutualDrishti) {
        yogas.push(
          `Kendra-Trikona Raja Yoga (라자 요가 — 성취·지위 상승): ${grahaLabel(pA)}(${housesOwnedBy[pA].join('·')}H 로드) + ${grahaLabel(pB)}(${housesOwnedBy[pB].join('·')}H 로드) [${sameSign ? `${houseOf(pA)}H 동궁 결합` : '상호 Drishti 시선'}]`
        );
      }
    }
  }

  // 8. Dhana Yogas (Wealth Lords: 2, 5, 9, 11, 1)
  const dhanaHouses = [1, 2, 5, 9, 11];
  const dhanaLords = [...new Set(dhanaHouses.map((h) => houseLord[h]))];
  for (let i = 0; i < dhanaLords.length; i += 1) {
    for (let j = i + 1; j < dhanaLords.length; j += 1) {
      const pA = dhanaLords[i];
      const pB = dhanaLords[j];
      const has2or11 =
        housesOwnedBy[pA].some((h) => h === 2 || h === 11) ||
        housesOwnedBy[pB].some((h) => h === 2 || h === 11);
      if (!has2or11) continue;
      const sameSign = rashiOf(pA) === rashiOf(pB);
      const mutualDrishti = aspectedByMatrix[pA].has(pB) && aspectedByMatrix[pB].has(pA);
      if (sameSign || mutualDrishti) {
        yogas.push(
          `Dhana Yoga (다나 요가 — 재물·수익 결집): ${grahaLabel(pA)}(${housesOwnedBy[pA].join('·')}H 로드) + ${grahaLabel(pB)}(${housesOwnedBy[pB].join('·')}H 로드) [${sameSign ? `${houseOf(pA)}H 동궁` : '상호 시선'}]`
        );
      }
    }
  }

  // 9. Neecha Bhanga Raja Yoga (추락 상쇄 점검)
  for (const id of SEVEN_CHARA_GRAHAS) {
    const g = grahas[id];
    if (g.d1Dignity.code === 'Neecha') {
      const signIdx = g.d1.rashiIndex;
      const dispositor = RASHIS[signIdx].lord;
      const exaltLord = Object.entries(VEDIC_DIGNITY_RULES).find(
        ([k, r]) => SEVEN_CHARA_GRAHAS.includes(k) && r.ucchaSign === signIdx
      )?.[0];

      const reasons = [];
      if (isKendra(houseOf(dispositor)) || isKendra(houseFromMoon(dispositor))) {
        reasons.push(`추락궁 로드[${dispositor}]가 Lagna/Moon 대비 Kendra 배치`);
      }
      if (exaltLord && (isKendra(houseOf(exaltLord)) || isKendra(houseFromMoon(exaltLord)))) {
        reasons.push(`해당 별자리 고양주[${exaltLord}]가 Kendra 배치`);
      }
      if (grahas[dispositor].d1Dignity.code === 'Uccha') {
        reasons.push(`추락궁 로드[${dispositor}] 본인이 고양(Uccha)`);
      }
      if (aspectedByMatrix[id].has(dispositor)) {
        reasons.push(`추락궁 로드[${dispositor}]가 본인 별자리에 시선 투사`);
      }

      if (reasons.length > 0) {
        yogas.push(
          `Neecha Bhanga Raja Yoga (니차방가 추락상쇄 성립): ${grahaLabel(id)} (${g.d1.rashi.skt} ${g.d1House}H — ${reasons.join('; ')})`
        );
      }
    }
  }

  return { yogas, parivartanas, houseLord, housesOwnedBy };
}

/**
 * Computes Tajika Aspects (프라슈나용 서양식 접근각 — Ithasala / Ishrafa)
 */
export function computeTajikaAspects(grahas) {
  const tajikaDefs = [
    { angle: 0, name: 'Yuti (합 0°)', nature: '강력 결합' },
    { angle: 60, name: 'Shashtashtaka/Sextile (육합 60°)', nature: '우호 조력(길)' },
    { angle: 90, name: 'Chaturasra/Square (사각 90°)', nature: '긴장·마찰(흉)' },
    { angle: 120, name: 'Trikona/Trine (삼합 120°)', nature: '순탄 성사(대길)' },
    { angle: 180, name: 'Samasaptaka/Opposition (충 180°)', nature: '대립·분리(흉)' },
  ];

  const list = [];
  for (let i = 0; i < SEVEN_CHARA_GRAHAS.length; i += 1) {
    for (let j = i + 1; j < SEVEN_CHARA_GRAHAS.length; j += 1) {
      const a = grahas[SEVEN_CHARA_GRAHAS[i]];
      const b = grahas[SEVEN_CHARA_GRAHAS[j]];
      const maxOrb = (a.meta.deeptamsha + b.meta.deeptamsha) / 2;

      const diffNow = Math.abs(shortestSignedDiff(a.d1.longitude, b.d1.longitude));
      for (const asp of tajikaDefs) {
        const orbNow = Math.abs(diffNow - asp.angle);
        if (orbNow <= maxOrb) {
          const dt = 5 / 1440;
          const aFut = norm360(a.d1.longitude + a.speedLon * dt);
          const bFut = norm360(b.d1.longitude + b.speedLon * dt);
          const diffFut = Math.abs(shortestSignedDiff(aFut, bFut));
          const orbFut = Math.abs(diffFut - asp.angle);
          const isIthasala = orbFut < orbNow - 1e-7;

          const faster = Math.abs(a.speedLon) >= Math.abs(b.speedLon) ? a : b;
          const slower = faster === a ? b : a;

          list.push({
            faster,
            slower,
            asp,
            orb: orbNow,
            orbFormatted: formatOrbDM(orbNow),
            deeptamshaLimit: maxOrb,
            isIthasala,
            tajikaType: isIthasala
              ? 'Ithasala Yoga (이타살라 · 접근 성사각)'
              : 'Ishrafa Yoga (이슈라파 · 분리 소멸각)',
          });
        }
      }
    }
  }

  return list.sort((x, y) => x.orb - y.orb);
}

/**
 * Computes Tara Bala & Chandra Bala between a reference Nakshatra/Rashi and Query Moon
 */
export function computeTaraAndChandraBala(refNakIndex, refRashiIndex, queryMoonNak, queryMoonRashiIdx, refLabel) {
  const TARA_NAMES = [
    '1. Janma (잔마 · 본명타라 — 신체긴장·신중)',
    '2. Sampat (삼팟 · 재물·풍요 — 길)',
    '3. Vipat (비팟 · 위험·손실 — 흉)',
    '4. Kshema (크셰마 · 안전·번영 — 길)',
    '5. Pratyak (프라티약 · 장애·지연 — 흉)',
    '6. Sadhana (사다나 · 성취·결실 — 대길)',
    '7. Naidhana (나이다나 · 파멸·위기 — 대흉)',
    '8. Mitra (미트라 · 우호·협력 — 길)',
    '9. Paramamitra (파라마미트라 · 최상조력 — 대길)',
  ];

  const distNak = ((queryMoonNak.index - refNakIndex + 27) % 27) + 1; // 1..27
  const paryaya = Math.ceil(distNak / 9); // 1, 2, or 3 cycle
  const taraIdx0To8 = (distNak - 1) % 9;

  const chandraHouse = ((queryMoonRashiIdx - refRashiIndex + 12) % 12) + 1;
  const goodChandra = [1, 3, 6, 7, 10, 11].includes(chandraHouse);

  return {
    refLabel,
    distNak,
    paryaya,
    taraLabel: `${TARA_NAMES[taraIdx0To8]} (제${paryaya}순환 · ${distNak}번째 나크샤트라)`,
    chandraHouse,
    chandraLabel: `${refLabel} 대비 ${chandraHouse}번째 별자리 → ${goodChandra ? 'Chandra Bala 길(吉 — 1·3·6·7·10·11 수혜)' : 'Chandra Bala 불리/주의(2·4·5·8·9·12 — 특히 8번째 Chandrashtama 주의)'}`,
  };
}

function formatMotionLabel(planetId, speedLon, futureSpeedLon) {
  const meta = PLANET_META[planetId];
  const absSpeed = Math.abs(speedLon);
  const isRetrograde = speedLon < 0;
  let motionDir = 'Direct(순행)';
  if (meta && meta.stationThr > 0 && absSpeed <= meta.stationThr) {
    motionDir =
      futureSpeedLon < speedLon
        ? 'Stationary Retrograde(역행유 SR)'
        : 'Stationary Direct(순행유 SD)';
  } else if (isRetrograde) {
    motionDir = 'Retrograde(역행 Rx)';
  }
  return { isRetrograde, motionDir };
}

/**
 * Main Complete Vedic Chart Builder (D1 + D9 + Panchanga + Special Lagnas + Drishti + Yogas + Vimshottari Dasha)
 * Directly applies Swiss Ephemeris swe_set_sid_mode(SE_SIDM_LAHIRI) + SEFLG_SIDEREAL on swe_julday UTC
 * so nutation is never double-counted in Sidereal longitudes or Vimshottari Dasha.
 */
export async function computeVedicChart({
  utcDate,
  latitude,
  longitude,
  utcOffset = 9,
  targetDashaUtcDate = null,
  useTrueNode = true,
}) {
  const swe = await getSwissEphSingleton();
  let ayanamsa;
  let lagnaSidLon;
  let mcSidLon;
  const rawSidereal = {};
  let sweActive = false;

  if (swe) {
    sweActive = true;
    swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
    const jdUt = computeUtcJulianDay(utcDate, swe);
    ayanamsa = swe.get_ayanamsa_ut(jdUt);

    const sidHouses = swe.houses_ex(
      jdUt,
      swe.SEFLG_SIDEREAL,
      Number(latitude),
      Number(longitude),
      'W'
    );
    lagnaSidLon = norm360(sidHouses.ascmc[0]);
    mcSidLon = norm360(sidHouses.ascmc[1]);

    const sidFlags = swe.SEFLG_SWIEPH | swe.SEFLG_SPEED | swe.SEFLG_SIDEREAL;
    const grahaCodes = [
      ['Sun', swe.SE_SUN],
      ['Moon', swe.SE_MOON],
      ['Mars', swe.SE_MARS],
      ['Mercury', swe.SE_MERCURY],
      ['Jupiter', swe.SE_JUPITER],
      ['Venus', swe.SE_VENUS],
      ['Saturn', swe.SE_SATURN],
    ];

    for (const [id, code] of grahaCodes) {
      const res = swe.calc_ut(jdUt, code, sidFlags);
      const resFut = swe.calc_ut(jdUt + 0.25, code, sidFlags);
      const { isRetrograde, motionDir } = formatMotionLabel(id, res[3], resFut[3]);
      rawSidereal[id] = {
        sidLon: norm360(res[0]),
        speedLon: res[3],
        isRetrograde,
        motionDir,
      };
    }

    const nodeCode = useTrueNode ? swe.SE_TRUE_NODE : swe.SE_MEAN_NODE;
    const nodeRes = swe.calc_ut(jdUt, nodeCode, sidFlags);
    rawSidereal.Rahu = {
      sidLon: norm360(nodeRes[0]),
      speedLon: nodeRes[3],
      isRetrograde: true,
      motionDir: 'Retrograde(항상 역행 기준)',
    };
    rawSidereal.Ketu = {
      sidLon: norm360(rawSidereal.Rahu.sidLon + 180),
      speedLon: nodeRes[3],
      isRetrograde: true,
      motionDir: 'Retrograde(항상 역행 기준)',
    };
  } else {
    // Fallback when WASM is unavailable
    const west = await computeWesternChart({
      utcDate,
      latitude,
      longitude,
      utcOffset,
      houseSystem: 'W',
    });
    ayanamsa = await getLahiriAyanamsa(west.jdUt);
    lagnaSidLon = norm360(west.houses.asc - ayanamsa);
    mcSidLon = norm360(west.houses.mc - ayanamsa);

    const nodeSourceId = useTrueNode ? 'TrueNode' : 'MeanNode';
    const rahuTropical = west.bodies[nodeSourceId];
    for (const id of SEVEN_CHARA_GRAHAS) {
      const b = west.bodies[id];
      rawSidereal[id] = {
        sidLon: norm360(b.longitude - ayanamsa),
        speedLon: b.speedLon,
        isRetrograde: b.isRetrograde,
        motionDir: b.motionDir,
      };
    }
    rawSidereal.Rahu = {
      sidLon: norm360(rahuTropical.longitude - ayanamsa),
      speedLon: rahuTropical.speedLon,
      isRetrograde: true,
      motionDir: 'Retrograde(항상 역행 기준)',
    };
    rawSidereal.Ketu = {
      sidLon: norm360(rawSidereal.Rahu.sidLon + 180),
      speedLon: rahuTropical.speedLon,
      isRetrograde: true,
      motionDir: 'Retrograde(항상 역행 기준)',
    };
  }

  const ayanamsaDMS = formatDMS(ayanamsa, false);
  const lagnaD1 = formatSiderealRashi(lagnaSidLon);
  const lagnaNak = resolveNakshatra(lagnaSidLon);
  const lagnaD9 = resolveNavamsha(lagnaSidLon, lagnaD1.rashiIndex);

  // Map Graha -> D1 Rashi & D9 Rashi for Panchadha Maitri
  const d1RashiMap = {};
  const d9RashiMap = {};
  for (const id of NINE_GRAHAS) {
    const d1 = formatSiderealRashi(rawSidereal[id].sidLon);
    const d9 = resolveNavamsha(rawSidereal[id].sidLon, d1.rashiIndex);
    d1RashiMap[id] = d1.rashiIndex;
    d9RashiMap[id] = d9.d9RashiIndex;
  }

  // Jaimini 7 Chara Karakas (Sun..Saturn sorted descending by degInSign)
  const charaSorted = [...SEVEN_CHARA_GRAHAS]
    .map((id) => ({
      id,
      degInSign: formatSiderealRashi(rawSidereal[id].sidLon).degInSign,
    }))
    .sort((a, b) => b.degInSign - a.degInSign);

  const charaKarakaByGraha = {};
  charaSorted.forEach((item, idx) => {
    charaKarakaByGraha[item.id] = CHARA_KARAKA_TITLES[idx];
  });

  // Enrich all 9 Grahas
  const sunSidLon = rawSidereal.Sun.sidLon;
  const grahas = {};

  for (const id of NINE_GRAHAS) {
    const meta = GRAHA_META[id];
    const raw = rawSidereal[id];
    const d1 = formatSiderealRashi(raw.sidLon);
    const d1House = ((d1.rashiIndex - lagnaD1.rashiIndex + 12) % 12) + 1;
    const nak = resolveNakshatra(raw.sidLon);
    const d9 = resolveNavamsha(raw.sidLon, d1.rashiIndex);
    const d9House = ((d9.d9RashiIndex - lagnaD9.d9RashiIndex + 12) % 12) + 1;

    const d1Dignity = evaluateVedicDignity(id, d1.rashiIndex, d1.degInSign, d1RashiMap);
    const d9Dignity = evaluateVedicDignity(id, d9.d9RashiIndex, 15, d9RashiMap);

    // Combust (Asta) check
    let astaLabel = '비아스타(정상 광도)';
    let isCombust = false;
    if (meta.combustOrb > 0) {
      const limit = raw.isRetrograde && meta.combustRxOrb ? meta.combustRxOrb : meta.combustOrb;
      const distSun = Math.abs(shortestSignedDiff(raw.sidLon, sunSidLon));
      if (distSun <= limit) {
        isCombust = true;
        astaLabel = `Asta(컴버스트/연소 — 태양 이각 ${formatOrbDM(distSun)} ≤ ${limit}°)`;
      } else {
        astaLabel = `정상(태양 이각 ${formatOrbDM(distSun)})`;
      }
    } else if (id === 'Sun') {
      astaLabel = '광원 본체(Surya)';
    } else {
      astaLabel = '교점(연소 비적용)';
    }

    const hasDigbala = DIGBALA_HOUSE[id] === d1House;
    const digbalaLabel = hasDigbala ? `Digbala 획득(${d1House}H 방향강점)` : '일반';
    const karaka = charaKarakaByGraha[id] || null;

    grahas[id] = {
      id,
      meta,
      speedLon: raw.speedLon,
      isRetrograde: raw.isRetrograde,
      motionDir: raw.motionDir,
      isCombust,
      astaLabel,
      d1,
      d1House,
      d1Dignity,
      hasDigbala,
      digbalaLabel,
      karaka,
      nakshatra: nak,
      d9,
      d9House,
      d9Dignity,
    };
  }

  // Special Lagnas: Arudha Lagna (AL), Chandra Lagna, Surya Lagna, Gulika
  const lagnaLordId = lagnaD1.rashi.lord;
  const lagnaLordRashi = grahas[lagnaLordId].d1.rashiIndex;
  const distToLord = (lagnaLordRashi - lagnaD1.rashiIndex + 12) % 12;
  let alRashiIdx = (lagnaLordRashi + distToLord) % 12;
  let alExceptionNote = '표준 산출';
  if (alRashiIdx === lagnaD1.rashiIndex || alRashiIdx === (lagnaD1.rashiIndex + 6) % 12) {
    alRashiIdx = (alRashiIdx + 9) % 12; // 10th sign from raw AL
    alExceptionNote = '1H/7H 예외 규칙(10번째 별자리 보정) 적용';
  }
  const arudhaLagna = {
    rashi: RASHIS[alRashiIdx],
    houseFromLagna: ((alRashiIdx - lagnaD1.rashiIndex + 12) % 12) + 1,
    exceptionNote: alExceptionNote,
  };

  const gulika = computeGulikaSidereal(utcDate, latitude, longitude, ayanamsa, swe);
  gulika.houseFromLagna = ((gulika.rashiInfo.rashiIndex - lagnaD1.rashiIndex + 12) % 12) + 1;

  // Panchanga
  const panchanga = computePanchanga(
    sunSidLon,
    rawSidereal.Moon.sidLon,
    utcDate,
    latitude,
    longitude,
    utcOffset,
    lagnaLordId
  );

  // Graha Drishti
  const drishti = computeGrahaDrishti(grahas, lagnaD1.rashiIndex);

  // Yogas & Parivartanas
  const yogaAnalysis = detectVedicYogasAndParivartanas(
    grahas,
    lagnaD1.rashiIndex,
    drishti.aspectedByMatrix
  );

  // Vimshottari Dasha
  const dashaRefDate = targetDashaUtcDate || new Date();
  const vimshottari = computeVimshottariDasha(grahas.Moon.nakshatra, utcDate, dashaRefDate);

  return {
    utcDate,
    ayanamsa,
    ayanamsaDMS,
    nodeModeLabel: useTrueNode ? 'True Rahu/Ketu (진교점)' : 'Mean Rahu/Ketu (평균교점)',
    sweActive,
    lagna: {
      d1: lagnaD1,
      nakshatra: lagnaNak,
      d9: lagnaD9,
      mc: formatSiderealRashi(mcSidLon),
    },
    specialLagnas: {
      arudhaLagna,
      chandraLagna: grahas.Moon.d1.rashi,
      suryaLagna: grahas.Sun.d1.rashi,
      gulika,
    },
    panchanga,
    grahas,
    charaSorted,
    drishti,
    yogaAnalysis,
    vimshottari,
  };
}

import {
  Body,
  EclipticGeoMoon,
  Equator,
  GeoMoonState,
  GeoVector,
  HelioState,
  HelioVector,
  MakeTime,
  Observer,
  RotateVector,
  Rotation_EQJ_ECT,
  Rotation_EQJ_EQD,
  SearchRiseSet,
  SiderealTime,
  SphereFromVector,
  Vector,
  e_tilt,
} from 'astronomy-engine';
import { computeChironHelioEqj } from './chironElements.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const C_AUDAY = 173.1446326846693; // Speed of light in AU/day
const DERIVATIVE_DT_DAYS = 30 / 1440; // ±30 minutes central finite difference
const MOON_MEAN_INCLINATION_RAD = 5.1453964 * DEG2RAD;

export function norm360(deg) {
  return ((Number(deg) % 360) + 360) % 360;
}

export function shortestSignedDiff(targetLon, sourceLon) {
  let d = norm360(targetLon) - norm360(sourceLon);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export function angularSeparation(lonA, lonB) {
  return Math.abs(shortestSignedDiff(lonA, lonB));
}

/**
 * 12 Tropical Zodiac Signs
 */
export const ZODIAC_SIGNS = [
  {
    index: 0,
    en: 'Aries',
    ko: '양자리',
    symbol: '♈',
    element: 'Fire',
    elementKo: '불(Fire)',
    modality: 'Cardinal',
    modalityKo: '활동(Cardinal)',
    domicile: 'Mars',
    modernRuler: 'Mars',
    exaltation: 'Sun',
    exaltationDeg: 19,
    detriment: ['Venus'],
    fall: 'Saturn',
    fallDeg: 21,
  },
  {
    index: 1,
    en: 'Taurus',
    ko: '황소자리',
    symbol: '♉',
    element: 'Earth',
    elementKo: '땅(Earth)',
    modality: 'Fixed',
    modalityKo: '고정(Fixed)',
    domicile: 'Venus',
    modernRuler: 'Venus',
    exaltation: 'Moon',
    exaltationDeg: 3,
    detriment: ['Mars'],
    fall: null,
    fallDeg: null,
  },
  {
    index: 2,
    en: 'Gemini',
    ko: '쌍둥이자리',
    symbol: '♊',
    element: 'Air',
    elementKo: '공기(Air)',
    modality: 'Mutable',
    modalityKo: '변통(Mutable)',
    domicile: 'Mercury',
    modernRuler: 'Mercury',
    exaltation: null,
    exaltationDeg: null,
    detriment: ['Jupiter'],
    fall: null,
    fallDeg: null,
  },
  {
    index: 3,
    en: 'Cancer',
    ko: '게자리',
    symbol: '♋',
    element: 'Water',
    elementKo: '물(Water)',
    modality: 'Cardinal',
    modalityKo: '활동(Cardinal)',
    domicile: 'Moon',
    modernRuler: 'Moon',
    exaltation: 'Jupiter',
    exaltationDeg: 15,
    detriment: ['Saturn'],
    fall: 'Mars',
    fallDeg: 28,
  },
  {
    index: 4,
    en: 'Leo',
    ko: '사자자리',
    symbol: '♌',
    element: 'Fire',
    elementKo: '불(Fire)',
    modality: 'Fixed',
    modalityKo: '고정(Fixed)',
    domicile: 'Sun',
    modernRuler: 'Sun',
    exaltation: null,
    exaltationDeg: null,
    detriment: ['Saturn'],
    fall: null,
    fallDeg: null,
  },
  {
    index: 5,
    en: 'Virgo',
    ko: '처녀자리',
    symbol: '♍',
    element: 'Earth',
    elementKo: '땅(Earth)',
    modality: 'Mutable',
    modalityKo: '변통(Mutable)',
    domicile: 'Mercury',
    modernRuler: 'Mercury',
    exaltation: 'Mercury',
    exaltationDeg: 15,
    detriment: ['Jupiter'],
    fall: 'Venus',
    fallDeg: 27,
  },
  {
    index: 6,
    en: 'Libra',
    ko: '천칭자리',
    symbol: '♎',
    element: 'Air',
    elementKo: '공기(Air)',
    modality: 'Cardinal',
    modalityKo: '활동(Cardinal)',
    domicile: 'Venus',
    modernRuler: 'Venus',
    exaltation: 'Saturn',
    exaltationDeg: 21,
    detriment: ['Mars'],
    fall: 'Sun',
    fallDeg: 19,
  },
  {
    index: 7,
    en: 'Scorpio',
    ko: '전갈자리',
    symbol: '♏',
    element: 'Water',
    elementKo: '물(Water)',
    modality: 'Fixed',
    modalityKo: '고정(Fixed)',
    domicile: 'Mars',
    modernRuler: 'Pluto',
    exaltation: null,
    exaltationDeg: null,
    detriment: ['Venus'],
    fall: 'Moon',
    fallDeg: 3,
  },
  {
    index: 8,
    en: 'Sagittarius',
    ko: '사수자리',
    symbol: '♐',
    element: 'Fire',
    elementKo: '불(Fire)',
    modality: 'Mutable',
    modalityKo: '변통(Mutable)',
    domicile: 'Jupiter',
    modernRuler: 'Jupiter',
    exaltation: null,
    exaltationDeg: null,
    detriment: ['Mercury'],
    fall: null,
    fallDeg: null,
  },
  {
    index: 9,
    en: 'Capricorn',
    ko: '염소자리',
    symbol: '♑',
    element: 'Earth',
    elementKo: '땅(Earth)',
    modality: 'Cardinal',
    modalityKo: '활동(Cardinal)',
    domicile: 'Saturn',
    modernRuler: 'Saturn',
    exaltation: 'Mars',
    exaltationDeg: 28,
    detriment: ['Moon'],
    fall: 'Jupiter',
    fallDeg: 15,
  },
  {
    index: 10,
    en: 'Aquarius',
    ko: '물병자리',
    symbol: '♒',
    element: 'Air',
    elementKo: '공기(Air)',
    modality: 'Fixed',
    modalityKo: '고정(Fixed)',
    domicile: 'Saturn',
    modernRuler: 'Uranus',
    exaltation: null,
    exaltationDeg: null,
    detriment: ['Sun'],
    fall: null,
    fallDeg: null,
  },
  {
    index: 11,
    en: 'Pisces',
    ko: '물고기자리',
    symbol: '♓',
    element: 'Water',
    elementKo: '물(Water)',
    modality: 'Mutable',
    modalityKo: '변통(Mutable)',
    domicile: 'Jupiter',
    modernRuler: 'Neptune',
    exaltation: 'Venus',
    exaltationDeg: 27,
    detriment: ['Mercury'],
    fall: 'Mercury',
    fallDeg: 15,
  },
];

export const PLANET_META = {
  Sun: { id: 'Sun', ko: '태양', symbol: '☉', meanSpeed: 0.9856, stationThr: 0, moiety: 8.5, classical: true, temperament: 'Hot & Dry' },
  Moon: { id: 'Moon', ko: '달', symbol: '☽', meanSpeed: 13.1764, stationThr: 0, moiety: 6.25, classical: true, temperament: 'Cold & Moist' },
  Mercury: { id: 'Mercury', ko: '수성', symbol: '☿', meanSpeed: 0.9856, stationThr: 0.03, moiety: 3.5, classical: true, temperament: 'Cold & Dry (Variable)' },
  Venus: { id: 'Venus', ko: '금성', symbol: '♀', meanSpeed: 0.9856, stationThr: 0.02, moiety: 4.0, classical: true, temperament: 'Cold & Moist' },
  Mars: { id: 'Mars', ko: '화성', symbol: '♂', meanSpeed: 0.5240, stationThr: 0.015, moiety: 3.75, classical: true, temperament: 'Hot & Dry' },
  Jupiter: { id: 'Jupiter', ko: '목성', symbol: '♃', meanSpeed: 0.0831, stationThr: 0.005, moiety: 6.0, classical: true, temperament: 'Hot & Moist' },
  Saturn: { id: 'Saturn', ko: '토성', symbol: '♄', meanSpeed: 0.0335, stationThr: 0.003, moiety: 5.0, classical: true, temperament: 'Cold & Dry' },
  Uranus: { id: 'Uranus', ko: '천왕성', symbol: '♅', meanSpeed: 0.0117, stationThr: 0.0015, moiety: 2.5, classical: false, temperament: 'Modern Outer' },
  Neptune: { id: 'Neptune', ko: '해왕성', symbol: '♆', meanSpeed: 0.0060, stationThr: 0.001, moiety: 2.5, classical: false, temperament: 'Modern Outer' },
  Pluto: { id: 'Pluto', ko: '명왕성', symbol: '♇', meanSpeed: 0.0040, stationThr: 0.0008, moiety: 2.5, classical: false, temperament: 'Modern Outer' },
  Chiron: { id: 'Chiron', ko: '키론', symbol: '⚷', meanSpeed: 0.02, stationThr: 0.0015, moiety: 2.0, classical: false, temperament: 'Centaur' },
  TrueNode: { id: 'TrueNode', ko: '진북교점(North Node)', symbol: '☊', meanSpeed: 0.0529, stationThr: 0.002, moiety: 2.0, classical: false, temperament: 'Benefic Increase' },
  SouthNode: { id: 'SouthNode', ko: '진남교점(South Node)', symbol: '☋', meanSpeed: 0.0529, stationThr: 0.002, moiety: 2.0, classical: false, temperament: 'Malefic Decrease' },
  MeanNode: { id: 'MeanNode', ko: '평균북교점(Mean Node)', symbol: '☊', meanSpeed: 0.0529, stationThr: 0, moiety: 2.0, classical: false, temperament: 'Mean Node' },
  MeanLilith: { id: 'MeanLilith', ko: '평균릴리스(Black Moon)', symbol: '⚸', meanSpeed: 0.1114, stationThr: 0, moiety: 1.5, classical: false, temperament: 'Lunar Apogee' },
};

export const CLASSICAL_SEVEN = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
export const CHALDEAN_ORDER = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];
// Ascending Chaldean Faces starting 0° Aries: Mars, Sun, Venus, Mercury, Moon, Saturn, Jupiter
const CHALDEAN_FACE_SEQUENCE = ['Mars', 'Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter'];

/**
 * Dorothean Triplicities (낮 / 밤 / 참여 룰러)
 */
export const TRIPLICITY_RULERS = {
  Fire: { day: 'Sun', night: 'Jupiter', participating: 'Saturn' },
  Earth: { day: 'Venus', night: 'Moon', participating: 'Mars' },
  Air: { day: 'Saturn', night: 'Mercury', participating: 'Jupiter' },
  Water: { day: 'Venus', night: 'Mars', participating: 'Moon' },
};

/**
 * Egyptian Terms (이집트 텀 경계 도수 — 12별자리 전 구간 [endDegExclusive, ruler])
 */
export const EGYPTIAN_TERMS = [
  // 0 Aries
  [[6, 'Jupiter'], [12, 'Venus'], [20, 'Mercury'], [25, 'Mars'], [30, 'Saturn']],
  // 1 Taurus
  [[8, 'Venus'], [14, 'Mercury'], [22, 'Jupiter'], [27, 'Saturn'], [30, 'Mars']],
  // 2 Gemini
  [[6, 'Mercury'], [12, 'Jupiter'], [17, 'Venus'], [24, 'Mars'], [30, 'Saturn']],
  // 3 Cancer
  [[7, 'Mars'], [13, 'Venus'], [19, 'Mercury'], [26, 'Jupiter'], [30, 'Saturn']],
  // 4 Leo
  [[6, 'Jupiter'], [11, 'Venus'], [18, 'Saturn'], [24, 'Mercury'], [30, 'Mars']],
  // 5 Virgo
  [[7, 'Mercury'], [17, 'Venus'], [21, 'Jupiter'], [28, 'Mars'], [30, 'Saturn']],
  // 6 Libra
  [[6, 'Saturn'], [14, 'Mercury'], [21, 'Jupiter'], [28, 'Venus'], [30, 'Mars']],
  // 7 Scorpio
  [[7, 'Mars'], [11, 'Venus'], [19, 'Mercury'], [24, 'Jupiter'], [30, 'Saturn']],
  // 8 Sagittarius
  [[12, 'Jupiter'], [17, 'Venus'], [21, 'Mercury'], [26, 'Saturn'], [30, 'Mars']],
  // 9 Capricorn
  [[7, 'Mercury'], [14, 'Jupiter'], [22, 'Venus'], [26, 'Saturn'], [30, 'Mars']],
  // 10 Aquarius
  [[7, 'Mercury'], [13, 'Venus'], [20, 'Jupiter'], [25, 'Mars'], [30, 'Saturn']],
  // 11 Pisces
  [[12, 'Venus'], [16, 'Jupiter'], [19, 'Mercury'], [28, 'Mars'], [30, 'Saturn']],
];

export const HOUSE_SYSTEMS = [
  { code: 'P', name: 'Placidus', label: 'Placidus (플라시두스 — 시간 비례 3등분)' },
  { code: 'R', name: 'Regiomontanus', label: 'Regiomontanus (레기오몬타누스 — 고전 호라리 표준)' },
  { code: 'W', name: 'Whole Sign', label: 'Whole Sign (홀사인 — 고전 헬레니즘 표준)' },
  { code: 'E', name: 'Equal', label: 'Equal (이퀄 하우스 — 상승점 30° 등분)' },
  { code: 'B', name: 'Alcabitius', label: 'Alcabitius (알카비티우스 — 중세 반호 투영)' },
];

export function getHouseSystemName(code) {
  return HOUSE_SYSTEMS.find((h) => h.code === code)?.name || 'Placidus';
}

/**
 * Formatting Helpers (도/분/초 정밀 표기)
 */
export function splitDMS(absDegrees) {
  const totalArcsec = Math.round(Math.abs(absDegrees) * 3600);
  const deg = Math.floor(totalArcsec / 3600);
  const rem = totalArcsec % 3600;
  const min = Math.floor(rem / 60);
  const sec = rem % 60;
  return { deg, min, sec };
}

export function formatDMS(degrees, signed = false) {
  const sign = degrees < 0 ? '-' : signed ? '+' : '';
  const { deg, min, sec } = splitDMS(degrees);
  return `${sign}${deg}°${String(min).padStart(2, '0')}'${String(sec).padStart(2, '0')}"`;
}

export function formatOrbDM(degrees) {
  const { deg, min, sec } = splitDMS(degrees);
  return `${deg}°${String(min).padStart(2, '0')}'${String(sec).padStart(2, '0')}"`;
}

export function formatLongitudeZodiac(lon) {
  const normalized = norm360(lon);
  let signIdx = Math.floor(normalized / 30);
  let inSign = normalized - signIdx * 30;
  let { deg, min, sec } = splitDMS(inSign);
  if (deg === 30) {
    deg = 0;
    signIdx = (signIdx + 1) % 12;
  }
  const sign = ZODIAC_SIGNS[signIdx];
  return {
    longitude: normalized,
    signIndex: signIdx,
    sign,
    degInSign: inSign,
    dmsInSign: `${String(deg).padStart(2, '0')}°${String(min).padStart(2, '0')}'${String(sec).padStart(2, '0')}"`,
    fullLabel: `${sign.en}(${sign.ko}${sign.symbol}) ${String(deg).padStart(2, '0')}°${String(min).padStart(2, '0')}'${String(sec).padStart(2, '0')}"`,
    compactLabel: `${String(deg).padStart(2, '0')}°${String(min).padStart(2, '0')}'${String(sec).padStart(2, '0')}" ${sign.en}(${sign.symbol})`,
  };
}

export function formatSiderealHMS(hours) {
  const normH = ((Number(hours) % 24) + 24) % 24;
  const totalSec = Math.round(normH * 3600);
  const h = Math.floor(totalSec / 3600) % 24;
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

export function planetLabel(planetId) {
  const m = PLANET_META[planetId];
  return m ? `${m.id}(${m.ko}${m.symbol})` : String(planetId);
}

/**
 * Computes exact UTC Julian Day (jd_ut) on the proleptic Gregorian calendar.
 * Expects a true UTC Date (already converted by subtracting standard/historical/DST offset).
 */
export function computeUtcJulianDay(utcDate) {
  return MakeTime(utcDate).ut + 2451545.0;
}

/**
 * Exact Spherical Trigonometry House Cusp Calculator
 * Implements Placidus ('P'), Regiomontanus ('R'), Whole Sign ('W'), Equal ('E'), Alcabitius ('B').
 */
function eclipticLonFromRA(raDeg, epsRad) {
  const raRad = norm360(raDeg) * DEG2RAD;
  const lon = Math.atan2(Math.sin(raRad), Math.cos(raRad) * Math.cos(epsRad)) * RAD2DEG;
  return norm360(lon);
}

function clampSin(x) {
  return Math.max(-1, Math.min(1, x));
}

export function computeHousesSpherical(ramcDeg, geoLatDeg, obliquityDeg, houseSystem = 'P') {
  const sys = String(houseSystem || 'P').toUpperCase();
  const ramc = norm360(ramcDeg);
  const ramcRad = ramc * DEG2RAD;
  const epsRad = obliquityDeg * DEG2RAD;
  const latClamped = Math.max(-89.4, Math.min(89.4, Number(geoLatDeg) || 0));
  const latRad = latClamped * DEG2RAD;

  // 10H (MC) & 4H (IC)
  const mc = eclipticLonFromRA(ramc, epsRad);
  const ic = norm360(mc + 180);

  // 1H (ASC) & 7H (DSC)
  const asc = norm360(
    Math.atan2(
      Math.cos(ramcRad),
      -(Math.sin(ramcRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad))
    ) * RAD2DEG
  );
  const dsc = norm360(asc + 180);

  // Vertex (intersection of Prime Vertical West with Ecliptic, co-latitude = 90 - lat)
  const ramcIcRad = norm360(ramc + 180) * DEG2RAD;
  const tanLatSafe = Math.abs(Math.tan(latRad)) < 1e-7 ? 1e-7 : Math.tan(latRad);
  const vertex = norm360(
    Math.atan2(
      Math.cos(ramcIcRad),
      -(Math.sin(ramcIcRad) * Math.cos(epsRad) + (1 / tanLatSafe) * Math.sin(epsRad))
    ) * RAD2DEG
  );

  const cusps = new Array(13).fill(0);
  cusps[1] = asc;
  cusps[4] = ic;
  cusps[7] = dsc;
  cusps[10] = mc;

  if (sys === 'W') {
    const signStart = Math.floor(asc / 30) * 30;
    for (let h = 1; h <= 12; h += 1) {
      cusps[h] = norm360(signStart + (h - 1) * 30);
    }
    return { cusps, asc, mc, dsc, ic, vertex, ramc, obliquityDeg, system: 'W' };
  }

  if (sys === 'E') {
    for (let h = 1; h <= 12; h += 1) {
      cusps[h] = norm360(asc + (h - 1) * 30);
    }
    return { cusps, asc, mc, dsc, ic, vertex, ramc, obliquityDeg, system: 'E' };
  }

  if (sys === 'R') {
    // Regiomontanus: Equatorial projection of 30° Prime-Vertical divisions
    // H = +30°(11H), +60°(12H), +120°(2H), +150°(3H)
    const calcRegioCusp = (offsetDeg) => {
      const hRad = offsetDeg * DEG2RAD;
      const rRad = (ramc + offsetDeg) * DEG2RAD;
      const tanPole = Math.tan(latRad) * Math.sin(hRad);
      const y = Math.sin(rRad);
      const x = Math.cos(rRad) * Math.cos(epsRad) - tanPole * Math.sin(epsRad);
      return norm360(Math.atan2(y, x) * RAD2DEG);
    };

    cusps[11] = calcRegioCusp(30);
    cusps[12] = calcRegioCusp(60);
    cusps[2] = calcRegioCusp(120);
    cusps[3] = calcRegioCusp(150);
    cusps[5] = norm360(cusps[11] + 180);
    cusps[6] = norm360(cusps[12] + 180);
    cusps[8] = norm360(cusps[2] + 180);
    cusps[9] = norm360(cusps[3] + 180);

    return { cusps, asc, mc, dsc, ic, vertex, ramc, obliquityDeg, system: 'R' };
  }

  if (sys === 'B') {
    // Alcabitius: semi-arc of ASC trisected along celestial equator, projected via hour circles
    const sinDecAsc = Math.sin(epsRad) * Math.sin(asc * DEG2RAD);
    const tanProd = Math.tan(latRad) * Math.tan(Math.asin(clampSin(sinDecAsc)));
    if (Math.abs(tanProd) >= 0.999999) {
      // Polar circumpolar ASC fallback: Porphyry quadrant trisection
      const arc10To1 = norm360(asc - mc);
      const arc1To4 = norm360(ic - asc);
      cusps[11] = norm360(mc + arc10To1 / 3);
      cusps[12] = norm360(mc + (2 * arc10To1) / 3);
      cusps[2] = norm360(asc + arc1To4 / 3);
      cusps[3] = norm360(asc + (2 * arc1To4) / 3);
    } else {
      const ascDiff = Math.asin(tanProd) * RAD2DEG;
      const dsaAsc = 90 + ascDiff;
      const nsaAsc = 90 - ascDiff;

      cusps[11] = eclipticLonFromRA(ramc + dsaAsc / 3, epsRad);
      cusps[12] = eclipticLonFromRA(ramc + (2 * dsaAsc) / 3, epsRad);
      cusps[2] = eclipticLonFromRA(ramc + 180 - (2 * nsaAsc) / 3, epsRad);
      cusps[3] = eclipticLonFromRA(ramc + 180 - nsaAsc / 3, epsRad);
    }
    cusps[5] = norm360(cusps[11] + 180);
    cusps[6] = norm360(cusps[12] + 180);
    cusps[8] = norm360(cusps[2] + 180);
    cusps[9] = norm360(cusps[3] + 180);

    return { cusps, asc, mc, dsc, ic, vertex, ramc, obliquityDeg, system: 'B' };
  }

  // Default: Placidus ('P') — iterative semi-arc trisection with polar Porphyry fallback
  const applyPorphyryFallback = () => {
    const arc10To1 = norm360(asc - mc);
    const arc1To4 = norm360(ic - asc);
    cusps[11] = norm360(mc + arc10To1 / 3);
    cusps[12] = norm360(mc + (2 * arc10To1) / 3);
    cusps[2] = norm360(asc + arc1To4 / 3);
    cusps[3] = norm360(asc + (2 * arc1To4) / 3);
  };

  if (Math.abs(latClamped) >= 90 - obliquityDeg) {
    applyPorphyryFallback();
  } else {
    let polarFailure = false;
    const cosEps = Math.cos(epsRad);
    const sinEps = Math.sin(epsRad);
    const raFromEclLon = (lonDeg) => {
      const lRad = lonDeg * DEG2RAD;
      return norm360(Math.atan2(Math.sin(lRad) * cosEps, Math.cos(lRad)) * RAD2DEG);
    };

    const solveBracketedRoot = (startLon, endLon, evalFn) => {
      const span = norm360(endLon - startLon);
      let lo = 0;
      let hi = span;
      const fLo = evalFn(norm360(startLon + lo));
      const fHi = evalFn(norm360(startLon + hi));
      if (!Number.isFinite(fLo) || !Number.isFinite(fHi) || fLo * fHi > 0) {
        polarFailure = true;
        return norm360(startLon + span * 0.5);
      }
      let s = span * 0.5;
      for (let i = 0; i < 56; i += 1) {
        const lon = norm360(startLon + s);
        const f = evalFn(lon);
        if (!Number.isFinite(f)) {
          polarFailure = true;
          return lon;
        }
        if (Math.abs(f) < 1e-10 || Math.abs(hi - lo) < 1e-11) {
          return lon;
        }
        if ((fLo < 0 && f < 0) || (fLo > 0 && f > 0)) {
          lo = s;
        } else {
          hi = s;
        }
        // Numerical derivative for Newton step safeguarded by [lo, hi] bisection
        const ds = 1e-5;
        const fPlus = evalFn(norm360(startLon + s + ds));
        const df = Number.isFinite(fPlus) ? (fPlus - f) / ds : 0;
        const nextNewton = df !== 0 ? s - f / df : 0.5 * (lo + hi);
        s = nextNewton > lo && nextNewton < hi ? nextNewton : 0.5 * (lo + hi);
      }
      return norm360(startLon + 0.5 * (lo + hi));
    };

    const solvePlacidusDiurnal = (fraction) => {
      return solveBracketedRoot(mc, asc, (lonDeg) => {
        const sinDec = sinEps * Math.sin(lonDeg * DEG2RAD);
        const dec = Math.asin(clampSin(sinDec));
        const tanProd = Math.tan(latRad) * Math.tan(dec);
        if (Math.abs(tanProd) >= 0.999999 || !Number.isFinite(tanProd)) {
          return NaN;
        }
        const ad = Math.asin(tanProd) * RAD2DEG;
        const dsa = 90 + ad;
        return shortestSignedDiff(raFromEclLon(lonDeg), ramc + fraction * dsa);
      });
    };

    const solvePlacidusNocturnal = (fractionFromIc) => {
      return solveBracketedRoot(asc, ic, (lonDeg) => {
        const sinDec = sinEps * Math.sin(lonDeg * DEG2RAD);
        const dec = Math.asin(clampSin(sinDec));
        const tanProd = Math.tan(latRad) * Math.tan(dec);
        if (Math.abs(tanProd) >= 0.999999 || !Number.isFinite(tanProd)) {
          return NaN;
        }
        const ad = Math.asin(tanProd) * RAD2DEG;
        const nsa = 90 - ad;
        return shortestSignedDiff(raFromEclLon(lonDeg), ramc + 180 - fractionFromIc * nsa);
      });
    };

    const c11 = solvePlacidusDiurnal(1 / 3);
    const c12 = solvePlacidusDiurnal(2 / 3);
    const c2 = solvePlacidusNocturnal(2 / 3);
    const c3 = solvePlacidusNocturnal(1 / 3);

    if (polarFailure || ![c11, c12, c2, c3].every(Number.isFinite)) {
      applyPorphyryFallback();
    } else {
      cusps[11] = c11;
      cusps[12] = c12;
      cusps[2] = c2;
      cusps[3] = c3;
    }
  }

  cusps[5] = norm360(cusps[11] + 180);
  cusps[6] = norm360(cusps[12] + 180);
  cusps[8] = norm360(cusps[2] + 180);
  cusps[9] = norm360(cusps[3] + 180);

  return { cusps, asc, mc, dsc, ic, vertex, ramc, obliquityDeg, system: 'P' };
}

/**
 * Finds which house (1..12) a longitude falls in, plus William Lilly's 5° cusp proximity rule.
 */
export function resolveHousePlacement(lon, cusps, houseSystem = 'P') {
  const target = norm360(lon);
  let house = 1;

  for (let h = 1; h <= 12; h += 1) {
    const start = norm360(cusps[h]);
    const end = norm360(cusps[h === 12 ? 1 : h + 1]);
    const span = norm360(end - start);
    const offset = norm360(target - start);
    if (offset < span || (h === 12 && offset <= span)) {
      house = h;
      break;
    }
  }

  const nextHouse = house === 12 ? 1 : house + 1;
  const distToNextCusp = norm360(cusps[nextHouse] - target);
  const nearNextCusp = houseSystem !== 'W' && distToNextCusp <= 5.0;

  return {
    house,
    nextHouse,
    distToNextCusp,
    nearNextCusp,
    effectiveHouse: nearNextCusp ? nextHouse : house,
    label: nearNextCusp
      ? `${house}H (${nextHouse}H 커스프 ${formatOrbDM(distToNextCusp)} 전 → 5° 규칙상 ${nextHouse}H 병기)`
      : `${house}H`,
  };
}

/**
 * Evaluates all 5 Classical Essential Dignities at any ecliptic longitude (0..360)
 */
export function getDegreeRulers(lon, isDiurnal = true) {
  const z = formatLongitudeZodiac(lon);
  const sign = z.sign;
  const degInSign = z.degInSign;

  // Triplicity
  const trip = TRIPLICITY_RULERS[sign.element];
  const activeTriplicityRuler = isDiurnal ? trip.day : trip.night;

  // Egyptian Term
  const signTerms = EGYPTIAN_TERMS[sign.index];
  let termStart = 0;
  let termEnd = 30;
  let termRuler = signTerms[0][1];
  for (const [endDeg, ruler] of signTerms) {
    if (degInSign < endDeg) {
      termEnd = endDeg;
      termRuler = ruler;
      break;
    }
    termStart = endDeg;
  }

  // Chaldean Face (Decan)
  const decanInSign = Math.min(2, Math.floor(degInSign / 10));
  const globalDecan = sign.index * 3 + decanInSign;
  const faceRuler = CHALDEAN_FACE_SEQUENCE[globalDecan % 7];
  const faceStart = decanInSign * 10;
  const faceEnd = faceStart + 10;

  return {
    sign,
    degInSign,
    domicileRuler: sign.domicile,
    exaltationRuler: sign.exaltation,
    exaltationExactDeg: sign.exaltationDeg,
    triplicity: {
      day: trip.day,
      night: trip.night,
      participating: trip.participating,
      activeSectRuler: activeTriplicityRuler,
    },
    term: {
      ruler: termRuler,
      startDeg: termStart,
      endDeg: termEnd,
    },
    face: {
      ruler: faceRuler,
      startDeg: faceStart,
      endDeg: faceEnd,
    },
    detrimentPlanets: sign.detriment,
    fallPlanet: sign.fall,
  };
}

/**
 * Evaluates a specific planet's Essential Dignity at a given longitude and Sect.
 */
export function evaluatePlanetDignity(planetId, lon, isDiurnal = true) {
  const rulers = getDegreeRulers(lon, isDiurnal);
  if (!CLASSICAL_SEVEN.includes(planetId)) {
    return {
      isClassical: false,
      positiveItems: [],
      negativeItems: [],
      isPeregrine: false,
      score: 0,
      summary: '외행성/감응점 (고전 5품위 점수 비적용)',
      rulers,
    };
  }

  const positiveItems = [];
  const negativeItems = [];
  let positiveScore = 0;
  let negativeScore = 0;

  if (rulers.domicileRuler === planetId) {
    positiveItems.push('Domicile(본집 +5)');
    positiveScore += 5;
  }
  if (rulers.exaltationRuler === planetId) {
    positiveItems.push('Exaltation(고양 +4)');
    positiveScore += 4;
  }

  // Dorothean Triplicity: Day, Night, Participating (+3)
  if (isDiurnal && rulers.triplicity.day === planetId) {
    positiveItems.push('Triplicity(주간삼궁 +3)');
    positiveScore += 3;
  } else if (!isDiurnal && rulers.triplicity.night === planetId) {
    positiveItems.push('Triplicity(야간삼궁 +3)');
    positiveScore += 3;
  } else if (rulers.triplicity.participating === planetId) {
    positiveItems.push('Triplicity(참여삼궁 +3)');
    positiveScore += 3;
  } else if (rulers.triplicity.day === planetId || rulers.triplicity.night === planetId) {
    positiveItems.push('Triplicity(비섹트삼궁 +3)');
    positiveScore += 3;
  }

  if (rulers.term.ruler === planetId) {
    positiveItems.push(`Term(이집트텀 ${rulers.term.startDeg}°~${rulers.term.endDeg}° +2)`);
    positiveScore += 2;
  }

  if (rulers.face.ruler === planetId) {
    positiveItems.push(`Face(페이스 ${rulers.face.startDeg}°~${rulers.face.endDeg}° +1)`);
    positiveScore += 1;
  }

  if (rulers.detrimentPlanets.includes(planetId)) {
    negativeItems.push('Detriment(손상 -5)');
    negativeScore -= 5;
  }
  if (rulers.fallPlanet === planetId) {
    negativeItems.push('Fall(추락 -4)');
    negativeScore -= 4;
  }

  const isPeregrine = positiveScore === 0;
  if (isPeregrine) {
    negativeItems.push('Peregrine(나그네 -5)');
    negativeScore -= 5;
  }

  const netScore = positiveScore + negativeScore;
  const allBadges = [...positiveItems, ...negativeItems];
  const scoreSign = netScore >= 0 ? `+${netScore}` : `${netScore}`;

  return {
    isClassical: true,
    positiveItems,
    negativeItems,
    isPeregrine,
    positiveScore,
    negativeScore,
    score: netScore,
    summary: `${allBadges.join(', ')} [합산 ${scoreSign}점]`,
    rulers,
  };
}

/**
 * Computes the Almuten (알무텐 — 최고 필수 품위 득점 행성) of a specific zodiacal degree.
 */
export function computeDegreeAlmuten(lon, isDiurnal = true) {
  const rulers = getDegreeRulers(lon, isDiurnal);
  const scores = {};

  for (const p of CLASSICAL_SEVEN) {
    let sc = 0;
    if (rulers.domicileRuler === p) sc += 5;
    if (rulers.exaltationRuler === p) sc += 4;
    if (isDiurnal && rulers.triplicity.day === p) sc += 3;
    else if (!isDiurnal && rulers.triplicity.night === p) sc += 3;
    else if (rulers.triplicity.participating === p) sc += 3;
    else if (rulers.triplicity.day === p || rulers.triplicity.night === p) sc += 2; // out-of-sect tie-break weight
    if (rulers.term.ruler === p) sc += 2;
    if (rulers.face.ruler === p) sc += 1;
    scores[p] = sc;
  }

  const maxScore = Math.max(...Object.values(scores));
  const winners = CLASSICAL_SEVEN.filter((p) => scores[p] === maxScore);
  return {
    winners,
    maxScore,
    scores,
    label: `${winners.map((w) => PLANET_META[w].ko).join('·')}(+${maxScore}점)`,
  };
}

/**
 * Evaluates Solar Condition (Cazimi / Combust / Under the Sunbeams / Free)
 */
export function evaluateSolarCondition(planetId, planetLon, sunLon, planetDignity = null) {
  if (planetId === 'Sun') {
    return { code: 'Sun', label: 'Sun(태양 본체 — 광원)' };
  }
  const dist = angularSeparation(planetLon, sunLon);
  const distStr = formatOrbDM(dist);
  const inChariot =
    planetDignity &&
    (planetDignity.rulers.domicileRuler === planetId ||
      planetDignity.rulers.exaltationRuler === planetId);
  const chariotNote = inChariot ? ', Chariot(본집·고양 병거 보호)' : '';

  if (dist <= 17 / 60) {
    return {
      code: 'Cazimi',
      dist,
      label: `Cazimi (카지미 — 태양 중심 ${distStr} 이내, 극강 길조)`,
    };
  }
  if (dist <= 8.5) {
    return {
      code: 'Combust',
      dist,
      label: `Combust (컴버스트/연소 — 태양과 ${distStr}${chariotNote})`,
    };
  }
  if (dist <= 17.0) {
    return {
      code: 'Sunbeams',
      dist,
      label: `Under the Sunbeams (언더더선빔 — 태양과 ${distStr}${chariotNote})`,
    };
  }
  return {
    code: 'Free',
    dist,
    label: `Free (자유 — 태양 이각 ${distStr})`,
  };
}

/**
 * Computes Apparent Geocentric Ecliptic of Date (True Equinox & True Obliquity of Date)
 * with Precession, IAU2000B Nutation, Light-Time, and Annual Aberration included.
 */
function calcApparentGeocentricPoint(bodyId, timeObj) {
  if (bodyId === 'Moon') {
    const moonSph = EclipticGeoMoon(timeObj);
    return {
      lon: norm360(moonSph.lon),
      lat: moonSph.lat,
      dist: moonSph.dist,
    };
  }

  if (bodyId === 'Chiron') {
    const jdTt = timeObj.tt + 2451545.0;
    const earthNow = HelioVector(Body.Earth, timeObj);
    const chApprox = computeChironHelioEqj(jdTt);
    const distApprox = Math.hypot(
      chApprox.x - earthNow.x,
      chApprox.y - earthNow.y,
      chApprox.z - earthNow.z
    );
    const dtLight = distApprox / C_AUDAY;
    const tBack = timeObj.AddDays(-dtLight);
    // Backdating both target and Earth includes light-time and first-order annual aberration
    const earthBack = HelioVector(Body.Earth, tBack);
    const chBack = computeChironHelioEqj(tBack.tt + 2451545.0);
    const vecEqj = new Vector(
      chBack.x - earthBack.x,
      chBack.y - earthBack.y,
      chBack.z - earthBack.z,
      timeObj
    );
    const vecEqd = RotateVector(Rotation_EQJ_EQD(timeObj), vecEqj);
    const epsRad = e_tilt(timeObj).tobl * DEG2RAD;
    const cosEps = Math.cos(epsRad);
    const sinEps = Math.sin(epsRad);
    const vecEct = new Vector(
      vecEqd.x,
      vecEqd.y * cosEps + vecEqd.z * sinEps,
      -vecEqd.y * sinEps + vecEqd.z * cosEps,
      timeObj
    );
    const sph = SphereFromVector(vecEct);
    return { lon: norm360(sph.lon), lat: sph.lat, dist: sph.dist };
  }

  if (bodyId === 'TrueNode') {
    const stateEqj = GeoMoonState(timeObj);
    const rotEct = Rotation_EQJ_ECT(timeObj);
    const r = RotateVector(rotEct, new Vector(stateEqj.x, stateEqj.y, stateEqj.z, timeObj));
    const v = RotateVector(rotEct, new Vector(stateEqj.vx, stateEqj.vy, stateEqj.vz, timeObj));
    // Orbital angular momentum h = r x v; Ascending node n = k x h = (-hy, hx, 0)
    const hx = r.y * v.z - r.z * v.y;
    const hy = r.z * v.x - r.x * v.z;
    const lon = norm360(Math.atan2(hx, -hy) * RAD2DEG);
    return { lon, lat: 0, dist: r.Length() };
  }

  if (bodyId === 'MeanNode' || bodyId === 'MeanLilith') {
    // Meeus Astronomical Algorithms Ch. 47 high-order polynomials + Nutation in Longitude (dpsi)
    const T = timeObj.tt / 36525.0;
    const T2 = T * T;
    const T3 = T2 * T;
    const T4 = T3 * T;
    const dpsiDeg = e_tilt(timeObj).dpsi / 3600.0;

    const meanNodeMeanEq =
      125.0445479 - 1934.1362891 * T + 0.0020754 * T2 + T3 / 467441.0 - T4 / 60616000.0;
    if (bodyId === 'MeanNode') {
      return { lon: norm360(meanNodeMeanEq + dpsiDeg), lat: 0, dist: 0.0025695 };
    }

    // Mean Lunar Perigee + 180° = Mean Apogee (Black Moon Lilith), projected from 5.1453964° lunar orbit onto ecliptic
    const meanPerigee =
      83.3532465 + 4069.0137287 * T - 0.01032 * T2 - T3 / 80053.0 + T4 / 18999000.0;
    const meanApogeeOrbital = meanPerigee + 180.0;
    const uRad = (meanApogeeOrbital - meanNodeMeanEq) * DEG2RAD;
    const reducedLon =
      meanNodeMeanEq +
      Math.atan2(Math.sin(uRad) * Math.cos(MOON_MEAN_INCLINATION_RAD), Math.cos(uRad)) * RAD2DEG +
      dpsiDeg;
    return { lon: norm360(reducedLon), lat: 0, dist: 0.0027106 };
  }

  // Sun & Mercury..Pluto: Geocentric EQJ with light-time & aberration -> Equatorial of Date (EQD) -> True Ecliptic of Date (ECT)
  const vecEqj = GeoVector(Body[bodyId], timeObj, true);
  const vecEqd = RotateVector(Rotation_EQJ_EQD(timeObj), vecEqj);
  const epsRad = e_tilt(timeObj).tobl * DEG2RAD;
  const cosEps = Math.cos(epsRad);
  const sinEps = Math.sin(epsRad);
  const vecEct = new Vector(
    vecEqd.x,
    vecEqd.y * cosEps + vecEqd.z * sinEps,
    -vecEqd.y * sinEps + vecEqd.z * cosEps,
    timeObj
  );
  const sph = SphereFromVector(vecEct);
  return {
    lon: norm360(sph.lon),
    lat: sph.lat,
    dist: sph.dist,
  };
}

/**
 * Computes Apparent Geocentric position and instantaneous daily velocity (deg/day)
 * via ±30-minute central finite difference with wrap-safe angular differencing.
 */
export function computeBodyApparentState(bodyId, timeObj) {
  const t0 = MakeTime(timeObj);
  const cur = calcApparentGeocentricPoint(bodyId, t0);
  const minus = calcApparentGeocentricPoint(bodyId, t0.AddDays(-DERIVATIVE_DT_DAYS));
  const plus = calcApparentGeocentricPoint(bodyId, t0.AddDays(+DERIVATIVE_DT_DAYS));

  const speedLon = shortestSignedDiff(plus.lon, minus.lon) / (2 * DERIVATIVE_DT_DAYS);
  const speedLat = (plus.lat - minus.lat) / (2 * DERIVATIVE_DT_DAYS);

  // Also sample daily speed +6 hours ahead to distinguish Stationary Retrograde (SR) vs Stationary Direct (SD)
  const tFut = t0.AddDays(0.25);
  const futMinus = calcApparentGeocentricPoint(bodyId, tFut.AddDays(-DERIVATIVE_DT_DAYS));
  const futPlus = calcApparentGeocentricPoint(bodyId, tFut.AddDays(+DERIVATIVE_DT_DAYS));
  const futureSpeedLon = shortestSignedDiff(futPlus.lon, futMinus.lon) / (2 * DERIVATIVE_DT_DAYS);

  return {
    longitude: cur.lon,
    latitude: cur.lat,
    distanceAU: cur.dist,
    speedLon,
    speedLat,
    futureSpeedLon,
  };
}

/**
 * Computes full precision Western Astrological Chart for any timestamp, coordinates, and house system.
 */
export async function computeWesternChart({
  utcDate,
  latitude,
  longitude,
  utcOffset = 9,
  houseSystem = 'P',
}) {
  const astroTime = MakeTime(utcDate);
  const jdUt = astroTime.ut + 2451545.0;
  const jdTt = astroTime.tt + 2451545.0;
  const tilt = e_tilt(astroTime);
  const trueObliquity = tilt.tobl;
  const gastHours = SiderealTime(astroTime);
  const lastHours = ((gastHours + Number(longitude) / 15) % 24 + 24) % 24;
  const ramcDeg = lastHours * 15;

  const sysCode = String(houseSystem || 'P').toUpperCase();
  const houses = computeHousesSpherical(ramcDeg, latitude, trueObliquity, sysCode);

  const primaryBodyIds = [
    'Sun',
    'Moon',
    'Mercury',
    'Venus',
    'Mars',
    'Jupiter',
    'Saturn',
    'Uranus',
    'Neptune',
    'Pluto',
    'Chiron',
    'TrueNode',
    'MeanNode',
    'MeanLilith',
  ];

  const rawBodies = {};
  for (const id of primaryBodyIds) {
    rawBodies[id] = computeBodyApparentState(id, astroTime);
  }

  rawBodies.SouthNode = {
    longitude: norm360(rawBodies.TrueNode.longitude + 180),
    latitude: -rawBodies.TrueNode.latitude,
    distanceAU: rawBodies.TrueNode.distanceAU,
    speedLon: rawBodies.TrueNode.speedLon,
    speedLat: -rawBodies.TrueNode.speedLat,
    futureSpeedLon: rawBodies.TrueNode.futureSpeedLon,
  };

  // Determine Diurnal vs Nocturnal Sect via exact geometric Sun altitude relative to horizon
  const observer = new Observer(Number(latitude), Number(longitude), 0);
  const sunEq = Equator(Body.Sun, astroTime, observer, true, true);
  const sunHourAngleDeg = (lastHours - sunEq.ra) * 15;
  const sinSunAlt =
    Math.sin(Number(latitude) * DEG2RAD) * Math.sin(sunEq.dec * DEG2RAD) +
    Math.cos(Number(latitude) * DEG2RAD) *
      Math.cos(sunEq.dec * DEG2RAD) *
      Math.cos(sunHourAngleDeg * DEG2RAD);
  const sunAltitudeDeg = Math.asin(clampSin(sinSunAlt)) * RAD2DEG;
  const isDiurnal = sunAltitudeDeg >= 0;

  // Enrich each body with Zodiac, House, Motion, Dignity, Solar Condition, Antiscia
  const sunLon = rawBodies.Sun.longitude;
  const bodies = {};

  for (const [id, raw] of Object.entries(rawBodies)) {
    const meta = PLANET_META[id];
    const zodiac = formatLongitudeZodiac(raw.longitude);
    const houseInfo = resolveHousePlacement(raw.longitude, houses.cusps, houses.system);

    // Motion & Speed State
    const absSpeed = Math.abs(raw.speedLon);
    let motionDir = 'Direct(순행)';
    let isRetrograde = raw.speedLon < 0;
    let isStationary = false;

    if (meta.stationThr > 0 && absSpeed <= meta.stationThr) {
      isStationary = true;
      motionDir =
        raw.futureSpeedLon < raw.speedLon
          ? 'Stationary Retrograde(역행유 SR)'
          : 'Stationary Direct(순행유 SD)';
    } else if (isRetrograde) {
      motionDir = 'Retrograde(역행 Rx)';
    }

    let speedTempo = 'Average(평균)';
    if (id !== 'TrueNode' && id !== 'SouthNode' && id !== 'MeanNode' && id !== 'MeanLilith') {
      if (absSpeed > meta.meanSpeed * 1.03) speedTempo = 'Fast(빠름)';
      else if (absSpeed < meta.meanSpeed * 0.97) speedTempo = 'Slow(느림)';
    }

    const dignity = evaluatePlanetDignity(id, raw.longitude, isDiurnal);
    const solarCond = evaluateSolarCondition(id, raw.longitude, sunLon, dignity);

    const antiscionLon = norm360(180 - raw.longitude);
    const contraAntiscionLon = norm360(360 - raw.longitude);

    bodies[id] = {
      id,
      meta,
      ...raw,
      zodiac,
      houseInfo,
      isRetrograde,
      isStationary,
      motionDir,
      speedTempo,
      speedFormatted: `${formatDMS(raw.speedLon, true)}/일`,
      dignity,
      solarCond,
      antiscion: formatLongitudeZodiac(antiscionLon),
      contraAntiscion: formatLongitudeZodiac(contraAntiscionLon),
    };
  }

  // Part of Fortune & Part of Spirit (Sectarian Formula)
  const moonLon = bodies.Moon.longitude;
  const pofLon = isDiurnal
    ? norm360(houses.asc + moonLon - sunLon)
    : norm360(houses.asc + sunLon - moonLon);
  const posLon = isDiurnal
    ? norm360(houses.asc + sunLon - moonLon)
    : norm360(houses.asc + moonLon - sunLon);

  const pofZodiac = formatLongitudeZodiac(pofLon);
  const pofHouse = resolveHousePlacement(pofLon, houses.cusps, houses.system);
  const pofRulers = getDegreeRulers(pofLon, isDiurnal);
  const pofAlmuten = computeDegreeAlmuten(pofLon, isDiurnal);

  const partOfFortune = {
    longitude: pofLon,
    zodiac: pofZodiac,
    houseInfo: pofHouse,
    dispositor: pofRulers.domicileRuler,
    dispositorBody: bodies[pofRulers.domicileRuler],
    almuten: pofAlmuten,
    formulaText: isDiurnal
      ? '낮 차트 공식 (ASC + Moon - Sun)'
      : '밤 차트 공식 (ASC + Sun - Moon)',
  };

  const partOfSpirit = {
    longitude: posLon,
    zodiac: formatLongitudeZodiac(posLon),
    houseInfo: resolveHousePlacement(posLon, houses.cusps, houses.system),
    dispositor: getDegreeRulers(posLon, isDiurnal).domicileRuler,
  };

  // Enrich 1H ~ 12H Cusps with Sign, Classical Lord, Modern Ruler, Almuten
  const houseDetails = [];
  for (let h = 1; h <= 12; h += 1) {
    const cuspLon = houses.cusps[h];
    const z = formatLongitudeZodiac(cuspLon);
    const almuten = computeDegreeAlmuten(cuspLon, isDiurnal);
    houseDetails.push({
      house: h,
      longitude: cuspLon,
      zodiac: z,
      lord: z.sign.domicile,
      modernRuler: z.sign.modernRuler,
      almuten,
    });
  }

  return {
    utcDate,
    jdUt,
    jdTt,
    latitude: Number(latitude),
    longitude: Number(longitude),
    utcOffset: Number(utcOffset),
    gastHours,
    lastHours,
    ramcDeg,
    trueObliquity,
    nutationLonArcsec: tilt.dpsi,
    isDiurnal,
    sunAltitudeDeg,
    sectLabel: isDiurnal
      ? `Diurnal (낮 차트 — 태양 고도 ${sunAltitudeDeg.toFixed(2)}° 지평선 위)`
      : `Nocturnal (밤 차트 — 태양 고도 ${sunAltitudeDeg.toFixed(2)}° 지평선 아래)`,
    houses,
    houseDetails,
    angles: {
      ASC: formatLongitudeZodiac(houses.asc),
      MC: formatLongitudeZodiac(houses.mc),
      DSC: formatLongitudeZodiac(houses.dsc),
      IC: formatLongitudeZodiac(houses.ic),
      Vertex: formatLongitudeZodiac(houses.vertex),
    },
    bodies,
    partOfFortune,
    partOfSpirit,
  };
}

/**
 * Computes Chaldean Planetary Day & Unequal Planetary Hour via exact Topocentric Sunrise/Sunset
 */
const WEEKDAY_RULERS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const WEEKDAY_NAMES_KO = ['일요일(Sun)', '월요일(Moon)', '화요일(Mars)', '수요일(Mercury)', '목요일(Jupiter)', '금요일(Venus)', '토요일(Saturn)'];

function formatLocalClockFromUtc(utcMs, utcOffsetHours) {
  const d = new Date(Math.round(utcMs + utcOffsetHours * 3600000));
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
  const da = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');
  return { date: `${y}-${mo}-${da}`, time: `${hh}:${mm}:${ss}`, weekday: d.getUTCDay() };
}

export function computePlanetaryDayAndHour(utcDate, latitude, longitude, utcOffset, chartLordId) {
  const obs = new Observer(Number(latitude), Number(longitude), 0);
  const nowMs = utcDate.getTime();

  // Search sunrise before and after query moment (within 2 days)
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

  if (!activeSunriseMs || !nextSunriseMs) {
    // Polar day/night fallback: equal 60-min hours starting 06:00 local
    const local = formatLocalClockFromUtc(nowMs, utcOffset);
    const dayRuler = WEEKDAY_RULERS[local.weekday];
    const startIdx = CHALDEAN_ORDER.indexOf(dayRuler);
    const localHour = Number(local.time.slice(0, 2));
    const hourNum = ((localHour - 6 + 24) % 24) + 1;
    const hourRuler = CHALDEAN_ORDER[(startIdx + hourNum - 1) % 7];
    return {
      dayRuler,
      dayWeekdayLabel: WEEKDAY_NAMES_KO[local.weekday],
      hourRuler,
      isDayHour: hourNum <= 12,
      hourIndex1Based: hourNum <= 12 ? hourNum : hourNum - 12,
      globalHour1To24: hourNum,
      sunriseLocal: '극지방 백야/극야 균등시 대체',
      sunsetLocal: '극지방 백야/극야 균등시 대체',
      hourWindowLocal: '-',
      radicality: evaluateHourRadicality(hourRuler, chartLordId),
    };
  }

  const sunsetEvt = SearchRiseSet(
    Body.Sun,
    obs,
    -1,
    new Date(activeSunriseMs + 60000),
    2
  );
  const activeSunsetMs = sunsetEvt ? sunsetEvt.date.getTime() : (activeSunriseMs + nextSunriseMs) / 2;

  const sunriseClock = formatLocalClockFromUtc(activeSunriseMs, utcOffset);
  const sunsetClock = formatLocalClockFromUtc(activeSunsetMs, utcOffset);
  const dayRuler = WEEKDAY_RULERS[sunriseClock.weekday];
  const chaldeanStart = CHALDEAN_ORDER.indexOf(dayRuler);

  let isDayHour;
  let subHourIdx; // 0..11
  let slotStartMs;
  let slotEndMs;

  if (nowMs < activeSunsetMs) {
    isDayHour = true;
    const len = (activeSunsetMs - activeSunriseMs) / 12;
    subHourIdx = Math.min(11, Math.max(0, Math.floor((nowMs - activeSunriseMs) / len)));
    slotStartMs = activeSunriseMs + subHourIdx * len;
    slotEndMs = slotStartMs + len;
  } else {
    isDayHour = false;
    const len = (nextSunriseMs - activeSunsetMs) / 12;
    subHourIdx = Math.min(11, Math.max(0, Math.floor((nowMs - activeSunsetMs) / len)));
    slotStartMs = activeSunsetMs + subHourIdx * len;
    slotEndMs = slotStartMs + len;
  }

  const globalIdx0To23 = isDayHour ? subHourIdx : 12 + subHourIdx;
  const hourRuler = CHALDEAN_ORDER[(chaldeanStart + globalIdx0To23) % 7];
  const winStart = formatLocalClockFromUtc(slotStartMs, utcOffset).time;
  const winEnd = formatLocalClockFromUtc(slotEndMs, utcOffset).time;

  return {
    dayRuler,
    dayWeekdayLabel: WEEKDAY_NAMES_KO[sunriseClock.weekday],
    hourRuler,
    isDayHour,
    hourIndex1Based: subHourIdx + 1,
    globalHour1To24: globalIdx0To23 + 1,
    sunriseLocal: `${sunriseClock.date} ${sunriseClock.time}`,
    sunsetLocal: `${sunsetClock.date} ${sunsetClock.time}`,
    hourWindowLocal: `${winStart} ~ ${winEnd}`,
    hourLengthMinutes: ((slotEndMs - slotStartMs) / 60000).toFixed(1),
    radicality: evaluateHourRadicality(hourRuler, chartLordId),
  };
}

function evaluateHourRadicality(hourRuler, ascLord) {
  if (hourRuler === ascLord) {
    return `일치 (Radical — 행성시 주인[${PLANET_META[hourRuler].ko}] = 1H 로드[${PLANET_META[ascLord].ko}] 완전 동일)`;
  }

  // Check shared Triplicity rulership or shared Temperament
  const sharedTrips = Object.entries(TRIPLICITY_RULERS)
    .filter(([, r]) => {
      const set = [r.day, r.night, r.participating];
      return set.includes(hourRuler) && set.includes(ascLord);
    })
    .map(([el]) => el);

  const sameTemp = PLANET_META[hourRuler]?.temperament === PLANET_META[ascLord]?.temperament;

  if (sharedTrips.length > 0 || sameTemp) {
    const reasons = [];
    if (sharedTrips.length > 0) reasons.push(`동일 삼궁(${sharedTrips.join('/')}) 공유`);
    if (sameTemp) reasons.push(`동일 기질(${PLANET_META[hourRuler].temperament})`);
    return `부분 부합 (Radical by Triplicity/Nature — ${reasons.join(', ')})`;
  }

  return `불일치 (Non-identical — 행성시[${PLANET_META[hourRuler].ko}] ≠ 1H 로드[${PLANET_META[ascLord].ko}], 현대 실전 호라리에서는 질문 진정성 우선 참조)`;
}

/**
 * Aspect Definitions (Major + Minor)
 */
export const ASPECT_TYPES = [
  { angle: 0, name: 'Conjunction', ko: '회합(합)', symbol: '☌', major: true, natalOrb: 8 },
  { angle: 60, name: 'Sextile', ko: '육합(섹스타일)', symbol: '⚹', major: true, natalOrb: 6 },
  { angle: 90, name: 'Square', ko: '사각(스퀘어)', symbol: '□', major: true, natalOrb: 8 },
  { angle: 120, name: 'Trine', ko: '삼합(트라인)', symbol: '△', major: true, natalOrb: 8 },
  { angle: 180, name: 'Opposition', ko: '충(오포지션)', symbol: '☍', major: true, natalOrb: 8 },
  { angle: 30, name: 'Semi-sextile', ko: '세미섹스타일', symbol: '⚺', major: false, natalOrb: 2.5 },
  { angle: 45, name: 'Semi-square', ko: '세미스퀘어', symbol: '∠', major: false, natalOrb: 2.5 },
  { angle: 135, name: 'Sesquiquadrate', ko: '세스퀴쿼드레이트', symbol: '⚼', major: false, natalOrb: 2.5 },
  { angle: 150, name: 'Quincunx', ko: '인컨정트(퀸컹스)', symbol: '⚻', major: false, natalOrb: 3.0 },
];

/**
 * Determines exact Applying vs Separating state using instantaneous motion vectors.
 */
export function evaluateAspectPair(bodyA, bodyB, aspectDef) {
  const sepNow = angularSeparation(bodyA.longitude, bodyB.longitude);
  const orbNow = Math.abs(sepNow - aspectDef.angle);

  // Step 5 minutes forward using exact daily speed
  const dtDays = 5 / 1440;
  const lonAFut = norm360(bodyA.longitude + (bodyA.speedLon || 0) * dtDays);
  const lonBFut = norm360(bodyB.longitude + (bodyB.speedLon || 0) * dtDays);
  const sepFut = angularSeparation(lonAFut, lonBFut);
  const orbFut = Math.abs(sepFut - aspectDef.angle);

  const isApplying = orbFut < orbNow - 1e-7;
  const moietyLimit = (bodyA.meta?.moiety ?? 3) + (bodyB.meta?.moiety ?? 3);
  const withinMoiety = orbNow <= moietyLimit;

  return {
    bodyA,
    bodyB,
    aspect: aspectDef,
    separation: sepNow,
    orb: orbNow,
    orbFormatted: formatOrbDM(orbNow),
    isApplying,
    phaseKo: isApplying ? 'Applying[접근]' : 'Separating[분리]',
    moietyLimit,
    withinMoiety,
  };
}

/**
 * Computes full internal aspect matrix among selected bodies.
 */
export function computeChartAspects(bodiesMap, bodyIds, { includeMinor = false, useMoietyMax = false } = {}) {
  const candidateAspects = includeMinor
    ? ASPECT_TYPES
    : ASPECT_TYPES.filter((a) => a.major);

  const list = [];
  for (let i = 0; i < bodyIds.length; i += 1) {
    for (let j = i + 1; j < bodyIds.length; j += 1) {
      const a = bodiesMap[bodyIds[i]];
      const b = bodiesMap[bodyIds[j]];
      if (!a || !b) continue;

      for (const asp of candidateAspects) {
        const res = evaluateAspectPair(a, b, asp);
        const maxAllowed = useMoietyMax
          ? Math.max(asp.natalOrb, res.moietyLimit)
          : asp.natalOrb;
        if (res.orb <= maxAllowed) {
          list.push(res);
        }
      }
    }
  }

  return list.sort((x, y) => x.orb - y.orb);
}

/**
 * Computes Cross-Aspects (e.g., Transit Planet -> Natal Planet/Angle within maxOrbDeg)
 */
export function computeCrossAspects(transitBodies, natalTargets, { maxOrbDeg = 3.0, includeMinor = false } = {}) {
  const candidateAspects = includeMinor
    ? ASPECT_TYPES
    : ASPECT_TYPES.filter((a) => a.major);

  const results = [];
  for (const tBody of transitBodies) {
    for (const nTarget of natalTargets) {
      const fakeNatalBody = {
        longitude: nTarget.longitude,
        speedLon: 0, // Natal position is fixed in time!
        meta: nTarget.meta || { moiety: 2 },
      };
      for (const asp of candidateAspects) {
        const sepNow = angularSeparation(tBody.longitude, fakeNatalBody.longitude);
        const orbNow = Math.abs(sepNow - asp.angle);
        const allowedOrb = asp.major ? maxOrbDeg : Math.min(maxOrbDeg, asp.natalOrb);
        if (orbNow <= allowedOrb) {
          const dtDays = 10 / 1440;
          const lonTFut = norm360(tBody.longitude + (tBody.speedLon || 0) * dtDays);
          const orbFut = Math.abs(angularSeparation(lonTFut, fakeNatalBody.longitude) - asp.angle);
          const isApplying = orbFut < orbNow - 1e-7;

          results.push({
            transit: tBody,
            natal: nTarget,
            aspect: asp,
            orb: orbNow,
            orbFormatted: formatOrbDM(orbNow),
            isApplying,
            phaseKo: isApplying ? 'Applying[접근]' : 'Separating[분리]',
          });
        }
      }
    }
  }

  return results.sort((a, b) => a.orb - b.orb);
}

/**
 * Detailed Moon Trajectory, Phase, Void of Course, Last Separation, and Chronological Applying Aspects
 */
export function analyzeMoonTrajectory(chart) {
  const moon = chart.bodies.Moon;
  const sun = chart.bodies.Sun;

  // Lunar Phase
  const elongation = norm360(moon.longitude - sun.longitude);
  const illuminationPct = ((1 - Math.cos(elongation * DEG2RAD)) / 2) * 100;
  let phaseName = '';
  if (elongation < 15 || elongation >= 345) phaseName = 'New Moon(삭/신월)';
  else if (elongation < 75) phaseName = 'Waxing Crescent(초승달 · 증광)';
  else if (elongation < 105) phaseName = 'First Quarter(상현달 · 증광)';
  else if (elongation < 165) phaseName = 'Waxing Gibbous(차오르는 달 · 증광)';
  else if (elongation < 195) phaseName = 'Full Moon(망/보름달)';
  else if (elongation < 255) phaseName = 'Waning Gibbous(기우는 달 · 감광)';
  else if (elongation < 285) phaseName = 'Last Quarter(하현달 · 감광)';
  else phaseName = 'Waning Crescent(그믐달 · 감광·발사믹)';

  const signIdx = moon.zodiac.signIndex;
  const degInSign = moon.zodiac.degInSign;
  const degToSignExit = 30 - degInSign;
  const hoursToSignExit = (degToSignExit / moon.speedLon) * 24;

  // Target angles in [0, 360) for major Ptolemaic aspects: 0, 60, 90, 120, 180, 240, 270, 300
  const MAJOR_DIFF_TARGETS = [
    { diff: 0, name: 'Conjunction(0° ☌)' },
    { diff: 60, name: 'Sextile(60° ⚹)' },
    { diff: 90, name: 'Square(90° □)' },
    { diff: 120, name: 'Trine(120° △)' },
    { diff: 180, name: 'Opposition(180° ☍)' },
    { diff: 240, name: 'Trine(120° △)' },
    { diff: 270, name: 'Square(90° □)' },
    { diff: 300, name: 'Sextile(60° ⚹)' },
  ];

  const otherSix = ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
  const upcomingInSign = [];
  const pastSeparations = [];

  const daysSinceSignIngress = degInSign / moon.speedLon;
  const daysUntilSignExit = degToSignExit / moon.speedLon;

  for (const pId of otherSix) {
    const p = chart.bodies[pId];
    const relSpeed = moon.speedLon - p.speedLon; // Always > ~11 deg/day
    const curDiff = norm360(moon.longitude - p.longitude);

    for (const tgt of MAJOR_DIFF_TARGETS) {
      // Forward time (Applying before sign exit)
      const forwardArc = norm360(tgt.diff - curDiff);
      if (forwardArc > 1e-5) {
        const dtDays = forwardArc / relSpeed;
        if (dtDays <= daysUntilSignExit) {
          const moonLonAtExact = moon.longitude + moon.speedLon * dtDays;
          const moonDegInSignAtExact = moonLonAtExact - signIdx * 30;
          if (moonDegInSignAtExact >= 0 && moonDegInSignAtExact < 30) {
            upcomingInSign.push({
              planetId: pId,
              planetLabel: planetLabel(pId),
              aspectName: tgt.name,
              arcRemainingDeg: forwardArc,
              arcRemainingStr: formatOrbDM(forwardArc),
              dtHours: dtDays * 24,
              moonLonAtExact: norm360(moonLonAtExact),
              moonExactZodiac: formatLongitudeZodiac(moonLonAtExact).compactLabel,
            });
          }
        }
      }

      // Backward time (Last Separation)
      const backwardArc = norm360(curDiff - tgt.diff);
      if (backwardArc > 1e-5 && backwardArc < 35) {
        const dtDaysAgo = backwardArc / relSpeed;
        const inCurrentSign = dtDaysAgo <= daysSinceSignIngress;
        pastSeparations.push({
          planetId: pId,
          planetLabel: planetLabel(pId),
          aspectName: tgt.name,
          arcElapsedDeg: backwardArc,
          arcElapsedStr: formatOrbDM(backwardArc),
          dtHoursAgo: dtDaysAgo * 24,
          inCurrentSign,
        });
      }
    }
  }

  upcomingInSign.sort((a, b) => a.dtHours - b.dtHours);
  pastSeparations.sort((a, b) => a.dtHoursAgo - b.dtHoursAgo);

  const lastInSignSep = pastSeparations.find((s) => s.inCurrentSign);
  const lastAnySep = pastSeparations[0] || null;
  const isVoidOfCourse = upcomingInSign.length === 0;

  // Lilly note: Moon performs somewhat even when VOC in Taurus, Cancer, Sagittarius, Pisces
  const lillyPerformSigns = [1, 3, 8, 11];
  const lillyVocMitigation = lillyPerformSigns.includes(signIdx)
    ? ` (단, William Lilly 기준 ${moon.zodiac.sign.en}에서는 보이드 상태여도 일정 부분 작용 가능)`
    : '';

  return {
    elongation,
    illuminationPct,
    phaseName,
    degToSignExit,
    degToSignExitStr: formatOrbDM(degToSignExit),
    hoursToSignExit,
    isVoidOfCourse,
    vocSummary: isVoidOfCourse
      ? `YES [보이드 오브 코스 — ${moon.zodiac.sign.en} 탈출(${formatOrbDM(degToSignExit)} 남음) 전까지 7행성과 완성하는 메이저 접근각 없음${lillyVocMitigation}]`
      : `NO [유효 궤도 — 별자리 탈출 전 ${upcomingInSign.length}개의 메이저 접근각 순차 완성]`,
    lastSeparation: lastInSignSep || lastAnySep,
    upcomingInSign,
  };
}

/**
 * Evaluates Mutual Receptions & Unilateral Receptions among the 7 Classical Planets
 */
export function analyzeReceptions(chart) {
  const isDiurnal = chart.isDiurnal;
  const mutuals = [];
  const unilaterals = [];

  const getDignitiesOfPlanetAtLon = (guestId, lon) => {
    const r = getDegreeRulers(lon, isDiurnal);
    const roles = [];
    if (r.domicileRuler === guestId) roles.push({ type: 'Domicile(본집)', weight: 5 });
    if (r.exaltationRuler === guestId) roles.push({ type: 'Exaltation(고양)', weight: 4 });
    if (
      r.triplicity.day === guestId ||
      r.triplicity.night === guestId ||
      r.triplicity.participating === guestId
    ) {
      roles.push({ type: 'Triplicity(삼궁)', weight: 3 });
    }
    if (r.term.ruler === guestId) roles.push({ type: 'Term(텀)', weight: 2 });
    if (r.face.ruler === guestId) roles.push({ type: 'Face(페이스)', weight: 1 });
    return roles;
  };

  for (let i = 0; i < CLASSICAL_SEVEN.length; i += 1) {
    for (let j = i + 1; j < CLASSICAL_SEVEN.length; j += 1) {
      const idA = CLASSICAL_SEVEN[i];
      const idB = CLASSICAL_SEVEN[j];
      const bodyA = chart.bodies[idA];
      const bodyB = chart.bodies[idB];

      // Does A receive B? (B is in A's dignity)
      const aReceivesB = getDignitiesOfPlanetAtLon(idA, bodyB.longitude);
      // Does B receive A? (A is in B's dignity)
      const bReceivesA = getDignitiesOfPlanetAtLon(idB, bodyA.longitude);

      if (aReceivesB.length > 0 && bReceivesA.length > 0) {
        const maxA = Math.max(...aReceivesB.map((x) => x.weight));
        const maxB = Math.max(...bReceivesA.map((x) => x.weight));
        const grade =
          maxA >= 4 && maxB >= 4
            ? '메이저 상호 리셉션(Major Mutual Reception)'
            : maxA >= 4 || maxB >= 4
            ? '혼합 상호 리셉션(Mixed Major-Minor Mutual)'
            : '마이너 상호 리셉션(Minor Mutual Reception)';

        mutuals.push(
          `${planetLabel(idA)} ↔ ${planetLabel(idB)} [${grade}: ${PLANET_META[idA].ko}가 ${PLANET_META[idB].ko}를 ${aReceivesB.map((x) => x.type).join('+')}로 수용 / ${PLANET_META[idB].ko}가 ${PLANET_META[idA].ko}를 ${bReceivesA.map((x) => x.type).join('+')}로 수용]`
        );
      } else {
        if (aReceivesB.some((x) => x.weight >= 4)) {
          unilaterals.push(
            `${planetLabel(idA)} ← 수용 ← ${planetLabel(idB)} (${PLANET_META[idB].ko}가 ${PLANET_META[idA].ko}의 ${aReceivesB.map((x) => x.type).join('+')}에 위치)`
          );
        }
        if (bReceivesA.some((x) => x.weight >= 4)) {
          unilaterals.push(
            `${planetLabel(idB)} ← 수용 ← ${planetLabel(idA)} (${PLANET_META[idA].ko}가 ${PLANET_META[idB].ko}의 ${bReceivesA.map((x) => x.type).join('+')}에 위치)`
          );
        }
      }
    }
  }

  return { mutuals, unilaterals };
}

/**
 * Evaluates Antiscia & Contra-Antiscia contacts within 1°30' among planets and angles
 */
export function analyzeAntisciaContacts(chart, maxOrbDeg = 1.5) {
  const contacts = [];
  const targets = [
    ...CLASSICAL_SEVEN.map((id) => ({ id, label: planetLabel(id), lon: chart.bodies[id].longitude })),
    { id: 'ASC', label: 'ASC(상승점)', lon: chart.houses.asc },
    { id: 'MC', label: 'MC(중천점)', lon: chart.houses.mc },
  ];

  for (let i = 0; i < CLASSICAL_SEVEN.length; i += 1) {
    const idA = CLASSICAL_SEVEN[i];
    const bodyA = chart.bodies[idA];
    const antLon = bodyA.antiscion.longitude;
    const contraLon = bodyA.contraAntiscion.longitude;

    for (const tgt of targets) {
      if (tgt.id === idA) continue;
      if (CLASSICAL_SEVEN.includes(tgt.id) && CLASSICAL_SEVEN.indexOf(tgt.id) < i) continue;

      const dAnt = angularSeparation(antLon, tgt.lon);
      if (dAnt <= maxOrbDeg) {
        contacts.push(
          `${planetLabel(idA)} Antiscion[${bodyA.antiscion.compactLabel}] ☌ ${tgt.label} (오브 ${formatOrbDM(dAnt)})`
        );
      }

      const dContra = angularSeparation(contraLon, tgt.lon);
      if (dContra <= maxOrbDeg) {
        contacts.push(
          `${planetLabel(idA)} Contra-antiscion[${bodyA.contraAntiscion.compactLabel}] ☌ ${tgt.label} (오브 ${formatOrbDM(dContra)})`
        );
      }
    }
  }

  return contacts;
}

/**
 * 18 Major Classical Fixed Stars Catalog (Hipparcos ICRS J2000 RA/Dec + Proper Motion in mas/yr)
 */
const FIXED_STARS_CATALOG = [
  { sweName: 'Regulus', ko: '레굴루스(Regulus · 사자의 심장)', nature: 'Mars/Jupiter', raH: 10.1395303, decD: 11.967208, pmRa: -248.73, pmDec: 5.59 },
  { sweName: 'Spica', ko: '스피카(Spica · 보리 이삭)', nature: 'Venus/Mars', raH: 13.4198840, decD: -11.161319, pmRa: -42.35, pmDec: -30.67 },
  { sweName: 'Algol', ko: '알골(Algol · 메두사의 머리)', nature: 'Saturn/Jupiter', raH: 3.1361481, decD: 40.955648, pmRa: 2.99, pmDec: -1.66 },
  { sweName: 'Alcyone', ko: '알키오네(Alcyone · 플레이아데스)', nature: 'Moon/Mars', raH: 3.7914108, decD: 24.105136, pmRa: 19.34, pmDec: -43.67 },
  { sweName: 'Aldebaran', ko: '알데바란(Aldebaran · 황소의 눈)', nature: 'Mars', raH: 4.5986775, decD: 16.509302, pmRa: 63.45, pmDec: -188.94 },
  { sweName: 'Antares', ko: '안타레스(Antares · 전갈의 심장)', nature: 'Mars/Jupiter', raH: 16.4901283, decD: -26.432003, pmRa: -12.11, pmDec: -23.30 },
  { sweName: 'Sirius', ko: '시리우스(Sirius · 천랑성)', nature: 'Jupiter/Mars', raH: 6.7524770, decD: -16.716116, pmRa: -546.01, pmDec: -1223.07 },
  { sweName: 'Vega', ko: '베가(Vega · 직녀성)', nature: 'Venus/Mercury', raH: 18.6156490, decD: 38.783689, pmRa: 200.94, pmDec: 286.23 },
  { sweName: 'Fomalhaut', ko: '포말하우트(Fomalhaut · 남어성)', nature: 'Venus/Mercury', raH: 22.9608458, decD: -29.622237, pmRa: 328.95, pmDec: -164.67 },
  { sweName: 'Arcturus', ko: '아크투루스(Arcturus · 대각성)', nature: 'Mars/Jupiter', raH: 14.2610208, decD: 19.182409, pmRa: -1093.39, pmDec: -2000.06 },
  { sweName: 'Capella', ko: '카펠라(Capella · 오거성)', nature: 'Mars/Mercury', raH: 5.2781553, decD: 45.997991, pmRa: 75.25, pmDec: -426.89 },
  { sweName: 'Pollux', ko: '폴룩스(Pollux)', nature: 'Mars', raH: 7.7552642, decD: 28.026199, pmRa: -626.55, pmDec: -45.80 },
  { sweName: 'Castor', ko: '카스토르(Castor)', nature: 'Mercury', raH: 7.5766678, decD: 31.888276, pmRa: -191.45, pmDec: -145.19 },
  { sweName: 'Procyon', ko: '프로키온(Procyon · 남하삼)', nature: 'Mercury/Mars', raH: 7.6550256, decD: 5.224988, pmRa: -714.59, pmDec: -1036.80 },
  { sweName: 'Betelgeuse', ko: '베텔게우스(Betelgeuse)', nature: 'Mars/Mercury', raH: 5.9195294, decD: 7.407064, pmRa: 27.54, pmDec: 11.30 },
  { sweName: 'Rigel', ko: '리겔(Rigel)', nature: 'Jupiter/Mars', raH: 5.2422978, decD: -8.201638, pmRa: 1.31, pmDec: 0.50 },
  { sweName: 'Vindemiatrix', ko: '빈데미아트릭스(Vindemiatrix)', nature: 'Saturn/Mercury', raH: 13.0362703, decD: 10.959148, pmRa: -275.05, pmDec: -18.73 },
  { sweName: 'Scheat', ko: '쉐아트(Scheat)', nature: 'Mars/Mercury', raH: 23.0628981, decD: 28.082787, pmRa: 187.65, pmDec: 136.93 },
];

export function computeFixedStarApparentLongitude(star, utcDate) {
  const timeObj = MakeTime(utcDate);
  const yrsFromJ2000 = timeObj.tt / 365.25;
  const decRad = (star.decD + (star.pmDec / 3600000) * yrsFromJ2000) * DEG2RAD;
  const raRad =
    (star.raH * 15 + (star.pmRa / 3600000 / Math.cos(star.decD * DEG2RAD)) * yrsFromJ2000) *
    DEG2RAD;

  const earthState = HelioState(Body.Earth, timeObj);
  const ux = Math.cos(decRad) * Math.cos(raRad) + earthState.vx / C_AUDAY;
  const uy = Math.cos(decRad) * Math.sin(raRad) + earthState.vy / C_AUDAY;
  const uz = Math.sin(decRad) + earthState.vz / C_AUDAY;

  const ectVec = RotateVector(Rotation_EQJ_ECT(timeObj), new Vector(ux, uy, uz, timeObj));
  return norm360(SphereFromVector(ectVec).lon);
}

export async function analyzeFixedStarConjunctions(chart, maxOrbDeg = 1.5) {
  const checkPoints = [
    ...CLASSICAL_SEVEN.map((id) => ({ label: planetLabel(id), lon: chart.bodies[id].longitude })),
    { label: 'ASC(상승점)', lon: chart.houses.asc },
    { label: 'MC(중천점)', lon: chart.houses.mc },
    { label: 'DSC(하강점)', lon: chart.houses.dsc },
    { label: 'IC(천저점)', lon: chart.houses.ic },
    { label: 'Part of Fortune(포르투나)', lon: chart.partOfFortune.longitude },
  ];

  const hits = [];

  for (const star of FIXED_STARS_CATALOG) {
    const starLon = computeFixedStarApparentLongitude(star, chart.utcDate);
    const starZod = formatLongitudeZodiac(starLon);

    for (const pt of checkPoints) {
      const orb = angularSeparation(starLon, pt.lon);
      if (orb <= maxOrbDeg) {
        hits.push({
          star,
          starZod,
          targetLabel: pt.label,
          orb,
          text: `${star.ko} [${starZod.compactLabel}, 성질:${star.nature}] ☌ ${pt.label} (오브 ${formatOrbDM(orb)})`,
        });
      }
    }
  }

  return hits.sort((a, b) => a.orb - b.orb);
}

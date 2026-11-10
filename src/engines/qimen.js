import { MakeTime, SearchSunLongitude } from 'astronomy-engine';
import {
  calculateSolarTime,
  civilPartsToEpochMs,
  epochMsToCivilParts,
  formatCivilParts,
  resolveZiHourPillarDates,
} from '../core/solarTime.js';
import { refreshHoraryNow } from '../core/state.js';
import {
  BRANCHES,
  ELEMENT_CONTROLS,
  ELEMENT_GENERATES,
  STEMS,
  computeExactFourPillars,
  getSeasonalStrength,
  gregorianToJdn,
} from './hexagramsData.js';
import { getTwelveStage, getXunKongBranches } from './saju.js';
import { evaluateQimenPalaceVoid } from './voidResolver.js';

/**
 * 24 Solar Terms Qimen Ju Table (15° slices of apparent solar longitude λ☉)
 * Ordered from Dongzhi (index 0..11 = YANG) to Xiazhi..Daxue (index 12..23 = YIN)
 * [startLon, nameKo, nameHanja, type ('YANG'|'YIN'), [shangYuan, zhongYuan, xiaYuan]]
 */
const QIMEN_JIEQI_TABLE = [
  [270, '동지', '冬至', 'YANG', [1, 7, 4]],
  [285, '소한', '小寒', 'YANG', [2, 8, 5]],
  [300, '대한', '大寒', 'YANG', [3, 9, 6]],
  [315, '입춘', '立春', 'YANG', [8, 5, 2]],
  [330, '우수', '雨水', 'YANG', [9, 6, 3]],
  [345, '경칩', '驚蟄', 'YANG', [1, 7, 4]],
  [0, '춘분', '春分', 'YANG', [3, 9, 6]],
  [15, '청명', '清明', 'YANG', [4, 1, 7]],
  [30, '곡우', '谷雨', 'YANG', [5, 2, 8]],
  [45, '입하', '立夏', 'YANG', [4, 1, 7]],
  [60, '소만', '小滿', 'YANG', [5, 2, 8]],
  [75, '망종', '芒種', 'YANG', [6, 3, 9]],
  [90, '하지', '夏至', 'YIN', [9, 3, 6]],
  [105, '소서', '小暑', 'YIN', [8, 2, 5]],
  [120, '대서', '大暑', 'YIN', [7, 1, 4]],
  [135, '입추', '立秋', 'YIN', [2, 5, 8]],
  [150, '처서', '處暑', 'YIN', [1, 4, 7]],
  [165, '백로', '白露', 'YIN', [9, 3, 6]],
  [180, '추분', '秋分', 'YIN', [7, 1, 4]],
  [195, '한로', '寒露', 'YIN', [6, 9, 3]],
  [210, '상강', '霜降', 'YIN', [5, 8, 2]],
  [225, '입동', '立冬', 'YIN', [6, 9, 3]],
  [240, '소설', '小雪', 'YIN', [5, 8, 2]],
  [255, '대설', '大雪', 'YIN', [4, 7, 1]],
].map((row, idx) => ({
  idx,
  startLon: row[0],
  nameKo: row[1],
  nameHanja: row[2],
  dunType: row[3],
  juTriplet: row[4],
}));

const JIAZI_60 = Array.from({ length: 60 }, (_, i) => `${STEMS[i % 10]}${BRANCHES[i % 12]}`);

const PALACE_META = {
  1: { num: 1, gua: '감(坎)', element: '水', dir: '정북(北)', mainBranch: '子', branches: ['子'], origStar: '천봉(天蓬)', origStarEl: '水', origDoor: '휴문(休門)', origDoorEl: '水' },
  2: { num: 2, gua: '곤(坤)', element: '土', dir: '서남(西南)', mainBranch: '未', branches: ['未', '申'], origStar: '천예(天芮)', origStarEl: '土', origDoor: '사문(死門)', origDoorEl: '土' },
  3: { num: 3, gua: '진(震)', element: '木', dir: '정동(東)', mainBranch: '卯', branches: ['卯'], origStar: '천충(天沖)', origStarEl: '木', origDoor: '상문(傷門)', origDoorEl: '木' },
  4: { num: 4, gua: '손(巽)', element: '木', dir: '동남(東南)', mainBranch: '辰', branches: ['辰', '巳'], origStar: '천보(天輔)', origStarEl: '木', origDoor: '두문(杜門)', origDoorEl: '木' },
  5: { num: 5, gua: '중(中)', element: '土', dir: '중궁(기곤2궁)', mainBranch: '丑', branches: [], origStar: '천금(天禽)', origStarEl: '土', origDoor: '(기곤2궁)', origDoorEl: '土' },
  6: { num: 6, gua: '건(乾)', element: '金', dir: '서북(西北)', mainBranch: '戌', branches: ['戌', '亥'], origStar: '천심(天心)', origStarEl: '金', origDoor: '개문(開門)', origDoorEl: '金' },
  7: { num: 7, gua: '태(兌)', element: '金', dir: '정서(西)', mainBranch: '酉', branches: ['酉'], origStar: '천주(天柱)', origStarEl: '金', origDoor: '경문(驚門)', origDoorEl: '金' },
  8: { num: 8, gua: '간(艮)', element: '土', dir: '동북(東北)', mainBranch: '丑', branches: ['丑', '寅'], origStar: '천임(天任)', origStarEl: '土', origDoor: '생문(生門)', origDoorEl: '土' },
  9: { num: 9, gua: '리(離)', element: '火', dir: '정남(南)', mainBranch: '午', branches: ['午'], origStar: '천영(天英)', origStarEl: '火', origDoor: '경문(景門)', origDoorEl: '火' },
};

// 규칙 1: 시계방향 외곽 8궁 고정 회전 궤도 (전반·轉盤 기준)
// 구성: [천봉(1), 천임(8), 천충(3), 천보(4), 천영(9), 천예/천금(2), 천주(7), 천심(6)]
// 팔문: [휴문(1), 생문(8), 상문(3), 두문(4), 경문(9), 사문(2), 경문(7), 개문(6)]
export const RING = [1, 8, 3, 4, 9, 2, 7, 6];
const RING_8 = RING;

const QI_YI_SEQ = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'];
const EIGHT_GODS = [
  '직부(直符)',
  '등사(螣蛇)',
  '태음(太陰)',
  '육합(六合)',
  '백호(白虎)',
  '현무(玄武)',
  '구지(九地)',
  '구천(九天)',
];

const XUN_LEADERS = {
  0: { ganZhi: '甲子', name: '갑자(甲子)', yi: '戊', leaderBranchIdx: 0 },
  10: { ganZhi: '甲戌', name: '갑술(甲戌)', yi: '己', leaderBranchIdx: 10 },
  20: { ganZhi: '甲申', name: '갑신(甲申)', yi: '庚', leaderBranchIdx: 8 },
  30: { ganZhi: '甲午', name: '갑오(甲午)', yi: '辛', leaderBranchIdx: 6 },
  40: { ganZhi: '甲辰', name: '갑진(甲辰)', yi: '壬', leaderBranchIdx: 4 },
  50: { ganZhi: '甲寅', name: '갑인(甲寅)', yi: '癸', leaderBranchIdx: 2 },
};

function mod9Palace(n) {
  return (((n - 1) % 9) + 9) % 9 + 1;
}

function getYimaBranch(branch) {
  if (['申', '子', '辰'].includes(branch)) return '寅';
  if (['寅', '午', '戌'].includes(branch)) return '申';
  if (['巳', '酉', '丑'].includes(branch)) return '亥';
  return '巳';
}

function findJieqiBySunLon(sunLon) {
  const norm = ((sunLon % 360) + 360) % 360;
  const sliceStart = Math.floor(norm / 15) * 15;
  return QIMEN_JIEQI_TABLE.find((j) => j.startLon === sliceStart) || QIMEN_JIEQI_TABLE[0];
}

const solsticeAnchorCache = new Map();

/**
 * Computes exact Solstice (夏至 90° / 冬至 270°) Shangyuan Futou anchor for orthodox Zhiyun (超接置閏法).
 * Under the classical rule ("超神達九日或九日以上，於芒種·大雪後置閏"), each Solstice's Shangyuan
 * Futou (甲子·己卯·甲午·己酉, where (JDN + 49) % 15 === 0) uniquely satisfies -6 <= (solJdn - startFutouJdn) <= 8.
 */
function getSolsticeZhiyunAnchor(year, isSummer, utcOffset = 9) {
  const tz = Number.isFinite(Number(utcOffset)) ? Number(utcOffset) : 9;
  const cacheKey = `${year}:${isSummer ? 1 : 0}:${tz}`;
  if (solsticeAnchorCache.has(cacheKey)) {
    return solsticeAnchorCache.get(cacheKey);
  }

  const targetLon = isSummer ? 90 : 270;
  const approxMonth0 = isSummer ? 5 : 11;
  const startUtc = new Date(Date.UTC(year, approxMonth0, 1, 0, 0, 0));
  const astroEvent = SearchSunLongitude(targetLon, MakeTime(startUtc), 40);
  const localMs = astroEvent.date.getTime() + Math.round(tz * 3600 * 1000);
  const parts = epochMsToCivilParts(localMs);
  const solJdn = gregorianToJdn(parts.year, parts.month, parts.day);

  // Unique delta in [-6, +8] such that ((solJdn - delta + 49) % 15 === 0)
  const delta = ((((solJdn + 49 + 6) % 15) + 15) % 15) - 6;
  const startFutouJdn = solJdn - delta;

  const anchor = {
    year,
    isSummer,
    solJdn,
    startFutouJdn,
    chaoAtSolstice: delta,
    baseIdx: isSummer ? 12 : 0,
  };
  solsticeAnchorCache.set(cacheKey, anchor);
  return anchor;
}

function findJieqiLocalJdnNear(targetLon, refJdn, utcOffset = 9) {
  const tz = Number.isFinite(Number(utcOffset)) ? Number(utcOffset) : 9;
  // JDN 2440588 = 1970-01-01
  const approxUtcMs = (refJdn - 2440588 - 28) * 86400000;
  const startUtc = new Date(approxUtcMs);
  const astroEvent = SearchSunLongitude(targetLon, MakeTime(startUtc), 60);
  if (!astroEvent) return refJdn;
  const localMs = astroEvent.date.getTime() + Math.round(tz * 3600 * 1000);
  const parts = epochMsToCivilParts(localMs);
  return gregorianToJdn(parts.year, parts.month, parts.day);
}

/**
 * Applies optional Qimen-specific time correction mode to prevent unintended Hour Pillar shifts.
 * - 'global': follows global header setting (solarCalc as-is)
 * - 'korea30': applies fixed -30m00s (127.5°E Korean historical mean offset without Equation of Time)
 * - 'standard': uses raw civil standard clock (0m00s offset)
 */
export function resolveQimenSolarCalc(solarCalc, timeMode = 'global') {
  if (!timeMode || timeMode === 'global') {
    return solarCalc;
  }
  const ziMode = solarCalc.ziResolution?.ziHourMode || 'yajasi';
  if (timeMode === 'standard') {
    return calculateSolarTime({
      ...solarCalc.civilParts,
      latitude: solarCalc.latitude,
      longitude: solarCalc.longitude,
      utcOffset: solarCalc.utcOffset,
      useTrueSolarTime: false,
      ziHourMode: ziMode,
    });
  }
  if (timeMode === 'korea30') {
    const civilWallMs = civilPartsToEpochMs(solarCalc.civilParts);
    const fixedOffsetSec = -1800; // -30분 00초 고정 보정
    const effectiveParts = epochMsToCivilParts(civilWallMs + fixedOffsetSec * 1000);
    const ziResolution = resolveZiHourPillarDates(effectiveParts, ziMode);
    return {
      ...solarCalc,
      effectiveParts,
      useTrueSolarTime: true,
      appliedCorrectionSeconds: fixedOffsetSec,
      ziResolution,
      formatted: {
        ...solarCalc.formatted,
        effective: formatCivilParts(effectiveParts),
        appliedOffsetKo: '-30분 00초 (동경 127.5° 고정)',
      },
    };
  }
  return solarCalc;
}

/**
 * Determines Dun Type, Jieqi, Yuan (상/중/하원), and Ju Number (1..9).
 * Default is 'zhiyun' (정통 치윤법 / 초접치윤법); also supports 'chaibu' (절보법 / 차보법).
 */
export function resolveQimenJu(solarCalc, pillars, method = 'zhiyun') {
  const normMethod = method === 'chaibu' ? 'chaibu' : 'zhiyun';
  const sunLon = ((solarCalc.astronomy.sunApparentLongitude % 360) + 360) % 360;
  const currentJieqi = findJieqiBySunLon(sunLon);

  const dp = solarCalc.ziResolution.dayPillarParts;
  const dayJdn = gregorianToJdn(dp.year, dp.month, dp.day);
  const dayIdx60 = (((dayJdn + 49) % 60) + 60) % 60;
  const futouIdx60 = Math.floor(dayIdx60 / 5) * 5;
  const futouGanZhi = JIAZI_60[futouIdx60];
  const futouBranch = BRANCHES[futouIdx60 % 12];
  const shangYuanIdx60 = Math.floor(dayIdx60 / 15) * 15;
  const shangYuanGanZhi = JIAZI_60[shangYuanIdx60];

  let yuanIdx = 0; // 0=상원(子午卯酉), 1=중원(寅申巳亥), 2=하원(辰戌丑未)
  let yuanLabel = '상원(上元)';
  if (['寅', '申', '巳', '亥'].includes(futouBranch)) {
    yuanIdx = 1;
    yuanLabel = '중원(中元)';
  } else if (['辰', '戌', '丑', '未'].includes(futouBranch)) {
    yuanIdx = 2;
    yuanLabel = '하원(下元)';
  }

  let activeJieqi = currentJieqi;
  let methodDetail = `절보법(拆補法 — 천문 절기[${currentJieqi.nameKo}] 내 일진 부두[${futouGanZhi}] 직결)`;

  if (normMethod === 'zhiyun') {
    const tz = solarCalc.utcOffset ?? 9;
    const y = dp.year;
    const anchors = [
      getSolsticeZhiyunAnchor(y - 1, true, tz),
      getSolsticeZhiyunAnchor(y - 1, false, tz),
      getSolsticeZhiyunAnchor(y, true, tz),
      getSolsticeZhiyunAnchor(y, false, tz),
      getSolsticeZhiyunAnchor(y + 1, true, tz),
    ];

    let activeAnchor = anchors[0];
    for (let i = 0; i < anchors.length - 1; i += 1) {
      if (dayJdn >= anchors[i].startFutouJdn && dayJdn < anchors[i + 1].startFutouJdn) {
        activeAnchor = anchors[i];
        break;
      }
    }

    const offsetDays = dayJdn - activeAnchor.startFutouJdn;
    const slot15 = Math.floor(offsetDays / 15);
    const isIntercalary = slot15 >= 12;
    const jieqiTableIdx = activeAnchor.baseIdx + Math.min(slot15, 11);
    activeJieqi = QIMEN_JIEQI_TABLE[jieqiTableIdx];

    const slotStartJdn = activeAnchor.startFutouJdn + slot15 * 15;
    if (isIntercalary) {
      methodDetail = `치윤법(置閏法 — 윤기[置閏]: ${activeJieqi.nameKo} 삼원 중첩 적용, 상원부두 ${shangYuanGanZhi} · 현부두 ${futouGanZhi})`;
    } else {
      const jieqiJdn = findJieqiLocalJdnNear(activeJieqi.startLon, slotStartJdn, tz);
      const diffDays = jieqiJdn - slotStartJdn;
      let phaseTag = '정수(正授)';
      if (diffDays > 0) phaseTag = `초신(超神 ${diffDays}일)`;
      else if (diffDays < 0) phaseTag = `접기(接氣 ${Math.abs(diffDays)}일)`;
      methodDetail = `치윤법(置閏法 — ${phaseTag}, ${activeJieqi.nameKo} ${yuanLabel}, 상원부두 ${shangYuanGanZhi} · 현부두 ${futouGanZhi})`;
    }
  }

  const juNumber = activeJieqi.juTriplet[yuanIdx];
  const isYangDun = activeJieqi.dunType === 'YANG';

  return {
    method: normMethod,
    isYangDun,
    dunLabel: isYangDun ? `양둔(陽遁) ${juNumber}국` : `음둔(陰遁) ${juNumber}국`,
    juNumber,
    jieqi: activeJieqi,
    astronomyJieqi: currentJieqi,
    yuanIdx,
    yuanLabel,
    futouGanZhi,
    shangYuanGanZhi,
    methodDetail,
  };
}

/**
 * Evaluates Qimen Auspicious & Inauspicious Formations (길격·흉격·격형·입묘·문박/의제) for a Palace
 */
function evaluateQimenFormations(pNum, hStems, eStems, doorObj, starObj, pillars, xunYi, zhishiDoorName) {
  const formations = [];
  const pMeta = PALACE_META[pNum];
  const hMain = hStems[0];
  const eMain = eStems[0];

  // Classic Stem+Stem Patterns (천반 주기 + 지반 주기 중심, 기궁 천반간도 보조 검사)
  for (const hs of hStems) {
    for (const es of eStems) {
      const pair = `${hs}${es}`;
      if (pair === '戊丙') formations.push('청룡회수(靑龍返首 — 대길)');
      if (pair === '丙戊') formations.push('비조투혈(飛鳥跌穴 — 대길)');
      if (pair === '乙己') formations.push('일기입무(日奇入霧)');
      if (pair === '乙辛') formations.push('청룡도주(靑龍逃走 — 흉)');
      if (pair === '辛乙') formations.push('백호창광(白虎猖狂 — 흉)');
      if (pair === '丙庚') formations.push('형입태백(熒入太白/적병거)');
      if (pair === '庚丙') formations.push('태백입영(太白入熒/적병래 — 흉)');
      if (pair === '丁癸') formations.push('주작투강(朱雀投江 — 흉)');
      if (pair === '癸丁') formations.push('등사요교(螣蛇夭矯 — 흉)');
      if (pair === '庚癸') formations.push('대격(大格 — 흉)');
      if (pair === '庚壬') formations.push('소격/상격(小格/上格 — 변동·흉)');
      if (pair === '庚戊') formations.push('천을복궁(天乙伏宮 — 대흉)');
      if (pair === '戊庚') formations.push('천을비궁(天乙飛宮 — 대흉)');
      if (hs === '庚' && es === pillars.day.stem) formations.push('복간격(伏干格 — 흉)');
      if (hs === pillars.day.stem && es === '庚') formations.push('비간격(飛干格 — 흉)');
      if (hs === '庚' && es === pillars.year.stem) formations.push('세격(歲格)');
      if (hs === '庚' && es === pillars.month.stem) formations.push('월격(月格)');
      if (hs === '庚' && es === pillars.hour.stem) formations.push('시격(時格)');
      if (['乙', '丙', '丁'].includes(hs) && es === xunYi) formations.push(`삼기득사(三奇得使:${hs} — 길)`);
    }
  }

  // 구둔(九遁) 주요 길격 점검
  if (hStems.includes('丙') && eStems.includes('丁') && ['개문(開門)', '휴문(休門)', '생문(生門)'].includes(doorObj.name)) {
    formations.push('천둔(天遁 — 대길)');
  }
  if (hStems.includes('乙') && eStems.includes('己') && doorObj.name === '개문(開門)') {
    formations.push('지둔(地遁 — 대길)');
  }
  if (hStems.includes('丁') && doorObj.name === '휴문(休門)') {
    formations.push('인둔/휴문기합(人遁/吉)');
  }
  if (doorObj.name === zhishiDoorName && eStems.includes('丁')) {
    formations.push('옥녀수문(玉女守門 — 길)');
  }

  // 복음(伏吟) / 반음(反吟)
  const oppMap = { 1: 9, 9: 1, 2: 8, 8: 2, 3: 7, 7: 3, 4: 6, 6: 4 };
  if (hMain === eMain) formations.push('성간복음(星干伏吟)');
  if (doorObj.name === pMeta.origDoor) formations.push('문복음(門伏吟)');
  if (doorObj.origPalace === oppMap[pNum]) formations.push('문반음(門反吟)');
  if (starObj.origPalace === oppMap[pNum]) formations.push('성반음(星反吟)');

  // 육의격형(六儀擊刑) 점검
  const jixingRules = {
    戊: 3, // 갑자무 -> 진3궁(자묘형)
    己: 2, // 갑술기 -> 곤2궁(술미형)
    庚: 8, // 갑신경 -> 간8궁(신인형)
    辛: 9, // 갑오신 -> 리9궁(오오자형)
    壬: 4, // 갑진임 -> 손4궁(진진자형)
    癸: 4, // 갑인계 -> 손4궁(사신형)
  };
  for (const hs of hStems) {
    if (jixingRules[hs] === pNum) {
      formations.push(`육의격형(六儀擊刑:${hs}入${pNum}궁)`);
    }
  }

  // 삼기·육의 입묘(入墓) 점검
  const rumuRules = {
    乙: [2, 6], // 미묘(2궁)·술묘(6궁)
    丙: [6], // 술묘(6궁)
    戊: [6], // 술묘(6궁)
    丁: [8], // 축묘(8궁)
    己: [8],
    庚: [8],
    辛: [4], // 진묘(4궁)
    壬: [4],
    癸: [2], // 미묘(2궁)
  };
  for (const hs of hStems) {
    if (rumuRules[hs]?.includes(pNum)) {
      formations.push(`${['乙', '丙', '丁'].includes(hs) ? '삼기입묘' : '천간입묘'}(${hs}入${pNum}궁墓)`);
    }
  }

  // 문박(門迫) / 의제(義制) / 화(和) / 생(生) / 비화 판정
  const dEl = doorObj.element;
  const pEl = pMeta.element;
  let doorPalaceRel = '비화(門宮比和)';
  if (ELEMENT_CONTROLS[dEl] === pEl) doorPalaceRel = '문박(門迫 — 문극궁 흉)';
  else if (ELEMENT_CONTROLS[pEl] === dEl) doorPalaceRel = '의제(義制 — 궁극문)';
  else if (ELEMENT_GENERATES[dEl] === pEl) doorPalaceRel = '화(和 — 문생궁 길)';
  else if (ELEMENT_GENERATES[pEl] === dEl) doorPalaceRel = '생(生 — 궁생문 대길)';

  return {
    formations: formations.length > 0 ? formations : ['평격(일반)'],
    doorPalaceRel,
  };
}

/**
 * Full 9-Palace Rotating 時家奇門 (전반 시가기문) Board Builder
 */
export function computeQimenChart(solarCalc, method = 'zhiyun') {
  const pillars = computeExactFourPillars(solarCalc);
  const juInfo = resolveQimenJu(solarCalc, pillars, method);
  const { isYangDun, juNumber } = juInfo;

  // 1. 지반 육의삼기(무기경신임계정병을): 낙서구궁 숫자 순행(양둔 1→9) / 역행(음둔 9→1)
  const earthPlate = {};
  const stemToEarthPalace = {};
  for (let i = 0; i < 9; i += 1) {
    const p = isYangDun ? mod9Palace(juNumber + i) : mod9Palace(juNumber - i);
    const stem = QI_YI_SEQ[i];
    earthPlate[p] = stem;
    stemToEarthPalace[stem] = p;
  }

  const earthStemsDisplay = {};
  for (let p = 1; p <= 9; p += 1) {
    if (p === 2) earthStemsDisplay[p] = [earthPlate[2], earthPlate[5]];
    else earthStemsDisplay[p] = [earthPlate[p]];
  }

  // 2. 시주 순수(旬首) 및 직부성(直符星) · 직사문(直使門) 도출 (중5궁은 곤2궁 기궁)
  const hourIdx60 = JIAZI_60.indexOf(pillars.hour.ganZhi);
  const xunBase = Math.floor(hourIdx60 / 10) * 10;
  const xunInfo = XUN_LEADERS[xunBase];
  const xunSteps = (pillars.hour.branchIdx - xunInfo.leaderBranchIdx + 12) % 12;

  const origXunPalaceRaw = stemToEarthPalace[xunInfo.yi]; // 1..9
  const origStarPalace = origXunPalaceRaw === 5 ? 2 : origXunPalaceRaw;
  const zhifuStar = PALACE_META[origXunPalaceRaw].origStar; // 천금(天禽) if 5
  const zhishiDoorPalace = origXunPalaceRaw === 5 ? 2 : origXunPalaceRaw;
  const zhishiDoor = PALACE_META[zhishiDoorPalace].origDoor; // 사문(死門) if 5

  // 3. 직부성 및 구성(9 Stars) + 천반간 이동 (RING = [1, 8, 3, 4, 9, 2, 7, 6] 외곽 궤도 회전)
  const effectiveHourStem =
    pillars.hour.stem === '甲' || pillars.hour.ganZhi === xunInfo.ganZhi
      ? xunInfo.yi
      : pillars.hour.stem;
  const targetStemEarthPalaceRaw = stemToEarthPalace[effectiveHourStem];
  const starDestPalace = targetStemEarthPalaceRaw === 5 ? 2 : targetStemEarthPalaceRaw;

  const origStarRingIdx = RING.indexOf(origStarPalace);
  const destStarRingIdx = RING.indexOf(starDestPalace);

  const heavenStars = {};
  const heavenStems = {};

  for (let i = 0; i < 8; i += 1) {
    const srcP = RING[(origStarRingIdx + i) % 8];
    const destP = RING[(destStarRingIdx + i) % 8];

    const starLabel =
      srcP === 2
        ? `${PALACE_META[2].origStar}·천금(天禽기궁)`
        : PALACE_META[srcP].origStar;

    heavenStars[destP] = {
      name: starLabel,
      element: PALACE_META[srcP].origStarEl,
      origPalace: srcP,
    };

    heavenStems[destP] =
      srcP === 2 ? [earthPlate[2], earthPlate[5]] : [earthPlate[srcP]];
  }

  // 4. 직사문 및 팔문(8 Doors) 이동
  // 직사문 낙궁은 구궁 숫자(1~9, 5궁 포함)로 양둔(+steps) / 음둔(-steps) 계산 후 5궁이면 2궁 기궁,
  // 이후 나머지 7문은 RING = [1, 8, 3, 4, 9, 2, 7, 6] 궤도를 따라 시계방향 배치
  const doorDestRaw = isYangDun
    ? mod9Palace(origXunPalaceRaw + xunSteps)
    : mod9Palace(origXunPalaceRaw - xunSteps);
  const doorDestPalace = doorDestRaw === 5 ? 2 : doorDestRaw;

  const origDoorRingIdx = RING.indexOf(zhishiDoorPalace);
  const destDoorRingIdx = RING.indexOf(doorDestPalace);

  const doorPlate = {};
  for (let i = 0; i < 8; i += 1) {
    const srcP = RING[(origDoorRingIdx + i) % 8];
    const destP = RING[(destDoorRingIdx + i) % 8];
    doorPlate[destP] = {
      name: PALACE_META[srcP].origDoor,
      element: PALACE_META[srcP].origDoorEl,
      origPalace: srcP,
    };
  }

  // 5. 팔신(8 Gods) 배치 — 직부성이 이동한 starDestPalace에 '직부'를 두고 양둔 정방향 / 음둔 역방향 RING 회전
  const godPlate = {};
  const startGodRingIdx = RING.indexOf(starDestPalace);
  for (let g = 0; g < 8; g += 1) {
    const rIdx = isYangDun ? (startGodRingIdx + g) % 8 : (startGodRingIdx - g + 8) % 8;
    godPlate[RING[rIdx]] = EIGHT_GODS[g];
  }

  // 6. 암간(暗干) — 시천간 입 직사궁(지반간과 동일 복음 시 중5궁 입중) 후 양순/음역 비포
  const anganStartPalace = earthStemsDisplay[doorDestPalace].includes(effectiveHourStem)
    ? 5
    : doorDestPalace;
  const startYiIdx = QI_YI_SEQ.indexOf(effectiveHourStem);
  const hiddenStems = {};
  for (let step = 0; step < 9; step += 1) {
    const p = isYangDun
      ? mod9Palace(anganStartPalace + step)
      : mod9Palace(anganStartPalace - step);
    hiddenStems[p] = QI_YI_SEQ[(startYiIdx + step) % 9];
  }

  // 7. 공망 & 역마
  const dayKong = getXunKongBranches(pillars.day.stem, pillars.day.branch);
  const hourKong = getXunKongBranches(pillars.hour.stem, pillars.hour.branch);
  const dayYima = getYimaBranch(pillars.day.branch);
  const hourYima = getYimaBranch(pillars.hour.branch);

  const findHeavenStemPalace = (stem) => {
    const lookupStem = stem === '甲' ? xunInfo.yi : stem;
    for (const p of RING_8) {
      if (heavenStems[p].includes(lookupStem)) {
        return `${p}궁 ${PALACE_META[p].gua}(${PALACE_META[p].dir})`;
      }
    }
    return '-';
  };

  const findBranchPalace = (branch) => {
    for (const p of RING_8) {
      if (PALACE_META[p].branches.includes(branch)) {
        return `${p}궁 ${PALACE_META[p].gua}(${PALACE_META[p].dir})`;
      }
    }
    return '-';
  };

  return {
    pillars,
    juInfo,
    xunInfo,
    xunSteps,
    origXunPalaceRaw,
    zhifuStar,
    starDestPalace,
    zhishiDoor,
    doorDestRaw,
    doorDestPalace,
    earthPlate,
    earthStemsDisplay,
    heavenStars,
    heavenStems,
    doorPlate,
    godPlate,
    hiddenStems,
    dayKong,
    hourKong,
    dayYima,
    hourYima,
    yongShenSummary: {
      yearStem: `${pillars.year.stem} → ${findHeavenStemPalace(pillars.year.stem)}`,
      monthStem: `${pillars.month.stem} → ${findHeavenStemPalace(pillars.month.stem)}`,
      dayStem: `${pillars.day.stem}(본인) → ${findHeavenStemPalace(pillars.day.stem)}`,
      hourStem: `${pillars.hour.stem}(사건/상대) → ${findHeavenStemPalace(pillars.hour.stem)}`,
      yearBranch: `${pillars.year.branch} → ${findBranchPalace(pillars.year.branch)}`,
      hourBranch: `${pillars.hour.branch} → ${findBranchPalace(pillars.hour.branch)}`,
    },
  };
}

function buildQimenEngineVariant({ titleKo, isHorary }) {
  return {
    defaultOptions: {
      juMethod: 'zhiyun',
      timeMode: 'global',
    },

    renderControls(container, options, updateOptions) {
      const rawMethod = options.juMethod || options.method || 'zhiyun';
      const juMethod = rawMethod === 'chaibu' ? 'chaibu' : 'zhiyun';
      const timeMode = options.timeMode || 'global';

      const wrapper = document.createElement('div');
      wrapper.className = 'slot-panel';
      wrapper.innerHTML = `
        <div class="slot-header">
          <span class="slot-title">전통 시가기문(時家奇門) 회전식 전반 포국 설정 — ${isHorary ? '점사 시점국' : '출생 평생국'}</span>
          ${
            isHorary
              ? '<button type="button" class="btn-mono" data-action="qimen-now">점사 시각 Now 즉시 갱신</button>'
              : ''
          }
        </div>
        <div class="slot-row slot-controls-row">
          <div class="slot-control-block">
            <span class="field-tag">정국(定局) 방식:</span>
            <div class="segmented-group">
              <button type="button" class="segmented-btn ${juMethod === 'zhiyun' ? 'is-active' : ''}" data-ju-method="zhiyun">
                치윤법 (置閏法 — 정통 초접치윤 기본)
              </button>
              <button type="button" class="segmented-btn ${juMethod === 'chaibu' ? 'is-active' : ''}" data-ju-method="chaibu">
                절보법 (拆補法 — 절입시각 직결)
              </button>
            </div>
          </div>
          <div class="slot-control-block">
            <span class="field-tag">시주(時柱) 시간 보정:</span>
            <div class="segmented-group">
              <button type="button" class="segmented-btn ${timeMode === 'global' ? 'is-active' : ''}" data-time-mode="global">
                전역 설정 연동
              </button>
              <button type="button" class="segmented-btn ${timeMode === 'korea30' ? 'is-active' : ''}" data-time-mode="korea30">
                한국 동경시 (-30분 고정)
              </button>
              <button type="button" class="segmented-btn ${timeMode === 'standard' ? 'is-active' : ''}" data-time-mode="standard">
                표준시 (무보정)
              </button>
            </div>
          </div>
        </div>
      `;

      if (isHorary) {
        wrapper.querySelector('[data-action="qimen-now"]').addEventListener('click', () => {
          refreshHoraryNow();
        });
      }

      wrapper.querySelectorAll('[data-ju-method]').forEach((btn) => {
        btn.addEventListener('click', () => {
          updateOptions({ juMethod: btn.getAttribute('data-ju-method') });
        });
      });

      wrapper.querySelectorAll('[data-time-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          updateOptions({ timeMode: btn.getAttribute('data-time-mode') });
        });
      });

      container.appendChild(wrapper);
    },

    compute(ctx) {
      const baseSolar = isHorary ? ctx.horarySolar : ctx.natalSolar;
      const rawMethod = ctx.options?.juMethod || ctx.options?.method || 'zhiyun';
      const method = rawMethod === 'chaibu' ? 'chaibu' : 'zhiyun';
      const timeMode = ctx.options?.timeMode || 'global';
      const solarCalc = resolveQimenSolarCalc(baseSolar, timeMode);
      const qm = computeQimenChart(solarCalc, method);
      const { pillars, juInfo, xunInfo } = qm;

      let timeCorrectionDesc = ctx.useTrueSolarTime
        ? `진태양시 ${solarCalc.formatted.rawTotalOffsetKo} 반영`
        : '미적용(표준시)';
      if (timeMode === 'korea30') {
        timeCorrectionDesc = '한국 동경시 -30분 00초 고정 반영(균시차 제외)';
      } else if (timeMode === 'standard') {
        timeCorrectionDesc = '무보정 표준시(00분 기준)';
      }

      const lines = [
        `${titleKo} (奇門遁甲 — 전통 절기 시가기문 회전식 전반)`,
        `- 기준 구분 및 성별: ${isHorary ? '점사 시각 기준 시점국(時點局)' : '출생 시각 기준 평생국(終身命盤)'} | ${ctx.genderLabel}`,
        `- 적용 시각: ${solarCalc.formatted.effective} (표준시 ${solarCalc.formatted.civil}, 시간 보정: ${timeCorrectionDesc}, 관측지: ${ctx.geo.label})`,
        `- 절기 및 삼원 정국: ${juInfo.jieqi.nameKo}(${juInfo.jieqi.nameHanja}) ${juInfo.yuanLabel} [태양황경 ${solarCalc.astronomy.sunApparentLongitude.toFixed(4)}° | ${juInfo.methodDetail}]`,
        `- 사주 4기둥 (四柱): 연주 ${pillars.year.ganZhi} / 월주 ${pillars.month.ganZhi} / 일주 ${pillars.day.ganZhi} / 시주 ${pillars.hour.ganZhi}`,
        `- 순수(旬首) · 공망 · 역마: 시주 순수 [${xunInfo.name}${xunInfo.yi}] | 일공망(${qm.dayKong.join(', ')}) · 시공망(${qm.hourKong.join(', ')}) | 일역마(${qm.dayYima}) · 시역마(${qm.hourYima})`,
        `- 국수 · 직부 · 직사: [${juInfo.dunLabel}] | 직부(直符): ${qm.zhifuStar} → 낙궁 [${qm.starDestPalace}궁 ${PALACE_META[qm.starDestPalace].gua}] | 직사(直使): ${qm.zhishiDoor} → 낙궁 [${qm.doorDestPalace}궁 ${PALACE_META[qm.doorDestPalace].gua}]`,
        `- 주요 용신(用神) 천반 낙궁 요약: 연간(${qm.yongShenSummary.yearStem}) | 월간(${qm.yongShenSummary.monthStem}) | 일간(${qm.yongShenSummary.dayStem}) | 시간(${qm.yongShenSummary.hourStem}) | 연지(${qm.yongShenSummary.yearBranch}) | 시지(${qm.yongShenSummary.hourBranch})`,
        ``,
        `[1궁 감수(정북) ~ 9궁 리화(정남) 전수 상세 포국 데이터]`,
      ];

      for (let p = 1; p <= 9; p += 1) {
        const meta = PALACE_META[p];

        if (p === 5) {
          lines.push(
            `- [5궁 중토(中宮 · 중앙)]: 지반간 [${qm.earthPlate[5]}] / 암간 [${qm.hiddenStems[5]}] / 본원성 [천금(天禽·土)] → 전반기문 규범에 따라 [2궁 곤토(서남)]에 기궁(寄宮)하여 천반 [${qm.starDestPalace}궁 등 회전] 동반 이동`
          );
          continue;
        }

        const hStems = qm.heavenStems[p];
        const eStems = qm.earthStemsDisplay[p];
        const star = qm.heavenStars[p];
        const door = qm.doorPlate[p];
        const god = qm.godPlate[p];
        const angan = qm.hiddenStems[p];

        const hStemText =
          hStems.length > 1 ? `${hStems[0]}(기궁:${hStems[1]})` : hStems[0];
        const eStemText =
          eStems.length > 1 ? `${eStems[0]}(중5기궁:${eStems[1]})` : eStems[0];

        const starStrength = getSeasonalStrength(pillars.month.branch, star.element);
        const doorVsMonth = getSeasonalStrength(pillars.month.branch, door.element);

        const evalRes = evaluateQimenFormations(
          p,
          hStems,
          eStems,
          door,
          star,
          pillars,
          xunInfo.yi,
          qm.zhishiDoor
        );

        // Special states in palace (공망, 역마, 12운성)
        const specialTags = [];
        const dKongHit = meta.branches.filter((b) => qm.dayKong.includes(b));
        const hKongHit = meta.branches.filter((b) => qm.hourKong.includes(b));
        if (dKongHit.length > 0) {
          const dVoid = evaluateQimenPalaceVoid({
            pNum: p,
            palaceMeta: PALACE_META,
            kongBranchesHit: dKongHit,
            kongTypeLabel: '일공망',
            pillars,
            dayYima: qm.dayYima,
            hourYima: qm.hourYima,
            starDestPalace: qm.starDestPalace,
            zhifuStar: qm.zhifuStar,
            doorDestPalace: qm.doorDestPalace,
            zhishiDoor: qm.zhishiDoor,
            starObj: star,
            doorObj: door,
            hStems,
          });
          if (dVoid) specialTags.push(dVoid.tag);
        }
        if (hKongHit.length > 0) {
          const hVoid = evaluateQimenPalaceVoid({
            pNum: p,
            palaceMeta: PALACE_META,
            kongBranchesHit: hKongHit,
            kongTypeLabel: '시공망',
            pillars,
            dayYima: qm.dayYima,
            hourYima: qm.hourYima,
            starDestPalace: qm.starDestPalace,
            zhifuStar: qm.zhifuStar,
            doorDestPalace: qm.doorDestPalace,
            zhishiDoor: qm.zhishiDoor,
            starObj: star,
            doorObj: door,
            hStems,
          });
          if (hVoid) specialTags.push(hVoid.tag);
        }
        if (meta.branches.includes(qm.dayYima)) specialTags.push(`일역마(${qm.dayYima})`);
        if (meta.branches.includes(qm.hourYima)) specialTags.push(`시역마(${qm.hourYima})`);

        const stagesText = meta.branches
          .map((br) => `${hStems[0]}→${br}:${getTwelveStage(hStems[0], br).split('(')[0]}`)
          .join(', ');
        specialTags.push(`천반간12운성[${stagesText}]`);

        lines.push(
          `- [${p}궁 ${meta.gua}${meta.element}(${meta.dir} · 지지:${meta.branches.join('·')})]: 천반간 [${hStemText}] / 지반간 [${eStemText}] / 암간 [${angan}] | 구성: ${star.name}(${star.element} · 월령:${starStrength}) | 팔문: ${door.name}(${door.element} · 월령:${doorVsMonth} · 궁관계:${evalRes.doorPalaceRel}) | 팔신: ${god} | 길흉격: ${evalRes.formations.join(', ')} | 특수상태: ${specialTags.join(', ')}`
        );
      }

      return lines.join('\n');
    },
  };
}

export const qimenNatalEngine = buildQimenEngineVariant({
  no: '03',
  titleKo: '기문둔갑 평생국',
  isHorary: false,
});

export const qimenHoraryEngine = buildQimenEngineVariant({
  no: '04',
  titleKo: '기문둔갑 시점국',
  isHorary: true,
});

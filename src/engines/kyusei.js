import { MakeTime, SearchSunLongitude } from 'astronomy-engine';
import { epochMsToCivilParts } from '../core/solarTime.js';
import {
  BRANCHES,
  BRANCH_INFO,
  ELEMENT_GENERATES,
  computeExactFourPillars,
  gregorianToJdn,
} from './hexagramsData.js';

export const NINE_STARS = {
  1: { num: 1, ko: '일백수성', hanja: '一白水星', short: '1백수', element: '水', elementKo: '수(水)', homePalace: 1 },
  2: { num: 2, ko: '이흑토성', hanja: '二黑土星', short: '2흑토', element: '土', elementKo: '토(土)', homePalace: 2 },
  3: { num: 3, ko: '삼벽목성', hanja: '三碧木星', short: '3벽목', element: '木', elementKo: '목(木)', homePalace: 3 },
  4: { num: 4, ko: '사록목성', hanja: '四綠木星', short: '4록목', element: '木', elementKo: '목(木)', homePalace: 4 },
  5: { num: 5, ko: '오황토성', hanja: '五黃土星', short: '5황토', element: '土', elementKo: '토(土)', homePalace: 5 },
  6: { num: 6, ko: '육백금성', hanja: '六白金星', short: '6백금', element: '金', elementKo: '금(金)', homePalace: 6 },
  7: { num: 7, ko: '칠적금성', hanja: '七赤金星', short: '7적금', element: '金', elementKo: '금(金)', homePalace: 7 },
  8: { num: 8, ko: '팔백토성', hanja: '八白土星', short: '8백토', element: '土', elementKo: '토(土)', homePalace: 8 },
  9: { num: 9, ko: '구자화성', hanja: '九紫火星', short: '9자화', element: '火', elementKo: '화(火)', homePalace: 9 },
};

export const LOSHU_PALACES = {
  1: { num: 1, trigram: '감(坎)', dir: '정북(N)', opposite: 9 },
  2: { num: 2, trigram: '곤(坤)', dir: '서남(SW)', opposite: 8 },
  3: { num: 3, trigram: '진(震)', dir: '정동(E)', opposite: 7 },
  4: { num: 4, trigram: '손(巽)', dir: '동남(SE)', opposite: 6 },
  5: { num: 5, trigram: '중(中)', dir: '중궁(Center)', opposite: 5 },
  6: { num: 6, trigram: '건(乾)', dir: '서북(NW)', opposite: 4 },
  7: { num: 7, trigram: '태(兌)', dir: '정서(W)', opposite: 3 },
  8: { num: 8, trigram: '간(艮)', dir: '동북(NE)', opposite: 2 },
  9: { num: 9, trigram: '리(離)', dir: '정남(S)', opposite: 1 },
};

const OUTER_PALACE_ORDER = [1, 8, 3, 4, 9, 2, 7, 6]; // 정북 -> 동북 -> 정동 -> 동남 -> 정남 -> 서남 -> 정서 -> 서북 (시계방향)

const BRANCH_TO_PALACE = {
  子: { palace: 1, detail: '정북 감궁(子방)' },
  丑: { palace: 8, detail: '동북 간궁(丑방)' },
  寅: { palace: 8, detail: '동북 간궁(寅방)' },
  卯: { palace: 3, detail: '정동 진궁(卯방)' },
  辰: { palace: 4, detail: '동남 손궁(辰방)' },
  巳: { palace: 4, detail: '동남 손궁(巳방)' },
  午: { palace: 9, detail: '정남 리궁(午방)' },
  未: { palace: 2, detail: '서남 곤궁(未방)' },
  申: { palace: 2, detail: '서남 곤궁(申방)' },
  酉: { palace: 7, detail: '정서 태궁(酉방)' },
  戌: { palace: 6, detail: '서북 건궁(戌방)' },
  亥: { palace: 6, detail: '서북 건궁(亥방)' },
};

function mod9Star(n) {
  return (((n - 1) % 9) + 9) % 9 + 1;
}

const kyuseiSolsticeCache = new Map();

function getSolsticeNearestJiaziAnchor(year, isSummer, utcOffset = 9) {
  const tz = Number.isFinite(Number(utcOffset)) ? Number(utcOffset) : 9;
  const key = `${year}:${isSummer ? 1 : 0}:${Math.round(tz * 60)}`;
  if (kyuseiSolsticeCache.has(key)) return kyuseiSolsticeCache.get(key);

  const targetLon = isSummer ? 90 : 270;
  const approxMonth0 = isSummer ? 5 : 11;
  const evt = SearchSunLongitude(targetLon, MakeTime(new Date(Date.UTC(year, approxMonth0, 1))), 40);
  const localParts = epochMsToCivilParts(evt.date.getTime() + Math.round(tz * 3600 * 1000));
  const solJdn = gregorianToJdn(localParts.year, localParts.month, localParts.day);

  // Nearest 甲子日 ((JDN + 49) % 60 === 0): |jiaziJdn - solJdn| <= 30
  const rem = (((solJdn + 49) % 60) + 60) % 60;
  const jiaziJdn = rem <= 29 ? solJdn - rem : solJdn + (60 - rem);

  const anchor = {
    year,
    isYang: !isSummer,
    solJdn,
    jiaziJdn,
    label: isSummer ? '하지(夏至) 최근접 갑자일 음둔' : '동지(冬至) 최근접 갑자일 양둔',
  };
  kyuseiSolsticeCache.set(key, anchor);
  return anchor;
}

/**
 * Computes Orthodox Nine Star Ki Day Star (일가구성) & Hour Star (시가구성)
 * using timezone-accurate Solstice nearest-Jiazi transition (without lunar-javascript UTC+8 skew
 * or the Day/Hour Yang-Yin Dun desynchronization near solstices).
 */
function computeOrthodoxDayAndHourStars(solarCalc) {
  const tz = solarCalc.nominalUtcOffset ?? solarCalc.utcOffset ?? 9;
  const dp = solarCalc.ziResolution.dayPillarParts;
  const hp = solarCalc.ziResolution.hourStemParts;
  const dayJdn = gregorianToJdn(dp.year, dp.month, dp.day);

  const y = dp.year;
  const anchors = [
    getSolsticeNearestJiaziAnchor(y - 1, true, tz),
    getSolsticeNearestJiaziAnchor(y - 1, false, tz),
    getSolsticeNearestJiaziAnchor(y, true, tz),
    getSolsticeNearestJiaziAnchor(y, false, tz),
    getSolsticeNearestJiaziAnchor(y + 1, true, tz),
  ];

  let active = anchors[0];
  for (let i = 0; i < anchors.length - 1; i += 1) {
    if (dayJdn >= anchors[i].jiaziJdn && dayJdn < anchors[i + 1].jiaziJdn) {
      active = anchors[i];
      break;
    }
  }

  const elapsedDays = dayJdn - active.jiaziJdn;
  const isYangDun = active.isYang;
  // 양둔: 갑자일 1백수성 기점 순행(1→9) / 음둔: 갑자일 9자화성 기점 역행(9→1)
  const dayStar = isYangDun
    ? mod9Star(1 + elapsedDays)
    : mod9Star(9 - elapsedDays);

  // 시가구성: 일반과 동일한 양둔/음둔 구간 기준
  // 자오묘유일: 양둔 1백·음둔 9자 / 진술축미일: 양둔 4록·음둔 6백 / 인신사해일: 양둔 7적·음둔 3벽
  const hourBaseJdn = gregorianToJdn(hp.year, hp.month, hp.day);
  const hourDayBranchIdx = (((hourBaseJdn + 49) % 12) + 12) % 12;
  const hourDayBranch = BRANCHES[hourDayBranchIdx];
  const branchIndex = solarCalc.ziResolution.branchIndex; // 0(子) .. 11(亥)

  let ziHourStartStar;
  if (['子', '午', '卯', '酉'].includes(hourDayBranch)) {
    ziHourStartStar = isYangDun ? 1 : 9;
  } else if (['辰', '戌', '丑', '未'].includes(hourDayBranch)) {
    ziHourStartStar = isYangDun ? 4 : 6;
  } else {
    ziHourStartStar = isYangDun ? 7 : 3;
  }

  const hourStar = isYangDun
    ? mod9Star(ziHourStartStar + branchIndex)
    : mod9Star(ziHourStartStar - branchIndex);

  return {
    dayStar,
    hourStar,
    isYangDun,
    dunLabel: active.label,
  };
}

/**
 * Computes Year, Month, Day, Hour Nine Stars strictly by Astronomical Solar Terms (절기 기준)
 */
export function computeSolarNineStars(solarCalc) {
  const pillars = computeExactFourPillars(solarCalc);
  const solarYear = pillars.solarYear;
  const monthOrder = pillars.solarMonthOrder; // 1=寅월 .. 12=丑월

  // 1. Year Star (입춘 절입 기준)
  const yearStar = mod9Star(11 - (solarYear % 9));

  // 2. Month Star (월절 절입 기준 — 연지 3그룹 연속 순환 공식)
  let yinMonthStartStar = 8; // 자·오·묘·유년 (1·4·7 본명성) -> 정월(寅)=8백
  if (['辰', '戌', '丑', '未'].includes(pillars.year.branch)) {
    yinMonthStartStar = 5; // 진·술·축·미년 (3·6·9 본명성) -> 정월(寅)=5황
  } else if (['寅', '申', '巳', '亥'].includes(pillars.year.branch)) {
    yinMonthStartStar = 2; // 인·신·사·해년 (2·5·8 본명성) -> 정월(寅)=2흑
  }
  const monthStar = mod9Star(yinMonthStartStar - (monthOrder - 1));

  // 3. Day Star & Hour Star (KST/현지 표준시 기준 동지 양둔 1백 / 하지 음둔 9자 최근접 갑자일 기점)
  const { dayStar, hourStar, isYangDun, dunLabel } = computeOrthodoxDayAndHourStars(solarCalc);

  return {
    pillars,
    yearStar,
    monthStar,
    dayStar,
    hourStar,
    isYangDun,
    dunLabel,
  };
}

/**
 * Builds a 9-Palace Flying Star Board for a given Center Star (1..9)
 */
export function buildNineStarBoard(centerStar) {
  const palaceToStar = {};
  const starToPalace = {};
  for (let p = 1; p <= 9; p += 1) {
    const st = mod9Star(centerStar + (p - 5));
    palaceToStar[p] = st;
    starToPalace[st] = p;
  }
  return { centerStar, palaceToStar, starToPalace };
}

/**
 * Computes Keisha-kyu (경사궁), Dokai-kyu (동회궁), and Saidai-Kippo (최대길방)
 */
function analyzePersonalKyuseiPotentials(yearStar, monthStar, gender) {
  let keishaPalaceNum;
  let dokaiPalaceNum;
  let specialNote = '';

  if (yearStar === monthStar) {
    // 본명성 === 월명성 (중궁 동좌) 전통 남건여곤 법칙
    keishaPalaceNum = gender === 'M' ? 6 : 2;
    dokaiPalaceNum = gender === 'M' ? 6 : 2;
    specialNote = ` (본명성=월명성 중궁 중첩 → 전통 남건여곤 법칙 적용)`;
  } else {
    // 경사궁: 월반(monthStar 중궁) 위에서 본명성(yearStar)이 위치한 원단반 궁
    keishaPalaceNum = mod9Star(5 + yearStar - monthStar);
    // 동회궁: 연반(yearStar 중궁) 위에서 월명성(monthStar)이 위치한 원단반 궁
    dokaiPalaceNum = mod9Star(5 + monthStar - yearStar);
  }

  // 최대길방 (Saidai-Kippo): 본명성과 월명성 모두에게 상생/비화 길작용하는 구성 (5황·본명성·월명성 제외)
  const auspiciousFor = (starNum) => {
    const el = NINE_STARS[starNum].element;
    const set = new Set();
    for (let s = 1; s <= 9; s += 1) {
      if (s === 5 || s === starNum) continue;
      const candEl = NINE_STARS[s].element;
      if (
        candEl === el || // 비화 (본인 제외)
        ELEMENT_GENERATES[candEl] === el || // 생기(인성)
        ELEMENT_GENERATES[el] === candEl // 퇴기(식상)
      ) {
        set.add(s);
      }
    }
    return set;
  };

  const setY = auspiciousFor(yearStar);
  const setM = auspiciousFor(monthStar);
  const maxLuckyStars = [];
  for (let s = 1; s <= 9; s += 1) {
    if (s !== yearStar && s !== monthStar && s !== 5 && setY.has(s) && setM.has(s)) {
      maxLuckyStars.push(NINE_STARS[s]);
    }
  }

  const maxLuckyElements = [...new Set(maxLuckyStars.map((st) => st.elementKo))];

  return {
    keishaPalace: LOSHU_PALACES[keishaPalaceNum],
    keishaStar: NINE_STARS[keishaPalaceNum],
    dokaiPalace: LOSHU_PALACES[dokaiPalaceNum],
    dokaiStar: NINE_STARS[dokaiPalaceNum],
    specialNote,
    maxLuckyStars,
    maxLuckyElements,
  };
}

/**
 * Evaluates the 5 Malefic Directions (오황살, 암검살, 본명살, 본명적살, 파살) on a given Board
 */
function analyzeFiveMaleficsOnBoard(board, natalYearStar, natalMonthStar, pillarBranch, poName) {
  const formatDir = (pNum) => {
    if (!pNum || pNum === 5) return '없음 (중궁 입중으로 8방위 불발)';
    const pal = LOSHU_PALACES[pNum];
    const st = NINE_STARS[board.palaceToStar[pNum]];
    return `${pal.dir} ${pal.trigram}궁 [배치성: ${st.ko}]`;
  };

  const goouPalace = board.starToPalace[5];
  const ankenPalace = goouPalace === 5 ? 5 : LOSHU_PALACES[goouPalace].opposite;

  const honmeiPalace = board.starToPalace[natalYearStar];
  const tekisatsuPalace = honmeiPalace === 5 ? 5 : LOSHU_PALACES[honmeiPalace].opposite;

  const getsumeiPalace = board.starToPalace[natalMonthStar];
  const getsumeiTekiPalace = getsumeiPalace === 5 ? 5 : LOSHU_PALACES[getsumeiPalace].opposite;

  const clashBranch = BRANCH_INFO[pillarBranch].clash;
  const poInfo = BRANCH_TO_PALACE[clashBranch];
  const poStar = NINE_STARS[board.palaceToStar[poInfo.palace]];

  return {
    goou: formatDir(goouPalace),
    anken: formatDir(ankenPalace),
    honmei: formatDir(honmeiPalace),
    tekisatsu: formatDir(tekisatsuPalace),
    getsumei: formatDir(getsumeiPalace),
    getsumeiTeki: formatDir(getsumeiTekiPalace),
    ha: `${poInfo.detail} [충지지: ${pillarBranch}沖${clashBranch}, 배치성: ${poStar.ko}] (${poName})`,
  };
}

function formatBoardLine(label, ganZhi, board, maxLuckyNums) {
  const center = NINE_STARS[board.centerStar];
  const outerStr = OUTER_PALACE_ORDER.map((pNum) => {
    const pal = LOSHU_PALACES[pNum];
    const stNum = board.palaceToStar[pNum];
    const st = NINE_STARS[stNum];
    const luckyMark = maxLuckyNums.includes(stNum) ? '★최대길방' : '';
    return `${pal.dir.split('(')[0]}[${pal.trigram[0]}]=${st.short}${luckyMark ? `(${luckyMark})` : ''}`;
  }).join(' | ');

  return `- ${label} (${ganZhi}): 중궁 입중성 [${center.ko}(${center.hanja})] || 8방위: ${outerStr}`;
}

export const kyuseiEngine = {
  defaultOptions: {},

  compute(ctx) {
    const natal = computeSolarNineStars(ctx.natalSolar);
    const target = computeSolarNineStars(ctx.horarySolar);

    const pot = analyzePersonalKyuseiPotentials(natal.yearStar, natal.monthStar, ctx.gender);
    const maxLuckyNums = pot.maxLuckyStars.map((s) => s.num);

    const yearBoard = buildNineStarBoard(target.yearStar);
    const monthBoard = buildNineStarBoard(target.monthStar);
    const dayBoard = buildNineStarBoard(target.dayStar);
    const hourBoard = buildNineStarBoard(target.hourStar);

    const yearMal = analyzeFiveMaleficsOnBoard(
      yearBoard,
      natal.yearStar,
      natal.monthStar,
      target.pillars.year.branch,
      '세파/歲破'
    );
    const monthMal = analyzeFiveMaleficsOnBoard(
      monthBoard,
      natal.yearStar,
      natal.monthStar,
      target.pillars.month.branch,
      '월파/月破'
    );
    const dayMal = analyzeFiveMaleficsOnBoard(
      dayBoard,
      natal.yearStar,
      natal.monthStar,
      target.pillars.day.branch,
      '일파/日破'
    );

    const ySt = NINE_STARS[natal.yearStar];
    const mSt = NINE_STARS[natal.monthStar];
    const dSt = NINE_STARS[natal.dayStar];
    const hSt = NINE_STARS[natal.hourStar];

    const lines = [
      `구성기학 (九星氣學 / Nine Star Ki — 절기 정밀 방위·명운반)`,
      `- 성별: ${ctx.genderLabel}`,
      `- 출생 절기 시각 및 사주: ${ctx.natalSolar.formatted.effective} (${natal.pillars.year.ganZhi}년 ${natal.pillars.month.ganZhi}월 ${natal.pillars.day.ganZhi}일 ${natal.pillars.hour.ganZhi}시)`,
      `- 점사/타겟 절기 시각 및 사주: ${ctx.horarySolar.formatted.effective} (${target.pillars.year.ganZhi}년 ${target.pillars.month.ganZhi}월 ${target.pillars.day.ganZhi}일 ${target.pillars.hour.ganZhi}시)`,
      ``,
      `[출생 절기 기준 4대 명성 (본명성 · 월명성 · 일명성 · 시명성)]`,
      `- 본명성 (本命星, 연 — 입춘 기준): ${ySt.ko} (${ySt.hanja} · 오행 ${ySt.elementKo})`,
      `- 월명성 (月命星, 월 — 월절 기준): ${mSt.ko} (${mSt.hanja} · 오행 ${mSt.elementKo})`,
      `- 일명성 (日命星, 일 — ${natal.dunLabel}): ${dSt.ko} (${dSt.hanja} · 오행 ${dSt.elementKo})`,
      `- 시명성 (時命星, 시 — ${natal.isYangDun ? '양둔 순행' : '음둔 역행'} · 진태양시/자시 기준): ${hSt.ko} (${hSt.hanja} · 오행 ${hSt.elementKo})`,
      ``,
      `[경사궁(傾斜宮) · 동회궁(同會宮) · 최대길방(最大吉方)]`,
      `- 경사궁 (내면적 잠재성·무의식 기질): ${pot.keishaPalace.trigram}궁경사 (${pot.keishaPalace.dir} — ${pot.keishaStar.ko} 기질)${pot.specialNote}`,
      `- 동회궁 (사회적 환경·인연 확장 무대): ${pot.dokaiPalace.trigram}궁동회 (${pot.dokaiPalace.dir} — ${pot.dokaiStar.ko} 기운)${pot.specialNote}`,
      `- 최대길방 (最大吉方 — 본명·월명 공통 상생성): 오행 [${pot.maxLuckyElements.join(', ') || '없음'}] / 구성 [${pot.maxLuckyStars.map((s) => `${s.ko}(${s.hanja})`).join(', ') || '없음'}]`,
      ``,
      `[점사 시각 기준 연반 · 월반 · 일반 · 시반 중궁 입중성 및 8방위 구성 배치]`,
      formatBoardLine('연반(年盤)', `${target.pillars.year.ganZhi}년`, yearBoard, maxLuckyNums),
      formatBoardLine('월반(月盤)', `${target.pillars.month.ganZhi}월`, monthBoard, maxLuckyNums),
      formatBoardLine('일반(日盤)', `${target.pillars.day.ganZhi}일`, dayBoard, maxLuckyNums),
      formatBoardLine('시반(時盤)', `${target.pillars.hour.ganZhi}시`, hourBoard, maxLuckyNums),
      ``,
      `[점사 시점 기준 5대 흉방위 전수 판정 (오황살 · 암검살 · 본명살 · 본명적살 · 파살)]`,
      `- [연반(年盤) 5대 흉방]:`,
      `  · 오황살(五黃殺): ${yearMal.goou}`,
      `  · 암검살(暗劍殺): ${yearMal.anken}`,
      `  · 본명살(本命殺): ${yearMal.honmei} (참고 월명살: ${yearMal.getsumei})`,
      `  · 본명적살(本命的殺): ${yearMal.tekisatsu} (참고 월명적살: ${yearMal.getsumeiTeki})`,
      `  · 세파(歲破): ${yearMal.ha}`,
      `- [월반(月盤) 5대 흉방]:`,
      `  · 오황살(五黃殺): ${monthMal.goou}`,
      `  · 암검살(暗劍殺): ${monthMal.anken}`,
      `  · 본명살(本命殺): ${monthMal.honmei} (참고 월명살: ${monthMal.getsumei})`,
      `  · 본명적살(本命的殺): ${monthMal.tekisatsu} (참고 월명적살: ${monthMal.getsumeiTeki})`,
      `  · 월파(月破): ${monthMal.ha}`,
      `- [일반(日盤) 5대 흉방]:`,
      `  · 오황살(五黃殺): ${dayMal.goou}`,
      `  · 암검살(暗劍殺): ${dayMal.anken}`,
      `  · 본명살(本命殺): ${dayMal.honmei} (참고 월명살: ${dayMal.getsumei})`,
      `  · 본명적살(本命的殺): ${dayMal.tekisatsu} (참고 월명적살: ${dayMal.getsumeiTeki})`,
      `  · 일파(日破): ${dayMal.ha}`,
    ];

    return lines.join('\n');
  },
};

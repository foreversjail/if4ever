import { refreshHoraryNow } from '../core/state.js';
import {
  BRANCHES,
  ELEMENT_CONTROLS,
  ELEMENT_GENERATES,
  STEMS,
  computeExactFourPillars,
  gregorianToJdn,
} from './hexagramsData.js';

/**
 * Taiyi Nine Palaces (태을구궁 — 건1·리2·간3·진4·중5·태6·곤7·감8·손9)
 * Note: Opposite palaces in Taiyi always sum to 10 (1↔9, 2↔8, 3↔7, 4↔6)!
 */
const TAIYI_PALACES = {
  1: { num: 1, gua: '건(乾)', dir: '서북(西北)', luoshu: 6, element: '金', spirits: ['戌', '乾', '亥'] },
  2: { num: 2, gua: '리(離)', dir: '정남(南)', luoshu: 9, element: '火', spirits: ['午'] },
  3: { num: 3, gua: '간(艮)', dir: '동북(東北)', luoshu: 8, element: '土', spirits: ['丑', '艮', '寅'] },
  4: { num: 4, gua: '진(震)', dir: '정동(東)', luoshu: 3, element: '木', spirits: ['卯'] },
  5: { num: 5, gua: '중(中)', dir: '중궁(中央)', luoshu: 5, element: '土', spirits: [] },
  6: { num: 6, gua: '태(兌)', dir: '정서(西)', luoshu: 7, element: '金', spirits: ['酉'] },
  7: { num: 7, gua: '곤(坤)', dir: '서남(西南)', luoshu: 2, element: '土', spirits: ['未', '坤', '申'] },
  8: { num: 8, gua: '감(坎)', dir: '정북(北)', luoshu: 1, element: '水', spirits: ['子'] },
  9: { num: 9, gua: '손(巽)', dir: '동남(東南)', luoshu: 4, element: '木', spirits: ['辰', '巽', '巳'] },
};

/**
 * Taiyi 16 Spirits Clockwise Ring (태을 십육신 — 자~해)
 */
const SPIRITS_16 = [
  { idx: 0, key: '子', title: '지주(地主)', palace: 8, isCorner: false, element: '水' },
  { idx: 1, key: '丑', title: '양덕(陽德)', palace: 3, isCorner: false, element: '土' },
  { idx: 2, key: '艮', title: '화덕(和德)', palace: 3, isCorner: true, element: '土' },
  { idx: 3, key: '寅', title: '여신(呂申)', palace: 3, isCorner: false, element: '木' },
  { idx: 4, key: '卯', title: '고총(高叢)', palace: 4, isCorner: false, element: '木' },
  { idx: 5, key: '辰', title: '태양(太陽)', palace: 9, isCorner: false, element: '土' },
  { idx: 6, key: '巽', title: '태호(太昊)', palace: 9, isCorner: true, element: '木' },
  { idx: 7, key: '巳', title: '대신(大神)', palace: 9, isCorner: false, element: '火' },
  { idx: 8, key: '午', title: '대위(大威)', palace: 2, isCorner: false, element: '火' },
  { idx: 9, key: '未', title: '천도(天道)', palace: 7, isCorner: false, element: '土' },
  { idx: 10, key: '坤', title: '대무(大武)', palace: 7, isCorner: true, element: '土' },
  { idx: 11, key: '申', title: '무덕(武德)', palace: 7, isCorner: false, element: '金' },
  { idx: 12, key: '酉', title: '태주(太簇)', palace: 6, isCorner: false, element: '金' },
  { idx: 13, key: '戌', title: '음주(陰主)', palace: 1, isCorner: false, element: '土' },
  { idx: 14, key: '乾', title: '음덕(陰德)', palace: 1, isCorner: true, element: '金' },
  { idx: 15, key: '亥', title: '대의(大義)', palace: 1, isCorner: false, element: '水' },
];

const SPIRIT_BY_KEY = Object.fromEntries(SPIRITS_16.map((s) => [s.key, s]));

const YANG_PALACE_SEQ = [1, 2, 3, 4, 6, 7, 8, 9];
const YIN_PALACE_SEQ = [9, 8, 7, 6, 4, 3, 2, 1];

// 18-step Wenchang cycle (18 * 4 = 72 Ju) per 《太乙統宗寶鑑》
const WENCHANG_YANG_18 = [
  '申', '酉', '戌', '乾', '乾', '亥', '子', '丑', '艮',
  '寅', '卯', '辰', '巽', '巳', '午', '未', '坤', '坤',
];
const WENCHANG_YIN_18 = [
  '寅', '卯', '辰', '巽', '巳', '午', '未', '坤', '坤',
  '申', '酉', '戌', '乾', '乾', '亥', '子', '丑', '艮',
];

const HEShen_MAP = {
  子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯',
  辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午',
};

const JISHEN_YANG_BY_BRANCH = {
  子: '寅', 丑: '丑', 寅: '子', 卯: '亥', 辰: '戌', 巳: '酉',
  午: '申', 未: '未', 申: '午', 酉: '巳', 戌: '辰', 亥: '卯',
};
const JISHEN_YIN_BY_BRANCH = {
  子: '申', 丑: '未', 寅: '午', 卯: '巳', 辰: '辰', 巳: '卯',
  午: '寅', 未: '丑', 申: '子', 酉: '亥', 戌: '戌', 亥: '酉',
};

const FIVE_YUAN_NAMES = ['갑자원(甲子元)', '병자원(丙子元)', '무자원(戊子元)', '경자원(庚子元)', '임자원(壬子元)'];

// Classical《太乙統宗寶鑑》Shangyuan Jiazi Epoch Constant (1984 甲子年 = 10,155,901)
const TAIYI_EPOCH_YEAR_OFFSET = 10153917;

function formatPalaceTag(pNum) {
  const p = TAIYI_PALACES[pNum];
  if (!p) return `${pNum}궁`;
  return `태을${p.num}궁 ${p.gua}[${p.dir} · 낙서${p.luoshu}궁 · ${p.element}]`;
}

/**
 * Computes Taiyi Sum (주산 / 객산 / 정산) from a starting 16-spirit to Taiyi's Palace
 */
function computeTaiyiCalculationSum(startSpiritKey, taiyiPalaceNum) {
  const startSp = SPIRIT_BY_KEY[startSpiritKey];
  if (startSp.palace === taiyiPalaceNum) {
    // 동궁 엄(掩)/합류 시 본궁수 취용
    const sumSame = taiyiPalaceNum;
    return finalizeGeneralPositions(sumSame, [taiyiPalaceNum]);
  }

  const visitedPalaces = [];
  // 정방/간방(건·곤·간·손)에 임하면 본궁수 포함, 종방(12지)에 임하면 다음 궁부터 합산
  if (startSp.isCorner) {
    visitedPalaces.push(startSp.palace);
  }

  let curIdx = (startSp.idx + 1) % 16;
  let guard = 0;
  while (guard < 16) {
    const sp = SPIRITS_16[curIdx];
    if (sp.palace === taiyiPalaceNum) {
      break;
    }
    if (visitedPalaces[visitedPalaces.length - 1] !== sp.palace && sp.palace !== startSp.palace) {
      visitedPalaces.push(sp.palace);
    } else if (
      visitedPalaces.length === 0 &&
      sp.palace !== startSp.palace
    ) {
      visitedPalaces.push(sp.palace);
    }
    curIdx = (curIdx + 1) % 16;
    guard += 1;
  }

  let sum = visitedPalaces.reduce((acc, n) => acc + n, 0);
  if (sum === 0) sum = taiyiPalaceNum;
  return finalizeGeneralPositions(sum, visitedPalaces);
}

function finalizeGeneralPositions(sum, visitedPalaces) {
  const dajiangPalace = sum % 10 === 0 ? ((sum % 9) || 9) : sum % 10;
  const canjiangPalace = ((dajiangPalace * 3) % 10) || 9;
  const isBlocked5 = dajiangPalace === 5;

  const qualityTags = [];
  if (sum < 10) qualityTags.push('단산(單算)·무천산(無天算 — 상층 조력 약)');
  else qualityTags.push('장산(長算)');

  if (sum % 10 === 0) qualityTags.push('무인산(無人算 — 인사 결여)');
  if (sum === 1 || sum === 11 || sum === 21 || sum === 31) qualityTags.push('순양단일기');
  if (sum >= 11 && sum % 10 !== 0 && sum % 5 !== 0) {
    qualityTags.push('삼재구비산(三才具備 — 천·지·인 조화)');
  } else if (sum >= 10 && sum % 5 === 0 && sum % 10 !== 0) {
    qualityTags.push('무지산/중오변화수');
  }
  if (isBlocked5) qualityTags.push('중5궁 두색(杜塞/囚 — 대장 불발)');

  return {
    sum,
    visitedPalaces,
    dajiangPalace,
    canjiangPalace,
    isBlocked5,
    qualitySummary: qualityTags.join(', '),
  };
}

/**
 * Computes a complete single Taiyi Board (시국 / 연국 / 월국 / 일국)
 */
function buildSingleTaiyiBoard({
  scaleLabel,
  accumulatedCount,
  isYangDun,
  refBranch,
  refGanZhi,
}) {
  const juNumber = (((accumulatedCount - 1) % 72) + 72) % 72 + 1; // 1..72
  const cycle360 = (((accumulatedCount - 1) % 360) + 360) % 360; // 0..359
  const yuanIdx = Math.floor(cycle360 / 72); // 0..4 (오원)
  const jiNum = Math.floor((((accumulatedCount - 1) % 360) + 360) % 360 / 60) + 1; // 1..6 (육기)
  const huiNum = Math.floor((accumulatedCount - 1) / 360) + 1;

  // 1. Taiyi Palace & Stay Year/Count (리궁 1~3차)
  const palaceSlotIdx = Math.floor(((juNumber - 1) % 24) / 3); // 0..7
  const stayOrder = ((juNumber - 1) % 3) + 1; // 1=초수(리궁1), 2=이수(리궁2), 3=삼수(리궁3)
  const taiyiPalace = isYangDun
    ? YANG_PALACE_SEQ[palaceSlotIdx]
    : YIN_PALACE_SEQ[palaceSlotIdx];

  // Representative 16-spirit of Taiyi's palace (center/primary spirit of that palace)
  const taiyiRepSpirit =
    TAIYI_PALACES[taiyiPalace].spirits.find((k) => SPIRIT_BY_KEY[k].isCorner) ||
    TAIYI_PALACES[taiyiPalace].spirits[0];
  const taiyiRepIdx16 = SPIRIT_BY_KEY[taiyiRepSpirit].idx;

  // 2. Wenchang (문창 / 천목)
  const wcSeq = isYangDun ? WENCHANG_YANG_18 : WENCHANG_YIN_18;
  const wenchangKey = wcSeq[(juNumber - 1) % 18];
  const wenchangSp = SPIRIT_BY_KEY[wenchangKey];

  // 3. Jishen (계신), Heshen (합신), Shiji (시격 / 객목), Dingmu (정목)
  const jishenKey = isYangDun
    ? JISHEN_YANG_BY_BRANCH[refBranch]
    : JISHEN_YIN_BY_BRANCH[refBranch];
  const jishenSp = SPIRIT_BY_KEY[jishenKey];
  const heshenKey = HEShen_MAP[refBranch];
  const heshenSp = SPIRIT_BY_KEY[heshenKey];

  // 시격(始擊) = 문창 + (艮[화덕] - 계신) mod 16
  const distJishenToGen = (SPIRIT_BY_KEY.艮.idx - jishenSp.idx + 16) % 16;
  const shijiSp = SPIRITS_16[(wenchangSp.idx + distJishenToGen) % 16];

  // 정목(定目) = 문창 + (기준지지 - 합신) mod 16
  const refSp = SPIRIT_BY_KEY[refBranch];
  const distHeshenToRef = (refSp.idx - heshenSp.idx + 16) % 16;
  const dingmuSp = SPIRITS_16[(wenchangSp.idx + distHeshenToRef) % 16];

  // 4. Host, Guest, Fixed Sums & Generals (주산·객산·정산)
  const hostCalc = computeTaiyiCalculationSum(wenchangSp.key, taiyiPalace);
  const guestCalc = computeTaiyiCalculationSum(shijiSp.key, taiyiPalace);
  const fixedCalc = computeTaiyiCalculationSum(dingmuSp.key, taiyiPalace);

  // 5. Classical Taiyi Formations (엄·박·격·대·제·고·협)
  const formations = [];
  if (wenchangSp.palace === taiyiPalace) {
    formations.push('주엄(主掩 — 문창이 태을 본궁 동림)');
  }
  if (shijiSp.palace === taiyiPalace) {
    formations.push('객엄(客掩 — 시격이 태을 본궁 침범)');
  }

  const wcDist = Math.min(
    (wenchangSp.idx - taiyiRepIdx16 + 16) % 16,
    (taiyiRepIdx16 - wenchangSp.idx + 16) % 16
  );
  if (wenchangSp.palace !== taiyiPalace && wcDist <= 2) {
    const isInner = (taiyiRepIdx16 - wenchangSp.idx + 16) % 16 <= 2;
    formations.push(isInner ? '내박(內迫 — 문창이 태을 후방 압박)' : '외박(外迫 — 문창이 태을 전방 압박)');
  }

  const sjDist = Math.min(
    (shijiSp.idx - taiyiRepIdx16 + 16) % 16,
    (taiyiRepIdx16 - shijiSp.idx + 16) % 16
  );
  if (shijiSp.palace !== taiyiPalace && sjDist <= 2) {
    const isInner = (taiyiRepIdx16 - shijiSp.idx + 16) % 16 <= 2;
    formations.push(isInner ? '내격(內擊 — 시격이 태을 근접 타격)' : '외격(外擊 — 시격이 태을 외곽 타격)');
  }

  // 대(對 / 충): 태을구궁 합 10 = 정반대 대충
  if (wenchangSp.palace + taiyiPalace === 10) formations.push('문창대태을(對/衝 — 문창과 태을 대충)');
  if (shijiSp.palace + taiyiPalace === 10) formations.push('시격대태을(對/衝 — 시격과 태을 대충)');
  if (hostCalc.dajiangPalace + taiyiPalace === 10) formations.push('주대장대태을(주대장 대충)');
  if (guestCalc.dajiangPalace + taiyiPalace === 10) formations.push('객대장대태을(객대장 대충)');

  // 고(固 / 두색 / 관격)
  if (hostCalc.isBlocked5) formations.push('주대장 두색(杜塞/固 — 중5궁 불발)');
  if (guestCalc.isBlocked5) formations.push('객대장 두색(杜塞/固 — 중5궁 불발)');
  if (hostCalc.dajiangPalace === guestCalc.dajiangPalace) {
    formations.push('주객대장 동궁 교전(關格)');
  }
  if (hostCalc.dajiangPalace === taiyiPalace || guestCalc.dajiangPalace === taiyiPalace) {
    formations.push('대장임태을(고수/관격 — 태을과 대장 동궁)');
  }

  // 협(挾) & 제(提)
  const sideDiffA = (wenchangSp.idx - taiyiRepIdx16 + 16) % 16;
  const sideDiffB = (shijiSp.idx - taiyiRepIdx16 + 16) % 16;
  if ((sideDiffA <= 3 && sideDiffB >= 13) || (sideDiffB <= 3 && sideDiffA >= 13)) {
    formations.push('이목협태을(二目挾太乙 — 문창·시격이 태을 좌우 협공)');
  }
  if (heshenSp.palace === taiyiPalace || dingmuSp.palace === taiyiPalace) {
    formations.push('제협(提攜 — 합신·정목 동궁 보좌)');
  }

  // 6. Host vs Guest Victory Foundation Evaluation (주객 승패 판정 기초)
  let hostScore = isYangDun ? 1 : 0;
  let guestScore = isYangDun ? 0 : 1;
  const verdictNotes = [
    isYangDun
      ? '양둔(陽遁) 기세: 정적 수성·아측(主) 기본 유리(+1)'
      : '음둔(陰遁) 기세: 동적 진격·타측(客) 기본 유리(+1)',
  ];

  if (hostCalc.isBlocked5) {
    hostScore -= 3;
    verdictNotes.push('주대장 중5궁 두색(불발)으로 주측 행동 불리(-3)');
  }
  if (guestCalc.isBlocked5) {
    guestScore -= 3;
    verdictNotes.push('객대장 중5궁 두색(불발)으로 객측 진격 불리(-3)');
  }

  if (hostCalc.sum >= 11 && hostCalc.sum % 10 !== 0) {
    hostScore += 1;
    verdictNotes.push(`주산(${hostCalc.sum}) 삼재 화평수(+1)`);
  }
  if (guestCalc.sum >= 11 && guestCalc.sum % 10 !== 0) {
    guestScore += 1;
    verdictNotes.push(`객산(${guestCalc.sum}) 삼재 화평수(+1)`);
  }

  const taiyiEl = TAIYI_PALACES[taiyiPalace].element;
  const hostEl = TAIYI_PALACES[hostCalc.dajiangPalace].element;
  const guestEl = TAIYI_PALACES[guestCalc.dajiangPalace].element;

  if (!hostCalc.isBlocked5) {
    if (ELEMENT_GENERATES[taiyiEl] === hostEl || taiyiEl === hostEl) {
      hostScore += 2;
      verdictNotes.push(`태을(${taiyiEl}) 생조·비화 주대장(${hostEl}) → 주측 천시 득력(+2)`);
    } else if (ELEMENT_CONTROLS[taiyiEl] === hostEl) {
      hostScore -= 1;
      verdictNotes.push(`태을(${taiyiEl}) 극 주대장(${hostEl}) → 주측 억제(-1)`);
    }
  }
  if (!guestCalc.isBlocked5) {
    if (ELEMENT_GENERATES[taiyiEl] === guestEl || taiyiEl === guestEl) {
      guestScore += 2;
      verdictNotes.push(`태을(${taiyiEl}) 생조·비화 객대장(${guestEl}) → 객측 천시 득력(+2)`);
    } else if (ELEMENT_CONTROLS[taiyiEl] === guestEl) {
      guestScore -= 1;
      verdictNotes.push(`태을(${taiyiEl}) 극 객대장(${guestEl}) → 객측 억제(-1)`);
    }
  }

  let verdictTitle = '주객 균형 (화해·신중 관망 유리)';
  if (hostScore >= guestScore + 2) {
    verdictTitle = '주승(主勝 — 아측·수성·내실·선제유지 유리)';
  } else if (guestScore >= hostScore + 2) {
    verdictTitle = '객승(客勝 — 타측·선공·외부개척·변동 유리)';
  } else if (hostScore > guestScore) {
    verdictTitle = '주측 소우세(主小勝 — 점진적 방어·내부정비 유리)';
  } else if (guestScore > hostScore) {
    verdictTitle = '객측 소우세(客小勝 — 기동·변화 수용 유리)';
  }

  return {
    scaleLabel,
    accumulatedCount,
    refGanZhi,
    refBranch,
    isYangDun,
    dunLabel: `${isYangDun ? '양둔(陽遁)' : '음둔(陰遁)'} 제${juNumber}국`,
    juNumber,
    yuanName: FIVE_YUAN_NAMES[yuanIdx],
    jiNum,
    huiNum,
    taiyiPalace,
    stayOrder,
    stayText:
      stayOrder === 1
        ? '초수(理宮 제1기 — 입궁 초입)'
        : stayOrder === 2
        ? '이수(理宮 제2기 — 중기 안정)'
        : '삼수(理宮 제3기 — 이궁 직전 변동)',
    wenchangSp,
    jishenSp,
    heshenSp,
    shijiSp,
    dingmuSp,
    hostCalc,
    guestCalc,
    fixedCalc,
    formations: formations.length > 0 ? formations : ['평온 순행국 (엄·박·격·두색 없음)'],
    verdictTitle,
    verdictNotes,
    hostScore,
    guestScore,
  };
}

function formatBoardSection(board) {
  return [
    `[${board.scaleLabel} (${board.refGanZhi} 기준) — ${board.dunLabel}]`,
    `- 태을 적수 및 원·기·회 주기: 누적 적수 ${board.accumulatedCount.toLocaleString('en-US')} | 제${board.huiNum}회(會) · ${board.yuanName} · 제${board.jiNum}기(紀) | 국수: [${board.dunLabel}]`,
    `- 오원(五元) 핵심 성신 낙궁:`,
    `  1) 태을(太乙 · 지존): ${formatPalaceTag(board.taiyiPalace)} — ${board.stayText}`,
    `  2) 문창(文昌 · 천목/주목): 16신 [${board.wenchangSp.key} · ${board.wenchangSp.title}] (${formatPalaceTag(board.wenchangSp.palace)})`,
    `  3) 시격(始擊 · 객목/재성): 16신 [${board.shijiSp.key} · ${board.shijiSp.title}] (${formatPalaceTag(board.shijiSp.palace)})`,
    `  4) 합신(合神) 및 계신(計神): 합신 [${board.heshenSp.key} · ${board.heshenSp.title}](${TAIYI_PALACES[board.heshenSp.palace].gua}궁) | 계신 [${board.jishenSp.key} · ${board.jishenSp.title}](${TAIYI_PALACES[board.jishenSp.palace].gua}궁) | 정목(定目): [${board.dingmuSp.key} · ${board.dingmuSp.title}](${TAIYI_PALACES[board.dingmuSp.palace].gua}궁)`,
    `- 삼산(三算: 주산·객산·정산) 및 대장·참장 낙궁 상세:`,
    `  * 주산(主算): [${board.hostCalc.sum}산] (${board.hostCalc.qualitySummary}) → 주대장: ${formatPalaceTag(board.hostCalc.dajiangPalace)} | 주참장: ${formatPalaceTag(board.hostCalc.canjiangPalace)}`,
    `  * 객산(客算): [${board.guestCalc.sum}산] (${board.guestCalc.qualitySummary}) → 객대장: ${formatPalaceTag(board.guestCalc.dajiangPalace)} | 객참장: ${formatPalaceTag(board.guestCalc.canjiangPalace)}`,
    `  * 정산(定算): [${board.fixedCalc.sum}산] (${board.fixedCalc.qualitySummary}) → 정대장: ${formatPalaceTag(board.fixedCalc.dajiangPalace)} | 정참장: ${formatPalaceTag(board.fixedCalc.canjiangPalace)}`,
    `- 태을 격국 상태 (엄·박·격·대·제·고·협): ${board.formations.join(' / ')}`,
    `- 주객 승패(主客勝負) 기초 판정: [${board.verdictTitle}] (주점수:${board.hostScore} vs 객점수:${board.guestScore} | 근거: ${board.verdictNotes.join('; ')})`,
  ];
}

export const taiyiEngine = {
  id: 'taiyi',
  defaultOptions: {
    timeSource: 'horary', // 'horary' | 'natal'
    boardScope: 'both', // 'both' (시국+연국 병기) | 'hour' | 'year' | 'month' | 'day' | 'all4'
  },

  renderControls(container, options, updateOptions) {
    const timeSource = options.timeSource || 'horary';
    const boardScope = options.boardScope || 'both';

    const wrapper = document.createElement('div');
    wrapper.className = 'slot-panel';
    wrapper.innerHTML = `
      <div class="slot-header">
        <span class="slot-title">[태을신수(太乙神數) 오원육기 · 72국 · 십육신 포국 설정]</span>
        <button type="button" class="btn-mono" data-action="taiyi-now">[⏱️ 점사 시각 Now 즉시 갱신]</button>
      </div>
      <div class="slot-row" style="display:flex; flex-wrap:wrap; gap:12px; align-items:center;">
        <span class="field-tag">기준 시각:</span>
        <div class="segmented-group">
          <button type="button" class="segmented-btn ${timeSource === 'horary' ? 'is-active' : ''}" data-src="horary">
            점사 시각 (시점 운세·국운·사건)
          </button>
          <button type="button" class="segmented-btn ${timeSource === 'natal' ? 'is-active' : ''}" data-src="natal">
            출생 시각 (태을 명법 평생국)
          </button>
        </div>
        <span class="field-tag">포국 단위:</span>
        <div class="segmented-group">
          <button type="button" class="segmented-btn ${boardScope === 'both' ? 'is-active' : ''}" data-scope="both">
            시국+연국 병기 (기본)
          </button>
          <button type="button" class="segmented-btn ${boardScope === 'all4' ? 'is-active' : ''}" data-scope="all4">
            연·월·일·시 4국 전수 출력
          </button>
          <button type="button" class="segmented-btn ${boardScope === 'hour' ? 'is-active' : ''}" data-scope="hour">
            시국(時局) 단독
          </button>
          <button type="button" class="segmented-btn ${boardScope === 'year' ? 'is-active' : ''}" data-scope="year">
            연국(年局) 단독
          </button>
        </div>
      </div>
    `;

    wrapper.querySelector('[data-action="taiyi-now"]').addEventListener('click', () => {
      refreshHoraryNow();
    });

    wrapper.querySelectorAll('[data-src]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateOptions({ timeSource: btn.getAttribute('data-src') });
      });
    });

    wrapper.querySelectorAll('[data-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateOptions({ boardScope: btn.getAttribute('data-scope') });
      });
    });

    container.appendChild(wrapper);
  },

  compute(ctx) {
    const timeSource = ctx.options?.timeSource || 'horary';
    const boardScope = ctx.options?.boardScope || 'both';
    const solarCalc = timeSource === 'natal' ? ctx.natalSolar : ctx.horarySolar;
    const pillars = computeExactFourPillars(solarCalc);
    const sunLon = ((solarCalc.astronomy.sunApparentLongitude % 360) + 360) % 360;

    // 1. Accumulated Counts (태을적년 · 적월 · 적일 · 적시 — 《太乙統宗寶鑑》 상원갑자 기점)
    const taiyiJinian = TAIYI_EPOCH_YEAR_OFFSET + pillars.solarYear;
    const taiyiJiyue = (taiyiJinian - 1) * 12 + pillars.solarMonthOrder;

    // Align JDN so 甲子 day (sexagenary 0) lands on 1 mod 60; 1984-02-02 甲子일 anchored to epoch days
    const dp = solarCalc.ziResolution.dayPillarParts;
    const dayJdn = gregorianToJdn(dp.year, dp.month, dp.day);
    // JDN + 50 gives 1-based Jiazi alignment (since (JDN + 49) % 60 === 0 on 甲子일)
    const taiyiJiri = dayJdn + 370894990; // (370894990 - 49) % 720 === 1 -> preserves exact 60-day & 72-Ju phase
    const taiyiJishi = (taiyiJiri - 1) * 12 + pillars.hour.branchIdx + 1;

    // 시가태을 동지(270°~90°) 양둔 / 하지(90°~270°) 음둔
    const isHourYangDun = sunLon >= 270 || sunLon < 90;

    const yearBoard = buildSingleTaiyiBoard({
      scaleLabel: '태을 연국(年局 · 세계)',
      accumulatedCount: taiyiJinian,
      isYangDun: true,
      refBranch: pillars.year.branch,
      refGanZhi: `${pillars.solarYear}년 ${pillars.year.ganZhi}`,
    });

    const monthBoard = buildSingleTaiyiBoard({
      scaleLabel: '태을 월국(月局 · 월계)',
      accumulatedCount: taiyiJiyue,
      isYangDun: true,
      refBranch: pillars.month.branch,
      refGanZhi: `${pillars.month.ganZhi}월`,
    });

    const dayBoard = buildSingleTaiyiBoard({
      scaleLabel: '태을 일국(日局 · 일계)',
      accumulatedCount: taiyiJiri,
      isYangDun: true,
      refBranch: pillars.day.branch,
      refGanZhi: `${pillars.day.ganZhi}일`,
    });

    const hourBoard = buildSingleTaiyiBoard({
      scaleLabel: '태을 시국(時局 · 시계)',
      accumulatedCount: taiyiJishi,
      isYangDun: isHourYangDun,
      refBranch: pillars.hour.branch,
      refGanZhi: `${pillars.hour.ganZhi}시`,
    });

    const questionStr = String(ctx.prompt?.question || '').trim() || '(미입력)';

    const lines = [
      `[07] 태을신수 (太乙神數 — 상원갑자 태을통종보감 72국 · 십육신 오원삼산)`,
      `- 질문/주제: ${questionStr}`,
      `- 기준 구분 및 성별: ${timeSource === 'natal' ? '출생 시각 기준 태을명법' : '점사 시각 기준 태을시점국'} | ${ctx.genderLabel}`,
      `- 적용 시각: ${solarCalc.formatted.effective} (표준시 ${solarCalc.formatted.civil}, 진태양시 보정: ${ctx.useTrueSolarTime ? `${solarCalc.formatted.rawTotalOffsetKo} 반영` : '미적용'}, 관측지: ${ctx.geo.label})`,
      `- 사주 4기둥 및 황경: 연주 ${pillars.year.ganZhi} / 월주 ${pillars.month.ganZhi} / 일주 ${pillars.day.ganZhi} / 시주 ${pillars.hour.ganZhi} (태양황경 ${sunLon.toFixed(4)}° — ${isHourYangDun ? '동지 후 양둔기' : '하지 후 음둔기'})`,
      `- 상원갑자 태을적년(太乙積年): ${taiyiJinian.toLocaleString('en-US')}년 (태을구궁 체계: 건1·리2·간3·진4·중5[불입]·태6·곤7·감8·손9)`,
    ];

    let activeBoards = [hourBoard, yearBoard];
    if (boardScope === 'all4') activeBoards = [hourBoard, dayBoard, monthBoard, yearBoard];
    else if (boardScope === 'hour') activeBoards = [hourBoard];
    else if (boardScope === 'year') activeBoards = [yearBoard];

    for (const b of activeBoards) {
      lines.push(``, ...formatBoardSection(b));
    }

    // Full 16-Spirit Reference Mapping for Primary Board (first board in activeBoards)
    const primary = activeBoards[0];
    lines.push(``, `[태을 16신(十六神) 전 방위 성신 안치 현황 — ${primary.scaleLabel} 기준]`);
    for (const sp of SPIRITS_16) {
      const occupants = [];
      if (sp.palace === primary.taiyiPalace && TAIYI_PALACES[sp.palace].spirits[0] === sp.key) {
        occupants.push(`태을(본궁 ${primary.stayOrder}수)`);
      } else if (sp.palace === primary.taiyiPalace) {
        occupants.push('태을동궁권');
      }
      if (primary.wenchangSp.key === sp.key) occupants.push('문창(천목)');
      if (primary.shijiSp.key === sp.key) occupants.push('시격(객목)');
      if (primary.jishenSp.key === sp.key) occupants.push('계신');
      if (primary.heshenSp.key === sp.key) occupants.push('합신');
      if (primary.dingmuSp.key === sp.key) occupants.push('정목');
      if (sp.palace === primary.hostCalc.dajiangPalace && TAIYI_PALACES[sp.palace].spirits[0] === sp.key) {
        occupants.push('주대장궁');
      }
      if (sp.palace === primary.guestCalc.dajiangPalace && TAIYI_PALACES[sp.palace].spirits[0] === sp.key) {
        occupants.push('객대장궁');
      }

      lines.push(
        `- [${sp.key}위 · ${sp.title} (${sp.element} · 태을${sp.palace}궁 ${TAIYI_PALACES[sp.palace].gua})]: ${occupants.length > 0 ? occupants.join(', ') : '평위(공석)'}`
      );
    }

    return lines.join('\n');
  },
};

import { MakeTime, SearchMoonPhase, SearchSunLongitude } from 'astronomy-engine';
import { epochMsToCivilParts } from '../core/solarTime.js';
import { ZHOUYI_TEXTS } from './ichingTexts.js';

/**
 * Heavenly Stems (십천간) & Earthly Branches (십이지지)
 */
export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const STEMS_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];

export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export const BRANCHES_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

export const STEM_INFO = {
  甲: { index: 0, ko: '갑', element: '木', elementKo: '목', yinYang: '양', luoshuNum: 6 },
  乙: { index: 1, ko: '을', element: '木', elementKo: '목', yinYang: '음', luoshuNum: 2 },
  丙: { index: 2, ko: '병', element: '火', elementKo: '화', yinYang: '양', luoshuNum: 8 },
  丁: { index: 3, ko: '정', element: '火', elementKo: '화', yinYang: '음', luoshuNum: 7 },
  戊: { index: 4, ko: '무', element: '土', elementKo: '토', yinYang: '양', luoshuNum: 1 },
  己: { index: 5, ko: '기', element: '土', elementKo: '토', yinYang: '음', luoshuNum: 9 },
  庚: { index: 6, ko: '경', element: '金', elementKo: '금', yinYang: '양', luoshuNum: 3 },
  辛: { index: 7, ko: '신', element: '金', elementKo: '금', yinYang: '음', luoshuNum: 4 },
  壬: { index: 8, ko: '임', element: '水', elementKo: '수', yinYang: '양', luoshuNum: 6 },
  癸: { index: 9, ko: '계', element: '水', elementKo: '수', yinYang: '음', luoshuNum: 2 },
};

export const BRANCH_INFO = {
  子: { index: 0, order1Based: 1, ko: '자', element: '水', elementKo: '수', yinYang: '양', hetuOdd: 1, hetuEven: 6, clash: '午', combine: '丑' },
  丑: { index: 1, order1Based: 2, ko: '축', element: '土', elementKo: '토', yinYang: '음', hetuOdd: 5, hetuEven: 10, clash: '未', combine: '子' },
  寅: { index: 2, order1Based: 3, ko: '인', element: '木', elementKo: '목', yinYang: '양', hetuOdd: 3, hetuEven: 8, clash: '申', combine: '亥' },
  卯: { index: 3, order1Based: 4, ko: '묘', element: '木', elementKo: '목', yinYang: '음', hetuOdd: 3, hetuEven: 8, clash: '酉', combine: '戌' },
  辰: { index: 4, order1Based: 5, ko: '진', element: '土', elementKo: '토', yinYang: '양', hetuOdd: 5, hetuEven: 10, clash: '戌', combine: '酉' },
  巳: { index: 5, order1Based: 6, ko: '사', element: '火', elementKo: '화', yinYang: '음', hetuOdd: 7, hetuEven: 2, clash: '亥', combine: '申' },
  午: { index: 6, order1Based: 7, ko: '오', element: '火', elementKo: '화', yinYang: '양', hetuOdd: 7, hetuEven: 2, clash: '子', combine: '未' },
  未: { index: 7, order1Based: 8, ko: '미', element: '土', elementKo: '토', yinYang: '음', hetuOdd: 5, hetuEven: 10, clash: '丑', combine: '午' },
  申: { index: 8, order1Based: 9, ko: '신', element: '金', elementKo: '금', yinYang: '양', hetuOdd: 9, hetuEven: 4, clash: '寅', combine: '巳' },
  酉: { index: 9, order1Based: 10, ko: '유', element: '金', elementKo: '금', yinYang: '음', hetuOdd: 9, hetuEven: 4, clash: '卯', combine: '辰' },
  戌: { index: 10, order1Based: 11, ko: '술', element: '土', elementKo: '토', yinYang: '양', hetuOdd: 5, hetuEven: 10, clash: '辰', combine: '卯' },
  亥: { index: 11, order1Based: 12, ko: '해', element: '水', elementKo: '수', yinYang: '음', hetuOdd: 1, hetuEven: 6, clash: '巳', combine: '寅' },
};

/**
 * Five Elements (오행 생극)
 */
export const ELEMENT_KO_MAP = { 木: '목', 火: '화', 土: '토', 金: '금', 水: '수' };
export const ELEMENT_GENERATES = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
export const ELEMENT_CONTROLS = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
export const ELEMENT_TOMB_BRANCH = { 木: '未', 火: '戌', 土: '戌', 金: '丑', 水: '辰' };

/**
 * Eight Trigrams Master Data (팔괘: 건태리진손감간곤)
 * lines: [1효(하효), 2효(중효), 3효(상효)], 1=양(⚊), 0=음(⚋)
 */
export const TRIGRAMS = {
  qian: {
    key: 'qian',
    ko: '건',
    hanja: '乾',
    natureKo: '천',
    natureHanja: '天',
    symbol: '☰',
    lines: [1, 1, 1],
    binary: '111',
    yinYang: '양',
    element: '金',
    elementKo: '금',
    palaceNameKo: '건금',
    xiantianNum: 1,
    xiantianDir: '정남(南)',
    houtianNum: 6,
    houtianDir: '서북(西北)',
    najiaInner: { stem: '甲', branches: ['子', '寅', '辰'] },
    najiaOuter: { stem: '壬', branches: ['午', '申', '戌'] },
  },
  dui: {
    key: 'dui',
    ko: '태',
    hanja: '兌',
    natureKo: '택',
    natureHanja: '澤',
    symbol: '☱',
    lines: [1, 1, 0],
    binary: '110',
    yinYang: '음',
    element: '金',
    elementKo: '금',
    palaceNameKo: '태금',
    xiantianNum: 2,
    xiantianDir: '동남(東南)',
    houtianNum: 7,
    houtianDir: '정서(西)',
    najiaInner: { stem: '丁', branches: ['巳', '卯', '丑'] },
    najiaOuter: { stem: '丁', branches: ['亥', '酉', '未'] },
  },
  li: {
    key: 'li',
    ko: '리',
    hanja: '離',
    natureKo: '화',
    natureHanja: '火',
    symbol: '☲',
    lines: [1, 0, 1],
    binary: '101',
    yinYang: '음',
    element: '火',
    elementKo: '화',
    palaceNameKo: '리화',
    xiantianNum: 3,
    xiantianDir: '정동(東)',
    houtianNum: 9,
    houtianDir: '정남(南)',
    najiaInner: { stem: '己', branches: ['卯', '丑', '亥'] },
    najiaOuter: { stem: '己', branches: ['酉', '未', '巳'] },
  },
  zhen: {
    key: 'zhen',
    ko: '진',
    hanja: '震',
    natureKo: '뢰',
    natureHanja: '雷',
    symbol: '☳',
    lines: [1, 0, 0],
    binary: '100',
    yinYang: '양',
    element: '木',
    elementKo: '목',
    palaceNameKo: '진목',
    xiantianNum: 4,
    xiantianDir: '동북(東北)',
    houtianNum: 3,
    houtianDir: '정동(東)',
    najiaInner: { stem: '庚', branches: ['子', '寅', '辰'] },
    najiaOuter: { stem: '庚', branches: ['午', '申', '戌'] },
  },
  xun: {
    key: 'xun',
    ko: '손',
    hanja: '巽',
    natureKo: '풍',
    natureHanja: '風',
    symbol: '☴',
    lines: [0, 1, 1],
    binary: '011',
    yinYang: '음',
    element: '木',
    elementKo: '목',
    palaceNameKo: '손목',
    xiantianNum: 5,
    xiantianDir: '서남(西南)',
    houtianNum: 4,
    houtianDir: '동남(東南)',
    najiaInner: { stem: '辛', branches: ['丑', '亥', '酉'] },
    najiaOuter: { stem: '辛', branches: ['未', '巳', '卯'] },
  },
  kan: {
    key: 'kan',
    ko: '감',
    hanja: '坎',
    natureKo: '수',
    natureHanja: '水',
    symbol: '☵',
    lines: [0, 1, 0],
    binary: '010',
    yinYang: '양',
    element: '水',
    elementKo: '수',
    palaceNameKo: '감수',
    xiantianNum: 6,
    xiantianDir: '정서(西)',
    houtianNum: 1,
    houtianDir: '정북(北)',
    najiaInner: { stem: '戊', branches: ['寅', '辰', '午'] },
    najiaOuter: { stem: '戊', branches: ['申', '戌', '子'] },
  },
  gen: {
    key: 'gen',
    ko: '간',
    hanja: '艮',
    natureKo: '산',
    natureHanja: '山',
    symbol: '☶',
    lines: [0, 0, 1],
    binary: '001',
    yinYang: '양',
    element: '土',
    elementKo: '토',
    palaceNameKo: '간토',
    xiantianNum: 7,
    xiantianDir: '서북(西北)',
    houtianNum: 8,
    houtianDir: '동북(東北)',
    najiaInner: { stem: '丙', branches: ['辰', '午', '申'] },
    najiaOuter: { stem: '丙', branches: ['戌', '子', '寅'] },
  },
  kun: {
    key: 'kun',
    ko: '곤',
    hanja: '坤',
    natureKo: '지',
    natureHanja: '地',
    symbol: '☷',
    lines: [0, 0, 0],
    binary: '000',
    yinYang: '음',
    element: '土',
    elementKo: '토',
    palaceNameKo: '곤토',
    xiantianNum: 8,
    xiantianDir: '정북(北)',
    houtianNum: 2,
    houtianDir: '서남(西南)',
    najiaInner: { stem: '乙', branches: ['未', '巳', '卯'] },
    najiaOuter: { stem: '癸', branches: ['丑', '亥', '酉'] },
  },
};

export const TRIGRAM_LIST = Object.values(TRIGRAMS);

const TRIGRAM_BY_BINARY = new Map(TRIGRAM_LIST.map((t) => [t.binary, t]));
const TRIGRAM_BY_XIANTIAN = new Map(TRIGRAM_LIST.map((t) => [t.xiantianNum, t]));
const TRIGRAM_BY_HOUTIAN = new Map(TRIGRAM_LIST.map((t) => [t.houtianNum, t]));

export function getTrigramByLines(lines3) {
  const bin = lines3.map((v) => (v ? '1' : '0')).join('');
  return TRIGRAM_BY_BINARY.get(bin) || null;
}

export function getTrigramByXiantianNum(num) {
  const n = ((Number(num) - 1) % 8 + 8) % 8 + 1;
  return TRIGRAM_BY_XIANTIAN.get(n);
}

export function getTrigramByHoutianNum(num) {
  return TRIGRAM_BY_HOUTIAN.get(Number(num)) || null;
}

/**
 * Six Relatives (육친: 부모, 형제, 자손, 처재, 관귀)
 */
export function getSixRelative(palaceElement, lineBranchElement) {
  if (palaceElement === lineBranchElement) {
    return { ko: '형제', hanja: '兄弟' };
  }
  if (ELEMENT_GENERATES[palaceElement] === lineBranchElement) {
    return { ko: '자손', hanja: '子孫' };
  }
  if (ELEMENT_CONTROLS[palaceElement] === lineBranchElement) {
    return { ko: '처재', hanja: '妻財' };
  }
  if (ELEMENT_CONTROLS[lineBranchElement] === palaceElement) {
    return { ko: '관귀', hanja: '官鬼' };
  }
  return { ko: '부모', hanja: '父母' };
}

/**
 * King Wen 64 Hexagrams Master Catalog (1. 중천건 ~ 64. 화수미제)
 * Each entry: [no, upperKey, lowerKey, nameKo, hanjaShort, hanjaFull]
 */
const KING_WEN_CATALOG = [
  [1, 'qian', 'qian', '중천건', '乾', '重天乾'],
  [2, 'kun', 'kun', '중지곤', '坤', '重地坤'],
  [3, 'kan', 'zhen', '수뢰둔', '屯', '水雷屯'],
  [4, 'gen', 'kan', '산수몽', '蒙', '山水蒙'],
  [5, 'kan', 'qian', '수천수', '需', '水天需'],
  [6, 'qian', 'kan', '천수송', '訟', '天水訟'],
  [7, 'kun', 'kan', '지수사', '師', '地水師'],
  [8, 'kan', 'kun', '수지비', '比', '水地比'],
  [9, 'xun', 'qian', '풍천소축', '小畜', '風天小畜'],
  [10, 'qian', 'dui', '천택리', '履', '天澤履'],
  [11, 'kun', 'qian', '지천태', '泰', '地天泰'],
  [12, 'qian', 'kun', '천지비', '否', '天地否'],
  [13, 'qian', 'li', '천화동인', '同人', '天火同人'],
  [14, 'li', 'qian', '화천대유', '大有', '火天大有'],
  [15, 'kun', 'gen', '지산겸', '謙', '地山謙'],
  [16, 'zhen', 'kun', '뇌지예', '豫', '雷地豫'],
  [17, 'dui', 'zhen', '택뢰수', '隨', '澤雷隨'],
  [18, 'gen', 'xun', '산풍고', '蠱', '山風蠱'],
  [19, 'kun', 'dui', '지택림', '臨', '地澤臨'],
  [20, 'xun', 'kun', '풍지관', '觀', '風地觀'],
  [21, 'li', 'zhen', '화뢰서합', '噬嗑', '火雷噬嗑'],
  [22, 'gen', 'li', '산화비', '賁', '山火賁'],
  [23, 'gen', 'kun', '산지박', '剝', '山地剝'],
  [24, 'kun', 'zhen', '지뢰복', '復', '地雷復'],
  [25, 'qian', 'zhen', '천뢰무망', '無妄', '天雷無妄'],
  [26, 'gen', 'qian', '산천대축', '大畜', '山天大畜'],
  [27, 'gen', 'zhen', '산뢰이', '頤', '山雷頤'],
  [28, 'dui', 'xun', '택풍대과', '大過', '澤風大過'],
  [29, 'kan', 'kan', '중수감', '坎', '重水坎'],
  [30, 'li', 'li', '중화리', '離', '重火離'],
  [31, 'dui', 'gen', '택산함', '咸', '澤山咸'],
  [32, 'zhen', 'xun', '뇌풍항', '恆', '雷風恆'],
  [33, 'qian', 'gen', '천산돈', '遯', '天山遯'],
  [34, 'zhen', 'qian', '뇌천대장', '大壯', '雷天大壯'],
  [35, 'li', 'kun', '화지진', '晉', '火地晉'],
  [36, 'kun', 'li', '지화명이', '明夷', '地火明夷'],
  [37, 'xun', 'li', '풍화가인', '家人', '風火家人'],
  [38, 'li', 'dui', '화택규', '睽', '火澤睽'],
  [39, 'kan', 'gen', '수산건', '蹇', '水山蹇'],
  [40, 'zhen', 'kan', '뇌수해', '解', '雷水解'],
  [41, 'gen', 'dui', '산택손', '損', '山澤損'],
  [42, 'xun', 'zhen', '풍뢰익', '益', '風雷益'],
  [43, 'dui', 'qian', '택천쾌', '夬', '澤天夬'],
  [44, 'qian', 'xun', '천풍구', '姤', '天風姤'],
  [45, 'dui', 'kun', '택지췌', '萃', '澤地萃'],
  [46, 'kun', 'xun', '지풍승', '升', '地風升'],
  [47, 'dui', 'kan', '택수곤', '困', '澤水困'],
  [48, 'kan', 'xun', '수풍정', '井', '水風井'],
  [49, 'dui', 'li', '택화혁', '革', '澤火革'],
  [50, 'li', 'xun', '화풍정', '鼎', '火風鼎'],
  [51, 'zhen', 'zhen', '중뢰진', '震', '重雷震'],
  [52, 'gen', 'gen', '중산간', '艮', '重山艮'],
  [53, 'xun', 'gen', '풍산점', '漸', '風山漸'],
  [54, 'zhen', 'dui', '뇌택귀매', '歸妹', '雷澤歸妹'],
  [55, 'zhen', 'li', '뇌화풍', '豐', '雷火豐'],
  [56, 'li', 'gen', '화산려', '旅', '火山旅'],
  [57, 'xun', 'xun', '중풍손', '巽', '重風巽'],
  [58, 'dui', 'dui', '중택태', '兌', '重澤兌'],
  [59, 'xun', 'kan', '풍수환', '渙', '風水渙'],
  [60, 'kan', 'dui', '수택절', '節', '水澤節'],
  [61, 'xun', 'dui', '풍택중부', '中孚', '風澤中孚'],
  [62, 'zhen', 'gen', '뇌산소과', '小過', '雷山小過'],
  [63, 'kan', 'li', '수화기제', '既濟', '水火既濟'],
  [64, 'li', 'kan', '화수미제', '未濟', '火水未濟'],
];

/**
 * Jing Fang's 8 Palace Generation Steps (경방 팔궁 세차 및 세응)
 */
const JING_FANG_GENERATIONS = [
  { step: 0, ko: '본궁', hanja: '本宮', shiLine: 6, yingLine: 3 },
  { step: 1, ko: '일세', hanja: '一世', shiLine: 1, yingLine: 4 },
  { step: 2, ko: '이세', hanja: '二世', shiLine: 2, yingLine: 5 },
  { step: 3, ko: '삼세', hanja: '三世', shiLine: 3, yingLine: 6 },
  { step: 4, ko: '사세', hanja: '四世', shiLine: 4, yingLine: 1 },
  { step: 5, ko: '오세', hanja: '五世', shiLine: 5, yingLine: 2 },
  { step: 6, ko: '유혼', hanja: '遊魂', shiLine: 4, yingLine: 1 },
  { step: 7, ko: '귀혼', hanja: '歸魂', shiLine: 3, yingLine: 6 },
];

/**
 * Builds Najia 6 lines for any (lowerTrigram, upperTrigram) evaluated against a given Palace Element.
 * Important: For 변괘(Changed Hexagram) in Wen Wang Gua, pass the ORIGINAL hexagram's palaceElement!
 */
export function buildNajiaLines(lowerTrigram, upperTrigram, palaceElement, shiLine = 0, yingLine = 0) {
  const lines6 = [...lowerTrigram.lines, ...upperTrigram.lines];
  const innerStem = lowerTrigram.najiaInner.stem;
  const innerBranches = lowerTrigram.najiaInner.branches;
  const outerStem = upperTrigram.najiaOuter.stem;
  const outerBranches = upperTrigram.najiaOuter.branches;

  return lines6.map((bit, idx) => {
    const lineNo = idx + 1;
    const isInner = idx < 3;
    const stem = isInner ? innerStem : outerStem;
    const branch = isInner ? innerBranches[idx] : outerBranches[idx - 3];
    const bInfo = BRANCH_INFO[branch];
    const rel = getSixRelative(palaceElement, bInfo.element);

    return {
      lineNo,
      isYang: bit === 1,
      yinYangKo: bit === 1 ? '양' : '음',
      yinYangSymbol: bit === 1 ? '⚊' : '⚋',
      stem,
      branch,
      branchKo: bInfo.ko,
      ganZhi: `${stem}${branch}`,
      branchElement: bInfo.element,
      branchElementKo: bInfo.elementKo,
      relativeKo: rel.ko,
      relativeHanja: rel.hanja,
      isShi: lineNo === shiLine,
      isYing: lineNo === yingLine,
    };
  });
}

/**
 * Precomputes Jing Fang's 8 Palaces (건금, 태금, 리화, 진목, 손목, 감수, 간토, 곤토)
 * and links every one of the 64 King Wen Hexagrams with 100% precision.
 */
function buildMasterHexagramTables() {
  const palaceLookupByBinary = new Map();

  for (const palaceTrigram of TRIGRAM_LIST) {
    const baseLines = [...palaceTrigram.lines, ...palaceTrigram.lines];
    let working = [...baseLines];

    for (let step = 0; step < 8; step += 1) {
      if (step >= 1 && step <= 5) {
        working[step - 1] ^= 1;
      } else if (step === 6) {
        // 遊魂: flip 4th line back
        working[3] ^= 1;
      } else if (step === 7) {
        // 歸魂: restore lower trigram (lines 1, 2, 3) to base palace trigram
        working[0] = baseLines[0];
        working[1] = baseLines[1];
        working[2] = baseLines[2];
      }

      const bin6 = working.join('');
      const genMeta = JING_FANG_GENERATIONS[step];
      palaceLookupByBinary.set(bin6, {
        palaceKey: palaceTrigram.key,
        palaceTrigram,
        palaceNameKo: palaceTrigram.palaceNameKo,
        palaceHanja: palaceTrigram.hanja,
        palaceKo: palaceTrigram.ko,
        palaceElement: palaceTrigram.element,
        palaceElementKo: palaceTrigram.elementKo,
        generationStep: step,
        generationKo: genMeta.ko,
        generationHanja: genMeta.hanja,
        shiLine: genMeta.shiLine,
        yingLine: genMeta.yingLine,
        baseBinary: baseLines.join(''),
      });
    }
  }

  const byNo = new Map();
  const byBinary = new Map();
  const list = [];

  // First pass: map binary -> King Wen no so baseHexagramNo can be resolved
  const binaryToNo = new Map();
  for (const [no, upperKey, lowerKey] of KING_WEN_CATALOG) {
    const upper = TRIGRAMS[upperKey];
    const lower = TRIGRAMS[lowerKey];
    const bin6 = [...lower.lines, ...upper.lines].join('');
    binaryToNo.set(bin6, no);
  }

  for (const [no, upperKey, lowerKey, nameKo, hanjaShort, hanjaFull] of KING_WEN_CATALOG) {
    const upper = TRIGRAMS[upperKey];
    const lower = TRIGRAMS[lowerKey];
    const lines = [...lower.lines, ...upper.lines];
    const binary = lines.join('');
    const pInfo = palaceLookupByBinary.get(binary);
    const texts = ZHOUYI_TEXTS[no];

    const najiaLines = buildNajiaLines(
      lower,
      upper,
      pInfo.palaceElement,
      pInfo.shiLine,
      pInfo.yingLine
    );

    const hexObj = {
      no,
      nameKo,
      hanjaShort,
      hanjaFull,
      upperKey,
      lowerKey,
      upper,
      lower,
      lines,
      binary,
      palaceKey: pInfo.palaceKey,
      palaceNameKo: pInfo.palaceNameKo,
      palaceKo: pInfo.palaceKo,
      palaceHanja: pInfo.palaceHanja,
      palaceElement: pInfo.palaceElement,
      palaceElementKo: pInfo.palaceElementKo,
      baseHexagramNo: binaryToNo.get(pInfo.baseBinary),
      generationStep: pInfo.generationStep,
      generationKo: pInfo.generationKo,
      generationHanja: pInfo.generationHanja,
      shiLine: pInfo.shiLine,
      yingLine: pInfo.yingLine,
      najiaLines,
      guaCi: texts.gua,
      yaoCi: texts.yao,
    };

    byNo.set(no, hexObj);
    byBinary.set(binary, hexObj);
    list.push(hexObj);
  }

  return { list, byNo, byBinary };
}

const MASTER = buildMasterHexagramTables();

export const HEXAGRAMS = MASTER.list;

export function getHexagramByNo(no) {
  return MASTER.byNo.get(Number(no)) || null;
}

export function getHexagramByLines(lines6) {
  const bin = lines6.map((b) => (b ? '1' : '0')).join('');
  return MASTER.byBinary.get(bin) || null;
}

export function getHexagramByTrigrams(upperTrigramOrKey, lowerTrigramOrKey) {
  const upper = typeof upperTrigramOrKey === 'string' ? TRIGRAMS[upperTrigramOrKey] : upperTrigramOrKey;
  const lower = typeof lowerTrigramOrKey === 'string' ? TRIGRAMS[lowerTrigramOrKey] : lowerTrigramOrKey;
  if (!upper || !lower) return null;
  return getHexagramByLines([...lower.lines, ...upper.lines]);
}

/**
 * Computes Nuclear Hexagram (호괘 互卦):
 * Inner nuclear (내호괘) = [L2, L3, L4], Outer nuclear (외호괘) = [L3, L4, L5]
 */
export function getMutualHexagram(lines6) {
  const lowerNuclear = getTrigramByLines([lines6[1], lines6[2], lines6[3]]);
  const upperNuclear = getTrigramByLines([lines6[2], lines6[3], lines6[4]]);
  return getHexagramByTrigrams(upperNuclear, lowerNuclear);
}

/**
 * Six Beasts (육신/육수: 청룡, 주작, 구진, 등사, 백호, 현무) from Day Stem (1효 -> 6효)
 */
const SIX_BEASTS_ORDER = [
  { ko: '청룡', hanja: '靑龍' },
  { ko: '주작', hanja: '朱雀' },
  { ko: '구진', hanja: '勾陳' },
  { ko: '등사', hanja: '螣蛇' },
  { ko: '백호', hanja: '白虎' },
  { ko: '현무', hanja: '玄武' },
];

export function getSixBeastsByDayStem(dayStem) {
  const startIdxMap = {
    甲: 0,
    乙: 0,
    丙: 1,
    丁: 1,
    戊: 2,
    己: 3,
    庚: 4,
    辛: 4,
    壬: 5,
    癸: 5,
  };
  const start = startIdxMap[dayStem] ?? 0;
  return Array.from({ length: 6 }, (_, i) => SIX_BEASTS_ORDER[(start + i) % 6]);
}

/**
 * Gregorian Y/M/D -> Julian Day Number (integer noon JDN) for exact 60-Jiazi Day Pillar
 */
export function gregorianToJdn(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

const LUNAR_MONTH_CHINESE = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
const LUNAR_DAY_CHINESE = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

const lunarWindowCache = new Map();

function utcMsToLocalJdn(utcMs, tzHours) {
  const p = epochMsToCivilParts(utcMs + Math.round(tzHours * 3600 * 1000));
  return gregorianToJdn(p.year, p.month, p.day);
}

function hasMajorSolarTermInMonth(jdnStart, jdnEndExclusive, tzHours) {
  const approxStartUtc = (jdnStart - 2440588 - 3) * 86400000;
  for (let k = 0; k < 12; k += 1) {
    const ev = SearchSunLongitude(k * 30, MakeTime(new Date(approxStartUtc)), 40);
    if (ev) {
      const zJdn = utcMsToLocalJdn(ev.date.getTime(), tzHours);
      if (zJdn >= jdnStart && zJdn < jdnEndExclusive) return true;
    }
  }
  return false;
}

function getLunarWindowForYear(year, tzHours) {
  const tzKey = Math.round(tzHours * 60);
  const key = `${year}:${tzKey}`;
  if (lunarWindowCache.has(key)) return lunarWindowCache.get(key);

  const nms = [];
  let cursor = Date.UTC(year - 1, 9, 25, 0, 0, 0);
  for (let i = 0; i < 20; i += 1) {
    const nm = SearchMoonPhase(0, MakeTime(new Date(cursor)), 40);
    nms.push(utcMsToLocalJdn(nm.date.getTime(), tzHours));
    cursor = nm.date.getTime() + 26 * 86400000;
  }

  const dzJdnOf = (yr) => {
    const ev = SearchSunLongitude(270, MakeTime(new Date(Date.UTC(yr, 11, 1))), 40);
    return utcMsToLocalJdn(ev.date.getTime(), tzHours);
  };

  const dzPrevJdn = dzJdnOf(year - 1);
  const dzCurrJdn = dzJdnOf(year);
  const dzNextJdn = dzJdnOf(year + 1);

  const findMonthIdx = (jdn) => {
    for (let i = 0; i < nms.length - 1; i += 1) {
      if (nms[i] <= jdn && jdn < nms[i + 1]) return i;
    }
    return 0;
  };

  const m11Prev = findMonthIdx(dzPrevJdn);
  const m11Curr = findMonthIdx(dzCurrJdn);
  const m11Next = findMonthIdx(dzNextJdn);

  const buildSuiMeta = (suiStart, suiEnd, suiBaseYear) => {
    let leapIdx = -1;
    if (suiEnd - suiStart === 13) {
      for (let k = suiStart + 1; k < suiEnd; k += 1) {
        if (!hasMajorSolarTermInMonth(nms[k], nms[k + 1], tzHours)) {
          leapIdx = k;
          break;
        }
      }
    }
    const months = new Map();
    let mNum = 11;
    let lYear = suiBaseYear;
    for (let k = suiStart; k < suiEnd; k += 1) {
      let isLeap = false;
      if (k === suiStart) {
        mNum = 11;
      } else if (k === leapIdx) {
        isLeap = true;
      } else {
        mNum = (mNum % 12) + 1;
        if (mNum === 1) lYear = suiBaseYear + 1;
      }
      months.set(k, { year: lYear, month: mNum, isLeap, startJdn: nms[k] });
    }
    return months;
  };

  const suiA = buildSuiMeta(m11Prev, m11Curr, year - 1);
  const suiB = buildSuiMeta(m11Curr, m11Next, year);
  const entry = { nms, m11Curr, suiA, suiB };
  lunarWindowCache.set(key, entry);
  return entry;
}

/**
 * Timezone-aware Astronomical Lunar Calendar (합삭·무중치윤법 — KST UTC+9 / CST UTC+8 등 현지 표준시 정밀 반영)
 */
export function computeTimezoneAwareLunar(year, month, day, utcOffset = 9) {
  const tzHours = Number.isFinite(Number(utcOffset)) ? Number(utcOffset) : 9;
  const targetJdn = gregorianToJdn(year, month, day);
  const win = getLunarWindowForYear(year, tzHours);

  let mIdx = 0;
  for (let i = 0; i < win.nms.length - 1; i += 1) {
    if (win.nms[i] <= targetJdn && targetJdn < win.nms[i + 1]) {
      mIdx = i;
      break;
    }
  }

  const meta = (mIdx >= win.m11Curr ? win.suiB.get(mIdx) : win.suiA.get(mIdx)) || {
    year,
    month: 1,
    isLeap: false,
    startJdn: targetJdn,
  };
  const lunarDay = Math.max(1, Math.min(30, targetJdn - meta.startJdn + 1));
  const baseMonthChinese = LUNAR_MONTH_CHINESE[(meta.month - 1) % 12];
  const monthInChinese = meta.isLeap ? `闰${baseMonthChinese}` : baseMonthChinese;
  const dayInChinese = LUNAR_DAY_CHINESE[lunarDay - 1] || String(lunarDay);

  return {
    year: meta.year,
    month: meta.month,
    day: lunarDay,
    isLeap: meta.isLeap,
    monthInChinese,
    dayInChinese,
    label: `${meta.year}년 ${meta.isLeap ? '윤' : ''}${meta.month}월 ${lunarDay}일`,
  };
}

/**
 * Computes exact Astronomical Solar-Term Year/Month Pillars + Local Zi-resolved Day/Hour Pillars + Lunar Date.
 */
export function computeExactFourPillars(solarCalc) {
  const { utcDate, effectiveParts, ziResolution, astronomy } = solarCalc;
  const sunLon = ((astronomy.sunApparentLongitude % 360) + 360) % 360;

  // 12 Solar Months starting at Ipchun (立春 315° = 寅월 index 0)
  const shiftedLon = (sunLon - 315 + 360) % 360;
  const monthIdxFromYin = Math.floor(shiftedLon / 30); // 0=寅, 1=卯, ..., 10=子, 11=丑
  const monthBranchIdx = (2 + monthIdxFromYin) % 12;

  // Determine Solar Year relative to Ipchun (315°)
  const utcYear = utcDate.getUTCFullYear();
  const utcMonth = utcDate.getUTCMonth() + 1;
  let solarYear = utcYear;
  if (utcMonth <= 2 && sunLon < 315) {
    solarYear = utcYear - 1;
  } else if (utcMonth === 12 && sunLon >= 315) {
    solarYear = utcYear + 1;
  }

  const yearStemIdx = ((solarYear - 4) % 10 + 10) % 10;
  const yearBranchIdx = ((solarYear - 4) % 12 + 12) % 12;

  // Five-Tiger-Escaping (五虎遁: 甲己之年丙作首)
  const firstMonthStemIdx = ((yearStemIdx % 5) * 2 + 2) % 10;
  const monthStemIdx = (firstMonthStemIdx + monthIdxFromYin) % 10;

  // Day Pillar from ziResolution.dayPillarParts
  const dp = ziResolution.dayPillarParts;
  const dayJdn = gregorianToJdn(dp.year, dp.month, dp.day);
  const daySexagenary = ((dayJdn + 49) % 60 + 60) % 60;
  const dayStemIdx = daySexagenary % 10;
  const dayBranchIdx = daySexagenary % 12;

  // Hour Stem from ziResolution.hourStemParts via Five-Rat-Escaping (五鼠遁: 甲己還加甲)
  const hp = ziResolution.hourStemParts;
  const hourBaseJdn = gregorianToJdn(hp.year, hp.month, hp.day);
  const hourDayStemIdx = ((hourBaseJdn + 49) % 10 + 10) % 10;
  const hourBranchIdx = ziResolution.branchIndex;
  const ziStemIdx = (hourDayStemIdx % 5) * 2;
  const hourStemIdx = (ziStemIdx + hourBranchIdx) % 10;

  // Timezone-aware Lunar Calendar Month & Day (eliminates lunar-javascript UTC+8 shift for KST UTC+9)
  const lunar = computeTimezoneAwareLunar(
    dp.year,
    dp.month,
    dp.day,
    solarCalc.nominalUtcOffset ?? solarCalc.utcOffset ?? 9
  );

  const makePillar = (sIdx, bIdx) => ({
    stem: STEMS[sIdx],
    stemKo: STEMS_KO[sIdx],
    stemIdx: sIdx,
    branch: BRANCHES[bIdx],
    branchKo: BRANCHES_KO[bIdx],
    branchIdx: bIdx,
    ganZhi: `${STEMS[sIdx]}${BRANCHES[bIdx]}`,
    ko: `${STEMS_KO[sIdx]}${BRANCHES_KO[bIdx]}`,
  });

  return {
    solarYear,
    solarMonthOrder: monthIdxFromYin + 1, // 1=寅월 .. 12=丑월
    year: makePillar(yearStemIdx, yearBranchIdx),
    month: makePillar(monthStemIdx, monthBranchIdx),
    day: makePillar(dayStemIdx, dayBranchIdx),
    hour: makePillar(hourStemIdx, hourBranchIdx),
    lunar,
    effectiveParts,
  };
}

/**
 * Computes XunKong (공망) and Classical Wen Wang Gua Shensha (신살)
 */
export function computeWenWangShenSha(dayStem, dayBranch, monthBranch) {
  const sIdx = STEMS.indexOf(dayStem);
  const bIdx = BRANCHES.indexOf(dayBranch);

  // XunKong (旬空): (bIdx - sIdx + 12) % 12 gives the branch following 癸 -> Wait:
  // Example: 甲子(0,0) -> (0-0)=0 -> 戌(10), 亥(11). Formula: leaderBranch = (bIdx - sIdx + 12) % 12; kong = [(leaderBranch + 10)%12, (leaderBranch + 11)%12]
  const leaderBranchIdx = (bIdx - sIdx + 12) % 12;
  const kongBranches = [
    BRANCHES[(leaderBranchIdx + 10) % 12],
    BRANCHES[(leaderBranchIdx + 11) % 12],
  ];

  // Sanhe Trio Shensha (역마, 도화, 화개) from Day Branch
  const sanheMap = {
    申: { yima: '寅', taohua: '酉', huagai: '辰', jiesha: '巳' },
    子: { yima: '寅', taohua: '酉', huagai: '辰', jiesha: '巳' },
    辰: { yima: '寅', taohua: '酉', huagai: '辰', jiesha: '巳' },
    寅: { yima: '申', taohua: '卯', huagai: '戌', jiesha: '亥' },
    午: { yima: '申', taohua: '卯', huagai: '戌', jiesha: '亥' },
    戌: { yima: '申', taohua: '卯', huagai: '戌', jiesha: '亥' },
    巳: { yima: '亥', taohua: '午', huagai: '丑', jiesha: '寅' },
    酉: { yima: '亥', taohua: '午', huagai: '丑', jiesha: '寅' },
    丑: { yima: '亥', taohua: '午', huagai: '丑', jiesha: '寅' },
    亥: { yima: '巳', taohua: '子', huagai: '未', jiesha: '申' },
    卯: { yima: '巳', taohua: '子', huagai: '未', jiesha: '申' },
    未: { yima: '巳', taohua: '子', huagai: '未', jiesha: '申' },
  };

  // Tianyi Guiren (천을귀인) from Day Stem
  const guirenMap = {
    甲: ['丑', '未'],
    戊: ['丑', '未'],
    庚: ['丑', '未'],
    乙: ['子', '申'],
    己: ['子', '申'],
    丙: ['亥', '酉'],
    丁: ['亥', '酉'],
    壬: ['卯', '巳'],
    癸: ['卯', '巳'],
    辛: ['午', '寅'],
  };

  //祿神 (일간 록) & 羊刃 (양인)
  const lushenMap = {
    甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳',
    己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子',
  };
  const yangrenMap = {
    甲: '卯', 乙: '辰', 丙: '午', 丁: '未', 戊: '午',
    己: '未', 庚: '酉', 辛: '戌', 壬: '子', 癸: '丑',
  };

  const tri = sanheMap[dayBranch];
  const yuepo = BRANCH_INFO[monthBranch].clash;
  const ripo = BRANCH_INFO[dayBranch].clash;

  return {
    kongBranches,
    yima: tri.yima,
    taohua: tri.taohua,
    huagai: tri.huagai,
    jiesha: tri.jiesha,
    guiren: guirenMap[dayStem] || [],
    yuepo,
    ripo,
    lushen: lushenMap[dayStem],
    yangren: yangrenMap[dayStem],
  };
}

/**
 * Seasonal Five-Phase Strength (월령 기준 왕상휴수사 旺相休囚死)
 */
export function getSeasonalStrength(monthBranch, targetElement) {
  let seasonElement = '土';
  if (monthBranch === '寅' || monthBranch === '卯') seasonElement = '木';
  else if (monthBranch === '巳' || monthBranch === '午') seasonElement = '火';
  else if (monthBranch === '申' || monthBranch === '酉') seasonElement = '金';
  else if (monthBranch === '亥' || monthBranch === '子') seasonElement = '水';
  else seasonElement = '土'; // 辰, 未, 戌, 丑 토왕용사

  if (targetElement === seasonElement) return '왕(旺)';
  if (ELEMENT_GENERATES[seasonElement] === targetElement) return '상(相)';
  if (ELEMENT_GENERATES[targetElement] === seasonElement) return '휴(休)';
  if (ELEMENT_CONTROLS[targetElement] === seasonElement) return '수(囚)';
  return '사(死)';
}

/**
 * Ti-Yong (체용 體用) Five-Element Interaction Judgment
 */
export function evaluateTiYongRelation(tiElement, yongElement) {
  const tiKo = ELEMENT_KO_MAP[tiElement];
  const yongKo = ELEMENT_KO_MAP[yongElement];
  if (tiElement === yongElement) {
    return {
      code: '비화(比和)',
      summary: `체용비화(體用比和: 체[${tiElement}/${tiKo}] = 용[${yongElement}/${yongKo}]) — 길(吉), 순조로운 화합과 조력`,
    };
  }
  if (ELEMENT_GENERATES[yongElement] === tiElement) {
    return {
      code: '용생체(用生體)',
      summary: `용생체(用生體: 용[${yongElement}/${yongKo}] → 생 → 체[${tiElement}/${tiKo}]) — 대길(大吉), 외부 조력·진익·성사`,
    };
  }
  if (ELEMENT_CONTROLS[tiElement] === yongElement) {
    return {
      code: '체극용(體剋用)',
      summary: `체극용(體剋用: 체[${tiElement}/${tiKo}] → 극 → 용[${yongElement}/${yongKo}]) — 가성(可成)·중길, 주도권 확보하나 노력과 시간 소요`,
    };
  }
  if (ELEMENT_GENERATES[tiElement] === yongElement) {
    return {
      code: '체생용(體生用)',
      summary: `체생용(體生用: 체[${tiElement}/${tiKo}] → 생 → 용[${yongElement}/${yongKo}]) — 설기(洩氣)·소흉, 기력·재물 소모 및 실익 감소`,
    };
  }
  return {
    code: '용극체(用剋體)',
    summary: `용극체(用剋體: 용[${yongElement}/${yongKo}] → 극 → 체[${tiElement}/${tiKo}]) — 흉(凶), 외부 압박·저해·난관`,
  };
}

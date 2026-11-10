import { MakeTime, SearchSunLongitude } from 'astronomy-engine';
import { epochMsToCivilParts, formatCivilParts } from '../core/solarTime.js';
import {
  BRANCHES,
  BRANCH_INFO,
  ELEMENT_CONTROLS,
  ELEMENT_GENERATES,
  STEMS,
  STEM_INFO,
  computeExactFourPillars,
} from './hexagramsData.js';
import { resolveSajuPillarVoid } from './voidResolver.js';

/**
 * 12 Month-Starting Solar Terms (12節: 입춘 315° ~ 소한 285°)
 * Used for exact UTC Daeun (대운) & Jieqi transition timestamps without UTC+8 skew.
 */
const JIE_12_TABLE = [
  { lon: 315, name: '입춘(立春)' },
  { lon: 345, name: '경칩(驚蟄)' },
  { lon: 15, name: '청명(清明)' },
  { lon: 45, name: '입하(立夏)' },
  { lon: 75, name: '망종(芒種)' },
  { lon: 105, name: '소서(小暑)' },
  { lon: 135, name: '입추(立秋)' },
  { lon: 165, name: '백로(白露)' },
  { lon: 195, name: '한로(寒露)' },
  { lon: 225, name: '입동(立冬)' },
  { lon: 255, name: '대설(大雪)' },
  { lon: 285, name: '소한(小寒)' },
];

function findBoundingJieTerms(solarCalc) {
  const birthUtcMs = solarCalc.utcDate.getTime();
  const sunLon = ((solarCalc.astronomy.sunApparentLongitude % 360) + 360) % 360;
  const idx = Math.floor(((sunLon - 315 + 360) % 360) / 30);

  const prevDef = JIE_12_TABLE[idx];
  const nextDef = JIE_12_TABLE[(idx + 1) % 12];

  const prevSearchStart = new Date(birthUtcMs - 36 * 86400000);
  const prevEvt = SearchSunLongitude(prevDef.lon, MakeTime(prevSearchStart), 42);
  let prevUtcMs = prevEvt ? prevEvt.date.getTime() : birthUtcMs;
  if (prevUtcMs > birthUtcMs) {
    const earlierDef = JIE_12_TABLE[(idx + 11) % 12];
    const fb = SearchSunLongitude(earlierDef.lon, MakeTime(new Date(birthUtcMs - 40 * 86400000)), 42);
    if (fb) prevUtcMs = fb.date.getTime();
  }

  let nextEvt = SearchSunLongitude(nextDef.lon, MakeTime(new Date(birthUtcMs - 2 * 86400000)), 42);
  if (!nextEvt || nextEvt.date.getTime() <= birthUtcMs) {
    nextEvt = SearchSunLongitude(nextDef.lon, MakeTime(new Date(birthUtcMs + 60000)), 42);
  }
  const nextUtcMs = nextEvt ? nextEvt.date.getTime() : birthUtcMs + 30 * 86400000;

  const tzOffsetMs = Math.round((solarCalc.utcOffset ?? 9) * 3600 * 1000);
  return {
    prevName: prevDef.name,
    prevUtcMs,
    prevLocalStr: formatCivilParts(epochMsToCivilParts(prevUtcMs + tzOffsetMs)),
    nextName: nextDef.name,
    nextUtcMs,
    nextLocalStr: formatCivilParts(epochMsToCivilParts(nextUtcMs + tzOffsetMs)),
  };
}

/**
 * Hidden Stems (지장간 — 초기/중기/정기 및 배당 일수)
 */
const HIDDEN_STEMS_MAP = {
  子: [
    { role: '초기', stem: '壬', days: 10 },
    { role: '정기', stem: '癸', days: 20 },
  ],
  丑: [
    { role: '초기', stem: '癸', days: 9 },
    { role: '중기', stem: '辛', days: 3 },
    { role: '정기', stem: '己', days: 18 },
  ],
  寅: [
    { role: '초기', stem: '戊', days: 7 },
    { role: '중기', stem: '丙', days: 7 },
    { role: '정기', stem: '甲', days: 16 },
  ],
  卯: [
    { role: '초기', stem: '甲', days: 10 },
    { role: '정기', stem: '乙', days: 20 },
  ],
  辰: [
    { role: '초기', stem: '乙', days: 9 },
    { role: '중기', stem: '癸', days: 3 },
    { role: '정기', stem: '戊', days: 18 },
  ],
  巳: [
    { role: '초기', stem: '戊', days: 7 },
    { role: '중기', stem: '庚', days: 7 },
    { role: '정기', stem: '丙', days: 16 },
  ],
  午: [
    { role: '초기', stem: '丙', days: 10 },
    { role: '중기', stem: '己', days: 9 },
    { role: '정기', stem: '丁', days: 11 },
  ],
  未: [
    { role: '초기', stem: '丁', days: 9 },
    { role: '중기', stem: '乙', days: 3 },
    { role: '정기', stem: '己', days: 18 },
  ],
  申: [
    { role: '초기', stem: '戊', days: 7 },
    { role: '중기', stem: '壬', days: 7 },
    { role: '정기', stem: '庚', days: 16 },
  ],
  酉: [
    { role: '초기', stem: '庚', days: 10 },
    { role: '정기', stem: '辛', days: 20 },
  ],
  戌: [
    { role: '초기', stem: '辛', days: 9 },
    { role: '중기', stem: '丁', days: 3 },
    { role: '정기', stem: '戊', days: 18 },
  ],
  亥: [
    { role: '초기', stem: '戊', days: 7 },
    { role: '중기', stem: '甲', days: 7 },
    { role: '정기', stem: '壬', days: 16 },
  ],
};

/**
 * 60 Jiazi Nayin (60갑자 납음오행 한국어·한자)
 */
const NAYIN_MAP = {
  甲子: '해중금(海中金)', 乙丑: '해중금(海中金)',
  丙寅: '노중화(爐中火)', 丁卯: '노중화(爐中火)',
  戊辰: '대림목(大林木)', 己巳: '대림목(大林木)',
  庚午: '노방토(路傍土)', 辛未: '노방토(路傍土)',
  壬申: '검봉금(劍鋒金)', 癸酉: '검봉금(劍鋒金)',
  甲戌: '산두화(山頭火)', 乙亥: '산두화(山頭火)',
  丙子: '간하수(澗下水)', 丁丑: '간하수(澗下水)',
  戊寅: '성두토(城頭土)', 己卯: '성두토(城頭土)',
  庚辰: '백납금(白蠟金)', 辛巳: '백납금(白蠟金)',
  壬午: '양류목(楊柳木)', 癸未: '양류목(楊柳木)',
  甲申: '천중수(泉中水)', 乙酉: '천중수(泉中水)',
  丙戌: '옥상토(屋上土)', 丁亥: '옥상토(屋上土)',
  戊子: '벽력화(霹靂火)', 己丑: '벽력화(霹靂火)',
  庚寅: '송백목(松柏木)', 辛卯: '송백목(松柏木)',
  壬辰: '장류수(長流水)', 癸巳: '장류수(長流水)',
  甲午: '사중금(砂中金)', 乙未: '사중금(砂中金)',
  丙申: '산하화(山下火)', 丁酉: '산하화(山下火)',
  戊戌: '평지목(平地木)', 己亥: '평지목(平地木)',
  庚子: '벽상토(壁上土)', 辛丑: '벽상토(壁上土)',
  壬寅: '금박금(金箔金)', 癸卯: '금박금(金箔金)',
  甲辰: '복등화(覆燈火)', 乙巳: '복등화(覆燈火)',
  丙午: '천하수(天河水)', 丁未: '천하수(天河水)',
  戊申: '대역토(大驛土)', 己酉: '대역토(大驛土)',
  庚戌: '차천금(釵釧金)', 辛亥: '차천금(釵釧金)',
  壬子: '상자목(桑柘木)', 癸丑: '상자목(桑柘木)',
  甲寅: '대계수(大溪水)', 乙卯: '대계수(大溪水)',
  丙辰: '사중토(沙中土)', 丁巳: '사중토(沙中土)',
  戊午: '천상화(天上火)', 己未: '천상화(天上火)',
  庚申: '석류목(石榴木)', 辛酉: '석류목(石榴木)',
  壬戌: '대해수(大海水)', 癸亥: '대해수(大海水)',
};

/**
 * 12 Life Stages (십이운성: 장생~양)
 */
const TWELVE_STAGES = [
  '장생(長生)',
  '목욕(沐浴)',
  '관대(冠帶)',
  '건록(建祿)',
  '제왕(帝旺)',
  '쇠(衰)',
  '병(病)',
  '사(死)',
  '묘(墓)',
  '절(絶)',
  '태(胎)',
  '양(養)',
];

// Changsheng start branch index for each stem (화토동법 표준: 戊=寅, 己=酉)
const CHANGSHENG_START = {
  甲: { startIdx: 11, dir: 1 }, // 亥 순행
  乙: { startIdx: 6, dir: -1 }, // 午 역행
  丙: { startIdx: 2, dir: 1 }, // 寅 순행
  丁: { startIdx: 9, dir: -1 }, // 酉 역행
  戊: { startIdx: 2, dir: 1 }, // 寅 순행
  己: { startIdx: 9, dir: -1 }, // 酉 역행
  庚: { startIdx: 5, dir: 1 }, // 巳 순행
  辛: { startIdx: 0, dir: -1 }, // 子 역행
  壬: { startIdx: 8, dir: 1 }, // 申 순행
  癸: { startIdx: 3, dir: -1 }, // 卯 역행
};

export function getTwelveStage(stem, branch) {
  const cfg = CHANGSHENG_START[stem];
  const bIdx = BRANCHES.indexOf(branch);
  if (!cfg || bIdx < 0) return '-';
  const offset = ((bIdx - cfg.startIdx) * cfg.dir + 120) % 12;
  return TWELVE_STAGES[offset];
}

/**
 * Ten Gods (십성 十星) relative to Day Master (일간)
 */
export function getTenGod(dayStem, targetStem) {
  const dm = STEM_INFO[dayStem];
  const tg = STEM_INFO[targetStem];
  if (!dm || !tg) return '-';
  const samePol = dm.yinYang === tg.yinYang;

  if (dm.element === tg.element) {
    return samePol ? '비견(比肩)' : '겁재(劫財)';
  }
  if (ELEMENT_GENERATES[dm.element] === tg.element) {
    return samePol ? '식신(食神)' : '상관(傷官)';
  }
  if (ELEMENT_CONTROLS[dm.element] === tg.element) {
    return samePol ? '편재(偏財)' : '정재(正財)';
  }
  if (ELEMENT_CONTROLS[tg.element] === dm.element) {
    return samePol ? '편관(偏官)' : '정관(正官)';
  }
  return samePol ? '편인(偏印)' : '정인(正印)';
}

export function getBranchTenGod(dayStem, branch) {
  const hidden = HIDDEN_STEMS_MAP[branch];
  if (!hidden) return '-';
  const mainStem = hidden[hidden.length - 1].stem; // 정기(본기) 기준 십성
  return getTenGod(dayStem, mainStem);
}

export function getXunKongBranches(stem, branch) {
  const sIdx = STEMS.indexOf(stem);
  const bIdx = BRANCHES.indexOf(branch);
  const leader = (bIdx - sIdx + 12) % 12;
  return [BRANCHES[(leader + 10) % 12], BRANCHES[(leader + 11) % 12]];
}

/**
 * 12 Shensha (십이신살: 겁살~화개살) from a base Trio branch (연지 or 일지)
 */
const TWELVE_SHENSHA_NAMES = [
  '겁살(劫煞)',
  '재살(災煞)',
  '천살(天煞)',
  '지살(地煞)',
  '년살/도화(年煞·桃花)',
  '월살(月煞)',
  '망신살(亡身煞)',
  '장성살(將星煞)',
  '반안살(攀鞍煞)',
  '역마살(驛馬煞)',
  '육해살(六害煞)',
  '화개살(華蓋煞)',
];

function getTwelveShenshaStartBranchIdx(baseBranch) {
  if (['寅', '午', '戌'].includes(baseBranch)) return 11;
  if (['申', '子', '辰'].includes(baseBranch)) return 5;
  if (['巳', '酉', '丑'].includes(baseBranch)) return 2;
  return 8; // 亥卯未
}

function getTwelveShensha(baseBranch, targetBranch) {
  const startIdx = getTwelveShenshaStartBranchIdx(baseBranch);
  const tIdx = BRANCHES.indexOf(targetBranch);
  return TWELVE_SHENSHA_NAMES[(tIdx - startIdx + 12) % 12];
}

/**
 * Comprehensive Classical Shensha (길신·흉살 전수 판정)
 */
function analyzeAllShensha(pillars) {
  const { year, month, day, hour } = pillars;
  const cols = [
    { key: '연주', p: year },
    { key: '월주', p: month },
    { key: '일주', p: day },
    { key: '시주', p: hour },
  ];
  const dm = day.stem;

  const tianyiMap = {
    甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
    乙: ['子', '申'], 己: ['子', '申'],
    丙: ['亥', '酉'], 丁: ['亥', '酉'],
    壬: ['卯', '巳'], 癸: ['卯', '巳'],
    辛: ['午', '寅'],
  };
  const taijiMap = {
    甲: ['子', '午'], 乙: ['子', '午'],
    丙: ['卯', '酉'], 丁: ['卯', '酉'],
    戊: ['辰', '戌', '丑', '未'], 己: ['辰', '戌', '丑', '未'],
    庚: ['寅', '亥'], 辛: ['寅', '亥'],
    壬: ['巳', '申'], 癸: ['巳', '申'],
  };
  const wenchangMap = {
    甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申',
    己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯',
  };
  const xuetangMap = {
    甲: '亥', 乙: '午', 丙: '寅', 丁: '酉', 戊: '寅',
    己: '酉', 庚: '巳', 辛: '子', 壬: '申', 癸: '卯',
  };
  const wenguMap = {
    甲: '亥', 乙: '子', 丙: '寅', 丁: '卯', 戊: '寅',
    己: '卯', 庚: '巳', 辛: '午', 壬: '申', 癸: '酉',
  };
  const tianzhuMap = {
    甲: '巳', 乙: '午', 丙: '巳', 丁: '午', 戊: '申',
    己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯',
  };
  const jinyuMap = {
    甲: '辰', 乙: '巳', 丙: '未', 丁: '申', 戊: '未',
    己: '申', 庚: '戌', 辛: '亥', 壬: '丑', 癸: '寅',
  };
  const amluMap = {
    甲: '亥', 乙: '戌', 丙: '申', 丁: '未', 戊: '申',
    己: '未', 庚: '巳', 辛: '辰', 壬: '寅', 癸: '丑',
  };
  const jianluMap = {
    甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳',
    己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子',
  };
  const yangrenMap = {
    甲: '卯', 乙: '辰', 丙: '午', 丁: '未', 戊: '午',
    己: '未', 庚: '酉', 辛: '戌', 壬: '子', 癸: '丑',
  };
  const feirenMap = {
    甲: '酉', 乙: '戌', 丙: '子', 丁: '丑', 戊: '子',
    己: '丑', 庚: '卯', 辛: '辰', 壬: '午', 癸: '未',
  };
  const hongyanMap = {
    甲: '午', 乙: '午', 丙: '寅', 丁: '未', 戊: '辰',
    己: '辰', 庚: '戌', 辛: '酉', 壬: '子', 癸: '申',
  };
  const yuedeMap = {
    寅: '丙', 午: '丙', 戌: '丙',
    申: '壬', 子: '壬', 辰: '壬',
    巳: '庚', 酉: '庚', 丑: '庚',
    亥: '甲', 卯: '甲', 未: '甲',
  };
  const tiandeMap = {
    寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲',
    申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚',
  };

  const guchenGuasu = (yb) => {
    if (['亥', '子', '丑'].includes(yb)) return { gu: '寅', gua: '戌' };
    if (['寅', '卯', '辰'].includes(yb)) return { gu: '巳', gua: '丑' };
    if (['巳', '午', '未'].includes(yb)) return { gu: '申', gua: '辰' };
    return { gu: '亥', gua: '未' };
  };
  const gg = guchenGuasu(year.branch);
  const sangmunBranch = BRANCHES[(year.branchIdx + 2) % 12];
  const jogaekBranch = BRANCHES[(year.branchIdx + 10) % 12];

  const kuigangSet = new Set(['庚辰', '庚戌', '壬辰', '戊戌']);
  const baihuSet = new Set(['甲辰', '乙未', '丙戌', '丁丑', '戊辰', '壬戌', '癸丑']);
  const goranSet = new Set(['甲寅', '乙巳', '丙午', '丁巳', '戊午', '戊申', '辛亥', '壬子']);
  const xuanzhenChars = new Set(['甲', '申', '卯', '午', '辛']);

  const hits = [];
  const addHit = (name, where) => hits.push(`${name}[${where}]`);

  for (const { key, p } of cols) {
    if (tianyiMap[dm]?.includes(p.branch)) addHit('천을귀인(天乙貴人)', `${key}:${p.branch}`);
    if (taijiMap[dm]?.includes(p.branch)) addHit('태극귀인(太極貴人)', `${key}:${p.branch}`);
    if (wenchangMap[dm] === p.branch) addHit('문창귀인(文昌貴人)', `${key}:${p.branch}`);
    if (xuetangMap[dm] === p.branch) addHit('학당귀인(學堂貴人)', `${key}:${p.branch}`);
    if (wenguMap[dm] === p.branch) addHit('문곡귀인(文曲貴人)', `${key}:${p.branch}`);
    if (tianzhuMap[dm] === p.branch) addHit('천주귀인(天廚貴人)', `${key}:${p.branch}`);
    if (jinyuMap[dm] === p.branch) addHit('금여록(金輿祿)', `${key}:${p.branch}`);
    if (amluMap[dm] === p.branch) addHit('암록(暗祿)', `${key}:${p.branch}`);
    if (jianluMap[dm] === p.branch) addHit('건록/일록(建祿)', `${key}:${p.branch}`);
    if (yangrenMap[dm] === p.branch) addHit('양인살(羊刃煞)', `${key}:${p.branch}`);
    if (feirenMap[dm] === p.branch) addHit('비인살(飛刃煞)', `${key}:${p.branch}`);
    if (hongyanMap[dm] === p.branch) addHit('홍염살(紅艶煞)', `${key}:${p.branch}`);

    if (yuedeMap[month.branch] === p.stem) addHit('월덕귀인(月德貴人)', `${key}:${p.stem}`);
    if (tiandeMap[month.branch] === p.stem || tiandeMap[month.branch] === p.branch) {
      addHit('천덕귀인(天德貴人)', `${key}:${p.ganZhi}`);
    }

    if (kuigangSet.has(p.ganZhi) && (key === '일주' || key === '시주' || key === '월주')) {
      addHit('괴강살(魁罡煞)', `${key}:${p.ganZhi}`);
    }
    if (baihuSet.has(p.ganZhi)) addHit('백호대살(白虎大煞)', `${key}:${p.ganZhi}`);
    if (key === '일주' && goranSet.has(p.ganZhi)) addHit('고란살(孤鸞煞)', `${key}:${p.ganZhi}`);

    const xz = [];
    if (xuanzhenChars.has(p.stem)) xz.push(p.stem);
    if (xuanzhenChars.has(p.branch)) xz.push(p.branch);
    if (xz.length > 0) addHit('현침살(懸針煞)', `${key}:${xz.join('·')}`);

    if (key !== '연주') {
      if (p.branch === gg.gu) addHit('고신살(孤辰煞)', `${key}:${p.branch}`);
      if (p.branch === gg.gua) addHit('과숙살(寡宿煞)', `${key}:${p.branch}`);
      if (p.branch === sangmunBranch) addHit('상문살(喪門煞)', `${key}:${p.branch}`);
      if (p.branch === jogaekBranch) addHit('조객살(弔客煞)', `${key}:${p.branch}`);
    }
  }

  const yuanjinPairs = [
    ['子', '未'], ['丑', '午'], ['寅', '酉'], ['卯', '申'], ['辰', '亥'], ['巳', '戌'],
  ];
  const guimenPairs = [
    ['子', '酉'], ['丑', '午'], ['寅', '未'], ['卯', '申'], ['辰', '亥'], ['巳', '戌'],
  ];

  for (let i = 0; i < cols.length; i += 1) {
    for (let j = i + 1; j < cols.length; j += 1) {
      const b1 = cols[i].p.branch;
      const b2 = cols[j].p.branch;
      for (const [x, y] of yuanjinPairs) {
        if ((b1 === x && b2 === y) || (b1 === y && b2 === x)) {
          addHit('원진살(怨嗔煞)', `${cols[i].key}(${b1})-${cols[j].key}(${b2})`);
        }
      }
      for (const [x, y] of guimenPairs) {
        if ((b1 === x && b2 === y) || (b1 === y && b2 === x)) {
          addHit('귀문관살(鬼門關煞)', `${cols[i].key}(${b1})-${cols[j].key}(${b2})`);
        }
      }
      if ((b1 === '戌' && b2 === '亥') || (b1 === '亥' && b2 === '戌')) {
        addHit('천라(天羅)', `${cols[i].key}(${b1})-${cols[j].key}(${b2})`);
      }
      if ((b1 === '辰' && b2 === '巳') || (b1 === '巳' && b2 === '辰')) {
        addHit('지망(地網)', `${cols[i].key}(${b1})-${cols[j].key}(${b2})`);
      }
    }
  }

  return hits;
}

/**
 * Stems & Branches Interactions (천간합/충, 지지 육합/삼합/방합/암합/충/형/파/해)
 */
function analyzePillarInteractions(pillars) {
  const cols = [
    { label: '연', p: pillars.year },
    { label: '월', p: pillars.month },
    { label: '일', p: pillars.day },
    { label: '시', p: pillars.hour },
  ];

  const stemCombines = [
    ['甲', '己', '갑기합토(甲己合土)'],
    ['乙', '庚', '을경합금(乙庚合金)'],
    ['丙', '辛', '병신합수(丙辛合水)'],
    ['丁', '壬', '정임합목(丁壬合木)'],
    ['戊', '癸', '무계합화(戊癸合火)'],
  ];
  const stemClashes = [
    ['甲', '庚', '갑경충(甲庚沖)'],
    ['乙', '辛', '을신충(乙辛沖)'],
    ['丙', '壬', '병임충(丙壬沖)'],
    ['丁', '癸', '정계충(丁癸沖)'],
  ];

  const liuHe = [
    ['子', '丑', '자축합토(子丑六合土)'],
    ['寅', '亥', '인해합목(寅亥六合木)'],
    ['卯', '戌', '묘술합화(卯戌六合火)'],
    ['辰', '酉', '진유합금(辰酉六合金)'],
    ['巳', '申', '사신합수(巳申六合水)'],
    ['午', '未', '오미합화토(午未六合)'],
  ];
  const anHe = [
    ['寅', '丑', '인축암합(寅丑暗合)'],
    ['午', '亥', '오해암합(午亥暗合)'],
    ['卯', '申', '묘신암합(卯申暗合)'],
    ['子', '巳', '자사암합(子巳暗合)'],
  ];
  const liuPo = [
    ['子', '酉', '자유파(子酉破)'],
    ['午', '卯', '오묘파(午卯破)'],
    ['寅', '亥', '인해파(寅亥破)'],
    ['巳', '申', '사신파(巳申破)'],
    ['辰', '丑', '진축파(辰丑破)'],
    ['戌', '未', '술미파(戌未破)'],
  ];
  const liuHai = [
    ['子', '未', '자미해(子未害)'],
    ['丑', '午', '축오해(丑午害)'],
    ['寅', '巳', '인사해(寅巳害)'],
    ['卯', '辰', '묘진해(卯辰害)'],
    ['申', '亥', '신해해(申亥害)'],
    ['酉', '戌', '유술해(酉戌害)'],
  ];
  const xingPairs = [
    ['寅', '巳', '인사형(寅巳刑·무은지형)'],
    ['巳', '申', '사신형(巳申刑·무은지형)'],
    ['寅', '申', '인신형(寅申刑·무은지형)'],
    ['丑', '戌', '축술형(丑戌刑·지세지형)'],
    ['戌', '未', '술미형(戌未刑·지세지형)'],
    ['丑', '未', '축미형(丑未刑·지세지형)'],
    ['子', '卯', '자묘형(子卯刑·무례지형)'],
  ];
  const selfXing = new Set(['辰', '午', '酉', '亥']);

  const stemHits = [];
  const branchCombines = [];
  const branchClashes = [];
  const branchXingPoHai = [];

  for (let i = 0; i < cols.length; i += 1) {
    for (let j = i + 1; j < cols.length; j += 1) {
      const s1 = cols[i].p.stem;
      const s2 = cols[j].p.stem;
      const b1 = cols[i].p.branch;
      const b2 = cols[j].p.branch;
      const tag = `${cols[i].label}-${cols[j].label}`;

      for (const [x, y, name] of stemCombines) {
        if ((s1 === x && s2 === y) || (s1 === y && s2 === x)) stemHits.push(`${tag} ${name}`);
      }
      for (const [x, y, name] of stemClashes) {
        if ((s1 === x && s2 === y) || (s1 === y && s2 === x)) stemHits.push(`${tag} ${name}`);
      }
      for (const [x, y, name] of liuHe) {
        if ((b1 === x && b2 === y) || (b1 === y && b2 === x)) branchCombines.push(`${tag} ${name}`);
      }
      for (const [x, y, name] of anHe) {
        if ((b1 === x && b2 === y) || (b1 === y && b2 === x)) branchCombines.push(`${tag} ${name}`);
      }
      if (BRANCH_INFO[b1].clash === b2) {
        branchClashes.push(`${tag} ${b1}${b2}충(${BRANCH_INFO[b1].ko}${BRANCH_INFO[b2].ko}沖)`);
      }
      for (const [x, y, name] of xingPairs) {
        if ((b1 === x && b2 === y) || (b1 === y && b2 === x)) branchXingPoHai.push(`${tag} ${name}`);
      }
      if (b1 === b2 && selfXing.has(b1)) {
        branchXingPoHai.push(`${tag} ${b1}${b2}자형(${BRANCH_INFO[b1].ko}${BRANCH_INFO[b2].ko}自刑)`);
      }
      for (const [x, y, name] of liuPo) {
        if ((b1 === x && b2 === y) || (b1 === y && b2 === x)) branchXingPoHai.push(`${tag} ${name}`);
      }
      for (const [x, y, name] of liuHai) {
        if ((b1 === x && b2 === y) || (b1 === y && b2 === x)) branchXingPoHai.push(`${tag} ${name}`);
      }
    }
  }

  const branchPositions = BRANCHES.reduce((acc, b) => {
    acc[b] = cols.filter((c) => c.p.branch === b).map((c) => c.label);
    return acc;
  }, {});

  const sanheGroups = [
    { trio: ['申', '子', '辰'], center: '子', name: '신자진 삼합 수국(申子辰合水)' },
    { trio: ['亥', '卯', '未'], center: '卯', name: '해묘미 삼합 목국(亥卯未合木)' },
    { trio: ['寅', '午', '戌'], center: '午', name: '인오술 삼합 화국(寅午戌合火)' },
    { trio: ['巳', '酉', '丑'], center: '酉', name: '사유축 삼합 금국(巳酉丑合金)' },
  ];
  for (const g of sanheGroups) {
    const present = g.trio.filter((b) => branchPositions[b].length > 0);
    if (present.length === 3) {
      branchCombines.push(`${g.name} [전합 성립]`);
    } else if (present.length === 2 && present.includes(g.center)) {
      branchCombines.push(`${present.join('')} 반합(${g.name.split(' ')[1]} 반합 — 왕지 ${g.center} 포함)`);
    }
  }

  const fangheGroups = [
    { trio: ['寅', '卯', '辰'], name: '인묘진 방합 동방목국(寅卯辰方木)' },
    { trio: ['巳', '午', '未'], name: '사오미 방합 남방화국(巳午未方火)' },
    { trio: ['申', '酉', '戌'], name: '신유술 방합 서방금국(申酉戌方金)' },
    { trio: ['亥', '子', '丑'], name: '해자축 방합 북방수국(亥子丑方水)' },
  ];
  for (const g of fangheGroups) {
    if (g.trio.every((b) => branchPositions[b].length > 0)) {
      branchCombines.push(`${g.name} [전합 성립]`);
    }
  }

  if (['寅', '巳', '申'].every((b) => branchPositions[b].length > 0)) {
    branchXingPoHai.unshift('인사신 삼형 전성(寅巳申 三刑 全)');
  }
  if (['丑', '戌', '未'].every((b) => branchPositions[b].length > 0)) {
    branchXingPoHai.unshift('축술미 삼형 전성(丑戌未 三刑 全)');
  }

  return {
    stemHits,
    branchCombines,
    branchClashes,
    branchXingPoHai,
  };
}

export const sajuEngine = {
  defaultOptions: {},

  compute(ctx) {
    const s = ctx.natalSolar;
    const pillars = computeExactFourPillars(s);
    const dm = pillars.day.stem;

    const jieInfo = findBoundingJieTerms(s);

    const isYangYear = STEM_INFO[pillars.year.stem].yinYang === '양';
    const isMale = ctx.gender === 'M';
    const isForward = (isYangYear && isMale) || (!isYangYear && !isMale);

    const birthUtcMs = s.utcDate.getTime();
    const diffMs = isForward
      ? Math.max(0, jieInfo.nextUtcMs - birthUtcMs)
      : Math.max(0, birthUtcMs - jieInfo.prevUtcMs);
    const diffDays = diffMs / 86400000;
    const exactDaYunYears = diffDays / 3.0;
    const daYunStartAge = Math.max(1, Math.round(exactDaYunYears));
    const wholeY = Math.floor(exactDaYunYears);
    const remMonths = Math.floor((exactDaYunYears - wholeY) * 12);
    const remDays = Math.round(((exactDaYunYears - wholeY) * 12 - remMonths) * 30);

    const daYunList = [];
    for (let idx = 1; idx <= 10; idx += 1) {
      const step = isForward ? idx : -idx;
      const sIdx = (pillars.month.stemIdx + step + 100) % 10;
      const bIdx = (pillars.month.branchIdx + step + 120) % 12;
      const stem = STEMS[sIdx];
      const branch = BRANCHES[bIdx];
      const ganZhi = `${stem}${branch}`;
      const startAge = daYunStartAge + (idx - 1) * 10;
      const endAge = startAge + 9;
      const startYear = pillars.solarYear + startAge - 1;
      daYunList.push({
        order: idx,
        startAge,
        endAge,
        startYear,
        endYear: startYear + 9,
        stem,
        branch,
        ganZhi,
        stemTenGod: getTenGod(dm, stem),
        branchTenGod: getBranchTenGod(dm, branch),
        stage12: getTwelveStage(dm, branch),
        nayin: NAYIN_MAP[ganZhi] || '-',
      });
    }

    const targetPillars = computeExactFourPillars(ctx.horarySolar);
    const seunYear = targetPillars.solarYear;
    const seunPillar = targetPillars.year;
    const firstMonthStemIdx = ((seunPillar.stemIdx % 5) * 2 + 2) % 10;
    const monthlyLuck = [];
    for (let m = 0; m < 12; m += 1) {
      const sIdx = (firstMonthStemIdx + m) % 10;
      const bIdx = (2 + m) % 12;
      const stem = STEMS[sIdx];
      const branch = BRANCHES[bIdx];
      const ganZhi = `${stem}${branch}`;
      monthlyLuck.push(
        `절기${m + 1}월(${branch}월): ${ganZhi} [천간:${getTenGod(dm, stem)} / 지지:${getBranchTenGod(dm, branch)} / ${getTwelveStage(dm, branch)}]`
      );
    }

    const elemCounts8 = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    const elemCountsHidden = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    for (const col of [pillars.year, pillars.month, pillars.day, pillars.hour]) {
      elemCounts8[STEM_INFO[col.stem].element] += 1;
      elemCounts8[BRANCH_INFO[col.branch].element] += 1;
      for (const h of HIDDEN_STEMS_MAP[col.branch]) {
        elemCountsHidden[STEM_INFO[h.stem].element] += 1;
      }
    }

    const yearKong = getXunKongBranches(pillars.year.stem, pillars.year.branch);
    const dayKong = getXunKongBranches(pillars.day.stem, pillars.day.branch);
    const activeDaYun =
      daYunList.find((dy) => seunYear >= dy.startYear && seunYear <= dy.endYear) || null;

    const dayKongEvalByIdx = {};
    const yearKongEvalByIdx = {};
    const kongHitCols = [];
    const yearKongHitCols = [];
    for (let pIdx = 0; pIdx < 4; pIdx += 1) {
      const dRes = resolveSajuPillarVoid({
        targetIdx: pIdx,
        kongBranches: dayKong,
        kongTypeLabel: '일공망',
        pillars,
        hiddenStemsMap: HIDDEN_STEMS_MAP,
        activeDaYun,
        seunPillar,
        seunYear,
      });
      if (dRes) {
        dayKongEvalByIdx[pIdx] = dRes;
        kongHitCols.push(dRes.fullText);
      }
      const yRes = resolveSajuPillarVoid({
        targetIdx: pIdx,
        kongBranches: yearKong,
        kongTypeLabel: '연공망',
        pillars,
        hiddenStemsMap: HIDDEN_STEMS_MAP,
        activeDaYun,
        seunPillar,
        seunYear,
      });
      if (yRes) {
        yearKongEvalByIdx[pIdx] = yRes;
        yearKongHitCols.push(yRes.fullText);
      }
    }

    const shenshaHits = analyzeAllShensha(pillars);
    const interactions = analyzePillarInteractions(pillars);

    const formatPillarLine = (title, col, pIdx, isDayMaster = false) => {
      const sMeta = STEM_INFO[col.stem];
      const bMeta = BRANCH_INFO[col.branch];
      const sGod = isDayMaster ? '본원(일간/日干)' : getTenGod(dm, col.stem);
      const bGod = getBranchTenGod(dm, col.branch);
      const kongTags = [];
      if (dayKongEvalByIdx[pIdx]) kongTags.push(dayKongEvalByIdx[pIdx].shortTag);
      if (yearKongEvalByIdx[pIdx]) kongTags.push(yearKongEvalByIdx[pIdx].shortTag);
      const kongClause = kongTags.length > 0 ? ` / ${kongTags.join(', ')}` : '';
      return `- ${title}: ${col.ganZhi}(${col.ko}) | 천간: ${col.stem}(${sMeta.ko}·${sMeta.yinYang}${sMeta.elementKo}[${sMeta.element}] / 십성: ${sGod}) | 지지: ${col.branch}(${bMeta.ko}·${bMeta.yinYang}${bMeta.elementKo}[${bMeta.element}] / 본기십성: ${bGod}${kongClause})`;
    };

    const formatHiddenLine = (title, branch) => {
      const items = HIDDEN_STEMS_MAP[branch].map(
        (h) =>
          `${h.role} ${h.stem}(${STEM_INFO[h.stem].ko}${STEM_INFO[h.stem].elementKo}, ${h.days}일 → ${getTenGod(dm, h.stem)})`
      );
      return `  · ${title}(${branch}): ${items.join(' / ')}`;
    };

    const lines = [
      `사주명리 (四柱命理 / Four Pillars of Destiny — BaZi)`,
      `- 성별: ${ctx.genderLabel}`,
      `- 관측/출생 지점: ${ctx.geo.label} (위도 ${ctx.geo.latitude.toFixed(4)}°, 경도 ${ctx.geo.longitude.toFixed(4)}°, ${s.formatted.utcOffsetLabel})`,
      `- 입력 출생 표준시: ${s.formatted.civil}`,
      `- 진태양시 보정 시각: ${s.formatted.trueSolar} (총 보정 ${s.formatted.rawTotalOffsetKo} = 경도 ${s.formatted.longitudeOffsetKo} + 균시차 ${s.formatted.equationOfTimeKo} | 자동보정: ${ctx.useTrueSolarTime ? 'ON [적용됨]' : 'OFF [표준시 사용]'})`,
      `- 최종 명식 적용 시각 및 자시 기준: ${s.formatted.effective} (${s.ziResolution.subPeriodLabel}, 설정: ${ctx.ziHourMode})`,
      `- 음력 생년월일: 음력 ${pillars.lunar.label} (${pillars.lunar.monthInChinese}월 ${pillars.lunar.dayInChinese})`,
      `- 절입(節入) 시각 정보 (${s.formatted.utcOffsetLabel} 기준): 이전 절기 [${jieInfo.prevName} ${jieInfo.prevLocalStr}] ~ 다음 절기 [${jieInfo.nextName} ${jieInfo.nextLocalStr}] (태양 시황경 λ☉ = ${s.astronomy.sunApparentLongitude.toFixed(4)}°)`,
      ``,
      `[사주 원국 4기둥 (四柱原局)]`,
      formatPillarLine('연주(年柱 · 조상/초년)', pillars.year, 0),
      formatPillarLine('월주(月柱 · 부모/사회/월령)', pillars.month, 1),
      formatPillarLine('일주(日柱 · 본인/배우자)', pillars.day, 2, true),
      formatPillarLine('시주(時柱 · 자녀/말년/결실)', pillars.hour, 3),
      `- 원국 8글자 오행 분포: 목(木) ${elemCounts8.木}개, 화(火) ${elemCounts8.火}개, 토(土) ${elemCounts8.土}개, 금(金) ${elemCounts8.金}개, 수(水) ${elemCounts8.水}개 (지장간 합산 시: 木${elemCountsHidden.木}·火${elemCountsHidden.火}·土${elemCountsHidden.土}·金${elemCountsHidden.金}·水${elemCountsHidden.水})`,
      ``,
      `[지장간(支藏干) 및 지장간 십성 전수 내역]`,
      formatHiddenLine('연지', pillars.year.branch),
      formatHiddenLine('월지', pillars.month.branch),
      formatHiddenLine('일지', pillars.day.branch),
      formatHiddenLine('시지', pillars.hour.branch),
      ``,
      `[12운성(十二運星) 및 납음오행(納音五行)]`,
      `- 연주(${pillars.year.ganZhi}): 일간(${dm})기준 12운성 [${getTwelveStage(dm, pillars.year.branch)}] (자좌운성: ${getTwelveStage(pillars.year.stem, pillars.year.branch)}) | 납음: ${NAYIN_MAP[pillars.year.ganZhi]}`,
      `- 월주(${pillars.month.ganZhi}): 일간(${dm})기준 12운성 [${getTwelveStage(dm, pillars.month.branch)}] (자좌운성: ${getTwelveStage(pillars.month.stem, pillars.month.branch)}) | 납음: ${NAYIN_MAP[pillars.month.ganZhi]}`,
      `- 일주(${pillars.day.ganZhi}): 일간(${dm})기준 12운성 [${getTwelveStage(dm, pillars.day.branch)}] (일지 자좌운성) | 납음: ${NAYIN_MAP[pillars.day.ganZhi]}`,
      `- 시주(${pillars.hour.ganZhi}): 일간(${dm})기준 12운성 [${getTwelveStage(dm, pillars.hour.branch)}] (자좌운성: ${getTwelveStage(pillars.hour.stem, pillars.hour.branch)}) | 납음: ${NAYIN_MAP[pillars.hour.ganZhi]}`,
      ``,
      `[공망(旬空) · 12신살 · 주요 길신/흉살 전수 판정]`,
      `- 공망(旬空): 일공망 [${dayKong.join(', ')}] (원국 내 일공망 해당 지지: ${kongHitCols.length > 0 ? kongHitCols.join(' / ') : '없음'}) / 연공망 [${yearKong.join(', ')}] (원국 내 연공망 해당 지지: ${yearKongHitCols.length > 0 ? yearKongHitCols.join(' / ') : '없음'})`,
      `- 연지(${pillars.year.branch}) 기준 12신살: 연지=${getTwelveShensha(pillars.year.branch, pillars.year.branch)}, 월지=${getTwelveShensha(pillars.year.branch, pillars.month.branch)}, 일지=${getTwelveShensha(pillars.year.branch, pillars.day.branch)}, 시지=${getTwelveShensha(pillars.year.branch, pillars.hour.branch)}`,
      `- 일지(${pillars.day.branch}) 기준 12신살: 연지=${getTwelveShensha(pillars.day.branch, pillars.year.branch)}, 월지=${getTwelveShensha(pillars.day.branch, pillars.month.branch)}, 일지=${getTwelveShensha(pillars.day.branch, pillars.day.branch)}, 시지=${getTwelveShensha(pillars.day.branch, pillars.hour.branch)}`,
      `- 길신 및 흉살 전수 목록 (${shenshaHits.length}건): ${shenshaHits.length > 0 ? shenshaHits.join(', ') : '해당 없음'}`,
      ``,
      `[원국 내 합·충·형·파·해(合沖刑破害) 성립 관계]`,
      `- 천간 합/충: ${interactions.stemHits.length > 0 ? interactions.stemHits.join(', ') : '성립 없음'}`,
      `- 지지 육합/삼합/방합/암합: ${interactions.branchCombines.length > 0 ? interactions.branchCombines.join(', ') : '성립 없음'}`,
      `- 지지 육충(沖): ${interactions.branchClashes.length > 0 ? interactions.branchClashes.join(', ') : '성립 없음'}`,
      `- 지지 형/파/해(刑·破·害): ${interactions.branchXingPoHai.length > 0 ? interactions.branchXingPoHai.join(', ') : '성립 없음'}`,
      ``,
      `[대운(大運) 전체 리스트 — ${isForward ? '순행(順行: 양남음녀)' : '역행(逆行: 음남양녀)'} · 대운수 ${daYunStartAge}세 (정밀 절입차 ${diffDays.toFixed(2)}일 → 약 ${wholeY}년 ${remMonths}개월 ${remDays}일)]`,
    ];

    for (const dy of daYunList) {
      lines.push(
        `- 제${String(dy.order).padStart(2, '0')}대운: ${dy.startAge}~${dy.endAge}세 (${dy.startYear}~${dy.endYear}년) | ${dy.ganZhi} | 천간십성: ${dy.stemTenGod} · 지지십성: ${dy.branchTenGod} | 12운성: ${dy.stage12} | 납음: ${dy.nayin}`
      );
    }

    lines.push(``);
    lines.push(`[기준 시점(${seunYear}년) 세운(歲運) 및 절기 1~12월 월운(月運) 간지·십성]`);
    lines.push(
      `- ${seunYear}년 세운(연운): ${seunPillar.ganZhi}(${seunPillar.ko}) | 천간십성: ${getTenGod(dm, seunPillar.stem)} · 지지십성: ${getBranchTenGod(dm, seunPillar.branch)} | 12운성: ${getTwelveStage(dm, seunPillar.branch)} | 납음: ${NAYIN_MAP[seunPillar.ganZhi]}`
    );
    for (const ml of monthlyLuck) {
      lines.push(`  · ${ml}`);
    }

    return lines.join('\n');
  },
};

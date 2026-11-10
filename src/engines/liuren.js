import { refreshHoraryNow } from '../core/state.js';
import {
  BRANCHES,
  BRANCH_INFO,
  ELEMENT_CONTROLS,
  ELEMENT_GENERATES,
  STEMS,
  STEM_INFO,
  computeExactFourPillars,
  getSixRelative,
} from './hexagramsData.js';
import { getXunKongBranches } from './saju.js';
import {
  checkLiurenMiddleVoidBypass,
  evaluateLiurenPalaceVoid,
} from './voidResolver.js';

/**
 * 12 Monthly Generals (월장 月將 — 중기[中氣] 태양황경 기준 교체)
 * 우수(330°)~춘분(0°): 亥(등명), 춘분(0°)~곡우(30°): 戌(하괴), ..., 대한(300°)~우수(330°): 子(신후)
 */
const YUEJIANG_BY_SLICE = [
  { startLon: 0, endLon: 30, zhongqi: '춘분(春分 0°)', branch: '戌', nameKo: '하괴', nameHanja: '河魁' },
  { startLon: 30, endLon: 60, zhongqi: '곡우(穀雨 30°)', branch: '酉', nameKo: '종괴', nameHanja: '從魁' },
  { startLon: 60, endLon: 90, zhongqi: '소만(小滿 60°)', branch: '申', nameKo: '전송', nameHanja: '傳送' },
  { startLon: 90, endLon: 120, zhongqi: '하지(夏至 90°)', branch: '未', nameKo: '소길', nameHanja: '小吉' },
  { startLon: 120, endLon: 150, zhongqi: '대서(大暑 120°)', branch: '午', nameKo: '승광', nameHanja: '勝光' },
  { startLon: 150, endLon: 180, zhongqi: '처서(處暑 150°)', branch: '巳', nameKo: '태을', nameHanja: '太乙' },
  { startLon: 180, endLon: 210, zhongqi: '추분(秋分 180°)', branch: '辰', nameKo: '천강', nameHanja: '天罡' },
  { startLon: 210, endLon: 240, zhongqi: '상강(霜降 210°)', branch: '卯', nameKo: '태충', nameHanja: '太衝' },
  { startLon: 240, endLon: 270, zhongqi: '소설(小雪 240°)', branch: '寅', nameKo: '공조', nameHanja: '功曹' },
  { startLon: 270, endLon: 300, zhongqi: '동지(冬至 270°)', branch: '丑', nameKo: '대길', nameHanja: '大吉' },
  { startLon: 300, endLon: 330, zhongqi: '대한(大寒 300°)', branch: '子', nameKo: '신후', nameHanja: '神後' },
  { startLon: 330, endLon: 360, zhongqi: '우수(雨水 330°)', branch: '亥', nameKo: '등명', nameHanja: '登明' },
];

const YUEJIANG_BY_BRANCH = Object.fromEntries(
  YUEJIANG_BY_SLICE.map((y) => [y.branch, `${y.nameKo}(${y.nameHanja})`])
);

/**
 * 10 Heavenly Stems Parasitic Palaces (십간 기궁 十干寄宮)
 */
const STEM_GIGUNG = {
  甲: '寅',
  乙: '辰',
  丙: '巳',
  丁: '未',
  戊: '巳',
  己: '未',
  庚: '申',
  辛: '戌',
  壬: '亥',
  癸: '丑',
};

const GIGUNG_STEMS_BY_BRANCH = {
  子: [],
  丑: ['癸'],
  寅: ['甲'],
  卯: [],
  辰: ['乙'],
  巳: ['丙', '戊'],
  午: [],
  未: ['丁', '己'],
  申: ['庚'],
  酉: [],
  戌: ['辛'],
  亥: ['壬'],
};

const FIVE_COMBINE_PARTNER = {
  甲: '己',
  己: '甲',
  乙: '庚',
  庚: '乙',
  丙: '辛',
  辛: '丙',
  丁: '壬',
  壬: '丁',
  戊: '癸',
  癸: '戊',
};

/**
 * 12 Heavenly Generals (십이천장 十二天將)
 */
const TWELVE_GENERALS = [
  { ko: '귀인', hanja: '貴人', base: '己丑土', auspicious: '대길' },
  { ko: '등사', hanja: '螣蛇', base: '丁巳火', auspicious: '흉' },
  { ko: '주작', hanja: '朱雀', base: '丙午火', auspicious: '구설·문서' },
  { ko: '육합', hanja: '六合', base: '乙卯木', auspicious: '길' },
  { ko: '구진', hanja: '勾陳', base: '戊辰土', auspicious: '흉·지체' },
  { ko: '청룡', hanja: '靑龍', base: '甲寅木', auspicious: '대길' },
  { ko: '천공', hanja: '天空', base: '戊戌土', auspicious: '허망·문서' },
  { ko: '백호', hanja: '白虎', base: '庚申金', auspicious: '대흉·질병' },
  { ko: '태상', hanja: '太常', base: '己未土', auspicious: '길·의식' },
  { ko: '현무', hanja: '玄武', base: '癸亥水', auspicious: '흉·실물' },
  { ko: '태음', hanja: '太陰', base: '辛酉金', auspicious: '길·음조' },
  { ko: '천후', hanja: '天后', base: '壬子水', auspicious: '길·은혜' },
];

/**
 * Guiren Mnemonics:
 * - 'tongyong' (갑무경우양 — 육임대전 통용 정통): 낮 丑·子·亥·巳·午 / 밤 未·申·酉·卯·寅
 * - 'zhinan' (갑양무경우 — 대육임지남결): 갑 낮未/밤丑, 무경 낮丑/밤未, 을 낮申/밤子, 기 낮子/밤申, 병 낮酉/밤亥, 정 낮亥/밤酉, 임 낮卯/밤巳, 계 낮巳/밤卯, 신 낮午/밤寅
 */
const GUIREN_TABLES = {
  tongyong: {
    day: { 甲: '丑', 戊: '丑', 庚: '丑', 乙: '子', 己: '子', 丙: '亥', 丁: '亥', 壬: '巳', 癸: '巳', 辛: '午' },
    night: { 甲: '未', 戊: '未', 庚: '未', 乙: '申', 己: '申', 丙: '酉', 丁: '酉', 壬: '卯', 癸: '卯', 辛: '寅' },
  },
  zhinan: {
    day: { 甲: '未', 戊: '丑', 庚: '丑', 乙: '申', 己: '子', 丙: '酉', 丁: '亥', 壬: '卯', 癸: '巳', 辛: '午' },
    night: { 甲: '丑', 戊: '未', 庚: '未', 乙: '子', 己: '申', 丙: '亥', 丁: '酉', 壬: '巳', 癸: '卯', 辛: '寅' },
  },
};

const XING_NEXT = {
  寅: '巳',
  巳: '申',
  申: '寅',
  丑: '戌',
  戌: '未',
  未: '丑',
  子: '卯',
  卯: '子',
  辰: '辰',
  午: '午',
  酉: '酉',
  亥: '亥',
};

const SELF_XING_SET = new Set(['辰', '午', '酉', '亥']);

function getYima(branch) {
  if (['申', '子', '辰'].includes(branch)) return '寅';
  if (['寅', '午', '戌'].includes(branch)) return '申';
  if (['巳', '酉', '丑'].includes(branch)) return '亥';
  return '巳';
}

function getTaohua(branch) {
  if (['申', '子', '辰'].includes(branch)) return '酉';
  if (['寅', '午', '戌'].includes(branch)) return '卯';
  if (['巳', '酉', '丑'].includes(branch)) return '午';
  return '子';
}

function resolveYuejiang(sunLon) {
  const norm = ((sunLon % 360) + 360) % 360;
  return (
    YUEJIANG_BY_SLICE.find((s) => norm >= s.startLon && norm < s.endLon) ||
    YUEJIANG_BY_SLICE[0]
  );
}

/**
 * Computes Shehai (섭해 涉害) depth for a candidate lesson
 */
function calcShehaiDepth(candidate, earthUnderFn) {
  const topBranch = candidate.top;
  const topEl = BRANCH_INFO[topBranch].element;
  const seatEarth = earthUnderFn(topBranch);
  const startIdx = BRANCHES.indexOf(seatEarth);
  const endIdx = BRANCHES.indexOf(topBranch);
  const steps = (endIdx - startIdx + 12) % 12;

  let count = 0;
  for (let s = 0; s <= steps; s += 1) {
    const eb = BRANCHES[(startIdx + s) % 12];
    const ebEl = BRANCH_INFO[eb].element;
    const hostedStems = GIGUNG_STEMS_BY_BRANCH[eb] || [];

    if (candidate.relation === 'XIA_ZEI_SHANG') {
      // 하적상: 지반 본기 및 기궁 천간이 상신을 극하는 횟수 합산
      if (ELEMENT_CONTROLS[ebEl] === topEl) count += 1;
      for (const st of hostedStems) {
        if (ELEMENT_CONTROLS[STEM_INFO[st].element] === topEl) count += 1;
      }
    } else {
      // 상극하: 상신이 지반 본기 및 기궁 천간을 극하는 횟수 합산
      if (ELEMENT_CONTROLS[topEl] === ebEl) count += 1;
      for (const st of hostedStems) {
        if (ELEMENT_CONTROLS[topEl] === STEM_INFO[st].element) count += 1;
      }
    }
  }

  let seatRank = 1; // 계(季: 辰戌丑未)
  if (['寅', '申', '巳', '亥'].includes(seatEarth)) seatRank = 3; // 맹(孟 — 견기)
  else if (['子', '午', '卯', '酉'].includes(seatEarth)) seatRank = 2; // 중(仲 — 찰미)

  return { count, seatEarth, seatRank };
}

/**
 * Resolves Three Transmissions (삼전 三傳) & Lesson Pattern (과체 課體) via 9宗門法
 */
function resolveNineMethods(lessons, dayStem, dayBranch, offset, heavenOf, earthUnder) {
  const isYangDay = STEM_INFO[dayStem].yinYang === '양';
  const dayEl = STEM_INFO[dayStem].element;
  const k1 = lessons[0].top;
  const k2 = lessons[1].top;
  const k3 = lessons[2].top;
  const k4 = lessons[3].top;

  // Evaluate direct control inside the 4 lessons
  const xiaZeiRaw = [];
  const shangKeRaw = [];
  for (const ls of lessons) {
    const topEl = BRANCH_INFO[ls.top].element;
    const botEl = ls.bottomElement;
    if (ELEMENT_CONTROLS[botEl] === topEl) {
      xiaZeiRaw.push({ ...ls, relation: 'XIA_ZEI_SHANG' });
    } else if (ELEMENT_CONTROLS[topEl] === botEl) {
      shangKeRaw.push({ ...ls, relation: 'SHANG_KE_XIA' });
    }
  }

  const dedupByTop = (arr) => {
    const seen = new Set();
    const out = [];
    for (const item of arr) {
      if (!seen.has(item.top)) {
        seen.add(item.top);
        out.push(item);
      }
    }
    return out;
  };

  // 1. 복음과 (伏吟課): 월장 === 점시 (offset === 0)
  if (offset === 0) {
    let chu;
    let zhong;
    let mo;
    let subName;

    const ctrlPool = xiaZeiRaw.length > 0 ? dedupByTop(xiaZeiRaw) : dedupByTop(shangKeRaw);
    if (ctrlPool.length > 0) {
      chu = ctrlPool[0].top;
      subName = '복음 · 불비/자임 유극격(伏吟有剋)';
      if (SELF_XING_SET.has(chu)) {
        zhong = chu === k1 ? k3 : k1;
      } else {
        zhong = XING_NEXT[chu];
      }
    } else {
      chu = isYangDay ? k1 : k3;
      subName = isYangDay ? '복음 · 자임과(自任課 — 무극 양일)' : '복음 · 자신과(自信課 — 무극 음일)';
      if (SELF_XING_SET.has(chu)) {
        zhong = isYangDay ? k3 : k1;
      } else {
        zhong = XING_NEXT[chu];
      }
    }

    if (SELF_XING_SET.has(zhong) || XING_NEXT[zhong] === chu) {
      mo = BRANCH_INFO[zhong].clash;
      if (XING_NEXT[zhong] === chu) subName += ' · 두전격(杜傳格 — 중전 호형으로 충 취용)';
    } else {
      mo = XING_NEXT[zhong];
    }

    return {
      methodFamily: '복음법(伏吟法)',
      keTiName: subName,
      transmissions: [chu, zhong, mo],
    };
  }

  // Helper to resolve standard Zeike / Biyong / Shehai from direct control pool
  const resolveDirectControlWinner = (pool, isXiaZei) => {
    if (pool.length === 1) {
      const winner = pool[0];
      return {
        winner,
        methodFamily: '적과법(賊課法)',
        keTiName: isXiaZei
          ? `시입과 · 중심과(始入課 · 重審課 — ${winner.idx}과 하적상 단독 발용)`
          : `원수과(元首課 — ${winner.idx}과 상극하 단독 발용)`,
      };
    }

    const dayYinYang = STEM_INFO[dayStem].yinYang;
    const samePolarity = pool.filter((c) => BRANCH_INFO[c.top].yinYang === dayYinYang);

    if (samePolarity.length === 1) {
      const winner = samePolarity[0];
      return {
        winner,
        methodFamily: '비과법(比用法)',
        keTiName: `지일과(知一課 · 比用課 — 복수 ${isXiaZei ? '하적상' : '상극하'} 중 일간[${dayStem}·${dayYinYang}] 동기 ${winner.idx}과 취용)`,
      };
    }

    // 섭해법 (涉害法)
    const shehaiPool = samePolarity.length >= 2 ? samePolarity : pool;
    const scored = shehaiPool.map((c) => {
      const sh = calcShehaiDepth(c, earthUnder);
      const daySidePriority = isYangDay
        ? c.idx <= 2 ? 1 : 0
        : c.idx >= 3 ? 1 : 0;
      return { ...c, sh, daySidePriority };
    });

    scored.sort((a, b) => {
      if (b.sh.count !== a.sh.count) return b.sh.count - a.sh.count;
      if (b.sh.seatRank !== a.sh.seatRank) return b.sh.seatRank - a.sh.seatRank;
      if (b.daySidePriority !== a.daySidePriority) return b.daySidePriority - a.daySidePriority;
      return a.idx - b.idx;
    });

    const topWinner = scored[0];
    const second = scored[1];
    let subTag = `섭해 깊이 최다(${topWinner.sh.count}중)`;
    if (second && topWinner.sh.count === second.sh.count) {
      if (topWinner.sh.seatRank === 3 && topWinner.sh.seatRank > second.sh.seatRank) {
        subTag = `견기과(見機課 — 섭해 동수[${topWinner.sh.count}], 지반 사맹[${topWinner.sh.seatEarth}] 선취)`;
      } else if (topWinner.sh.seatRank === 2 && topWinner.sh.seatRank > second.sh.seatRank) {
        subTag = `찰미과(察微課 — 섭해 동수[${topWinner.sh.count}], 지반 사중[${topWinner.sh.seatEarth}] 선취)`;
      } else {
        subTag = `복본/철하과(復本/綴瑕課 — 섭해 동수[${topWinner.sh.count}], ${isYangDay ? '양일 일간상' : '음일 일지상'} 선취)`;
      }
    }

    return {
      winner: topWinner,
      methodFamily: '섭해법(涉害法)',
      keTiName: `섭해과(涉害課 — ${subTag})`,
    };
  };

  // 2. 반음과 (反吟課): 월장과 점시가 6충 (offset === 6)
  if (offset === 6) {
    const activeCtrl = xiaZeiRaw.length > 0 ? dedupByTop(xiaZeiRaw) : dedupByTop(shangKeRaw);
    if (activeCtrl.length > 0) {
      const res = resolveDirectControlWinner(activeCtrl, xiaZeiRaw.length > 0);
      const chu = res.winner.top;
      const zhong = heavenOf(chu);
      const mo = heavenOf(zhong);
      return {
        methodFamily: '반음법(反吟法)',
        keTiName: `반음 · 무의과(反吟 · 無依課 — 유극 반음, ${res.keTiName})`,
        transmissions: [chu, zhong, mo],
      };
    }
    const chu = getYima(dayBranch);
    return {
      methodFamily: '반음법(反吟法)',
      keTiName: `반음 · 정란차과(反吟 · 井欄射課 — 무극 반음, 일지[${dayBranch}] 역마[${chu}] 발용)`,
      transmissions: [chu, k3, k1],
    };
  }

  // 3 ~ 5. 적과 / 비과 / 섭해 (표준 상하 유극)
  if (xiaZeiRaw.length > 0 || shangKeRaw.length > 0) {
    const isXiaZei = xiaZeiRaw.length > 0;
    const pool = isXiaZei ? dedupByTop(xiaZeiRaw) : dedupByTop(shangKeRaw);
    const res = resolveDirectControlWinner(pool, isXiaZei);
    const chu = res.winner.top;
    const zhong = heavenOf(chu);
    const mo = heavenOf(zhong);
    return {
      methodFamily: res.methodFamily,
      keTiName: res.keTiName,
      transmissions: [chu, zhong, mo],
    };
  }

  // 9. 팔전과 (八專課): 일간 기궁 === 일지 (사과가 2과로 중첩되고 상하 무극 — 팔전일은 요극 불용)
  if (STEM_GIGUNG[dayStem] === dayBranch) {
    if (isYangDay) {
      const chu = BRANCHES[(BRANCHES.indexOf(k1) + 2) % 12];
      return {
        methodFamily: '팔전법(八專法)',
        keTiName: `팔전과(八專課 — 간지동위[${dayStem}${dayBranch}] 양일 1과 상신[${k1}] 순행 3위 발용)`,
        transmissions: [chu, k1, k1],
      };
    }
    const chu = BRANCHES[(BRANCHES.indexOf(k4) - 2 + 12) % 12];
    return {
      methodFamily: '팔전법(八專法)',
      keTiName: `팔전과(八專課 — 간지동위[${dayStem}${dayBranch}] 음일 4과 상신[${k4}] 역행 3위 발용)`,
      transmissions: [chu, k1, k1],
    };
  }

  // 6. 요극과 (遙剋課 — 호시과 / 탄사과): 상하 무극 시 2·3·4과 상신과 일간의 원격 극 검사
  const remoteCandidates = dedupByTop(lessons.slice(1));
  const hoshi = remoteCandidates.filter(
    (c) => ELEMENT_CONTROLS[BRANCH_INFO[c.top].element] === dayEl
  );
  const tansa = remoteCandidates.filter(
    (c) => ELEMENT_CONTROLS[dayEl] === BRANCH_INFO[c.top].element
  );

  if (hoshi.length > 0 || tansa.length > 0) {
    const isHoshi = hoshi.length > 0;
    const rPool = isHoshi ? hoshi : tansa;
    let chosen = rPool[0];
    let biNote = '';
    if (rPool.length >= 2) {
      const dayYY = STEM_INFO[dayStem].yinYang;
      const yyMatch = rPool.find((c) => BRANCH_INFO[c.top].yinYang === dayYY);
      if (yyMatch) {
        chosen = yyMatch;
        biNote = ', 비과(음양동기) 병용';
      }
    }
    const chu = chosen.top;
    const zhong = heavenOf(chu);
    const mo = heavenOf(zhong);
    return {
      methodFamily: '요극법(遙剋法)',
      keTiName: isHoshi
        ? `요극 · 호시과(遙剋 · 蒿矢課 — ${chosen.idx}과 상신[${chu}] 극 일간[${dayStem}]${biNote})`
        : `요극 · 탄사과(遙剋 · 彈射課 — 일간[${dayStem}] 극 ${chosen.idx}과 상신[${chu}]${biNote})`,
      transmissions: [chu, zhong, mo],
    };
  }

  // Distinct top branches count across 4 lessons
  const distinctTops = new Set([k1, k2, k3, k4]);

  // 8. 별책과 (別責課): 사과 불비(3과만 성립) + 무극 + 무요극
  if (distinctTops.size === 3) {
    if (isYangDay) {
      const partnerStem = FIVE_COMBINE_PARTNER[dayStem];
      const partnerGiGung = STEM_GIGUNG[partnerStem];
      const chu = heavenOf(partnerGiGung);
      return {
        methodFamily: '별책법(別責法)',
        keTiName: `별책과(別責課 — 삼과불비 양일 간합신[${partnerStem}→기궁${partnerGiGung}] 상신[${chu}] 발용)`,
        transmissions: [chu, k1, k1],
      };
    }
    const chu = BRANCHES[(BRANCHES.indexOf(dayBranch) + 4) % 12];
    return {
      methodFamily: '별책법(別責法)',
      keTiName: `별책과(別責課 — 삼과불비 음일 일지[${dayBranch}] 삼합 전진위[${chu}] 발용)`,
      transmissions: [chu, k1, k1],
    };
  }

  // 7. 묘성과 (昴星課): 사과 완비(4과 구비) + 무극 + 무요극
  if (isYangDay) {
    const chu = heavenOf('酉');
    return {
      methodFamily: '묘성법(昴星法)',
      keTiName: `묘성 · 호시과(昴星 · 虎視課 — 무극 양일 지반 酉상 천반신[${chu}] 발용)`,
      transmissions: [chu, k3, k1],
    };
  }
  const chu = earthUnder('酉');
  return {
    methodFamily: '묘성법(昴星法)',
    keTiName: `묘성 · 동사복장과(昴星 · 冬蛇掩目課 — 무극 음일 천반 酉하 지반신[${chu}] 발용)`,
    transmissions: [chu, k1, k3],
  };
}

/**
 * Computes Classical Da Liu Ren Shensha (대육임 주요 신살)
 */
function computeLiurenShensha(pillars) {
  const yIdx = pillars.year.branchIdx;
  const mIdx = pillars.month.branchIdx; // 2=寅(1월), 3=卯(2월), ...
  const dStem = pillars.day.stem;
  const dBranch = pillars.day.branch;
  const hBranch = pillars.hour.branch;

  const monthOrder1To12 = ((mIdx - 2 + 12) % 12) + 1; // 1=寅월 .. 12=丑월

  // 일덕 (日德)
  const rideMap = {
    甲: '寅', 丙: '巳', 戊: '巳', 庚: '申', 壬: '亥',
    乙: '申', 丁: '亥', 己: '寅', 辛: '巳', 癸: '巳',
  };

  // 월덕 (月德 — 인오술월 丙[巳], 신자진월 壬[亥], 해묘미월 甲[寅], 사유축월 庚[申])
  let yuedeStem = '甲';
  if (['寅', '午', '戌'].includes(pillars.month.branch)) yuedeStem = '丙';
  else if (['申', '子', '辰'].includes(pillars.month.branch)) yuedeStem = '壬';
  else if (['巳', '酉', '丑'].includes(pillars.month.branch)) yuedeStem = '庚';

  // 황은 (皇恩 — 정통 육임 황은결: 인戌 묘丑 진寅 사巳 오酉 미卯 신子 유午 술亥 해辰 자申 축未)
  const huangenByMonthOrder = ['戌', '丑', '寅', '巳', '酉', '卯', '子', '午', '亥', '辰', '申', '未'];
  const huangen = huangenByMonthOrder[monthOrder1To12 - 1];

  // 천마 (天馬 — 정월 기오 순행 육양진: 1월午, 2월申, 3월戌, 4월子, 5월寅, 6월辰 반복)
  const tianmaSeq = ['午', '申', '戌', '子', '寅', '辰'];
  const tianma = tianmaSeq[(monthOrder1To12 - 1) % 6];

  // 혈지 (血支 — 월지 퇴1위) & 혈기 (血忌 — 정축 이미 삼인 사신...)
  const xuezhi = BRANCHES[(mIdx + 11) % 12];
  const xuejiByMonthOrder = ['丑', '未', '寅', '申', '卯', '酉', '辰', '戌', '巳', '亥', '午', '子'];
  const xueji = xuejiByMonthOrder[monthOrder1To12 - 1];

  // 생기 (生氣 — 월지 퇴2위) & 사기 (死氣 — 월지 진4위) & 천희 (天喜 — 춘戌 하丑 추辰 동未)
  const shengqi = BRANCHES[(mIdx + 10) % 12];
  const siqi = BRANCHES[(mIdx + 4) % 12];
  let tianxi = '未';
  if (['寅', '卯', '辰'].includes(pillars.month.branch)) tianxi = '戌';
  else if (['巳', '午', '未'].includes(pillars.month.branch)) tianxi = '丑';
  else if (['申', '酉', '戌'].includes(pillars.month.branch)) tianxi = '辰';

  const sangmen = BRANCHES[(yIdx + 2) % 12];
  const diaoke = BRANCHES[(yIdx + 10) % 12];

  return {
    일덕: `${rideMap[dStem]}(일간 ${dStem} 기준)`,
    월덕: `${yuedeStem}(기궁 ${STEM_GIGUNG[yuedeStem]})`,
    천역_연마: getYima(pillars.year.branch),
    일역마: getYima(dBranch),
    시역마: getYima(hBranch),
    정마_순수마: getYima(BRANCHES[(pillars.day.branchIdx - pillars.day.stemIdx + 12) % 12]),
    천마: tianma,
    황은: huangen,
    일도화: getTaohua(dBranch),
    연도화: getTaohua(pillars.year.branch),
    상문: sangmen,
    조객: diaoke,
    혈지: xuezhi,
    혈기: xueji,
    생기: shengqi,
    사기: siqi,
    천희: tianxi,
  };
}

/**
 * Full Da Liu Ren Chart Builder
 */
function computeLiurenChart(solarCalc, { guirenRule = 'tongyong', dayNightRule = 'branch' } = {}) {
  const pillars = computeExactFourPillars(solarCalc);
  const sunLon = ((solarCalc.astronomy.sunApparentLongitude % 360) + 360) % 360;
  const yuejiang = resolveYuejiang(sunLon);

  const yuejiangIdx = BRANCHES.indexOf(yuejiang.branch);
  const hourBranchIdx = pillars.hour.branchIdx;
  const offset = (yuejiangIdx - hourBranchIdx + 12) % 12;

  const heavenOf = (earthBranch) =>
    BRANCHES[(BRANCHES.indexOf(earthBranch) + offset) % 12];
  const earthUnder = (heavenBranch) =>
    BRANCHES[(BRANCHES.indexOf(heavenBranch) - offset + 12) % 12];

  // Xun Dungan (순둔간) & Kongwang (공망)
  const xunLeaderBranchIdx = (pillars.day.branchIdx - pillars.day.stemIdx + 12) % 12;
  const xunName = `갑${BRANCH_INFO[BRANCHES[xunLeaderBranchIdx]].ko}(甲${BRANCHES[xunLeaderBranchIdx]})순`;
  const dayKong = getXunKongBranches(pillars.day.stem, pillars.day.branch);
  const hourKong = getXunKongBranches(pillars.hour.stem, pillars.hour.branch);

  const getDungan = (branch) => {
    const pos = (BRANCHES.indexOf(branch) - xunLeaderBranchIdx + 12) % 12;
    return pos < 10 ? STEMS[pos] : '空';
  };

  // Day vs Night Nobleman (낮귀인/밤귀인)
  let isDayGuiren;
  if (dayNightRule === 'clock') {
    const effHour = solarCalc.effectiveParts.hour;
    isDayGuiren = effHour >= 6 && effHour < 18;
  } else {
    // Classic 卯~申시 (3..8) = 낮귀인, 酉~寅시 = 밤귀인
    isDayGuiren = hourBranchIdx >= 3 && hourBranchIdx <= 8;
  }

  const gTable = GUIREN_TABLES[guirenRule] || GUIREN_TABLES.tongyong;
  const guiHeavenBranch = isDayGuiren
    ? gTable.day[pillars.day.stem]
    : gTable.night[pillars.day.stem];
  const guiEarthSeat = earthUnder(guiHeavenBranch);
  const isGeneralClockwise = ['亥', '子', '丑', '寅', '卯', '辰'].includes(guiEarthSeat);

  // Map Heaven Branch -> 12 Heavenly General
  const generalByHeavenBranch = {};
  const guiHIdx = BRANCHES.indexOf(guiHeavenBranch);
  for (let i = 0; i < 12; i += 1) {
    const bIdx = isGeneralClockwise
      ? (guiHIdx + i) % 12
      : (guiHIdx - i + 12) % 12;
    generalByHeavenBranch[BRANCHES[bIdx]] = TWELVE_GENERALS[i];
  }

  // Build Four Lessons (사과 四課)
  const dayGiGung = STEM_GIGUNG[pillars.day.stem];
  const k1 = heavenOf(dayGiGung);
  const k2 = heavenOf(k1);
  const k3 = heavenOf(pillars.day.branch);
  const k4 = heavenOf(k3);

  const dayStemEl = STEM_INFO[pillars.day.stem].element;

  const lessons = [
    {
      idx: 1,
      title: '1과(일간 양신)',
      top: k1,
      bottomLabel: `${pillars.day.stem}(기궁:${dayGiGung})`,
      bottomElement: dayStemEl,
    },
    {
      idx: 2,
      title: '2과(일간 음신)',
      top: k2,
      bottomLabel: k1,
      bottomElement: BRANCH_INFO[k1].element,
    },
    {
      idx: 3,
      title: '3과(일지 양신)',
      top: k3,
      bottomLabel: pillars.day.branch,
      bottomElement: BRANCH_INFO[pillars.day.branch].element,
    },
    {
      idx: 4,
      title: '4과(일지 음신)',
      top: k4,
      bottomLabel: k3,
      bottomElement: BRANCH_INFO[k3].element,
    },
  ].map((ls) => {
    const gen = generalByHeavenBranch[ls.top];
    const rel = getSixRelative(dayStemEl, BRANCH_INFO[ls.top].element);
    let ctrlNote = '무극';
    if (ELEMENT_CONTROLS[ls.bottomElement] === BRANCH_INFO[ls.top].element) {
      ctrlNote = '하적상(下賊上)';
    } else if (ELEMENT_CONTROLS[BRANCH_INFO[ls.top].element] === ls.bottomElement) {
      ctrlNote = '상극하(上剋下)';
    }
    return {
      ...ls,
      dungan: getDungan(ls.top),
      general: gen,
      relative: rel,
      ctrlNote,
    };
  });

  // Resolve 9宗門法 Three Transmissions
  const methodRes = resolveNineMethods(
    lessons,
    pillars.day.stem,
    pillars.day.branch,
    offset,
    heavenOf,
    earthUnder
  );

  const shensha = computeLiurenShensha(pillars);

  const enrichHeavenBranch = (hBranch, orderIdx = null) => {
    const dungan = getDungan(hBranch);
    const gen = generalByHeavenBranch[hBranch];
    const rel = getSixRelative(dayStemEl, BRANCH_INFO[hBranch].element);
    const seatEarth = earthUnder(hBranch);

    const voidEval = evaluateLiurenPalaceVoid({
      hBranch,
      seatEarth,
      dungan,
      orderIdx,
      pillars,
      yuejiang,
      dayKong,
      hourKong,
      transmissions: methodRes.transmissions,
      shensha,
    });

    const flags = [...voidEval.flags];
    if (hBranch === shensha.일역마) flags.push('일역마');
    if (hBranch === shensha.천역_연마) flags.push('연역마');
    if (hBranch === shensha.천마) flags.push('천마');
    if (hBranch === shensha.정마_순수마) flags.push('정마');
    if (hBranch === shensha.일도화) flags.push('도화');

    // 내전 / 외전 판별 (일간 기궁·일지 및 일지 앞 6궁/뒤 6궁 기준 병기)
    const distFromDayBranch = (BRANCHES.indexOf(seatEarth) - pillars.day.branchIdx + 12) % 12;
    if (orderIdx !== null) {
      const scopeTag =
        seatEarth === dayGiGung || seatEarth === pillars.day.branch || distFromDayBranch <= 5
          ? '내전(內傳 — 아측·내부사안)'
          : '외전(外傳 — 타측·외부사안)';
      flags.push(scopeTag);
    }

    return {
      branch: hBranch,
      branchKo: BRANCH_INFO[hBranch].ko,
      element: BRANCH_INFO[hBranch].element,
      yuejiangTitle: YUEJIANG_BY_BRANCH[hBranch],
      dungan,
      seatEarth,
      general: gen,
      relative: rel,
      isHeavenJinkong: voidEval.isHeavenJinkong,
      isHeavenBodyReal: voidEval.isHeavenBodyReal,
      flags: flags.length > 0 ? flags : ['평상'],
    };
  };

  const sanChuan = methodRes.transmissions.map((br, i) => ({
    label: ['초전(初傳 · 발용)', '중전(中傳 · 이행)', '말전(末傳 · 귀결)'][i],
    ...enrichHeavenBranch(br, i),
  }));
  const middleVoidBypassNote = checkLiurenMiddleVoidBypass(sanChuan);

  // Full 12 Palaces Mapping (지반 子궁 ~ 亥궁)
  const twelvePalaces = BRANCHES.map((eBranch) => {
    const hBranch = heavenOf(eBranch);
    const info = enrichHeavenBranch(hBranch, null);
    return {
      earthBranch: eBranch,
      earthKo: BRANCH_INFO[eBranch].ko,
      earthElement: BRANCH_INFO[eBranch].element,
      ...info,
    };
  });

  return {
    pillars,
    yuejiang,
    offset,
    xunName,
    dayKong,
    hourKong,
    isDayGuiren,
    guiHeavenBranch,
    guiEarthSeat,
    isGeneralClockwise,
    lessons,
    methodRes,
    sanChuan,
    middleVoidBypassNote,
    twelvePalaces,
    shensha,
  };
}

function buildLiurenEngineVariant({ titleKo, isHorary }) {
  return {
    defaultOptions: {
      guirenRule: 'tongyong',
      dayNightRule: 'branch',
    },

    renderControls(container, options, updateOptions) {
      const guirenRule = options.guirenRule || 'tongyong';
      const dayNightRule = options.dayNightRule || 'branch';

      const wrapper = document.createElement('div');
      wrapper.className = 'slot-panel';
      wrapper.innerHTML = `
        <div class="slot-header">
          <span class="slot-title">대육임(大六壬) 구종문법·십이천장 포국 설정 — ${isHorary ? '점사국' : '평생 신수국'}</span>
          ${
            isHorary
              ? '<button type="button" class="btn-mono" data-action="liuren-now">점사 시각 Now 즉시 갱신</button>'
              : ''
          }
        </div>
        <div class="slot-row slot-controls-row">
          <div class="slot-control-block">
            <span class="field-tag">귀인결(貴人訣):</span>
            <div class="segmented-group">
              <button type="button" class="segmented-btn ${guirenRule === 'tongyong' ? 'is-active' : ''}" data-guiren="tongyong">
                갑무경우양 (육임대전 통용 정통)
              </button>
              <button type="button" class="segmented-btn ${guirenRule === 'zhinan' ? 'is-active' : ''}" data-guiren="zhinan">
                갑양무경우 (대육임지남 선천결)
              </button>
            </div>
          </div>
          <div class="slot-control-block">
            <span class="field-tag">주야(晝夜) 구분:</span>
            <div class="segmented-group">
              <button type="button" class="segmented-btn ${dayNightRule === 'branch' ? 'is-active' : ''}" data-dn="branch">
                시지 기준 (묘~신 주귀 / 유~인 야귀)
              </button>
              <button type="button" class="segmented-btn ${dayNightRule === 'clock' ? 'is-active' : ''}" data-dn="clock">
                태양시 06~18시 기준
              </button>
            </div>
          </div>
        </div>
      `;

      if (isHorary) {
        wrapper.querySelector('[data-action="liuren-now"]').addEventListener('click', () => {
          refreshHoraryNow();
        });
      }

      wrapper.querySelectorAll('[data-guiren]').forEach((btn) => {
        btn.addEventListener('click', () => {
          updateOptions({ guirenRule: btn.getAttribute('data-guiren') });
        });
      });

      wrapper.querySelectorAll('[data-dn]').forEach((btn) => {
        btn.addEventListener('click', () => {
          updateOptions({ dayNightRule: btn.getAttribute('data-dn') });
        });
      });

      container.appendChild(wrapper);
    },

    compute(ctx) {
      const solarCalc = isHorary ? ctx.horarySolar : ctx.natalSolar;
      const lr = computeLiurenChart(solarCalc, ctx.options || {});
      const { pillars, yuejiang } = lr;

      const lines = [
        `${titleKo} (大六壬 — 정통 중기 월장가시 · 구종문법 삼전사과)`,
        `- 기준 구분 및 성별: ${isHorary ? '점사 시각 기준 점사국(占事局)' : '출생 시각 기준 평생 신수국(身命局)'} | ${ctx.genderLabel}`,
        `- 적용 시각: ${solarCalc.formatted.effective} (표준시 ${solarCalc.formatted.civil}, 진태양시 보정: ${ctx.useTrueSolarTime ? `${solarCalc.formatted.rawTotalOffsetKo} 반영` : '미적용'}, 관측지: ${ctx.geo.label})`,
        `- 사주 4기둥 (四柱): 연주 ${pillars.year.ganZhi} / 월주 ${pillars.month.ganZhi} / 일주 ${pillars.day.ganZhi}(기궁:${STEM_GIGUNG[pillars.day.stem]}) / 시주 ${pillars.hour.ganZhi}`,
        `- 월장(月將) 및 가임 점시: 월장 [${yuejiang.branch} · ${yuejiang.nameKo}(${yuejiang.nameHanja})] (기준 중기: ${yuejiang.zhongqi}, 태양황경 ${solarCalc.astronomy.sunApparentLongitude.toFixed(4)}°) → 가임 점시 [${pillars.hour.branch}(${pillars.hour.branchKo}시)]`,
        `- 귀인(貴人) 및 순공망: ${lr.isDayGuiren ? '주귀(晝貴 · 낮귀인)' : '야귀(夜貴 · 밤귀인)'} 천반 [${lr.guiHeavenBranch}] (지반 착지: [${lr.guiEarthSeat}] → 12천장 ${lr.isGeneralClockwise ? '순행[順行]' : '역행[逆行]'}) | 소속순: ${lr.xunName} | 일공망(${lr.dayKong.join(', ')}) · 시공망(${lr.hourKong.join(', ')})`,
        `- 과체(課體) 및 종문법 판정: [${lr.methodRes.methodFamily}] → ${lr.methodRes.keTiName}`,
        ``,
        `[삼전(三傳) 상세 데이터]`,
      ];

      for (const sc of lr.sanChuan) {
        lines.push(
          `- ${sc.label}: [${sc.dungan}${sc.branch}] (오행:${sc.element} · 월장명:${sc.yuejiangTitle} · 좌지반:${sc.seatEarth}) | 12천장: ${sc.general.ko}(${sc.general.hanja} · ${sc.general.auspicious}) | 일간대비 육친: ${sc.relative.ko}(${sc.relative.hanja}) | 상태: ${sc.flags.join(', ')}`
        );
      }
      if (lr.middleVoidBypassNote) {
        lines.push(`- ${lr.middleVoidBypassNote}`);
      }

      lines.push(``, `[사과(四課) 상세 데이터]`);
      for (const ls of lr.lessons) {
        lines.push(
          `- ${ls.title}: 상신 [${ls.dungan}${ls.top}(${BRANCH_INFO[ls.top].element})] / 하장 [${ls.bottomLabel}(${ls.bottomElement})] | 천장: ${ls.general.ko}(${ls.general.hanja}) | 육친: ${ls.relative.ko}(${ls.relative.hanja}) | 생극상태: ${ls.ctrlNote}`
        );
      }

      lines.push(``, `[천지반 12궁 전체 매핑 (지반 子궁 ~ 亥궁 전수 출력)]`);
      for (const p of lr.twelvePalaces) {
        lines.push(
          `- [지반 ${p.earthBranch}(${p.earthKo}·${p.earthElement})궁]: 천반 [${p.branch}(${p.branchKo}·${p.element} · ${p.yuejiangTitle})] | 둔간: [${p.dungan}] | 12천장: ${p.general.ko}(${p.general.hanja}) | 육친: ${p.relative.ko}(${p.relative.hanja}) | 공망·마성: ${p.flags.join(', ')}`
        );
      }

      lines.push(
        ``,
        `[대육임 주요 신살(神煞) 일람]`,
        `- 길신·덕신: 일덕(${lr.shensha.일덕}), 월덕(${lr.shensha.월덕}), 황은(${lr.shensha.황은}), 천희(${lr.shensha.천희}), 생기(${lr.shensha.생기})`,
        `- 마성·동신: 천역/연역마(${lr.shensha.천역_연마}), 일역마(${lr.shensha.일역마}), 시역마(${lr.shensha.시역마}), 정마/순수마(${lr.shensha.정마_순수마}), 천마(${lr.shensha.천마}), 일도화(${lr.shensha.일도화}), 연도화(${lr.shensha.연도화})`,
        `- 흉신·재살: 상문(${lr.shensha.상문}), 조객(${lr.shensha.조객}), 혈지(${lr.shensha.혈지}), 혈기(${lr.shensha.혈기}), 사기(${lr.shensha.사기})`
      );

      return lines.join('\n');
    },
  };
}

export const liurenNatalEngine = buildLiurenEngineVariant({
  no: '05',
  titleKo: '대육임 신수',
  isHorary: false,
});

export const liurenHoraryEngine = buildLiurenEngineVariant({
  no: '06',
  titleKo: '대육임 점사국',
  isHorary: true,
});

import { astro } from 'iztro';
import { BRANCHES, BRANCHES_KO, computeExactFourPillars } from './hexagramsData.js';

const BRIGHTNESS_KO_MAP = {
  '[+3]': '묘(廟)',
  '[+2]': '왕(旺)',
  '[+1]': '득(得)',
  '[0]': '리(利)',
  '[-1]': '평(平)',
  '[-2]': '불(不)',
  '[-3]': '함(陷)',
};

function formatBrightness(raw) {
  if (!raw) return '';
  return BRIGHTNESS_KO_MAP[raw] || raw;
}

/**
 * Ten Stems Four Transformations (십간 사화: [화록, 화권, 화과, 화기])
 */
const STEM_MUTAGEN_KO = {
  갑: ['염정', '파군', '무곡', '태양'],
  을: ['천기', '천량', '자미', '태음'],
  병: ['천동', '천기', '문창', '염정'],
  정: ['태음', '천동', '거문', '천기'],
  무: ['탐랑', '태음', '우필', '천기'],
  기: ['무곡', '탐랑', '천량', '문곡'],
  경: ['태양', '무곡', '태음', '천동'],
  신: ['거문', '태양', '문곡', '문창'],
  임: ['천량', '자미', '좌보', '무곡'],
  계: ['파군', '거문', '태음', '탐랑'],
};

const MUTAGEN_LABELS = ['록(祿)', '권(權)', '과(科)', '기(忌)'];

const CANONICAL_PALACE_ORDER = [
  '명궁',
  '형제',
  '부처',
  '자녀',
  '재백',
  '질액',
  '천이',
  '노복',
  '관록',
  '전택',
  '복덕',
  '부모',
];

function displayPalaceName(name) {
  if (!name) return '';
  return name.endsWith('궁') ? name : `${name}궁`;
}

function formatStarItem(star, selfMutagenMap) {
  // Disambiguate 천월(天鉞, soft helper) vs 천월(天月, illness/month adjective)
  let baseName = star.name;
  if (baseName === '천월') {
    baseName = star.type === 'soft' ? '천월(天鉞)' : '천월(天月)';
  }

  const tags = [];
  const br = formatBrightness(star.brightness);
  if (br) tags.push(br);
  if (star.mutagen) tags.push(`생년화${star.mutagen}`);
  if (selfMutagenMap && selfMutagenMap.has(star.name)) {
    tags.push(`궁간자화${selfMutagenMap.get(star.name)}`);
  }

  return tags.length > 0 ? `${baseName}[${tags.join('·')}]` : baseName;
}

/**
 * Maps effective solar time (with Korean True Solar Time & Zi-hour mode) to iztro's 0..12 timeIndex:
 *   0 = 조자시(早子時 00:00~01:00), 1..11 = 축시~해시, 12 = 야자시/만자시(晚子時 23:00~00:00).
 * Also syncs iztro dayDivide ('forward' for 일반자시 23:00 rollover, 'current' for 당일 음력일 유지).
 */
export function resolveIztroTimeParams(solarCalc) {
  const ep = solarCalc.effectiveParts;
  const ziMode = solarCalc.ziResolution?.ziHourMode || 'yajasi';
  const solarDateStr = `${ep.year}-${ep.month}-${ep.day}`;
  const timeIndex = ep.hour === 23 ? 12 : Math.floor((ep.hour + 1) / 2);
  const branchIndex12 = solarCalc.ziResolution.branchIndex; // 0..11
  const dayDivide = ziMode === 'normal' ? 'forward' : 'current';

  return {
    solarDateStr,
    timeIndex,
    branchIndex12,
    dayDivide,
  };
}

export const ziweiEngine = {
  defaultOptions: {},

  compute(ctx) {
    const s = ctx.natalSolar;
    const pillars = computeExactFourPillars(s);
    const natalParams = resolveIztroTimeParams(s);
    const { solarDateStr, timeIndex, branchIndex12 } = natalParams;
    const genderArg = ctx.gender === 'M' ? 'male' : 'female';

    if (typeof astro.config === 'function') {
      astro.config({ dayDivide: natalParams.dayDivide });
    }
    const astrolabe = astro.bySolar(solarDateStr, timeIndex, genderArg, true, 'ko-KR');

    // Map every major & minor star name -> palace object for flying Si-Hua lookup
    const starToPalace = new Map();
    for (const pal of astrolabe.palaces) {
      for (const st of [...pal.majorStars, ...pal.minorStars]) {
        starToPalace.set(st.name, pal);
      }
    }

    // Order palaces starting from 명궁 -> 형제궁 -> ... -> 부모궁 (all 12 palaces)
    const soulPalaceIdx = astrolabe.palaces.findIndex((p) => p.name === '명궁');
    const orderedPalaces = [];
    if (soulPalaceIdx >= 0) {
      // In Zi Wei Dou Shu, the 12 palaces run counter-clockwise around the earthly branches:
      // 명궁 -> 형제 -> 부처 -> 자녀 -> 재백 -> 질액 -> 천이 -> 노복 -> 관록 -> 전택 -> 복덕 -> 부모
      for (const targetName of CANONICAL_PALACE_ORDER) {
        const found = astrolabe.palaces.find((p) => p.name === targetName);
        if (found) orderedPalaces.push(found);
      }
    }
    const finalPalaces =
      orderedPalaces.length === 12 ? orderedPalaces : [...astrolabe.palaces];

    // Compute 子斗 (자두: 子년 정월 기점 역수생월·순수생시) & 인궁기점 선천두군
    const lunarMonth = Math.abs(astrolabe.rawDates?.lunarDate?.lunarMonth || pillars.lunar.month);
    const ziDouBranchIdx = ((0 - (lunarMonth - 1) + branchIndex12) % 12 + 12) % 12;
    const yinDouBranchIdx = ((2 - (lunarMonth - 1) + branchIndex12) % 12 + 12) % 12;
    const ziDouLabel = `${BRANCHES_KO[ziDouBranchIdx]}(${BRANCHES[ziDouBranchIdx]})궁 [인궁기점 월건두군: ${BRANCHES_KO[yinDouBranchIdx]}(${BRANCHES[yinDouBranchIdx]})궁]`;

    // Birth Year Si-Hua (생년사화)
    const birthYearStemKo = pillars.year.stemKo;
    const birthMutagenStars = STEM_MUTAGEN_KO[birthYearStemKo] || [];
    const birthSihuaSummary = birthMutagenStars
      .map((stName, i) => {
        const p = starToPalace.get(stName);
        const where = p ? `${displayPalaceName(p.name)}(${p.heavenlyStem}${p.earthlyBranch})` : '-';
        return `화${MUTAGEN_LABELS[i]}: ${stName} [${where}]`;
      })
      .join(' / ');

    // Horoscope for Target / Current Horary Date (also mapped accurately to timeIndex 0..12)
    const hs = ctx.horarySolar;
    const horoParams = resolveIztroTimeParams(hs);
    const horoDateStr = horoParams.solarDateStr;
    const hTimeIdx = horoParams.timeIndex;
    const horo = astrolabe.horoscope(horoDateStr, hTimeIdx);

    const decPalace = astrolabe.palaces[horo.decadal.index];
    const yrPalace = astrolabe.palaces[horo.yearly.index];
    const agePalace = astrolabe.palaces[horo.age.index];
    const targetYearBranchIdx = BRANCHES_KO.indexOf(horo.yearly.earthlyBranch);
    const liunianDouJunIdx =
      targetYearBranchIdx >= 0
        ? ((targetYearBranchIdx - (lunarMonth - 1) + branchIndex12) % 12 + 12) % 12
        : -1;

    const lines = [
      `자미두수 (紫微斗數 / Zi Wei Dou Shu — 삼합·사화 통합 명반)`,
      `- 성별 및 생년월일시: ${ctx.genderLabel} | 양력 ${s.formatted.effective} (입력 표준시 ${s.formatted.civil}, 진태양시 보정 ${ctx.useTrueSolarTime ? s.formatted.rawTotalOffsetKo : '미적용'}, timeIndex=${timeIndex}[${s.ziResolution.subPeriodLabel}])`,
      `- 음력 및 사주 간지: ${astrolabe.lunarDate} | 사주: ${pillars.year.ganZhi}년 ${pillars.month.ganZhi}월 ${pillars.day.ganZhi}일 ${pillars.hour.ganZhi}시 (${astrolabe.time} ${astrolabe.timeRange})`,
      `- 오행국 (五行局): ${astrolabe.fiveElementsClass}`,
      `- 명궁 (命宮) / 신궁 (身宮) 위치: 명궁 [${astrolabe.earthlyBranchOfSoulPalace}궁] / 신궁 [${astrolabe.earthlyBranchOfBodyPalace}궁 (${displayPalaceName(astrolabe.palaces.find((p) => p.isBodyPalace)?.name)})]`,
      `- 명주 (命主) / 신주 (身主) / 자두 (子斗): 명주 [${astrolabe.soul}] / 신주 [${astrolabe.body}] / 자두 [${ziDouLabel}]`,
      `- 생년사화 (生年四化 — ${pillars.year.stem}[${birthYearStemKo}]간): ${birthSihuaSummary}`,
      ``,
      `[12궁(十二宮) 전체 무손실 상세 데이터]`,
    ];

    for (const pal of finalPalaces) {
      const oppositePal = astrolabe.palaces[(pal.index + 6) % 12];
      const palTitle = displayPalaceName(pal.name);
      const flags = [];
      if (pal.isBodyPalace) flags.push('신궁(身宮)');
      if (pal.isOriginalPalace) flags.push('내원궁(來因宮)');
      const flagText = flags.length > 0 ? `, ${flags.join('·')}` : '';

      // Compute Palace-Stem Flying Si-Hua (궁간 사화 비화/자화)
      const flyStars = STEM_MUTAGEN_KO[pal.heavenlyStem] || [];
      const selfMutagenMap = new Map();
      const flyDescriptions = flyStars.map((stName, idx) => {
        const dest = starToPalace.get(stName);
        const mType = MUTAGEN_LABELS[idx]; // 록(祿), 권(權), 과(科), 기(忌)
        const shortM = mType[0];
        if (!dest) return `화${shortM}:${stName}`;
        if (dest.index === pal.index) {
          selfMutagenMap.set(stName, shortM);
          return `화${shortM}:${stName}→[자화${shortM}(自化)]`;
        }
        const oppNote = dest.index === oppositePal.index ? '·대궁향심' : '';
        return `화${shortM}:${stName}→${displayPalaceName(dest.name)}(${dest.earthlyBranch}${oppNote})`;
      });

      // Categorize stars in palace
      const majorList = pal.majorStars.map((st) => formatStarItem(st, selfMutagenMap));
      let majorText = majorList.join(', ');
      if (majorList.length === 0) {
        const borrowed = oppositePal.majorStars.map((st) => formatStarItem(st, null));
        majorText = `명무정성(공궁 — 대궁[${displayPalaceName(oppositePal.name)} ${oppositePal.heavenlyStem}${oppositePal.earthlyBranch}] 차성: ${borrowed.join(', ') || '없음'})`;
      }

      // Auxiliary auspicious stars (보성·좌성 + 록존·천마) vs 6 Malefic stars (6살성: 경양·타라·화성·영성·지공·지겁)
      const auxStars = pal.minorStars
        .filter((st) => st.type === 'soft' || st.type === 'lucun' || st.type === 'tianma')
        .map((st) => formatStarItem(st, selfMutagenMap));

      const shaStars = pal.minorStars
        .filter((st) => st.type === 'tough')
        .map((st) => formatStarItem(st, selfMutagenMap));

      const adjStars = pal.adjectiveStars.map((st) => formatStarItem(st, null));

      lines.push(
        `- [${palTitle} (${pal.heavenlyStem}${pal.earthlyBranch}궁${flagText})]:`
      );
      lines.push(`  · 주성(14정성): ${majorText}`);
      lines.push(`  · 보좌길성/록마: ${auxStars.length > 0 ? auxStars.join(', ') : '없음'}`);
      lines.push(`  · 6살성(경타화영공겁): ${shaStars.length > 0 ? shaStars.join(', ') : '없음'}`);
      lines.push(`  · 잡성(전수): ${adjStars.length > 0 ? adjStars.join(', ') : '없음'}`);
      lines.push(`  · 궁간사화(${pal.heavenlyStem}간 비화/자화): ${flyDescriptions.join(' / ')}`);
      lines.push(
        `  · 4대 12신살: 박사12신[${pal.boshi12}] / 장생12신[${pal.changsheng12}] / 장전12신[${pal.jiangqian12}] / 태세12신[${pal.suiqian12}]`
      );
      lines.push(
        `  · 대한(大限) 및 소한(小限): 대한 ${pal.decadal.range[0]}~${pal.decadal.range[1]}세 (${pal.decadal.heavenlyStem}${pal.decadal.earthlyBranch}대한) | 소한 나이: ${pal.ages.join(', ')}세`
      );
    }

    lines.push(``);
    lines.push(`[기준 시점(${horoDateStr}, 세수 ${horo.age.nominalAge}세) 현행 대한(10년 운) · 유년(1년 운) · 소한]`);
    lines.push(
      `- 현행 대한 (大限): 본명 [${displayPalaceName(decPalace?.name)}] 궁위 (${horo.decadal.heavenlyStem}${horo.decadal.earthlyBranch}대한, ${decPalace?.decadal?.range?.[0]}~${decPalace?.decadal?.range?.[1]}세) | 대한사화: 화록[${horo.decadal.mutagen[0]}], 화권[${horo.decadal.mutagen[1]}], 화과[${horo.decadal.mutagen[2]}], 화기[${horo.decadal.mutagen[3]}]`
    );
    lines.push(
      `- 당해 유년 (流年): 유년 명궁 [${horo.yearly.earthlyBranch}궁 = 본명 ${displayPalaceName(yrPalace?.name)}] (${horo.yearly.heavenlyStem}${horo.yearly.earthlyBranch}년) | 유년사화: 화록[${horo.yearly.mutagen[0]}], 화권[${horo.yearly.mutagen[1]}], 화과[${horo.yearly.mutagen[2]}], 화기[${horo.yearly.mutagen[3]}]${liunianDouJunIdx >= 0 ? ` | 유년두군(정월궁): ${BRANCHES_KO[liunianDouJunIdx]}(${BRANCHES[liunianDouJunIdx]})궁` : ''}`
    );
    lines.push(
      `- 당해 소한 (小限, ${horo.age.nominalAge}세): 소한 명궁 [${horo.age.earthlyBranch}궁 = 본명 ${displayPalaceName(agePalace?.name)}] (${horo.age.heavenlyStem}${horo.age.earthlyBranch})`
    );

    return lines.join('\n');
  },
};

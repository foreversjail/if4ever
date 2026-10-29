import {
  BRANCH_INFO,
  STEM_INFO,
  computeExactFourPillars,
  getHexagramByLines,
  getHexagramByTrigrams,
  getMutualHexagram,
  getTrigramByHoutianNum,
} from './hexagramsData.js';

function reduceTianShu(sum) {
  let rem = sum;
  let stepDesc = `${sum}`;
  if (sum > 25) {
    rem = sum % 25;
    if (rem === 0) {
      return { digit: 5, formula: `천수합 ${sum} (25의 배수 → 만이십오 용 5)` };
    }
    stepDesc = `${sum} - 25×${Math.floor(sum / 25)} = 잉여 ${rem}`;
  } else if (sum === 25) {
    return { digit: 5, formula: '천수합 25 (정수 25 → 거이십 용 5)' };
  }

  let digit;
  if (rem === 10) digit = 1;
  else if (rem === 20) digit = 2;
  else digit = rem % 10;

  return {
    digit,
    formula: `${stepDesc} → 단수 ${digit}${rem >= 10 ? (rem % 10 === 0 ? ' (우십불용영 규칙)' : ' (거십용영 규칙)') : ''}`,
  };
}

function reduceDiShu(sum) {
  let rem = sum;
  let stepDesc = `${sum}`;
  if (sum > 30) {
    rem = sum % 30;
    if (rem === 0) {
      return { digit: 3, formula: `지수합 ${sum} (30의 배수 → 만삼십 용 3)` };
    }
    stepDesc = `${sum} - 30×${Math.floor(sum / 30)} = 잉여 ${rem}`;
  } else if (sum === 30) {
    return { digit: 3, formula: '지수합 30 (정수 30 → 거영 용 3)' };
  }

  let digit;
  if (rem === 10) digit = 1;
  else if (rem === 20) digit = 2;
  else digit = rem % 10;

  return {
    digit,
    formula: `${stepDesc} → 단수 ${digit}${rem >= 10 ? (rem % 10 === 0 ? ' (우십불용영 규칙)' : ' (거십용영 규칙)') : ''}`,
  };
}

function resolveThreeYuan(solarYear) {
  const offset = ((solarYear - 1864) % 180 + 180) % 180;
  if (offset < 60) return { code: 'shang', ko: '상원(上元)' };
  if (offset < 120) return { code: 'zhong', ko: '중원(中元)' };
  return { code: 'xia', ko: '하원(下元)' };
}

function resolveFiveJiGong(yuanCode, isMale, isYangYear) {
  if (yuanCode === 'shang') {
    return isMale
      ? { num: 8, reason: '상원 남명 기 간팔궁(艮8)' }
      : { num: 2, reason: '상원 여명 기 곤이궁(坤2)' };
  }
  if (yuanCode === 'zhong') {
    const isYangMaleOrYinFemale = (isYangYear && isMale) || (!isYangYear && !isMale);
    return isYangMaleOrYinFemale
      ? { num: 8, reason: '중원 양남·음녀 기 간팔궁(艮8)' }
      : { num: 2, reason: '중원 음남·양녀 기 곤이궁(坤2)' };
  }
  return isMale
    ? { num: 9, reason: '하원 남명 기 리구궁(離9)' }
    : { num: 7, reason: '하원 여명 기 태칠궁(兌7)' };
}

/**
 * Computes Yuantang (원당) line (1..6) and 6-slot branch assignment trace
 * according to 《河洛理數·起元堂詩》.
 */
function computeYuanTang(xiantianHex, hourBranchIdx, isMale, sunLongitude) {
  const isYangHour = hourBranchIdx < 6; // 0..5 (子~巳) = 상육시 양시, 6..11 (午~亥) = 하육시 음시
  const slotIdx = isYangHour ? hourBranchIdx : hourBranchIdx - 6;
  const groupBranches = isYangHour
    ? ['子', '丑', '寅', '卯', '辰', '巳']
    : ['午', '未', '申', '酉', '戌', '亥'];

  const yangLines = [];
  const yinLines = [];
  xiantianHex.lines.forEach((bit, i) => {
    if (bit === 1) yangLines.push(i + 1);
    else yinLines.push(i + 1);
  });

  // 동지(270°)~하지(90°) 구간 판별 (건·곤 순괘 전용)
  const lon = ((sunLongitude % 360) + 360) % 360;
  const isAfterWinterSolstice = lon >= 270 || lon < 90;

  let slotLineSequence = [];
  let ruleDesc = '';

  if (yangLines.length === 6) {
    // 순양 중천건(乾)
    const forward = isMale || (!isMale && !isAfterWinterSolstice);
    if (forward) {
      slotLineSequence = isYangHour ? [1, 2, 3, 1, 2, 3] : [4, 5, 6, 4, 5, 6];
      ruleDesc = `순양 건괘(${isMale ? '남명 순행' : '여명 하지후~동지전 순행'})`;
    } else {
      slotLineSequence = isYangHour ? [6, 5, 4, 6, 5, 4] : [3, 2, 1, 3, 2, 1];
      ruleDesc = '순양 건괘(여명 동지후~하지전 역행)';
    }
  } else if (yinLines.length === 6) {
    // 순음 중지곤(坤)
    const forward = !isMale || (isMale && isAfterWinterSolstice);
    if (forward) {
      slotLineSequence = isYangHour ? [1, 2, 3, 1, 2, 3] : [4, 5, 6, 4, 5, 6];
      ruleDesc = `순음 곤괘(${!isMale ? '여명 순행' : '남명 동지후~하지전 순행'})`;
    } else {
      slotLineSequence = isYangHour ? [6, 5, 4, 6, 5, 4] : [3, 2, 1, 3, 2, 1];
      ruleDesc = '순음 곤괘(남명 하지후~동지전 역행)';
    }
  } else {
    const primary = isYangHour ? yangLines : yinLines;
    const opposite = isYangHour ? yinLines : yangLines;
    const pCount = primary.length;
    const pName = isYangHour ? '양효' : '음효';
    const oName = isYangHour ? '음효' : '양효';

    if (pCount === 1) {
      slotLineSequence = [primary[0], primary[0], opposite[0], opposite[1], opposite[2], opposite[3]];
      ruleDesc = `${isYangHour ? '양시' : '음시'} ${pName} 1효 중궁(2회) 후 ${oName} 기궁(4효)`;
    } else if (pCount === 2) {
      slotLineSequence = [primary[0], primary[1], primary[0], primary[1], opposite[0], opposite[1]];
      ruleDesc = `${isYangHour ? '양시' : '음시'} ${pName} 2효 중궁(각 2회) 후 ${oName} 기궁(2효)`;
    } else if (pCount === 3) {
      slotLineSequence = [primary[0], primary[1], primary[2], primary[0], primary[1], primary[2]];
      ruleDesc = `${isYangHour ? '양시' : '음시'} ${pName} 3효 중궁(각 2회, 기궁 없음)`;
    } else if (pCount === 4) {
      slotLineSequence = [primary[0], primary[1], primary[2], primary[3], opposite[0], opposite[1]];
      ruleDesc = `${isYangHour ? '양시' : '음시'} ${pName} 4효 단배 후 ${oName} 기궁(2효)`;
    } else if (pCount === 5) {
      slotLineSequence = [primary[0], primary[1], primary[2], primary[3], primary[4], opposite[0]];
      ruleDesc = `${isYangHour ? '양시' : '음시'} ${pName} 5효 단배 후 ${oName} 기궁(1효)`;
    }
  }

  const yuanTangLine = slotLineSequence[slotIdx];
  const traceStr = groupBranches
    .map((b, i) => `${b}→${slotLineSequence[i]}효${i === slotIdx ? '(★원당)' : ''}`)
    .join(', ');

  return {
    yuanTangLine,
    isYangHour,
    ruleDesc,
    traceStr,
  };
}

/**
 * Derives Houtian Hexagram (후천괘) & Post-Heaven Yuantang Line,
 * including the classical Three Supreme Hexagrams (삼지존괘: 坎29, 屯3, 蹇39) exception.
 */
function deriveHoutianHexagram(xiantianHex, yuanTangLine, solarMonthOrder) {
  const flippedLines = [...xiantianHex.lines];
  flippedLines[yuanTangLine - 1] ^= 1;

  const isSupremeHex = [29, 3, 39].includes(xiantianHex.no);
  const isYangMonth = solarMonthOrder % 2 === 1; // 1,3,5,7,9,11월 = 양월

  let swapTrigrams = true;
  let ruleNote = '원당효 음양 반전 후 상하괘(내외괘) 상호 교환 [정규 환후천법]';

  if (isSupremeHex && yuanTangLine === 5 && !isYangMonth) {
    swapTrigrams = false;
    ruleNote = `삼지존괘(${xiantianHex.nameKo}) 구오 원당 + 음월(${solarMonthOrder}월) 출생 → 원당효만 변역하고 상하괘 불교환`;
  } else if (isSupremeHex && yuanTangLine === 6 && isYangMonth) {
    swapTrigrams = false;
    ruleNote = `삼지존괘(${xiantianHex.nameKo}) 상육 원당 + 양월(${solarMonthOrder}월) 출생 → 원당효만 변역하고 상하괘 불교환`;
  }

  let houtianLines;
  let houtianYuanTang;

  if (swapTrigrams) {
    // [L1,L2,L3, L4,L5,L6] -> new lower is old upper [L4,L5,L6], new upper is old lower [L1,L2,L3]
    houtianLines = [
      flippedLines[3],
      flippedLines[4],
      flippedLines[5],
      flippedLines[0],
      flippedLines[1],
      flippedLines[2],
    ];
    houtianYuanTang = yuanTangLine <= 3 ? yuanTangLine + 3 : yuanTangLine - 3;
  } else {
    houtianLines = flippedLines;
    houtianYuanTang = yuanTangLine;
  }

  return {
    houtianHex: getHexagramByLines(houtianLines),
    houtianYuanTang,
    swapTrigrams,
    ruleNote,
  };
}

function formatYaoTitle(lineNo, isYang) {
  const numChar = isYang ? '구(九)' : '육(六)';
  if (lineNo === 1) return isYang ? '초구(初九)' : '초육(初六)';
  if (lineNo === 2) return isYang ? '구이(九二)' : '육이(六二)';
  if (lineNo === 3) return isYang ? '구삼(九三)' : '육삼(六三)';
  if (lineNo === 4) return isYang ? '구사(九四)' : '육사(六四)';
  if (lineNo === 5) return isYang ? '구오(九五)' : '육오(六五)';
  return isYang ? '상구(上九)' : '상육(上六)';
}

function buildDayunSequence(hex, startYuanTangLine, startAge, birthYear, currentAge) {
  const periods = [];
  let cursorAge = startAge;

  for (let step = 0; step < 6; step += 1) {
    const lineNo = ((startYuanTangLine - 1 + step) % 6) + 1;
    const isYang = hex.lines[lineNo - 1] === 1;
    const duration = isYang ? 9 : 6;
    const ageStart = cursorAge;
    const ageEnd = cursorAge + duration - 1;
    const yearStart = birthYear + (ageStart - 1);
    const yearEnd = birthYear + (ageEnd - 1);
    const isCurrent = currentAge >= ageStart && currentAge <= ageEnd;

    periods.push({
      step: step + 1,
      lineNo,
      isYuanTang: step === 0,
      isYang,
      yaoTitle: formatYaoTitle(lineNo, isYang),
      duration,
      ageStart,
      ageEnd,
      yearStart,
      yearEnd,
      yaoText: hex.yaoCi[lineNo - 1],
      isCurrent,
    });

    cursorAge += duration;
  }

  return {
    periods,
    nextStartAge: cursorAge,
    totalYears: cursorAge - startAge,
  };
}

export const heluoEngine = {
  defaultOptions: {},

  compute(ctx) {
    const natalSolar = ctx.natalSolar;
    const horarySolar = ctx.horarySolar;
    const pillars = computeExactFourPillars(natalSolar);
    const currentPillars = computeExactFourPillars(horarySolar);

    const isMale = ctx.gender === 'M';
    const yearStemMeta = STEM_INFO[pillars.year.stem];
    const isYangYear = yearStemMeta.yinYang === '양';

    // 8글자 각각의 하도·낙서 수 배정
    const pillarEntries = [
      { label: '연주', p: pillars.year },
      { label: '월주', p: pillars.month },
      { label: '일주', p: pillars.day },
      { label: '시주', p: pillars.hour },
    ];

    const tianTerms = [];
    const diTerms = [];
    const charBreakdown = [];

    for (const { label, p } of pillarEntries) {
      const sNum = STEM_INFO[p.stem].luoshuNum;
      const bMeta = BRANCH_INFO[p.branch];
      const bOdd = bMeta.hetuOdd;
      const bEven = bMeta.hetuEven;

      if (sNum % 2 === 1) {
        tianTerms.push(`${p.stem}(${sNum})`);
      } else {
        diTerms.push(`${p.stem}(${sNum})`);
      }
      tianTerms.push(`${p.branch}(${bOdd})`);
      diTerms.push(`${p.branch}(${bEven})`);

      charBreakdown.push(
        `${label} ${p.ganZhi}: 천간 ${p.stem}=[낙서 ${sNum}${sNum % 2 === 1 ? '·천수' : '·지수'}], 지지 ${p.branch}=[하도 ${bOdd}(천수)·${bEven}(지수)]`
      );
    }

    const tianSum = pillarEntries.reduce((acc, { p }) => {
      const sNum = STEM_INFO[p.stem].luoshuNum;
      return acc + (sNum % 2 === 1 ? sNum : 0) + BRANCH_INFO[p.branch].hetuOdd;
    }, 0);

    const diSum = pillarEntries.reduce((acc, { p }) => {
      const sNum = STEM_INFO[p.stem].luoshuNum;
      return acc + (sNum % 2 === 0 ? sNum : 0) + BRANCH_INFO[p.branch].hetuEven;
    }, 0);

    const tianReduced = reduceTianShu(tianSum);
    const diReduced = reduceDiShu(diSum);
    const yuanMeta = resolveThreeYuan(pillars.solarYear);

    let tianFinalNum = tianReduced.digit;
    let tianJiNote = '기궁 없음';
    if (tianFinalNum === 5) {
      const ji = resolveFiveJiGong(yuanMeta.code, isMale, isYangYear);
      tianFinalNum = ji.num;
      tianJiNote = `중궁 5수 → ${ji.reason}`;
    }

    let diFinalNum = diReduced.digit;
    let diJiNote = '기궁 없음';
    if (diFinalNum === 5) {
      const ji = resolveFiveJiGong(yuanMeta.code, isMale, isYangYear);
      diFinalNum = ji.num;
      diJiNote = `중궁 5수 → ${ji.reason}`;
    }

    const tianTrigram = getTrigramByHoutianNum(tianFinalNum);
    const diTrigram = getTrigramByHoutianNum(diFinalNum);

    // 양남·음녀: 천수괘 상괘, 지수괘 하괘 / 음남·양녀: 지수괘 상괘, 천수괘 하괘
    const isTianUpper = (isYangYear && isMale) || (!isYangYear && !isMale);
    const xiantianUpper = isTianUpper ? tianTrigram : diTrigram;
    const xiantianLower = isTianUpper ? diTrigram : tianTrigram;
    const placementRule = isTianUpper
      ? `${isYangYear ? '양년' : '음년'} ${isMale ? '남명(陽男)' : '여명(陰女)'} → 천수괘 상괘(외괘) · 지수괘 하괘(내괘)`
      : `${isYangYear ? '양년' : '음년'} ${isMale ? '남명(陰男)' : '여명(陽女)'} → 지수괘 상괘(외괘) · 천수괘 하괘(내괘)`;

    const xiantianHex = getHexagramByTrigrams(xiantianUpper, xiantianLower);
    const xiantianMutual = getMutualHexagram(xiantianHex.lines);

    // 원당효 산출
    const ytResult = computeYuanTang(
      xiantianHex,
      pillars.hour.branchIdx,
      isMale,
      natalSolar.astronomy.sunApparentLongitude
    );

    // 후천괘 산출
    const htResult = deriveHoutianHexagram(
      xiantianHex,
      ytResult.yuanTangLine,
      pillars.solarMonthOrder
    );
    const houtianHex = htResult.houtianHex;
    const houtianMutual = getMutualHexagram(houtianHex.lines);

    // 선천 대운 & 후천 대운 산출 (세수 = 한국식/고전 허세 1세 기준)
    const birthYear = natalSolar.effectiveParts.year;
    const currentYear = horarySolar.effectiveParts.year;
    const currentCountingAge = currentYear - birthYear + 1;

    const xiantianDayun = buildDayunSequence(
      xiantianHex,
      ytResult.yuanTangLine,
      1,
      birthYear,
      currentCountingAge
    );
    const houtianDayun = buildDayunSequence(
      houtianHex,
      htResult.houtianYuanTang,
      xiantianDayun.nextStartAge,
      birthYear,
      currentCountingAge
    );

    const activePeriod = [...xiantianDayun.periods, ...houtianDayun.periods].find((p) => p.isCurrent);
    const questionStr = String(ctx.prompt?.question || '').trim() || '(미입력)';

    const linesOut = [
      `- 질문/분석주제: ${questionStr}`,
      `- 출생 시공간: 표준시 ${natalSolar.formatted.civil} / 적용시각 ${natalSolar.formatted.effective} (${natalSolar.formatted.utcOffsetLabel}, 관측지: ${ctx.geo.label})`,
      `- 진태양시 보정: ${ctx.useTrueSolarTime ? `적용됨 [${natalSolar.formatted.rawTotalOffsetKo} = 경도 ${natalSolar.formatted.longitudeOffsetKo} + 균시차 ${natalSolar.formatted.equationOfTimeKo}]` : `미적용 [참고 진태양시: ${natalSolar.formatted.trueSolar}]`}`,
      `- 성별 및 삼원갑자: ${ctx.genderLabel} / ${pillars.solarYear}년생 ${yuanMeta.ko} (${isYangYear ? '양년생' : '음년생'})`,
      `- 출생 사주팔자: 연주 ${pillars.year.ganZhi}(${pillars.year.ko}) / 월주 ${pillars.month.ganZhi}(${pillars.month.ko}) / 일주 ${pillars.day.ganZhi}(${pillars.day.ko}) / 시주 ${pillars.hour.ganZhi}(${pillars.hour.ko}) [음력 ${pillars.lunar.label}]`,
      `- [팔자 8글자 하도·낙서 배정수 내역]:`,
      ...charBreakdown.map((item) => `  · ${item}`),
      `- 천수(天數 — 1·3·5·7·9 기수 합) 산출: ${tianTerms.join(' + ')} = 총합 ${tianSum} → ${tianReduced.formula} (${tianJiNote}) → 낙서 ${tianFinalNum}수 [${tianTrigram.ko}(${tianTrigram.hanja} ${tianTrigram.symbol}, 오행:${tianTrigram.element})]`,
      `- 지수(地數 — 2·4·6·8·10 우수 합) 산출: ${diTerms.join(' + ')} = 총합 ${diSum} → ${diReduced.formula} (${diJiNote}) → 낙서 ${diFinalNum}수 [${diTrigram.ko}(${diTrigram.hanja} ${diTrigram.symbol}, 오행:${diTrigram.element})]`,
      `- 천지기수 균형도: 천수총합 ${tianSum}(정수 25 대비 ${tianSum - 25 >= 0 ? `+${tianSum - 25}` : tianSum - 25}) / 지수총합 ${diSum}(정수 30 대비 ${diSum - 30 >= 0 ? `+${diSum - 30}` : diSum - 30})`,
      `- 상하괘 배치 법칙: ${placementRule}`,
      `- [선천괘(先天卦 — 전반생 본명체)]: ${xiantianHex.no}. ${xiantianHex.nameKo}(${xiantianHex.hanjaFull}) [상괘: ${xiantianHex.upper.ko}(${xiantianHex.upper.hanja}/${xiantianHex.upper.element}) / 하괘: ${xiantianHex.lower.ko}(${xiantianHex.lower.hanja}/${xiantianHex.lower.element})] / 호괘: ${xiantianMutual.no}. ${xiantianMutual.nameKo}`,
      `- 선천 원당(元堂) 산출: 출생시지 [${pillars.hour.branch}시 (${ytResult.isYangHour ? '상육시·양시' : '하육시·음시'})] / 적용법칙 [${ytResult.ruleDesc}] / 비지배열 [${ytResult.traceStr}] → 선천 원당 = 제${ytResult.yuanTangLine}효 (${formatYaoTitle(ytResult.yuanTangLine, xiantianHex.lines[ytResult.yuanTangLine - 1] === 1)})`,
      `- 후천괘 변역 법칙: ${htResult.ruleNote}`,
      `- [후천괘(後天卦 — 후반생 환경용)]: ${houtianHex.no}. ${houtianHex.nameKo}(${houtianHex.hanjaFull}) [상괘: ${houtianHex.upper.ko}(${houtianHex.upper.hanja}/${houtianHex.upper.element}) / 하괘: ${houtianHex.lower.ko}(${houtianHex.lower.hanja}/${houtianHex.lower.element})] / 호괘: ${houtianMutual.no}. ${houtianMutual.nameKo}`,
      `- 후천 원당(元堂) 위치: 제${htResult.houtianYuanTang}효 (${formatYaoTitle(htResult.houtianYuanTang, houtianHex.lines[htResult.houtianYuanTang - 1] === 1)})`,
      `- 현재 기준 연도/세수(${currentYear}년 ${currentPillars.year.ganZhi}년, 세수 ${currentCountingAge}세): ${activePeriod ? `해당 대운 [${activePeriod.ageStart}세~${activePeriod.ageEnd}세 (${activePeriod.yearStart}~${activePeriod.yearEnd}) · ${activePeriod.yaoTitle}]` : '대운 범위 외'}`,
      `- 선천괘 괘사: ${xiantianHex.guaCi}`,
      `- [선천 대운(先天大運) 전 구간 리스트 — 총 ${xiantianDayun.totalYears}년 (1세~${xiantianDayun.nextStartAge - 1}세)]:`,
      ...xiantianDayun.periods.map(
        (p) =>
          `  · 선천 ${p.step}운 [제${p.lineNo}효 ${p.yaoTitle}${p.isYuanTang ? ' ★선천원당' : ''} | ${p.isYang ? '양효(⚊) 9년' : '음효(⚋) 6년'}]: ${p.ageStart}세~${p.ageEnd}세 (${p.yearStart}년~${p.yearEnd}년)${p.isCurrent ? ' [◀현재 대운]' : ''} — 효사: ${p.yaoText}`
      ),
      `- 후천괘 괘사: ${houtianHex.guaCi}`,
      `- [후천 대운(後天大運) 전 구간 리스트 — 총 ${houtianDayun.totalYears}년 (${xiantianDayun.nextStartAge}세~${houtianDayun.nextStartAge - 1}세)]:`,
      ...houtianDayun.periods.map(
        (p) =>
          `  · 후천 ${p.step}운 [제${p.lineNo}효 ${p.yaoTitle}${p.isYuanTang ? ' ★후천원당' : ''} | ${p.isYang ? '양효(⚊) 9년' : '음효(⚋) 6년'}]: ${p.ageStart}세~${p.ageEnd}세 (${p.yearStart}년~${p.yearEnd}년)${p.isCurrent ? ' [◀현재 대운]' : ''} — 효사: ${p.yaoText}`
      ),
    ];

    return linesOut.join('\n');
  },
};

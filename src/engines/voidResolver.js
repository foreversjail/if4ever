import {
  BRANCHES,
  BRANCH_INFO,
  ELEMENT_CONTROLS,
  ELEMENT_GENERATES,
  STEM_INFO,
  getSeasonalStrength,
} from './hexagramsData.js';

/* ============================================================================
 * [모듈 1] 육효 문왕괘 (liuyao.js) 공망 해공(眞空 vs 假空) & 복신 판정기
 * - 도메인 격리: 사주 천간합 법리 절대 미적용
 * - 1순위(파손 강등: 월파·회두극) -> 2순위(동적 해공·임월건·동불위공·원신동생·일충암동)
 *   -> 3순위(정적 왕상·월일생부) -> 4순위(완전 진공: 정효·휴수사절·일극)
 * ============================================================================ */

export function resolveLiuyaoVoid({ origHex, changedNajia, sums, pillars, shen }) {
  const monthBranch = pillars.month.branch;
  const dayBranch = pillars.day.branch;
  const hourBranch = pillars.hour.branch;
  const monthEl = BRANCH_INFO[monthBranch].element;
  const dayEl = BRANCH_INFO[dayBranch].element;

  // 원신동생 판별을 위한 유효 동효(진공·월파·회두극이 아닌 동효) 사전 판별
  const isValidMovingLine = (idx) => {
    const isMov = sums[idx] === 6 || sums[idx] === 9;
    if (!isMov) return false;
    const oL = origHex.najiaLines[idx];
    const cL = changedNajia[idx];
    const isYuepo = oL.branch === shen.yuepo;
    const isHuitouke = ELEMENT_CONTROLS[cL.branchElement] === oL.branchElement;
    return !isYuepo && !isHuitouke;
  };

  const evaluateSingleLine = (idx) => {
    const oLine = origHex.najiaLines[idx];
    const cLine = changedNajia[idx];
    const isMoving = sums[idx] === 6 || sums[idx] === 9;
    const isYuepo = oLine.branch === shen.yuepo;
    const isHuitouke = isMoving && ELEMENT_CONTROLS[cLine.branchElement] === oLine.branchElement;
    const seasonStr = getSeasonalStrength(monthBranch, oLine.branchElement);
    const siblingHint = oLine.relativeKo === '형제' ? '·방해육친무력' : '';

    // 1순위: 파손 강등 (진공[眞空·완전무력] 직행)
    if (isYuepo || isHuitouke) {
      const dmg = [];
      if (isYuepo) dmg.push('월파중첩');
      if (isHuitouke) dmg.push('회두극파손');
      const reasonStr = `${dmg.join('·')}${siblingHint}`;
      return {
        rank: 1,
        isJinkong: true,
        tag: `공망(旬空→진공[眞空·완전무력]: ${reasonStr})`,
        summary: `${oLine.lineNo}효 ${oLine.ganZhi}(${oLine.relativeKo})→진공[眞空·완전무력: ${reasonStr}]`,
      };
    }

    // 원신동생 사유 사전 수집 및 유기(有氣) / 일파(日破) 판별 (旺者沖之為暗動, 衰者沖之為日破)
    const yuanShenReasons = [];
    for (let mIdx = 0; mIdx < 6; mIdx += 1) {
      if (mIdx === idx) continue;
      if (isValidMovingLine(mIdx)) {
        const mLine = origHex.najiaLines[mIdx];
        if (ELEMENT_GENERATES[mLine.branchElement] === oLine.branchElement) {
          yuanShenReasons.push(`원신동생(${mLine.lineNo}효${mLine.branch})`);
        }
      }
    }
    const isHuitousheng =
      isMoving && ELEMENT_GENERATES[cLine.branchElement] === oLine.branchElement;
    const isYouQi =
      seasonStr === '왕(旺)' ||
      seasonStr === '상(相)' ||
      oLine.branch === monthBranch ||
      ELEMENT_GENERATES[monthEl] === oLine.branchElement ||
      monthEl === oLine.branchElement ||
      isHuitousheng ||
      yuanShenReasons.length > 0;
    const isDayClashed = oLine.branch === shen.ripo;
    const isDayBroken = isDayClashed && !isYouQi;

    // [수정 3-2] 본괘 정효(靜爻)가 일공망 + 일파(무기 일충, 유효 원신동생 없음)인 경우: 진공 직행
    if (!isMoving && isDayBroken) {
      const reasonStr = `정효·일파파손${siblingHint}`;
      return {
        rank: 1,
        isJinkong: true,
        tag: `공망(旬空→진공[眞空·완전무력]: ${reasonStr})`,
        summary: `${oLine.lineNo}효 ${oLine.ganZhi}(${oLine.relativeKo})→진공[眞空·완전무력: ${reasonStr}]`,
      };
    }

    // [수정 3-3] 본괘 동효(動爻)가 일공망 + 일파(무기 일충)인 경우: 동불위공이나 당일 일파로 출공·합파 대기
    if (isMoving && isDayBroken) {
      const reasonStr = '동효발동·당일일파[출공·합파시 발현]';
      return {
        rank: 2,
        isJinkong: false,
        tag: `공망(旬空→가공[假空·해공대기]: ${reasonStr})`,
        summary: `${oLine.lineNo}효 ${oLine.ganZhi}(${oLine.relativeKo})→가공[假空·해공대기: ${reasonStr}]`,
      };
    }

    // 2순위: 동적 해공 및 월건 전실 (가공[假空·즉시/출공해공])
    const dynamicReasons = [];
    if (oLine.branch === monthBranch) {
      dynamicReasons.push('임월건전실');
    }
    if (isMoving) {
      dynamicReasons.push('동효발동');
      if (isHuitousheng) {
        dynamicReasons.push('회두생조');
      }
    }
    dynamicReasons.push(...yuanShenReasons);
    if (isDayClashed && !isDayBroken) {
      dynamicReasons.push(isMoving ? '일충해공(沖空則實)' : '일충암동(沖空則實)');
    }

    if (dynamicReasons.length > 0) {
      if (ELEMENT_GENERATES[monthEl] === oLine.branchElement) {
        dynamicReasons.push('월건생조');
      } else if (monthEl === oLine.branchElement && oLine.branch !== monthBranch) {
        dynamicReasons.push('월건비화');
      }
      if (ELEMENT_GENERATES[dayEl] === oLine.branchElement) {
        dynamicReasons.push('일진생조');
      } else if (dayEl === oLine.branchElement) {
        dynamicReasons.push('일진비화');
      }
      if (BRANCH_INFO[hourBranch].clash === oLine.branch) {
        dynamicReasons.push(`시지${hourBranch}충참고`);
      }
      const reasonStr = dynamicReasons.join('·');
      return {
        rank: 2,
        isJinkong: false,
        tag: `공망(旬空→가공[假空·해공]: ${reasonStr})`,
        summary: `${oLine.lineNo}효 ${oLine.ganZhi}(${oLine.relativeKo})→가공[假空·해공: ${reasonStr}]`,
      };
    }

    // 3순위: 정적 왕상 해공 (가공[假空·출공대기])
    const staticReasons = [];
    if (seasonStr === '왕(旺)' || seasonStr === '상(相)') {
      staticReasons.push(`왕상득기(월령${seasonStr})`);
    }
    if (ELEMENT_GENERATES[monthEl] === oLine.branchElement) {
      staticReasons.push('월건생조');
    } else if (monthEl === oLine.branchElement) {
      staticReasons.push('월건비화');
    }
    if (ELEMENT_GENERATES[dayEl] === oLine.branchElement) {
      staticReasons.push('일진생조');
    } else if (dayEl === oLine.branchElement) {
      staticReasons.push('일진비화');
    }

    if (staticReasons.length > 0) {
      if (BRANCH_INFO[hourBranch].clash === oLine.branch) {
        staticReasons.push(`시지${hourBranch}충참고`);
      }
      const reasonStr = staticReasons.join('·');
      return {
        rank: 3,
        isJinkong: false,
        tag: `공망(旬空→가공[假空·출공대기]: ${reasonStr})`,
        summary: `${oLine.lineNo}효 ${oLine.ganZhi}(${oLine.relativeKo})→가공[假空·출공대기: ${reasonStr}]`,
      };
    }

    // 4순위: 완전 진공 (진공[眞空·완전무력])
    const voidReasons = ['정효', `월령${seasonStr}`];
    if (ELEMENT_CONTROLS[dayEl] === oLine.branchElement) {
      voidReasons.push('일극(日剋)');
    }
    if (ELEMENT_CONTROLS[monthEl] === oLine.branchElement) {
      voidReasons.push('월극(月剋)');
    }
    if (BRANCH_INFO[hourBranch].clash === oLine.branch) {
      voidReasons.push(`시지${hourBranch}충참고`);
    }
    const reasonStr = `${voidReasons.join('·')}${siblingHint}`;
    return {
      rank: 4,
      isJinkong: true,
      tag: `공망(旬空→진공[眞空·완전무력]: ${reasonStr})`,
      summary: `${oLine.lineNo}효 ${oLine.ganZhi}(${oLine.relativeKo})→진공[眞空·완전무력: ${reasonStr}]`,
    };
  };

  const lineVoidMap = {};
  const summaries = [];
  for (let idx = 0; idx < 6; idx += 1) {
    if (shen.kongBranches.includes(origHex.najiaLines[idx].branch)) {
      const res = evaluateSingleLine(idx);
      lineVoidMap[idx] = res;
      summaries.push(res.summary);
    }
  }

  // 변효(화공망) 4단 분기 판정 헬퍼
  const evaluateChangedLineVoid = (oLine, cLine) => {
    const isYuepo = cLine.branch === shen.yuepo;
    if (isYuepo) {
      return '화공망(化空亡→진공[眞空·완전무력]: 변효월파)';
    }
    const cSeason = getSeasonalStrength(monthBranch, cLine.branchElement);
    const isYouQi =
      cSeason === '왕(旺)' ||
      cSeason === '상(相)' ||
      cLine.branch === monthBranch ||
      ELEMENT_GENERATES[monthEl] === cLine.branchElement ||
      monthEl === cLine.branchElement;
    const isDayClashed = cLine.branch === shen.ripo;
    const isDayBroken = isDayClashed && !isYouQi;

    if (isYouQi) {
      const reasons = [];
      if (cLine.branch === monthBranch) reasons.push('임월건전실');
      if (cSeason === '왕(旺)' || cSeason === '상(相)') reasons.push(`왕상득기(월령${cSeason})`);
      if (ELEMENT_GENERATES[monthEl] === cLine.branchElement) reasons.push('월건생조');
      else if (monthEl === cLine.branchElement && cLine.branch !== monthBranch) {
        reasons.push('월건비화');
      }
      if (isDayClashed && !isDayBroken) reasons.push('일충해공');
      return `화공망(化空亡→가공[假空·해공]: ${reasons.join('·')})`;
    }
    if (isDayBroken) {
      return '화공망(化空亡→가공[假空·지연]: 동화공망·당일일파[출공·합파대기])';
    }
    return '화공망(化空亡→가공[假空·출공대기]: 동화공망[출공시발현])';
  };

  // 복신(伏神) 전용 공망/월파 및 해파·충비노복 판정 헬퍼
  const evaluateFuShenStatus = (baseLine, feiLine, lineIdx) => {
    const fuBr = baseLine.branch;
    const fuEl = baseLine.branchElement;
    const feiBr = feiLine.branch;
    const feiEl = feiLine.branchElement;
    const isKong = shen.kongBranches.includes(fuBr);
    const isPo = fuBr === shen.yuepo;
    const fuSeason = getSeasonalStrength(monthBranch, fuEl);

    // 일지·시지가 복신을 육합으로 살리는지(합기월파/합기복신) & 비신을 충하여 드러내는지(충비노복)
    const rescueHints = [];
    if (BRANCH_INFO[fuBr].combine === dayBranch) {
      rescueHints.push(
        `일지${dayBranch} ${fuBr}${dayBranch}合(${isPo ? '합기월파·해파' : '합기복신'})`
      );
    }
    if (BRANCH_INFO[fuBr].combine === hourBranch) {
      rescueHints.push(
        `시지${hourBranch} ${fuBr}${hourBranch}合(${isPo ? '합기월파·해파' : '합기복신'})`
      );
    }
    if (BRANCH_INFO[feiBr].clash === dayBranch) {
      rescueHints.push(`일지${dayBranch} ${feiBr}${dayBranch}沖(충비노복·노복)`);
    }
    if (BRANCH_INFO[feiBr].clash === hourBranch) {
      rescueHints.push(`시지${hourBranch} ${feiBr}${hourBranch}沖(충비노복·노복)`);
    }

    const clauses = [];

    if (isKong) {
      const siblingHint = baseLine.relativeKo === '형제' ? '·방해육친무력' : '';
      if (isPo) {
        clauses.push(`공망(旬空→진공[眞空·완전무력]: 월파중첩${siblingHint})`);
      } else {
        const dyn = [];
        if (fuBr === monthBranch) dyn.push('임월건전실');
        if (fuBr === shen.ripo) dyn.push('일충출복(沖空則實)');
        for (let mIdx = 0; mIdx < 6; mIdx += 1) {
          if (isValidMovingLine(mIdx)) {
            const mL = origHex.najiaLines[mIdx];
            if (ELEMENT_GENERATES[mL.branchElement] === fuEl) {
              dyn.push(`원신동생(${mL.lineNo}효${mL.branch})`);
            }
          }
        }
        if (dyn.length > 0) {
          clauses.push(`공망(旬空→가공[假空·해공]: ${dyn.join('·')})`);
        } else {
          const stat = [];
          if (fuSeason === '왕(旺)' || fuSeason === '상(相)') stat.push(`왕상득기(월령${fuSeason})`);
          if (ELEMENT_GENERATES[monthEl] === fuEl || monthEl === fuEl) stat.push('월건생부');
          if (ELEMENT_GENERATES[dayEl] === fuEl || dayEl === fuEl) stat.push('일진생부');
          if (ELEMENT_GENERATES[feiEl] === fuEl) stat.push('비신생복신');
          if (stat.length > 0) {
            clauses.push(`공망(旬空→가공[假空·출공대기]: ${stat.join('·')})`);
          } else {
            const vReasons = ['복신휴수', `월령${fuSeason}`];
            if (ELEMENT_CONTROLS[feiEl] === fuEl) vReasons.push('비신극복신');
            if (ELEMENT_CONTROLS[dayEl] === fuEl) vReasons.push('일극');
            clauses.push(
              `공망(旬空→진공[眞空·완전무력]: ${vReasons.join('·')}${siblingHint})`
            );
          }
        }
      }
    }

    if (isPo) {
      if (rescueHints.length > 0) {
        clauses.push(`월파(月破 → ${rescueHints.join(' / ')})`);
      } else {
        clauses.push('월파(月破)');
      }
    } else if (rescueHints.length > 0) {
      clauses.push(`복신구응(${rescueHints.join(' / ')})`);
    }

    return clauses.length > 0 ? `, ${clauses.join(', ')}` : '';
  };

  return {
    lineVoidMap,
    summaries,
    evaluateChangedLineVoid,
    evaluateFuShenStatus,
  };
}

/* ============================================================================
 * [모듈 2] 사주팔자 (saju.js) 공망 해공(원국 1·2·3순위 & 대운·세운 연동) 판정기
 * - 1순위: 지지 본체 해공 (육충·육합·삼합·방합·삼형/상형[자형 辰辰·午午·酉酉·亥亥 제외!], 월령·득령·천을귀인)
 * - 2순위: 동주 천간합 보조해공 (양옆 인접 기둥 |i-j|===1 천간오합, 격합·쟁합 제외, 타지지 지장간 본기·중기 통근 유근/무근 세분화)
 * - 3순위: 원국 진공 (완전무력, 金·火 금공즉명/화공즉발 참고 태그)
 * - 4순위: 현행 대운·세운 전실(填實)·충공(沖空) 병기
 * ============================================================================ */

const SAJU_STEM_COMBINE_PARTNER = {
  甲: { partner: '己', name: '갑기' },
  己: { partner: '甲', name: '갑기' },
  乙: { partner: '庚', name: '을경' },
  庚: { partner: '乙', name: '을경' },
  丙: { partner: '辛', name: '병신' },
  辛: { partner: '丙', name: '병신' },
  丁: { partner: '壬', name: '정임' },
  壬: { partner: '丁', name: '정임' },
  戊: { partner: '癸', name: '무계' },
  癸: { partner: '戊', name: '무계' },
};

// 삼형·상형 쌍 (자형 辰辰·午午·酉酉·亥亥는 동일 공망 중첩이므로 엄격 제외!)
const SAJU_STRICT_XING_PAIRS = [
  ['寅', '巳', '인사형'],
  ['巳', '申', '사신형'],
  ['寅', '申', '인신형'],
  ['丑', '戌', '축술형'],
  ['戌', '未', '술미형'],
  ['丑', '未', '축미형'],
  ['子', '卯', '자묘형'],
];

const SAJU_SANHE_GROUPS = [
  { trio: ['申', '子', '辰'], center: '子', ko: '신자진' },
  { trio: ['亥', '卯', '未'], center: '卯', ko: '해묘미' },
  { trio: ['寅', '午', '戌'], center: '午', ko: '인오술' },
  { trio: ['巳', '酉', '丑'], center: '酉', ko: '사유축' },
];

const SAJU_FANGHE_GROUPS = [
  { trio: ['寅', '卯', '辰'], ko: '인묘진' },
  { trio: ['巳', '午', '未'], ko: '사오미' },
  { trio: ['申', '酉', '戌'], ko: '신유술' },
  { trio: ['亥', '子', '丑'], ko: '해자축' },
];

const SAJU_TIANYI_MAP = {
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

export function resolveSajuPillarVoid({
  targetIdx,
  kongBranches,
  kongTypeLabel,
  pillars,
  hiddenStemsMap,
  activeDaYun,
  seunPillar,
  seunYear,
}) {
  const cols = [
    { idx: 0, key: '연지', pillarKey: '연주', p: pillars.year },
    { idx: 1, key: '월지', pillarKey: '월주', p: pillars.month },
    { idx: 2, key: '일지', pillarKey: '일주', p: pillars.day },
    { idx: 3, key: '시지', pillarKey: '시주', p: pillars.hour },
  ];
  const target = cols[targetIdx];
  const b = target.p.branch;
  const s = target.p.stem;
  if (!kongBranches.includes(b)) return null;

  const dm = pillars.day.stem;
  const monthBr = pillars.month.branch;

  // 1순위: 지지 본체 해공 (합·충·형[자형 제외] + 월령·득령·귀인)
  const tier1Reasons = [];

  for (const other of cols) {
    if (other.idx === targetIdx) continue;
    const ob = other.p.branch;
    const prox = Math.abs(targetIdx - other.idx) === 1 ? '인접' : '원격';
    const pairKo = `${BRANCH_INFO[b].ko}${BRANCH_INFO[ob].ko}`;

    // 육충
    if (BRANCH_INFO[b].clash === ob) {
      tier1Reasons.push(`${pairKo}${prox}육충(${other.key}${ob})`);
    }
    // 육합
    if (BRANCH_INFO[b].combine === ob) {
      tier1Reasons.push(`${pairKo}${prox}육합(${other.key}${ob})`);
    }
    // 삼형·상형 (자형 辰辰·午午·酉酉·亥亥 절대 제외!)
    if (b !== ob) {
      for (const [x, y, xName] of SAJU_STRICT_XING_PAIRS) {
        if ((b === x && ob === y) || (b === y && ob === x)) {
          tier1Reasons.push(`${xName}[${prox}상형:${other.key}${ob}]`);
        }
      }
    }
  }

  // 삼합·반합 및 방합 점검
  const allNatalBranches = new Set(cols.map((c) => c.p.branch));
  for (const g of SAJU_SANHE_GROUPS) {
    if (!g.trio.includes(b)) continue;
    const present = g.trio.filter((x) => allNatalBranches.has(x));
    if (present.length === 3) {
      tier1Reasons.push(`${g.ko}삼합성립`);
    } else if (present.length === 2 && present.includes(g.center)) {
      const partnerBr = present.find((x) => x !== b);
      const partnerCol = cols.find((c) => c.idx !== targetIdx && c.p.branch === partnerBr);
      if (partnerCol) {
        const prox = Math.abs(targetIdx - partnerCol.idx) === 1 ? '인접' : '원격';
        tier1Reasons.push(
          `${BRANCH_INFO[b].ko}${BRANCH_INFO[partnerBr].ko}${prox}반합(${partnerCol.key}${partnerBr})`
        );
      }
    }
  }
  for (const f of SAJU_FANGHE_GROUPS) {
    if (f.trio.includes(b) && f.trio.every((x) => allNatalBranches.has(x))) {
      tier1Reasons.push(`${f.ko}방합성립`);
    }
  }

  // 월령·득령·귀인 점검
  if (targetIdx === 1) {
    tier1Reasons.push('월령당령');
  }
  const bSeason = getSeasonalStrength(monthBr, BRANCH_INFO[b].element);
  if (bSeason === '왕(旺)' || bSeason === '상(相)') {
    tier1Reasons.push(`득령왕상(월령${bSeason})`);
  }
  if (SAJU_TIANYI_MAP[dm]?.includes(b)) {
    tier1Reasons.push('천을귀인동주');
  }

  // 2순위: 동주 천간합 보조해공 (양옆 인접 기둥 |indexA - indexB| === 1 만 인정, 격합·쟁합 제외)
  let adjStemCombineInfo = null;
  const combineMeta = SAJU_STEM_COMBINE_PARTNER[s];
  if (combineMeta) {
    const partnerStem = combineMeta.partner;
    const adjIndices = [targetIdx - 1, targetIdx + 1].filter((idx) => idx >= 0 && idx < 4);
    const matchingAdj = adjIndices.filter((idx) => cols[idx].p.stem === partnerStem);

    // 양옆에 동일한 합 상대 천간이 모두 있는 경우(예: 壬-丁-壬) 쟁합이므로 제외
    if (matchingAdj.length === 1) {
      const partnerIdx = matchingAdj[0];
      // 합 상대 천간 기준에서도 반대편 인접 기둥에 또 다른 s가 있으면(예: 丁-壬-丁) 쟁합이므로 제외
      const otherSideOfPartner = 2 * partnerIdx - targetIdx;
      const isJeonghap =
        otherSideOfPartner >= 0 &&
        otherSideOfPartner < 4 &&
        cols[otherSideOfPartner].p.stem === s;

      if (!isJeonghap) {
        // 통근(뿌리) 판별: 현재 공망 당사자인 무력한 지지(targetIdx) 단독 뿌리는 제외하고
        // 타 지지(other.idx !== targetIdx)의 지장간(본기/정기·중기)에 동일 오행으로 통근했는지 확인
        const stemEl = STEM_INFO[s].element;
        const rootCols = [];
        for (const other of cols) {
          if (other.idx === targetIdx) continue;
          const hiddenList = hiddenStemsMap[other.p.branch] || [];
          const hasMainOrMidRoot = hiddenList.some(
            (h) =>
              (h.role === '정기' || h.role === '중기') &&
              STEM_INFO[h.stem].element === stemEl
          );
          if (hasMainOrMidRoot) {
            rootCols.push(`${other.key}${other.p.branch}`);
          }
        }
        adjStemCombineInfo = {
          partnerCol: cols[partnerIdx],
          combineName: combineMeta.name,
          hasRoot: rootCols.length > 0,
          rootCols,
        };
      }
    }
  }

  // 4순위: 대운·세운(연운) 전실(填實)·충공(沖空) 확인
  const luckNotes = [];
  if (activeDaYun) {
    if (activeDaYun.branch === b) {
      luckNotes.push(`${activeDaYun.order}대운(${activeDaYun.ganZhi}) 전실`);
    } else if (BRANCH_INFO[b].clash === activeDaYun.branch) {
      luckNotes.push(`${activeDaYun.order}대운(${activeDaYun.ganZhi}) ${b}${activeDaYun.branch}沖 충공`);
    }
  }
  if (seunPillar) {
    if (seunPillar.branch === b) {
      luckNotes.push(`${seunYear}년 세운(${seunPillar.ganZhi}) 전실`);
    } else if (BRANCH_INFO[b].clash === seunPillar.branch) {
      luckNotes.push(`${seunYear}년 세운(${seunPillar.ganZhi}) ${b}${seunPillar.branch}沖 충공`);
    }
  }
  const luckArrow = luckNotes.length > 0 ? ` → 대운·세운 해공[${luckNotes.join(' · ')}]` : '';

  // 최종 등급 결정
  if (tier1Reasons.length > 0) {
    const stemSuffix = adjStemCombineInfo
      ? `·천간${adjStemCombineInfo.combineName}인접합`
      : '';
    const detail = `${tier1Reasons.join('·')}${stemSuffix} 성립`;
    return {
      rank: 1,
      isJinkong: false,
      shortTag: `${kongTypeLabel}:해공/가공[${detail}]`,
      fullText: `${target.key}(${b} — 해공/가공[${detail}]${luckArrow})`,
    };
  }

  if (adjStemCombineInfo) {
    if (adjStemCombineInfo.hasRoot) {
      const detail = `지지합충없음·동주천간 ${adjStemCombineInfo.combineName}인접실합(유근:${adjStemCombineInfo.rootCols.join('·')})`;
      return {
        rank: 2,
        isJinkong: false,
        shortTag: `${kongTypeLabel}:반해공[동주천간 ${adjStemCombineInfo.combineName}인접실합(유근)]`,
        fullText: `${target.key}(${b} — 반해공[${detail}]${luckArrow})`,
      };
    }
    const detail = `지지합충없음·동주천간 ${adjStemCombineInfo.combineName}인접허합(무근)`;
    return {
      rank: 2,
      isJinkong: false,
      shortTag: `${kongTypeLabel}:약해공[동주천간 ${adjStemCombineInfo.combineName}인접허합(무근)]`,
      fullText: `${target.key}(${b} — 약해공[${detail}]${luckArrow})`,
    };
  }

  // 3순위: 원국 진공 (완전무력)
  const el = BRANCH_INFO[b].element;
  let extraImagery = '';
  if (el === '金') extraImagery = '·금공즉명(金空則鳴)참고';
  else if (el === '火') extraImagery = '·화공즉발(火空則發)참고';

  const selfXingNote = cols.some((c) => c.idx !== targetIdx && c.p.branch === b)
    ? `·동일공망중첩(重空)`
    : '';

  return {
    rank: 3,
    isJinkong: true,
    shortTag: `${kongTypeLabel}:원국 진공[眞空·완전무력]${luckNotes.length > 0 ? `→운해공` : ''}`,
    fullText: `${target.key}(${b} — 원국 진공[眞空·완전무력: 합충없음·월령${bSeason}${selfXingNote}${extraImagery}]${luckArrow})`,
  };
}

/* ============================================================================
 * [모듈 3] 대육임 (liuren.js) 4종 공망 위계 분리 및 삼전 직달 판정기
 * 1. 치일불공·치월불공 (임일진·임월건·월령왕기 실체화 면책)
 * 2. 시공망 vs 일순공 분리 (단기시공망[점시한정])
 * 3. 좌지공망 본체 실존 명시 (좌지공망[함공·천반본체實] + 마성/왕상/충 활성)
 * 4. 천반 일순공 가공(초전동공·마성동주·왕상·일월점시충) vs 진공(휴수사기·둔간空·완전무력)
 * 5. 삼전 메타 규칙: 초전==실 && 중전==진공 && 말전==천반본체실 -> 중전진공 직달말전
 * ============================================================================ */

export function evaluateLiurenPalaceVoid({
  hBranch,
  seatEarth,
  dungan,
  orderIdx,
  pillars,
  yuejiang,
  dayKong,
  hourKong,
  transmissions,
  shensha,
}) {
  const monthBranch = pillars.month.branch;
  const dayBranch = pillars.day.branch;
  const hourBranch = pillars.hour.branch;
  const hSeason = getSeasonalStrength(monthBranch, BRANCH_INFO[hBranch].element);

  const horseList = [];
  if (hBranch === shensha.일역마) horseList.push('일역마');
  if (hBranch === shensha.시역마) horseList.push('시역마');
  if (hBranch === shensha.정마_순수마) horseList.push('정마');
  if (hBranch === shensha.천마) horseList.push('천마');
  if (hBranch === shensha.천역_연마) horseList.push('연역마');

  const isDayZhi = hBranch === dayBranch;
  const isMonthZhi = hBranch === monthBranch;
  const isWang = hSeason === '왕(旺)';
  const isXiang = hSeason === '상(相)';

  const flags = [];
  let isHeavenJinkong = false;
  const isHeavenBodyReal = !dayKong.includes(hBranch);

  // A. 천반 일순공(dayKong) 판정 (기하학적 버그 방지: 지반 공망 여부와 무관하게 천반 독자 판정!)
  if (dayKong.includes(hBranch)) {
    // 1. 치일불공·치월불공 (일진·월건과 동일하거나 월령 왕기)
    if (isDayZhi || isMonthZhi || isWang) {
      const exempt = [];
      if (isDayZhi) exempt.push('임일진(일진임함)');
      if (isMonthZhi) exempt.push('임월건(월건임함)');
      if (isWang) exempt.push('왕기 실체화');
      flags.push(`천반순공(무효→치일/치월불공: ${exempt.join('·')})`);
    } else {
      // 4. 가공(해공) vs 진공 분기
      const activeReasons = [];
      if (orderIdx === 0) {
        activeReasons.push('초전동공(발용)');
      } else if (orderIdx === 2 && transmissions[0] === hBranch) {
        activeReasons.push('말전귀결(초전동공연동)');
      } else if (orderIdx === 1 && transmissions[0] === hBranch) {
        activeReasons.push('중전이행(초전동공연동)');
      } else if (orderIdx === null && transmissions[0] === hBranch) {
        activeReasons.push(transmissions[2] === hBranch ? '초말회환발용' : '초전동공(발용)');
      }
      if (horseList.length > 0) {
        activeReasons.push(`마성동주(${horseList.join('·')})`);
      }
      if (isXiang) {
        activeReasons.push(`월령상(相)기`);
      }
      if (hBranch === yuejiang.branch) {
        activeReasons.push('월장전실');
      }
      if (BRANCH_INFO[hBranch].clash === dayBranch) {
        activeReasons.push(`일충해공(${dayBranch}沖)`);
      }
      if (BRANCH_INFO[hBranch].clash === monthBranch) {
        activeReasons.push(`월충해공(${monthBranch}沖)`);
      }
      if (BRANCH_INFO[hBranch].clash === hourBranch) {
        activeReasons.push(`점시충해공(${hourBranch}沖)`);
      }

      if (activeReasons.length > 0) {
        flags.push(`천반순공(空亡→가공[假空·해공]: ${activeReasons.join('·')})`);
      } else {
        isHeavenJinkong = true;
        const dunganNote = dungan === '空' ? '·순중둔간[空]' : '';
        flags.push(
          `천반순공(空亡→진공[眞空·완전무력]: 휴수사기[월령${hSeason}]${dunganNote})`
        );
      }
    }
  }

  // B. 좌지공망(발밑 지반이 일순공) 판정
  if (dayKong.includes(seatEarth)) {
    if (!dayKong.includes(hBranch)) {
      const activeNotes = [];
      if (isDayZhi) activeNotes.push('임일진(일진임함)');
      if (isMonthZhi) activeNotes.push('임월건(월건임함)');
      if (horseList.length > 0) activeNotes.push(`마성활성(${horseList.join('·')})`);
      if (isWang || isXiang) activeNotes.push(`월령${hSeason}`);
      if (hBranch !== hourBranch && BRANCH_INFO[hBranch].clash === hourBranch) {
        activeNotes.push(`점시${hourBranch}충`);
      }
      if (hBranch !== dayBranch && BRANCH_INFO[hBranch].clash === dayBranch) {
        activeNotes.push(`일진${dayBranch}충`);
      }
      if (hBranch !== monthBranch && BRANCH_INFO[hBranch].clash === monthBranch) {
        activeNotes.push(`월건${monthBranch}충`);
      }
      const suffix = activeNotes.length > 0 ? `·${activeNotes.join('·')}` : '';
      flags.push(`좌지공망(지반${seatEarth}空→함공·천반본체實[${hBranch}實${suffix}])`);
    } else {
      flags.push(`좌지공망(지반${seatEarth}空·천지동공)`);
    }
  }

  // C. 시공망(hourKong) 판정 (일순공과 엄격 분리 & 치일/치월불공 면책 최우선 적용)
  if (hourKong.includes(hBranch)) {
    if (isDayZhi || isMonthZhi || isWang) {
      const exempt = [];
      if (isDayZhi) exempt.push('임일진(일진임함)');
      if (isMonthZhi) exempt.push('임월건(월건임함)');
      if (isWang) exempt.push('왕기 실체화');
      flags.push(`단기시공망(무효→${exempt.join('·')})`);
    } else if (!dayKong.includes(hBranch)) {
      flags.push('단기시공망(점시한정)');
    } else {
      flags.push('단기시공망(일순공중첩·점시한정)');
    }
  }

  return {
    flags,
    isHeavenJinkong,
    isHeavenBodyReal: isHeavenBodyReal && !isHeavenJinkong,
  };
}

export function checkLiurenMiddleVoidBypass(sanChuan) {
  if (!sanChuan || sanChuan.length < 3) return null;
  const [chu, zhong, mo] = sanChuan;
  // 초전 == 실(해공 포함: !chu.isHeavenJinkong) && 중전 == 진공(zhong.isHeavenJinkong) && 말전 == 천반본체 실(mo.isHeavenBodyReal)
  if (!chu.isHeavenJinkong && zhong.isHeavenJinkong && mo.isHeavenBodyReal) {
    return `[삼전특수법리: 중전진공(중간단계 생략·무력화) → 초전에서 말전으로 직달(直達)]`;
  }
  return null;
}

/* ============================================================================
 * [모듈 4] 기문둔갑 (qimen.js) 구궁 공망 해공(본궁/대궁 마동충공·직부직사·왕상·공묘) 판정기
 * ============================================================================ */

const QIMEN_OPPOSITE_PALACE = {
  1: 9,
  9: 1,
  2: 8,
  8: 2,
  3: 7,
  7: 3,
  4: 6,
  6: 4,
};

const QIMEN_STEM_TOMB_PALACES = {
  乙: [2, 6],
  丙: [6],
  戊: [6],
  丁: [8],
  己: [8],
  庚: [8],
  辛: [4],
  壬: [4],
  癸: [2],
};

export function evaluateQimenPalaceVoid({
  pNum,
  palaceMeta,
  kongBranchesHit,
  kongTypeLabel,
  pillars,
  dayYima,
  hourYima,
  starDestPalace,
  zhifuStar,
  doorDestPalace,
  zhishiDoor,
  starObj,
  doorObj,
  hStems,
}) {
  if (!kongBranchesHit || kongBranchesHit.length === 0) return null;

  const meta = palaceMeta[pNum];
  const oppNum = QIMEN_OPPOSITE_PALACE[pNum];
  const oppMeta = oppNum ? palaceMeta[oppNum] : null;
  const monthBranch = pillars.month.branch;

  const reasons = [];

  // 1. 본궁 마성동림 vs 대궁 마동충공(對宮 馬動沖空)
  if (dayYima === hourYima) {
    if (meta.branches.includes(dayYima)) {
      reasons.push(`일·시역마(${dayYima}) 마성동림`);
    } else if (oppMeta && oppMeta.branches.includes(dayYima)) {
      reasons.push(`대궁(${oppNum}궁${oppMeta.gua}) 일·시역마(${dayYima}) 대궁 마동충공`);
    }
  } else {
    if (meta.branches.includes(dayYima)) {
      reasons.push(`일역마(${dayYima}) 마성동림`);
    } else if (oppMeta && oppMeta.branches.includes(dayYima)) {
      reasons.push(`대궁(${oppNum}궁${oppMeta.gua}) 일역마(${dayYima}) 대궁 마동충공`);
    }
    if (meta.branches.includes(hourYima)) {
      reasons.push(`시역마(${hourYima}) 마성동림`);
    } else if (oppMeta && oppMeta.branches.includes(hourYima)) {
      reasons.push(`대궁(${oppNum}궁${oppMeta.gua}) 시역마(${hourYima}) 대궁 마동충공`);
    }
  }

  // 2. 직부(直符) 또는 직사(直使) 임궁
  if (pNum === starDestPalace) {
    reasons.push(`직부(${zhifuStar})임궁`);
  }
  if (pNum === doorDestPalace) {
    reasons.push(`직사(${zhishiDoor})임궁`);
  }

  // 3. 궁내 주요 구성(九星)·팔문(八門) 월령 왕상(旺相)
  const starStr = getSeasonalStrength(monthBranch, starObj.element);
  const doorStr = getSeasonalStrength(monthBranch, doorObj.element);
  if (starStr === '왕(旺)' || starStr === '상(相)') {
    reasons.push(`구성(${starObj.name})월령${starStr}`);
  }
  if (doorStr === '왕(旺)' || doorStr === '상(相)') {
    reasons.push(`팔문(${doorObj.name})월령${doorStr}`);
  }

  // 천반 삼기육의 입묘 중첩 (공묘 空墓) 점검
  const tombStems = (hStems || []).filter((hs) => QIMEN_STEM_TOMB_PALACES[hs]?.includes(pNum));
  const kongMuTag =
    tombStems.length > 0 ? ` · ⚠️공묘(空墓:${tombStems.join('·')}입묘중첩주의)` : '';

  const brLabel = kongBranchesHit.join('·');
  if (reasons.length > 0) {
    return {
      isJinkong: false,
      tag: `${kongTypeLabel}(${brLabel}→가공/충실[假空·해공]: ${reasons.join('·')}${kongMuTag})`,
      summary: `${brLabel}[${pNum}궁${meta.gua}→가공/충실(해공: ${reasons.join('·')}${kongMuTag})]`,
    };
  }

  return {
    isJinkong: true,
    tag: `${kongTypeLabel}(${brLabel}→진공[眞空·완전무력]: 성[${starStr}]·문[${doorStr}] 휴수폐사·무마성·무직부직사${kongMuTag})`,
    summary: `${brLabel}[${pNum}궁${meta.gua}→진공(眞空·완전무력: 성[${starStr}]·문[${doorStr}] 휴수폐사${kongMuTag})]`,
  };
}

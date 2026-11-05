import { createSeededRng } from '../core/entropy.js';
import {
  BRANCH_INFO,
  computeExactFourPillars,
  evaluateTiYongRelation,
  getHexagramByLines,
  getHexagramByTrigrams,
  getMutualHexagram,
  getSeasonalStrength,
  getTrigramByXiantianNum,
} from './hexagramsData.js';

function mod8ToXiantian(sum) {
  const n = Math.abs(Math.trunc(Number(sum) || 1));
  const rem = n % 8;
  return rem === 0 ? 8 : rem;
}

function mod6ToLine(sum) {
  const n = Math.abs(Math.trunc(Number(sum) || 1));
  const rem = n % 6;
  return rem === 0 ? 6 : rem;
}

export const meihuaEngine = {
  defaultOptions: {
    castMode: 'auto', // 'auto' (follows ROW 01 time/seed) | 'time' | 'seed' | 'numbers'
    upperNum: 15,
    lowerNum: 22,
    movingNum: 37,
  },

  renderControls(container, options, updateOptions) {
    const mode = options.castMode || 'auto';
    const isNumbers = mode === 'numbers';
    const uNum = Math.max(1, Math.trunc(Number(options.upperNum) || 15));
    const lNum = Math.max(1, Math.trunc(Number(options.lowerNum) || 22));
    const mNum = Math.max(1, Math.trunc(Number(options.movingNum) || uNum + lNum));

    const wrapper = document.createElement('div');
    wrapper.className = 'slot-panel';
    wrapper.innerHTML = `
      <div class="slot-header">
        <span class="slot-title">매화역수 작괘(作卦) 방식</span>
        <div class="slot-inline-radios">
          <label class="radio-chip">
            <input type="radio" name="meihua-cast-mode" value="auto" ${mode === 'auto' ? 'checked' : ''} />
            <span>ROW 01 연동 (시각 기준=시간작괘 / 난수 시드=수리작괘)</span>
          </label>
          <label class="radio-chip">
            <input type="radio" name="meihua-cast-mode" value="time" ${mode === 'time' ? 'checked' : ''} />
            <span>선천 시간 작괘 고정 (연지+월+일+시)</span>
          </label>
          <label class="radio-chip">
            <input type="radio" name="meihua-cast-mode" value="seed" ${mode === 'seed' ? 'checked' : ''} />
            <span>난수 시드 수리 작괘</span>
          </label>
          <label class="radio-chip">
            <input type="radio" name="meihua-cast-mode" value="numbers" ${isNumbers ? 'checked' : ''} />
            <span>후천 보수기괘 (숫자 3개 지정)</span>
          </label>
        </div>
      </div>

      ${
        isNumbers
          ? `
        <div class="slot-grid-3">
          <label class="slot-field">
            <span class="slot-label">상괘용 숫자 (÷8 선천팔괘)</span>
            <input type="number" class="input-mono" data-mh-field="upperNum" min="1" step="1" value="${uNum}" />
          </label>
          <label class="slot-field">
            <span class="slot-label">하괘용 숫자 (÷8 선천팔괘)</span>
            <input type="number" class="input-mono" data-mh-field="lowerNum" min="1" step="1" value="${lNum}" />
          </label>
          <label class="slot-field">
            <span class="slot-label">동효용 숫자 (÷6 동효 위치)</span>
            <input type="number" class="input-mono" data-mh-field="movingNum" min="1" step="1" value="${mNum}" />
          </label>
        </div>
      `
          : ''
      }
    `;

    wrapper.querySelectorAll('input[name="meihua-cast-mode"]').forEach((r) => {
      r.addEventListener('change', (e) => {
        updateOptions({ castMode: e.target.value });
      });
    });

    wrapper.querySelectorAll('[data-mh-field]').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const key = e.target.getAttribute('data-mh-field');
        const val = Math.max(1, Math.trunc(Number(e.target.value) || 1));
        updateOptions({ [key]: val });
      });
    });

    container.appendChild(wrapper);
  },

  compute(ctx) {
    const s =
      ctx.timeBasis === 'natal' ? ctx.natalSolar : ctx.horarySolar || ctx.primarySolar;
    const pillars = computeExactFourPillars(s);
    const rawMode = ctx.options?.castMode || 'auto';
    const effectiveMode =
      rawMode === 'auto' ? (ctx.timeBasis === 'seed' ? 'seed' : 'time') : rawMode;

    const yearBranchNum = BRANCH_INFO[pillars.year.branch].order1Based;
    const lunarMonthNum = pillars.lunar.month;
    const lunarDayNum = pillars.lunar.day;
    const hourBranchNum = BRANCH_INFO[pillars.hour.branch].order1Based;

    let upperSum;
    let lowerSum;
    let movingSum;
    let methodName;
    let formulaDetailUpper;
    let formulaDetailLower;
    let formulaDetailMoving;
    let resolvedSeed = ctx.seed;

    if (effectiveMode === 'seed') {
      const rng = createSeededRng(ctx.seed, 'meihua-seed-numbers');
      resolvedSeed = rng.seed;
      upperSum = rng.nextInt(1, 64);
      lowerSum = rng.nextInt(1, 64);
      movingSum = upperSum + lowerSum + hourBranchNum;

      const uRem = mod8ToXiantian(upperSum);
      const lRem = mod8ToXiantian(lowerSum);
      const mRem = mod6ToLine(movingSum);

      methodName = `난수 시드 후천 수리 작괘법 (Seed=${rng.seed})`;
      formulaDetailUpper = `시드 제1수[${upperSum}] ÷ 8 나머지 ${upperSum % 8 === 0 ? '0(8로 치환)' : upperSum % 8} → 선천 ${uRem}수`;
      formulaDetailLower = `시드 제2수[${lowerSum}] ÷ 8 나머지 ${lowerSum % 8 === 0 ? '0(8로 치환)' : lowerSum % 8} → 선천 ${lRem}수`;
      formulaDetailMoving = `(제1수[${upperSum}] + 제2수[${lowerSum}] + 시지[${pillars.hour.branch}=${hourBranchNum}]) = ${movingSum} ÷ 6 나머지 ${movingSum % 6 === 0 ? '0(6으로 치환)' : movingSum % 6} → 제${mRem}효 발동`;
    } else if (effectiveMode === 'numbers') {
      methodName = '후천 보수기괘법 (상괘수·하괘수·동효수 수리 작괘)';
      upperSum = Math.max(1, Math.trunc(Number(ctx.options?.upperNum) || 15));
      lowerSum = Math.max(1, Math.trunc(Number(ctx.options?.lowerNum) || 22));
      movingSum = Math.max(1, Math.trunc(Number(ctx.options?.movingNum) || upperSum + lowerSum));

      const uRem = mod8ToXiantian(upperSum);
      const lRem = mod8ToXiantian(lowerSum);
      const mRem = mod6ToLine(movingSum);

      formulaDetailUpper = `입력 상괘수[${upperSum}] ÷ 8 나머지 ${upperSum % 8 === 0 ? '0(8로 치환)' : upperSum % 8} → 선천 ${uRem}수`;
      formulaDetailLower = `입력 하괘수[${lowerSum}] ÷ 8 나머지 ${lowerSum % 8 === 0 ? '0(8로 치환)' : lowerSum % 8} → 선천 ${lRem}수`;
      formulaDetailMoving = `입력 동효수[${movingSum}] ÷ 6 나머지 ${movingSum % 6 === 0 ? '0(6으로 치환)' : movingSum % 6} → 제${mRem}효 발동`;
    } else {
      methodName = '선천 시간 작괘법 (연지수+음력월+음력일+시지수)';
      upperSum = yearBranchNum + lunarMonthNum + lunarDayNum;
      lowerSum = upperSum + hourBranchNum;
      movingSum = lowerSum;

      const uRem = mod8ToXiantian(upperSum);
      const lRem = mod8ToXiantian(lowerSum);
      const mRem = mod6ToLine(movingSum);

      formulaDetailUpper = `연지[${pillars.year.branch}=${yearBranchNum}] + 음력월[${lunarMonthNum}] + 음력일[${lunarDayNum}] = ${upperSum} → ${upperSum} ÷ 8 나머지 ${upperSum % 8 === 0 ? '0(8로 치환)' : upperSum % 8} → 선천 ${uRem}수`;
      formulaDetailLower = `상괘합[${upperSum}] + 시지[${pillars.hour.branch}=${hourBranchNum}] = ${lowerSum} → ${lowerSum} ÷ 8 나머지 ${lowerSum % 8 === 0 ? '0(8로 치환)' : lowerSum % 8} → 선천 ${lRem}수`;
      formulaDetailMoving = `총합[${movingSum}] ÷ 6 나머지 ${movingSum % 6 === 0 ? '0(6으로 치환)' : movingSum % 6} → 제${mRem}효 발동`;
    }

    const upperTrigram = getTrigramByXiantianNum(mod8ToXiantian(upperSum));
    const lowerTrigram = getTrigramByXiantianNum(mod8ToXiantian(lowerSum));
    const movingLine = mod6ToLine(movingSum);

    const origHex = getHexagramByTrigrams(upperTrigram, lowerTrigram);
    const mutualHex = getMutualHexagram(origHex.lines);

    const changedLines = [...origHex.lines];
    changedLines[movingLine - 1] ^= 1;
    const changedHex = getHexagramByLines(changedLines);

    // 체용(體用) 구분: 동효가 없는 팔괘 = 체괘(體), 동효가 있는 팔괘 = 용괘(用)
    const isMovingInLower = movingLine <= 3;
    const tiTrigram = isMovingInLower ? origHex.upper : origHex.lower;
    const tiPosition = isMovingInLower ? '상괘(외괘)' : '하괘(내괘)';
    const origYongTrigram = isMovingInLower ? origHex.lower : origHex.upper;
    const yongPosition = isMovingInLower ? '하괘(내괘)' : '상괘(외괘)';
    const changedYongTrigram = isMovingInLower ? changedHex.lower : changedHex.upper;

    // 체용 생극 판정 (본괘 / 내호괘 / 외호괘 / 변괘)
    const relOrig = evaluateTiYongRelation(tiTrigram.element, origYongTrigram.element);
    const relMutualInner = evaluateTiYongRelation(tiTrigram.element, mutualHex.lower.element);
    const relMutualOuter = evaluateTiYongRelation(tiTrigram.element, mutualHex.upper.element);
    const relChanged = evaluateTiYongRelation(tiTrigram.element, changedYongTrigram.element);

    // 월령 기준 왕상휴수사
    const mBranch = pillars.month.branch;
    const tiStrength = getSeasonalStrength(mBranch, tiTrigram.element);
    const origYongStrength = getSeasonalStrength(mBranch, origYongTrigram.element);
    const mutInnerStrength = getSeasonalStrength(mBranch, mutualHex.lower.element);
    const mutOuterStrength = getSeasonalStrength(mBranch, mutualHex.upper.element);
    const changedYongStrength = getSeasonalStrength(mBranch, changedYongTrigram.element);

    // 소강절 매화역수 기본 응기수 (본괘 선천수 합 + 호괘 선천수 합 + 변괘 선천수 합)
    const baseNumSum = origHex.upper.xiantianNum + origHex.lower.xiantianNum;
    const mutualNumSum = mutualHex.upper.xiantianNum + mutualHex.lower.xiantianNum;
    const changedNumSum = changedHex.upper.xiantianNum + changedHex.lower.xiantianNum;
    const totalQiShu = baseNumSum + mutualNumSum + changedNumSum;

    const linesOut = [
      `[IF4EVER ORACLE TELEMETRY // ${ctx.engine.no}. ${ctx.engine.nameKo} (${ctx.engine.nameEn})]`,
      `- 점사 시각: 표준시 ${s.formatted.civil} / 적용시각 ${s.formatted.effective} (${s.formatted.utcOffsetLabel}, 관측지: ${ctx.geo.label})`,
      `- 진태양시 반영 여부: ${ctx.useTrueSolarTime ? `적용됨 [총 보정 ${s.formatted.rawTotalOffsetKo} = 경도 ${s.formatted.longitudeOffsetKo} + 균시차 ${s.formatted.equationOfTimeKo}]` : `미적용 [참고 진태양시: ${s.formatted.trueSolar}]`}`,
      `- 사주 간지: 연주 ${pillars.year.ganZhi}(${pillars.year.ko}) / 월주 ${pillars.month.ganZhi}(${pillars.month.ko}) / 일주 ${pillars.day.ganZhi}(${pillars.day.ko}) / 시주 ${pillars.hour.ganZhi}(${pillars.hour.ko})`,
      `- 음력 연월일: ${pillars.lunar.label} (연지=${pillars.year.branch}[${yearBranchNum}], 월수=${lunarMonthNum}, 일수=${lunarDayNum}, 시지=${pillars.hour.branch}[${hourBranchNum}])`,
      `- 작괘 방식: ${methodName}`,
      `- 상괘 산출 수식: ${formulaDetailUpper} → ${upperTrigram.ko}(${upperTrigram.hanja} ${upperTrigram.symbol}, 오행:${upperTrigram.element})`,
      `- 하괘 산출 수식: ${formulaDetailLower} → ${lowerTrigram.ko}(${lowerTrigram.hanja} ${lowerTrigram.symbol}, 오행:${lowerTrigram.element})`,
      `- 동효 산출 수식: ${formulaDetailMoving}`,
      `- 본괘(本卦 — 발단·초기): ${origHex.no}. ${origHex.nameKo}(${origHex.hanjaFull}) [상괘: ${origHex.upper.ko}(${origHex.upper.hanja}/${origHex.upper.element}) / 하괘: ${origHex.lower.ko}(${origHex.lower.hanja}/${origHex.lower.element})]`,
      `- 호괘(互卦 — 전개·중기): ${mutualHex.no}. ${mutualHex.nameKo}(${mutualHex.hanjaFull}) [외호괘(3·4·5효): ${mutualHex.upper.ko}(${mutualHex.upper.hanja}/${mutualHex.upper.element}) / 내호괘(2·3·4효): ${mutualHex.lower.ko}(${mutualHex.lower.hanja}/${mutualHex.lower.element})]`,
      `- 변괘(變卦 — 결말·종기): ${changedHex.no}. ${changedHex.nameKo}(${changedHex.hanjaFull}) [상괘: ${changedHex.upper.ko}(${changedHex.upper.hanja}/${changedHex.upper.element}) / 하괘: ${changedHex.lower.ko}(${changedHex.lower.hanja}/${changedHex.lower.element})]`,
      `- 동효 위치: 제${movingLine}효 발동 (${origHex.lines[movingLine - 1] === 1 ? '양효(⚊) → 음효(⚋)' : '음효(⚋) → 양효(⚊)'})`,
      `- 체괘(體卦 — 주체·아방): ${tiPosition} ${tiTrigram.ko}(${tiTrigram.hanja} ${tiTrigram.symbol}) / 오행 ${tiTrigram.element}(${tiTrigram.elementKo}) / 선천수 ${tiTrigram.xiantianNum} / 후천방위 ${tiTrigram.houtianDir}`,
      `- 용괘(用卦 — 대상·사건): ${yongPosition} ${origYongTrigram.ko}(${origYongTrigram.hanja} ${origYongTrigram.symbol}) / 오행 ${origYongTrigram.element}(${origYongTrigram.elementKo}) → 동효 변역 후 변용괘(變用卦): ${changedYongTrigram.ko}(${changedYongTrigram.hanja} ${changedYongTrigram.symbol}) / 오행 ${changedYongTrigram.element}(${changedYongTrigram.elementKo})`,
      `- [체용 생극 1 — 본괘(초기 상황)]: ${relOrig.summary}`,
      `- [체용 생극 2 — 내호괘(중기 전반)]: ${relMutualInner.summary}`,
      `- [체용 생극 3 — 외호괘(중기 후반)]: ${relMutualOuter.summary}`,
      `- [체용 생극 4 — 변괘(최종 결말)]: ${relChanged.summary}`,
      `- 계절(월령: ${mBranch}월) 왕상휴수사: 체괘[${tiTrigram.hanja}${tiTrigram.element}: ${tiStrength}] / 본용괘[${origYongTrigram.hanja}${origYongTrigram.element}: ${origYongStrength}] / 내호괘[${mutualHex.lower.hanja}${mutualHex.lower.element}: ${mutInnerStrength}] / 외호괘[${mutualHex.upper.hanja}${mutualHex.upper.element}: ${mutOuterStrength}] / 변용괘[${changedYongTrigram.hanja}${changedYongTrigram.element}: ${changedYongStrength}]`,
      `- 체당(體黨) vs 용당(用黨) 세력 비교: 본·호·변 6개 경괘 중 체괘 동류·생체(조력) vs 용괘 동류·극체(소모/압박) 비율 점검용 원소 배열 = [상:${origHex.upper.element}, 하:${origHex.lower.element}, 외호:${mutualHex.upper.element}, 내호:${mutualHex.lower.element}, 변상:${changedHex.upper.element}, 변하:${changedHex.lower.element}]`,
      `- 선천 괘기 응기수(應期數): 본괘수(${baseNumSum}) / 호괘수(${mutualNumSum}) / 변괘수(${changedNumSum}) / 합산수(${totalQiShu}) [행동시 가배(${totalQiShu * 2}), 좌정시 그대로(${totalQiShu}), 지체시 감반(${(totalQiShu / 2).toFixed(1)})]`,
      `- 주역 원전 — 본괘 괘사: ${origHex.guaCi}`,
      `- 주역 원전 — 본괘 ${movingLine}효사: ${origHex.yaoCi[movingLine - 1]}`,
      `- 주역 원전 — 호괘 괘사: ${mutualHex.guaCi}`,
      `- 주역 원전 — 변괘 괘사: ${changedHex.guaCi}`,
    ];

    const uXiantian = mod8ToXiantian(upperSum);
    const lXiantian = mod8ToXiantian(lowerSum);
    const xiantianEnMap = {
      1: 'Qian',
      2: 'Dui',
      3: 'Li',
      4: 'Zhen',
      5: 'Xun',
      6: 'Kan',
      7: 'Gen',
      8: 'Kun',
    };
    const hexUnicode = (no) =>
      no >= 1 && no <= 64 ? String.fromCodePoint(0x4dc0 + no - 1) : '';

    return {
      rawText: linesOut.join('\n'),
      seed: resolvedSeed,
      visualPayload: {
        type: '3d',
        simType: 'meihua',
        simData: {
          mode: effectiveMode,
          upperSum,
          lowerSum,
          movingSum,
          upperXiantian: uXiantian,
          lowerXiantian: lXiantian,
          movingLine,
          timeComponents: {
            yearBranch: pillars.year.branch,
            yearNum: yearBranchNum,
            lunarMonth: lunarMonthNum,
            lunarDay: lunarDayNum,
            hourBranch: pillars.hour.branch,
            hourNum: hourBranchNum,
          },
          upperTrigram: {
            ko: upperTrigram.ko,
            hanja: upperTrigram.hanja,
            en: xiantianEnMap[upperTrigram.xiantianNum] || upperTrigram.hanja,
            symbol: upperTrigram.symbol,
            element: upperTrigram.element,
            xiantianNum: upperTrigram.xiantianNum,
          },
          lowerTrigram: {
            ko: lowerTrigram.ko,
            hanja: lowerTrigram.hanja,
            en: xiantianEnMap[lowerTrigram.xiantianNum] || lowerTrigram.hanja,
            symbol: lowerTrigram.symbol,
            element: lowerTrigram.element,
            xiantianNum: lowerTrigram.xiantianNum,
          },
          origHex: {
            no: origHex.no,
            num: origHex.no,
            name: origHex.nameKo,
            nameKo: origHex.nameKo,
            hanja: origHex.hanjaFull,
            hanjaFull: origHex.hanjaFull,
            symbol: hexUnicode(origHex.no),
            lines: origHex.lines,
          },
          mutualHex: {
            no: mutualHex.no,
            num: mutualHex.no,
            name: mutualHex.nameKo,
            nameKo: mutualHex.nameKo,
            hanja: mutualHex.hanjaFull,
            hanjaFull: mutualHex.hanjaFull,
            symbol: hexUnicode(mutualHex.no),
            lines: mutualHex.lines,
          },
          changedHex: {
            no: changedHex.no,
            num: changedHex.no,
            name: changedHex.nameKo,
            nameKo: changedHex.nameKo,
            hanja: changedHex.hanjaFull,
            hanjaFull: changedHex.hanjaFull,
            symbol: hexUnicode(changedHex.no),
            lines: changedHex.lines,
          },
          isMovingInLower,
          tiSummaryKo: `체:${isMovingInLower ? '상' : '하'}${tiTrigram.hanja}(${tiTrigram.element})`,
          tiSummaryEn: `Ti:${isMovingInLower ? 'Upr' : 'Lwr'} ${tiTrigram.hanja}(${tiTrigram.element})`,
          yongSummaryKo: `용:${isMovingInLower ? '하' : '상'}${origYongTrigram.hanja}(${origYongTrigram.element})→${changedYongTrigram.hanja}(${changedYongTrigram.element})`,
          yongSummaryEn: `Yong:${isMovingInLower ? 'Lwr' : 'Upr'} ${origYongTrigram.hanja}→${changedYongTrigram.hanja}`,
          relOrigTag: relOrig.tag || relOrig.summary,
          relChangedTag: relChanged.tag || relChanged.summary,
          totalQiShu,
          seed: resolvedSeed,
        },
      },
    };
  },
};

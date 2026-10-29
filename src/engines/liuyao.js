import {
  BRANCH_INFO,
  ELEMENT_CONTROLS,
  ELEMENT_GENERATES,
  ELEMENT_TOMB_BRANCH,
  buildNajiaLines,
  computeExactFourPillars,
  computeWenWangShenSha,
  getHexagramByLines,
  getHexagramByNo,
  getSeasonalStrength,
  getSixBeastsByDayStem,
} from './hexagramsData.js';

const DEFAULT_COINS = [
  [3, 3, 3], // 1효 = 9
  [2, 2, 2], // 2효 = 6
  [3, 3, 3], // 3효 = 9
  [2, 3, 3], // 4효 = 8
  [3, 2, 3], // 5효 = 8
  [2, 3, 2], // 6효 = 7
];

const LINE_TITLE_MAP = [
  '1효(초효)',
  '2효',
  '3효',
  '4효',
  '5효',
  '6효(상효)',
];

function normalizeCoins(rawCoins) {
  if (!Array.isArray(rawCoins) || rawCoins.length !== 6) {
    return DEFAULT_COINS.map((row) => [...row]);
  }
  return rawCoins.map((entry, idx) => {
    if (Array.isArray(entry) && entry.length === 3) {
      return entry.map((v) => (Number(v) === 3 ? 3 : 2));
    }
    const num = Number(entry);
    if (num === 6) return [2, 2, 2];
    if (num === 7) return [2, 3, 2];
    if (num === 8) return [2, 3, 3];
    if (num === 9) return [3, 3, 3];
    return [...DEFAULT_COINS[idx]];
  });
}

function tossTrueRandomCoins() {
  const buf = new Uint8Array(18);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < 18; i += 1) {
      buf[i] = Math.random() < 0.5 ? 0 : 1;
    }
  }
  const coins = [];
  for (let line = 0; line < 6; line += 1) {
    coins.push([
      (buf[line * 3] & 1) ? 3 : 2,
      (buf[line * 3 + 1] & 1) ? 3 : 2,
      (buf[line * 3 + 2] & 1) ? 3 : 2,
    ]);
  }
  return coins;
}

function resolveTimezoneDisplay(geo) {
  const offset = Number(geo.utcOffset) || 0;
  const lon = Number(geo.longitude) || 0;
  const sign = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  const h = Math.trunc(abs);
  const m = Math.round((abs - h) * 60);
  const utcTag = m === 0 ? `UTC${sign}${h}` : `UTC${sign}${h}:${String(m).padStart(2, '0')}`;

  let zoneName = geo.label || 'Custom';
  if (offset === 9 && lon >= 124 && lon <= 132) zoneName = 'Asia/Seoul';
  else if (offset === 9 && lon > 132) zoneName = 'Asia/Tokyo';
  else if (offset === 8 && lon >= 100 && lon <= 125) zoneName = 'Asia/Shanghai';
  else if (offset === 0 && Math.abs(lon) < 5) zoneName = 'Europe/London';
  else if (offset === -5 && lon < -65 && lon > -85) zoneName = 'America/New_York';
  else if (offset === -8 && lon < -114 && lon > -126) zoneName = 'America/Los_Angeles';

  return `${zoneName}, ${utcTag}`;
}

function checkHexagramClashOrCombine(najiaLines) {
  const pairs = [
    [najiaLines[0].branch, najiaLines[3].branch],
    [najiaLines[1].branch, najiaLines[4].branch],
    [najiaLines[2].branch, najiaLines[5].branch],
  ];
  const isAllClash = pairs.every(([a, b]) => BRANCH_INFO[a].clash === b);
  const isAllCombine = pairs.every(([a, b]) => BRANCH_INFO[a].combine === b);
  if (isAllClash) return '육충괘(六沖卦)';
  if (isAllCombine) return '육합괘(六合卦)';
  return '일반괘';
}

function evaluateJinTuiShen(origBranch, changedBranch) {
  const jinMap = { 亥: '子', 寅: '卯', 巳: '午', 申: '酉', 丑: '辰', 辰: '未', 未: '戌', 戌: '丑' };
  const tuiMap = { 子: '亥', 卯: '寅', 午: '巳', 酉: '申', 辰: '丑', 未: '辰', 戌: '未', 丑: '戌' };
  if (jinMap[origBranch] === changedBranch) return '화진신(化進神)';
  if (tuiMap[origBranch] === changedBranch) return '화퇴신(化退神)';
  return null;
}

function evaluateBranchEffect(sourceLabel, sourceBranch, targetBranch) {
  const sElem = BRANCH_INFO[sourceBranch].element;
  const tElem = BRANCH_INFO[targetBranch].element;
  const tags = [];
  if (sourceBranch === targetBranch) tags.push(`${sourceLabel}임(臨·값함)`);
  if (BRANCH_INFO[sourceBranch].combine === targetBranch) tags.push(`${sourceLabel}합(合)`);
  if (BRANCH_INFO[sourceBranch].clash === targetBranch) tags.push(`${sourceLabel}파(破/沖)`);
  if (ELEMENT_GENERATES[sElem] === tElem) tags.push(`${sourceLabel}생(生)`);
  else if (ELEMENT_CONTROLS[sElem] === tElem) tags.push(`${sourceLabel}극(剋)`);
  return tags;
}

function computeGuaShenBranch(shiLine, shiIsYang) {
  const startIdx = shiIsYang ? 0 : 6; // 양세 기 자(子=0), 음세 기 오(午=6)
  const branchOrder = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  return branchOrder[(startIdx + (shiLine - 1)) % 12];
}

export const liuyaoEngine = {
  defaultOptions: {
    coins: DEFAULT_COINS,
  },

  renderControls(container, options, updateOptions) {
    const coins = normalizeCoins(options.coins);
    const wrapper = document.createElement('div');
    wrapper.className = 'slot-panel';

    const sumLabel = (sum) => {
      if (sum === 6) return '6 노음(× 동)';
      if (sum === 7) return '7 소양(— 정)';
      if (sum === 8) return '8 소음(-- 정)';
      return '9 노양(○ 동)';
    };

    wrapper.innerHTML = `
      <div class="slot-header">
        <span class="slot-title">[육효 삼전기괘(三錢起卦) 컨트롤 — 앞면(3) / 뒷면(2)]</span>
        <button type="button" class="btn-mono btn-solid" data-action="crypto-toss">
          [🪙 삼전기괘 자동 던지기 (진성 난수 crypto.getRandomValues)]
        </button>
      </div>
      <div class="slot-grid-6">
        ${coins
          .map((row, lineIdx) => {
            const sum = row[0] + row[1] + row[2];
            return `
            <div class="slot-field" style="border:1px solid var(--border); padding:8px; background:var(--surface);">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="slot-label" style="font-weight:700; color:var(--text);">${lineIdx + 1}효</span>
                <span class="slot-label">${row.join('-')}=${sum}</span>
              </div>
              <div style="display:flex; gap:4px; margin:4px 0;">
                ${row
                  .map(
                    (cVal, cIdx) => `
                  <button
                    type="button"
                    class="btn-mono"
                    style="flex:1; padding:2px 0; min-height:24px;"
                    data-coin-line="${lineIdx}"
                    data-coin-idx="${cIdx}"
                    title="클릭하여 동전 앞(3)/뒤(2) 전환"
                  >${cVal}</button>
                `
                  )
                  .join('')}
              </div>
              <select class="input-mono" style="width:100%; height:24px; font-size:11px;" data-sum-line="${lineIdx}">
                ${[6, 7, 8, 9]
                  .map(
                    (v) =>
                      `<option value="${v}" ${sum === v ? 'selected' : ''}>${sumLabel(v)}</option>`
                  )
                  .join('')}
              </select>
            </div>
          `;
          })
          .join('')}
      </div>
    `;

    wrapper.querySelector('[data-action="crypto-toss"]').addEventListener('click', () => {
      const nextCoins = tossTrueRandomCoins();
      updateOptions({ coins: nextCoins });
    });

    wrapper.querySelectorAll('[data-coin-line]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lIdx = Number(btn.getAttribute('data-coin-line'));
        const cIdx = Number(btn.getAttribute('data-coin-idx'));
        const next = coins.map((r) => [...r]);
        next[lIdx][cIdx] = next[lIdx][cIdx] === 3 ? 2 : 3;
        updateOptions({ coins: next });
      });
    });

    wrapper.querySelectorAll('[data-sum-line]').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        const lIdx = Number(e.target.getAttribute('data-sum-line'));
        const sum = Number(e.target.value);
        const presetMap = {
          6: [2, 2, 2],
          7: [2, 3, 2],
          8: [2, 3, 3],
          9: [3, 3, 3],
        };
        const next = coins.map((r) => [...r]);
        next[lIdx] = [...presetMap[sum]];
        updateOptions({ coins: next });
      });
    });

    container.appendChild(wrapper);
  },

  compute(ctx) {
    const coins = normalizeCoins(ctx.options?.coins);
    const sums = coins.map((r) => r[0] + r[1] + r[2]);

    // Original lines (7, 9 -> 1 Yang; 6, 8 -> 0 Yin)
    const origBits = sums.map((s) => (s === 7 || s === 9 ? 1 : 0));
    // Changed lines (9 -> 0 Yin, 6 -> 1 Yang; 7 -> 1, 8 -> 0)
    const changedBits = sums.map((s) => {
      if (s === 9) return 0;
      if (s === 6) return 1;
      return s === 7 ? 1 : 0;
    });

    const origHex = getHexagramByLines(origBits);
    const changedHex = getHexagramByLines(changedBits);
    const basePalaceHex = getHexagramByNo(origHex.baseHexagramNo);

    // Changed hexagram's Najia MUST use original hexagram's palaceElement for Six Relatives!
    const changedNajia = buildNajiaLines(
      changedHex.lower,
      changedHex.upper,
      origHex.palaceElement,
      changedHex.shiLine,
      changedHex.yingLine
    );

    const pillars = computeExactFourPillars(ctx.primarySolar);
    const shen = computeWenWangShenSha(pillars.day.stem, pillars.day.branch, pillars.month.branch);
    const beasts = getSixBeastsByDayStem(pillars.day.stem);

    // Moving lines in descending order (e.g. "3효, 2효, 1효")
    const movingLinesDesc = [];
    for (let i = 5; i >= 0; i -= 1) {
      if (sums[i] === 6 || sums[i] === 9) {
        movingLinesDesc.push(i + 1);
      }
    }

    // Hidden Spirits (복신 伏神): check missing Six Relatives in origHex
    const ALL_RELATIVES = ['부모', '형제', '자손', '처재', '관귀'];
    const presentRelatives = new Set(origHex.najiaLines.map((l) => l.relativeKo));
    const missingRelatives = ALL_RELATIVES.filter((r) => !presentRelatives.has(r));

    let fuShenText = '없음';
    if (missingRelatives.length > 0) {
      const fuEntries = [];
      for (const missingRel of missingRelatives) {
        basePalaceHex.najiaLines.forEach((baseLine, idx) => {
          if (baseLine.relativeKo === missingRel) {
            const feiLine = origHex.najiaLines[idx];
            const isKong = shen.kongBranches.includes(baseLine.branch) ? ', 공망' : '';
            const isPo = baseLine.branch === shen.yuepo ? ', 월파' : '';
            let feiFuRel = '비화';
            if (ELEMENT_GENERATES[feiLine.branchElement] === baseLine.branchElement) feiFuRel = '비신생복신(吉)';
            else if (ELEMENT_CONTROLS[feiLine.branchElement] === baseLine.branchElement) feiFuRel = '비신극복신(凶)';
            else if (ELEMENT_GENERATES[baseLine.branchElement] === feiLine.branchElement) feiFuRel = '복신설기(비신생조)';
            else if (ELEMENT_CONTROLS[baseLine.branchElement] === feiLine.branchElement) feiFuRel = '복신극비신(출현유리)';
            fuEntries.push(
              `${baseLine.lineNo}효 복신 ${baseLine.relativeKo}(${baseLine.relativeHanja}) ${baseLine.ganZhi}(${baseLine.branchElement}) [비신: ${feiLine.relativeKo} ${feiLine.ganZhi}(${feiLine.branchElement}), ${feiFuRel}${isKong}${isPo}]`
            );
          }
        });
      }
      fuShenText = fuEntries.join(' / ');
    }

    const questionStr = String(ctx.prompt?.question || '').trim() || '(미입력)';
    const tzLabel = resolveTimezoneDisplay(ctx.geo);
    const coinsFormatted = coins
      .map((r, idx) => `${idx + 1}효 ${r[0]}-${r[1]}-${r[2]}=${sums[idx]}`)
      .join(', ');

    const linesOut = [
      // Exact mandatory 11-line top block matching 2.md verbatim
      `- 질문: ${questionStr}`,
      `- 점사 시각: ${ctx.primarySolar.utcDate.toISOString()} (${tzLabel})`,
      `- 일진: ${pillars.day.ganZhi}`,
      `- 월건: ${pillars.month.ganZhi} (${pillars.month.branch})`,
      `- 일월 기준: 절기 월건 + 현지 일진`,
      `- 방식: 삼전기괘(동전 3개, 1효부터 6효)`,
      `- 동전값: ${coinsFormatted}`,
      `- 본괘: ${origHex.no}. ${origHex.nameKo}(${origHex.hanjaShort}) (${origHex.upper.ko}(${origHex.upper.hanja})/${origHex.lower.ko}(${origHex.lower.hanja}))`,
      `- 궁/세응: ${origHex.palaceHanja}(${origHex.palaceElement}) / ${origHex.generationHanja} / 世 ${origHex.shiLine}, 應 ${origHex.yingLine}`,
      `- 동효: ${movingLinesDesc.length > 0 ? movingLinesDesc.map((n) => `${n}효`).join(', ') : '없음'}`,
      `- 변괘: ${changedHex.no}. ${changedHex.nameKo}(${changedHex.hanjaShort}) (${changedHex.upper.ko}(${changedHex.upper.hanja})/${changedHex.lower.ko}(${changedHex.lower.hanja}))`,
      // Extended lossless Wen Wang Gua variables
      `- 공망/신살: 일공망(${shen.kongBranches[0]}, ${shen.kongBranches[1]}) / 역마(${shen.yima}), 도화(${shen.taohua}), 화개(${shen.huagai}), 천을귀인(${shen.guiren.join(', ')}), 월파(${shen.yuepo}), 일파(${shen.ripo}), 일록(${shen.lushen}), 양인(${shen.yangren}), 겁살(${shen.jiesha})`,
      `- 복신(伏神): ${fuShenText}`,
    ];

    // 6효(상효) down to 1효(초효) full detail
    for (let idx = 5; idx >= 0; idx -= 1) {
      const oLine = origHex.najiaLines[idx];
      const cLine = changedNajia[idx];
      const beast = beasts[idx];
      const sum = sums[idx];
      const isMoving = sum === 6 || sum === 9;

      const shiYingTag = oLine.isShi ? '世(세)' : oLine.isYing ? '應(응)' : '비세응';
      const states = [];

      if (sum === 9) states.push('동효(○ 노양→음)');
      else if (sum === 6) states.push('동효(× 노음→양)');
      else states.push('정효');

      if (shen.kongBranches.includes(oLine.branch)) states.push('공망(旬空)');
      if (oLine.branch === shen.yuepo) states.push('월파(月破)');
      if (oLine.branch === shen.ripo) {
        states.push(isMoving ? '일충(日沖)' : '일파/암동후보(日破·暗動)');
      }
      if (BRANCH_INFO[pillars.month.branch].combine === oLine.branch) states.push('월합(月合)');
      if (BRANCH_INFO[pillars.day.branch].combine === oLine.branch) states.push('일합(日合)');
      if (ELEMENT_TOMB_BRANCH[oLine.branchElement] === pillars.day.branch) states.push('일묘(入日墓)');

      const monthEffects = evaluateBranchEffect('월', pillars.month.branch, oLine.branch);
      const dayEffects = evaluateBranchEffect('일', pillars.day.branch, oLine.branch);

      let changeClause = `변괘 정효 유지 [${cLine.yinYangKo}(${cLine.yinYangSymbol}) ${cLine.ganZhi}(${cLine.branchElement}) ${cLine.relativeKo}]`;
      if (isMoving) {
        const retroNotes = [];
        const jinTui = evaluateJinTuiShen(oLine.branch, cLine.branch);
        if (jinTui) retroNotes.push(jinTui);
        if (oLine.branch === cLine.branch) retroNotes.push('복음(伏吟)');
        if (BRANCH_INFO[oLine.branch].clash === cLine.branch) retroNotes.push('반음/회두충(反吟·回頭沖)');
        if (BRANCH_INFO[oLine.branch].combine === cLine.branch) retroNotes.push('화합(化合)');
        if (ELEMENT_GENERATES[cLine.branchElement] === oLine.branchElement) retroNotes.push('회두생(回頭生)');
        if (ELEMENT_CONTROLS[cLine.branchElement] === oLine.branchElement) retroNotes.push('회두극(回頭剋)');
        if (ELEMENT_TOMB_BRANCH[oLine.branchElement] === cLine.branch) retroNotes.push('화묘(化墓)');
        if (cLine.branch === shen.yuepo) retroNotes.push('화월파(化月破)');
        if (shen.kongBranches.includes(cLine.branch)) retroNotes.push('화공망(化空亡)');

        const retroStr = retroNotes.length > 0 ? ` (${retroNotes.join(', ')})` : '';
        changeClause = `변괘 [${cLine.yinYangKo}(${cLine.yinYangSymbol})] [${cLine.ganZhi}(${cLine.branchElement})] [${cLine.relativeKo}(${cLine.relativeHanja})]${retroStr}`;
      }

      linesOut.push(
        `- [${LINE_TITLE_MAP[idx]}]: 본괘 [${oLine.yinYangKo}(${oLine.yinYangSymbol})] [${oLine.ganZhi}(${oLine.branchElement})] [${oLine.relativeKo}(${oLine.relativeHanja})] [${shiYingTag}] [육신: ${beast.ko}(${beast.hanja})] [상태: ${states.join(', ')} | 월일작용: ${[...monthEffects, ...dayEffects].join(', ') || '평(平)'}] -> ${changeClause}`
      );
    }

    const shiLineObj = origHex.najiaLines[origHex.shiLine - 1];
    const guaShenBranch = computeGuaShenBranch(origHex.shiLine, shiLineObj.isYang);
    const guaShenPresentLines = origHex.najiaLines
      .filter((l) => l.branch === guaShenBranch)
      .map((l) => `${l.lineNo}효(${l.ganZhi} ${l.relativeKo})`);

    const origSpecialType = checkHexagramClashOrCombine(origHex.najiaLines);
    const changedSpecialType = checkHexagramClashOrCombine(changedNajia);

    linesOut.push(
      `- 점사 사주(절기·진태양시 반영): 연주 ${pillars.year.ganZhi} / 월주 ${pillars.month.ganZhi} / 일주 ${pillars.day.ganZhi} / 시주 ${pillars.hour.ganZhi} (적용시각: ${ctx.primarySolar.formatted.effective}, 진태양시 보정: ${ctx.useTrueSolarTime ? ctx.primarySolar.formatted.rawTotalOffsetKo : '미적용'})`
    );
    linesOut.push(
      `- 괘신(卦身) 및 특수괘상: 괘신 지지(${guaShenBranch}) [${guaShenPresentLines.length > 0 ? `본괘 ${guaShenPresentLines.join(', ')} 임함` : '본괘 내 불현(伏)'}] / 본괘 특성(${origSpecialType}) -> 변괘 특성(${changedSpecialType})`
    );
    linesOut.push(
      `- 월령(${pillars.month.branch}월) 오행 왕상휴수사: 木[${getSeasonalStrength(pillars.month.branch, '木')}], 火[${getSeasonalStrength(pillars.month.branch, '火')}], 土[${getSeasonalStrength(pillars.month.branch, '土')}], 金[${getSeasonalStrength(pillars.month.branch, '金')}], 水[${getSeasonalStrength(pillars.month.branch, '水')}]`
    );
    linesOut.push(`- 본괘 괘사: ${origHex.guaCi}`);
    if (movingLinesDesc.length > 0) {
      for (const mLine of [...movingLinesDesc].sort((a, b) => a - b)) {
        linesOut.push(`- 본괘 ${mLine}효 동효사: ${origHex.yaoCi[mLine - 1]}`);
      }
      linesOut.push(`- 변괘 괘사: ${changedHex.guaCi}`);
    }

    return linesOut.join('\n');
  },
};

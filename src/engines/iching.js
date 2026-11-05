/**
 * [ORACLE-EASTERN-01] 주역 대연설시 (I Ching 50-Stalk Daeyeon Sortilege & Zhu Xi Zhouyi Benyi Solver)
 * Route: /iching
 *
 * Implements:
 *  - Exact 50-stalk Daeyeon algorithm (대연지수 50, 기용 49, 분이지어양 ➔ 괘일어소지 ➔ 설지이사 ➔ 귀기어륵 × 3변 × 6효 = 18변)
 *    yielding exact classical asymmetric probabilities:
 *      * 6 (노음 老陰 ⚋×): 1 / 16 (6.25%)  — 24 stalks remaining
 *      * 7 (소양 少陽 ⚊ ): 5 / 16 (31.25%) — 28 stalks remaining
 *      * 8 (소음 少陰 ⚋ ): 7 / 16 (43.75%) — 32 stalks remaining
 *      * 9 (노양 老陽 ⚊○): 3 / 16 (18.75%) — 36 stalks remaining
 *  - Complete 5-Hexagram Structural Matrix:
 *      * 본괘 (本卦 · Primary), 지괘 (之卦 · Changed), 호괘 (互卦 · Nuclear 2-3-4 / 3-4-5),
 *        착괘 (錯卦 · Polarity-Inverted), 종괘 (綜卦 · Upside-Down Reversed)
 *  - Automatic Zhu Xi 《주역본의(周易本義)》 0~6 Moving Lines Canonical Reading Solver
 *    (including 건괘 用九 & 곤괘 用六) with lossless 卦辭 · 彖傳 · 大象傳 · 爻辭 · 小象傳 output.
 */

import { createSeededRng } from '../core/entropy.js';
import { formatRitualTimestamp } from '../core/state.js';
import { HEXAGRAM_BY_BINARY, YONG_JIU, YONG_LIU } from './ichingData.js';

export function simulateDaeyeonLine(rng, pos) {
  let stalks = 49;
  const changes = [];
  let firstSplitLeft = 24;

  for (let step = 1; step <= 3; step += 1) {
    const minLeft = 4;
    const maxLeft = step === 1 ? 43 : stalks - 5;
    const left = rng.nextInt(minLeft, maxLeft);
    if (step === 1) firstSplitLeft = left;

    const gwaeIl = 1;
    const right = stalks - left - gwaeIl;
    const remL = left % 4 === 0 ? 4 : left % 4;
    const remR = right % 4 === 0 ? 4 : right % 4;
    const gwiGi = gwaeIl + remL + remR;
    const before = stalks;
    stalks -= gwiGi;

    changes.push({
      step,
      before,
      left,
      right,
      gwaeIl,
      remL,
      remR,
      removed: gwiGi,
      remaining: stalks,
    });
  }

  const lineValue = stalks / 4;
  return {
    pos,
    lineValue,
    finalStalks: stalks,
    remainders: changes.map((c) => c.remaining),
    changes,
    firstSplitLeft,
  };
}

export function describeLineMeta(v) {
  if (v === 9) return { name: '노양(老陽)', glyph: '⚊○', isYang: 1, changedYang: 0, isMoving: true, prob: '3/16 (18.75%)' };
  if (v === 7) return { name: '소양(少陽)', glyph: '⚊ ', isYang: 1, changedYang: 1, isMoving: false, prob: '5/16 (31.25%)' };
  if (v === 8) return { name: '소음(少陰)', glyph: '⚋ ', isYang: 0, changedYang: 0, isMoving: false, prob: '7/16 (43.75%)' };
  return { name: '노음(老陰)', glyph: '⚋×', isYang: 0, changedYang: 1, isMoving: true, prob: '1/16 (6.25%)' };
}

export function resolveZhuXiReading(benHex, zhiHex, lines) {
  const movingPositions = lines.filter((l) => l.lineValue === 6 || l.lineValue === 9).map((l) => l.pos);
  const staticPositions = lines.filter((l) => l.lineValue === 7 || l.lineValue === 8).map((l) => l.pos);
  const count = movingPositions.length;

  if (count === 0) {
    return {
      movingCount: 0,
      movingPositions,
      ruleTitle: '육효불변(六爻不變 · 동효 0개) — 본괘(本卦)의 괘사(卦辭)로 점친다',
      primaryFocus: `본괘 [제${benHex.number}괘 ${benHex.fullKo}]의 괘사(卦辭) 및 단전(彖傳)을 주(主)로 판독`,
      primaryTexts: [
        { role: '주(主) — 본괘 괘사', hexName: benHex.fullKo, text: benHex.guaci, ko: benHex.guaciKo, sub: benHex.tuan, subKo: benHex.tuanKo },
      ],
    };
  }

  if (count === 1) {
    const p = movingPositions[0];
    const lineObj = benHex.lines[p - 1];
    return {
      movingCount: 1,
      movingPositions,
      ruleTitle: `일효동(一爻動 · 제${p}효 동) — 본괘(本卦) 제${p}효의 효사(爻辭)를 주(主)로 점친다`,
      primaryFocus: `본괘 [제${benHex.number}괘 ${benHex.fullKo}]의 ${lineObj.label} 효사(爻辭)를 주(主)로 판독 (지괘 ${zhiHex.fullKo} 추세 참조)`,
      primaryTexts: [
        { role: `주(主) — 본괘 제${p}효 (${lineObj.label})`, hexName: benHex.fullKo, text: lineObj.yaoci, ko: lineObj.yaociKo, sub: lineObj.xiaoxiang, subKo: lineObj.xiaoxiangKo },
      ],
    };
  }

  if (count === 2) {
    const [lowPos, highPos] = movingPositions;
    const highLine = benHex.lines[highPos - 1];
    const lowLine = benHex.lines[lowPos - 1];
    return {
      movingCount: 2,
      movingPositions,
      ruleTitle: `이효동(二爻動 · 제${lowPos}효·제${highPos}효 동) — 본괘의 두 동효 효사를 읽되 상위 효(제${highPos}효)를 주(主)로 삼는다`,
      primaryFocus: `주(主): 본괘 [${benHex.fullKo}] 상위 동효 ${highLine.label} / 종(從): 하위 동효 ${lowLine.label}`,
      primaryTexts: [
        { role: `주(主·상위 동효) — 본괘 제${highPos}효 (${highLine.label})`, hexName: benHex.fullKo, text: highLine.yaoci, ko: highLine.yaociKo, sub: highLine.xiaoxiang, subKo: highLine.xiaoxiangKo },
        { role: `종(從·하위 동효) — 본괘 제${lowPos}효 (${lowLine.label})`, hexName: benHex.fullKo, text: lowLine.yaoci, ko: lowLine.yaociKo, sub: lowLine.xiaoxiang, subKo: lowLine.xiaoxiangKo },
      ],
    };
  }

  if (count === 3) {
    return {
      movingCount: 3,
      movingPositions,
      ruleTitle: `삼효동(三爻動 · 제${movingPositions.join('·')}효 동) — 본괘 괘사(貞·체)와 지괘 괘사(悔·용)를 합참하되 본괘 괘사를 주(主)로 삼는다`,
      primaryFocus: `주(主·초중기 체): 본괘 [제${benHex.number}괘 ${benHex.fullKo}] 괘사 / 종(從·후기 귀결 용): 지괘 [제${zhiHex.number}괘 ${zhiHex.fullKo}] 괘사`,
      primaryTexts: [
        { role: '주(主·貞) — 본괘 괘사', hexName: benHex.fullKo, text: benHex.guaci, ko: benHex.guaciKo, sub: benHex.tuan, subKo: benHex.tuanKo },
        { role: '종(從·悔) — 지괘 괘사', hexName: zhiHex.fullKo, text: zhiHex.guaci, ko: zhiHex.guaciKo, sub: zhiHex.tuan, subKo: zhiHex.tuanKo },
      ],
    };
  }

  if (count === 4) {
    const [lowStatic, highStatic] = staticPositions;
    const lowZhiLine = zhiHex.lines[lowStatic - 1];
    const highZhiLine = zhiHex.lines[highStatic - 1];
    return {
      movingCount: 4,
      movingPositions,
      ruleTitle: `사효동(四爻動 · 불변 정효 제${lowStatic}·${highStatic}효) — 지괘(之卦)의 변하지 않은 두 정효(靜爻) 효사를 보되 하위 정효(제${lowStatic}효)를 주(主)로 삼는다`,
      primaryFocus: `주(主): 지괘 [${zhiHex.fullKo}] 하위 불변효 ${lowZhiLine.label} / 종(從): 지괘 상위 불변효 ${highZhiLine.label}`,
      primaryTexts: [
        { role: `주(主·하위 정효) — 지괘 제${lowStatic}효 (${lowZhiLine.label})`, hexName: zhiHex.fullKo, text: lowZhiLine.yaoci, ko: lowZhiLine.yaociKo, sub: lowZhiLine.xiaoxiang, subKo: lowZhiLine.xiaoxiangKo },
        { role: `종(從·상위 정효) — 지괘 제${highStatic}효 (${highZhiLine.label})`, hexName: zhiHex.fullKo, text: highZhiLine.yaoci, ko: highZhiLine.yaociKo, sub: highZhiLine.xiaoxiang, subKo: highZhiLine.xiaoxiangKo },
      ],
    };
  }

  if (count === 5) {
    const onlyStatic = staticPositions[0];
    const zhiLine = zhiHex.lines[onlyStatic - 1];
    return {
      movingCount: 5,
      movingPositions,
      ruleTitle: `오효동(五爻動 · 불변 정효 제${onlyStatic}효) — 지괘(之卦)에서 유일하게 변하지 않은 제${onlyStatic}효의 효사를 주(主)로 점친다`,
      primaryFocus: `주(主): 지괘 [제${zhiHex.number}괘 ${zhiHex.fullKo}]의 불변 정효 ${zhiLine.label} 효사`,
      primaryTexts: [
        { role: `주(主·유일 정효) — 지괘 제${onlyStatic}효 (${zhiLine.label})`, hexName: zhiHex.fullKo, text: zhiLine.yaoci, ko: zhiLine.yaociKo, sub: zhiLine.xiaoxiang, subKo: zhiLine.xiaoxiangKo },
      ],
    };
  }

  if (benHex.number === 1) {
    return {
      movingCount: 6,
      movingPositions,
      ruleTitle: '육효전변(六爻全變 · 순양 건괘 6효 노양) — 중천건 용구(用九) 효사를 주(主)로 점친다',
      primaryFocus: '주(主): 제1괘 중천건 [용구(用九)] ("見群龍無首 吉") + 지괘 중지곤 참조',
      primaryTexts: [
        { role: `주(主) — ${YONG_JIU.label}`, hexName: benHex.fullKo, text: YONG_JIU.yaoci, ko: YONG_JIU.yaociKo, sub: YONG_JIU.xiaoxiang, subKo: YONG_JIU.xiaoxiangKo },
      ],
    };
  }
  if (benHex.number === 2) {
    return {
      movingCount: 6,
      movingPositions,
      ruleTitle: '육효전변(六爻全變 · 순음 곤괘 6효 노음) — 중지곤 용육(用六) 효사를 주(主)로 점친다',
      primaryFocus: '주(主): 제2괘 중지곤 [용육(用六)] ("利永貞") + 지괘 중천건 참조',
      primaryTexts: [
        { role: `주(主) — ${YONG_LIU.label}`, hexName: benHex.fullKo, text: YONG_LIU.yaoci, ko: YONG_LIU.yaociKo, sub: YONG_LIU.xiaoxiang, subKo: YONG_LIU.xiaoxiangKo },
      ],
    };
  }

  return {
    movingCount: 6,
    movingPositions,
    ruleTitle: '육효전변(六爻全變 · 건·곤 외 6효 모두 동함) — 지괘(之卦)의 괘사(卦辭)를 주(主)로 점친다',
    primaryFocus: `주(主): 지괘 [제${zhiHex.number}괘 ${zhiHex.fullKo}]의 괘사(卦辭) 및 단전(彖傳)`,
    primaryTexts: [
      { role: '주(主) — 지괘 괘사', hexName: zhiHex.fullKo, text: zhiHex.guaci, ko: zhiHex.guaciKo, sub: zhiHex.tuan, subKo: zhiHex.tuanKo },
    ],
  };
}

export function evaluateIChing(context = {}, meta = {}) {
  const {
    seed = 'IF4E-DEFAULT',
    ritualTimestamp = { date: '', time: '' },
  } = context;

  const rng = createSeededRng(seed, 'iching-daeyeon-50');
  const tsFormatted = formatRitualTimestamp(ritualTimestamp);

  const lines = Array.from({ length: 6 }, (_, idx) => simulateDaeyeonLine(rng, idx + 1));

  const benBits = lines.map((l) => describeLineMeta(l.lineValue).isYang);
  const zhiBits = lines.map((l) => describeLineMeta(l.lineValue).changedYang);
  const huBits = [benBits[1], benBits[2], benBits[3], benBits[2], benBits[3], benBits[4]];
  const cuoBits = benBits.map((b) => 1 - b);
  const zongBits = [...benBits].reverse();

  const benHex = HEXAGRAM_BY_BINARY[benBits.join('')];
  const zhiHex = HEXAGRAM_BY_BINARY[zhiBits.join('')];
  const huHex = HEXAGRAM_BY_BINARY[huBits.join('')];
  const cuoHex = HEXAGRAM_BY_BINARY[cuoBits.join('')];
  const zongHex = HEXAGRAM_BY_BINARY[zongBits.join('')];

  const zhuXi = resolveZhuXiReading(benHex, zhiHex, lines);

  const stalkLogLines = lines.map((l) => {
    const m = describeLineMeta(l.lineValue);
    const stepStr = l.changes
      .map(
        (c) =>
          `${c.step}변[좌${c.left}·우${c.right}·괘${c.gwaeIl}·륵(${c.remL}+${c.remR})=-${c.removed}➔${c.remaining}책]`
      )
      .join(' / ');
    return `- 제${l.pos}효: ${l.lineValue} [${m.name} ${m.glyph} · 고전확률 ${m.prob}] | 최종 과책 ${l.finalStalks}책÷4=${l.lineValue} | ${stepStr}`;
  });

  const formatHexBrief = (role, h) =>
    `- ${role}: 제${h.number}괘 ${h.unicode} ${h.fullKo}(${h.shortHanja}) [상괘 ${h.upperTrigram.symbol}${h.upperTrigram.ko}(${h.upperTrigram.nature}) / 하괘 ${h.lowerTrigram.symbol}${h.lowerTrigram.ko}(${h.lowerTrigram.nature}) · 이진 ${h.binary}]`;

  const primaryBlockLines = zhuXi.primaryTexts.flatMap((pt) => [
    `▶ [${pt.role} — ${pt.hexName}]`,
    `  · 원문: ${pt.text}`,
    `  · 풀이: ${pt.ko}`,
    `  · 전(傳) 원문: ${pt.sub}`,
    `  · 전(傳) 해설: ${pt.subKo}`,
  ]);

  const serialCode = meta.serial || 'ORACLE-EASTERN-01';
  const rawLines = [
    `[IF4EVER ORACLE TELEMETRY // ${serialCode}. ${meta.titleKo || '주역 대연설시'} (${meta.titleEn || 'I Ching Yarrow Stalks'})]`,
    `- 카테고리 / 학파 규격: ${meta.category || 'ORACLE-EASTERN'} | 대연지수 50 · 기용 49 · 사영성역 18변 & 주희 《주역본의(周易本義)》 변효 판독법`,
    `- 리추얼 타임스탬프: ${tsFormatted}`,
    `- 작동 모드: 정통 50산가지 대연설시 18변 CSPRNG 시뮬레이션 (노음 1/16 · 소양 5/16 · 소음 7/16 · 노양 3/16)`,
    `- 재현 난수 시드(Seed): ${rng.seed} (PRNG Digest: 0x${rng.fingerprint})`,
    '',
    '[1. 사영성역(四營成易) 18변 산가지 분할 시뮬레이션 내역 (초효 ➔ 상효)]',
    ...stalkLogLines,
    '',
    '[2. 오괘(五卦) 입체 역학 매트릭스 — 본괘 · 지괘 · 호괘 · 착괘 · 종괘]',
    formatHexBrief('본괘(本卦 · 현재 체體와 본질)', benHex),
    formatHexBrief('지괘(之卦 · 변효 귀결 및 미래 용用)', zhiHex),
    formatHexBrief('호괘(互卦 · 2·3·4 및 3·4·5효 내재 인과)', huHex),
    formatHexBrief('착괘(錯卦 · 6효 음양 반전 잠재 이면)', cuoHex),
    formatHexBrief('종괘(綜卦 · 상하 전도 역지사지 관점)', zongHex),
    '',
    '[3. 주희 《주역본의(周易本義)》 변효 자동 판독 법칙 및 주(主) 판독문]',
    `- 동효 개수 및 위치: 총 ${zhuXi.movingCount}개 동효 (${zhuXi.movingPositions.length ? `제${zhuXi.movingPositions.join('·')}효` : '동효 없음 — 6효 정효'})`,
    `- 적용 판독 법칙: ${zhuXi.ruleTitle}`,
    `- 핵심 판독 초점: ${zhuXi.primaryFocus}`,
    ...primaryBlockLines,
    '',
    `[4. 본괘(本卦) 경전 원문 전수 기록 — 제${benHex.number}괘 ${benHex.unicode} ${benHex.fullKo}(${benHex.shortHanja})]`,
    `- 괘사(卦辭): ${benHex.guaci} ➔ ${benHex.guaciKo}`,
    `- 단전(彖傳): ${benHex.tuan} ➔ ${benHex.tuanKo}`,
    `- 대상전(大象傳): ${benHex.daxiang} ➔ ${benHex.daxiangKo}`,
    ...benHex.lines.map((ln, idx) => {
      const movingTag = lines[idx].lineValue === 6 || lines[idx].lineValue === 9 ? ' ★[동효]' : '';
      return `  [${ln.label}${movingTag}] ${ln.yaoci} (${ln.yaociKo}) | 소상전: ${ln.xiaoxiang} (${ln.xiaoxiangKo})`;
    }),
    ...(zhuXi.movingCount > 0
      ? [
          '',
          `[5. 지괘(之卦) 경전 원문 기록 — 제${zhiHex.number}괘 ${zhiHex.unicode} ${zhiHex.fullKo}(${zhiHex.shortHanja})]`,
          `- 괘사(卦辭): ${zhiHex.guaci} ➔ ${zhiHex.guaciKo}`,
          `- 단전(彖傳): ${zhiHex.tuan} ➔ ${zhiHex.tuanKo}`,
          `- 대상전(大象傳): ${zhiHex.daxiang} ➔ ${zhiHex.daxiangKo}`,
        ]
      : []),
  ];

  return {
    engineId: 'iching',
    serial: serialCode,
    titleKo: meta.titleKo || '주역 대연설시',
    titleEn: meta.titleEn || 'I Ching Yarrow Stalks',
    category: meta.category || 'ORACLE-EASTERN',
    seed: rng.seed,
    fingerprint: rng.fingerprint,
    timestamp: tsFormatted,
    reversalsEnabled: false,
    visualPayload: {
      type: '3d',
      simType: 'iching',
      simData: {
        lines,
        leftHeap: lines[0].firstSplitLeft,
        hasMoving: zhuXi.movingCount > 0,
        movingCount: zhuXi.movingCount,
        benTitle: `#${benHex.number} ${benHex.fullKo}(${benHex.shortHanja})`,
        zhiTitle: `#${zhiHex.number} ${zhiHex.fullKo}(${zhiHex.shortHanja})`,
        huTitle: `#${huHex.number} ${huHex.fullKo}(${huHex.shortHanja})`,
        ruleShortKo: zhuXi.ruleTitle.split(' — ')[0],
        seed: rng.seed,
      },
    },
    rawText: rawLines.join('\n'),
  };
}

export const ichingEngine = {
  id: 'iching',
  evaluate: evaluateIChing,
  renderSlot: null,
};

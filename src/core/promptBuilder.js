/**
 * Prompt Builder & Clipboard Utility
 * Principle: "Minimal Wrapper, MAXIMAL Lossless Chart Data"
 */

export const SYSTEM_INSTRUCTION_LINE =
  '[시스템 지시: 아래의 무손실 역학 데이터를 바탕으로 고전 원리 및 실전 통변 법칙을 엄밀히 적용하여 질문에 답하라.]';

export const MULTI_BUNDLE_INSTRUCTION_LINE =
  '[시스템 지시: 아래 제공된 다중 역학 시스템의 무손실 로우 데이터를 교차 검증(Cross-check)하여, 각 학문의 정통 법칙에 입각해 입체적이고 정밀하게 판독하라.]';

export const PROMPT_PRESETS = [
  {
    id: 'none',
    label: '없음(순수 데이터만)',
    focusTag: '',
    defaultQuestion: '제시된 원국·점사 데이터를 핵심 법칙에 따라 정밀 통변하라.',
  },
  {
    id: 'natal_comprehensive',
    label: '종합 기질/운명',
    focusTag: '종합 기질/운명',
    defaultQuestion: '선천 기질, 격국·용신(또는 핵심 행성 위계), 평생 대운·운세 흐름을 종합 분석하라.',
  },
  {
    id: 'horary_yesno',
    label: '사건 성패(Yes/No)',
    focusTag: '사건 성패(Yes/No)',
    defaultQuestion: '질문 사안의 최종 성패(Yes/No) 여부와 성사·불발의 결정적 근거를 판정하라.',
  },
  {
    id: 'synastry_mind',
    label: '상대방 심리/궁합',
    focusTag: '상대방 심리/궁합',
    defaultQuestion: '상대방의 현재 심리·태도와 피아 생극제화 및 관계 궁합의 향방을 분석하라.',
  },
  {
    id: 'timing_forecast',
    label: '시기/타이밍 예측',
    focusTag: '시기/타이밍 예측',
    defaultQuestion: '사건이 발현·성사되는 구체적 응기(연·월·일·절기 타이밍)를 정밀 추론하라.',
  },
];

export function getPresetById(presetId) {
  return PROMPT_PRESETS.find((p) => p.id === presetId) || PROMPT_PRESETS[0];
}

export function resolveQuestionBody({ question = '', presetId = 'none' } = {}) {
  const preset = getPresetById(presetId);
  const cleanQuestion = String(question || '').replace(/\s+/g, ' ').trim();

  if (preset.id === 'none') {
    return cleanQuestion || preset.defaultQuestion;
  }
  if (cleanQuestion) {
    return `[${preset.focusTag}] ${cleanQuestion}`;
  }
  return `[${preset.focusTag}] ${preset.defaultQuestion}`;
}

/**
 * Builds the strict 2-line minimal wrapper for single-system copy:
 * Line 1: [시스템 지시: 아래의 무손실 역학 데이터를 바탕으로 고전 원리 및 실전 통변 법칙을 엄밀히 적용하여 질문에 답하라.]
 * Line 2: [질문: ...]
 */
export function buildMinimalWrapper({ question = '', presetId = 'none' } = {}) {
  const questionBody = resolveQuestionBody({ question, presetId });
  return `${SYSTEM_INSTRUCTION_LINE}\n[질문: ${questionBody}]`;
}

/**
 * Combines single lossless chart text block(s) with optional 2-line minimal wrapper.
 */
export function buildPromptPayload({
  chartBlocks = [],
  includeWrapper = false,
  question = '',
  presetId = 'none',
}) {
  const validBlocks = (Array.isArray(chartBlocks) ? chartBlocks : [chartBlocks])
    .map((block) => String(block ?? '').replace(/\s+$/, ''))
    .filter((block) => block.length > 0);

  const rawDataSection = validBlocks.join('\n\n============================================================\n\n');

  if (!includeWrapper) {
    return rawDataSection;
  }

  const wrapper = buildMinimalWrapper({ question, presetId });
  return `${wrapper}\n\n${rawDataSection}`;
}

/**
 * Builds Multi-System Cross-Check Prompt Bundle Payload (Phase 7 §2 format):
 * [시스템 지시: 아래 제공된 다중 역학 시스템의 무손실 로우 데이터를 교차 검증(Cross-check)하여, 각 학문의 정통 법칙에 입각해 입체적이고 정밀하게 판독하라.]
 * - 질문: [사용자 입력 질문]
 *
 * === [1. 기문둔갑 시점국] ===
 * (데이터 전체)
 */
export function buildMultiSystemBundlePayload({
  bundleItems = [],
  includeWrapper = true,
  question = '',
  presetId = 'none',
}) {
  const sections = bundleItems
    .map((item, idx) => {
      const cleanBlock = String(item.rawText ?? '').replace(/\s+$/, '');
      if (!cleanBlock) return '';
      return `=== [${idx + 1}. ${item.nameKo}] ===\n${cleanBlock}`;
    })
    .filter(Boolean);

  const bodySection = sections.join('\n\n');
  if (!includeWrapper) {
    return bodySection;
  }

  const questionBody = resolveQuestionBody({ question, presetId });
  return `${MULTI_BUNDLE_INSTRUCTION_LINE}\n- 질문: ${questionBody}\n\n${bodySection}`;
}

/**
 * Copies text to system clipboard with fallback for non-secure or restricted contexts.
 */
export async function copyToClipboard(text) {
  const payload = String(text ?? '');
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(payload);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = payload;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }

  if (!copied) {
    throw new Error('클립보드 복사에 실패했습니다.');
  }
  return true;
}

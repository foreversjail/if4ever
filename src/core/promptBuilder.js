/**
 * Prompt Builder & Clipboard Utility
 */

export const PROMPT_PRESETS = [
  {
    id: 'none',
    label: '없음(순수 데이터만)',
    focusTag: '',
  },
  {
    id: 'natal_comprehensive',
    label: '종합 기질/운명',
    focusTag: '종합 기질/운명',
  },
  {
    id: 'horary_yesno',
    label: '사건 성패(Yes/No)',
    focusTag: '사건 성패(Yes/No)',
  },
  {
    id: 'synastry_mind',
    label: '상대방 심리/궁합',
    focusTag: '상대방 심리/궁합',
  },
  {
    id: 'timing_forecast',
    label: '시기/타이밍 예측',
    focusTag: '시기/타이밍 예측',
  },
];

export function getPresetById(presetId) {
  return PROMPT_PRESETS.find((p) => p.id === presetId) || PROMPT_PRESETS[0];
}

export function resolveQuestionBody({ question = '', presetId = 'none' } = {}) {
  const cleanQuestion = String(question || '').replace(/\s+/g, ' ').trim();
  if (!cleanQuestion) {
    return '';
  }

  const preset = getPresetById(presetId);
  if (preset.id === 'none' || !preset.focusTag) {
    return cleanQuestion;
  }
  return `${preset.focusTag}: ${cleanQuestion}`;
}

export function buildMinimalWrapper({ question = '', presetId = 'none' } = {}) {
  return resolveQuestionBody({ question, presetId });
}

/**
 * Combines single lossless chart text block(s) with optional user question wrapper.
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
  if (!wrapper) {
    return rawDataSection;
  }
  return `${wrapper}\n\n${rawDataSection}`;
}

/**
 * Builds Multi-System Prompt Bundle Payload.
 */
export function buildMultiSystemBundlePayload({
  bundleItems = [],
  includeWrapper = true,
  question = '',
  presetId = 'none',
}) {
  const sections = bundleItems
    .map((item) => {
      const cleanBlock = String(item.rawText ?? '').replace(/\s+$/, '');
      if (!cleanBlock) return '';
      return `=== ${item.nameKo} ===\n${cleanBlock}`;
    })
    .filter(Boolean);

  const bodySection = sections.join('\n\n');
  if (!includeWrapper) {
    return bodySection;
  }

  const questionBody = resolveQuestionBody({ question, presetId });
  if (!questionBody) {
    return bodySection;
  }
  return `${questionBody}\n\n${bodySection}`;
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

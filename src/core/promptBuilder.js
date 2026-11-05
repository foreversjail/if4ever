/**
 * Prompt Builder & Clipboard Utility
 */

export const PROMPT_PRESETS = [
  {
    id: 'none',
    label: '없음(순수 데이터만)',
    labelEn: 'None (Raw Data Only)',
    focusTag: '',
    focusTagEn: '',
  },
  {
    id: 'natal_comprehensive',
    label: '종합 기질/운명',
    labelEn: 'Comprehensive Natal Reading',
    focusTag: '종합 기질/운명',
    focusTagEn: 'Comprehensive Natal Reading',
  },
  {
    id: 'horary_yesno',
    label: '사건 성패(Yes/No)',
    labelEn: 'Outcome & Yes/No Judgment',
    focusTag: '사건 성패(Yes/No)',
    focusTagEn: 'Outcome & Yes/No Judgment',
  },
  {
    id: 'synastry_mind',
    label: '상대방 심리/궁합',
    labelEn: 'Partner Psychology & Synastry',
    focusTag: '상대방 심리/궁합',
    focusTagEn: 'Partner Psychology & Synastry',
  },
  {
    id: 'timing_forecast',
    label: '시기/타이밍 예측',
    labelEn: 'Timing & Forecast',
    focusTag: '시기/타이밍 예측',
    focusTagEn: 'Timing & Forecast',
  },
];

export function getPresetById(presetId) {
  return PROMPT_PRESETS.find((p) => p.id === presetId) || PROMPT_PRESETS[0];
}

export function resolveQuestionBody({ question = '', presetId = 'none', lang = 'ko' } = {}) {
  const cleanQuestion = String(question || '').replace(/\s+/g, ' ').trim();
  if (!cleanQuestion) {
    return '';
  }

  const preset = getPresetById(presetId);
  const activeTag = lang === 'en' ? preset.focusTagEn || preset.focusTag : preset.focusTag;
  if (preset.id === 'none' || !activeTag) {
    return cleanQuestion;
  }
  return `${activeTag}: ${cleanQuestion}`;
}

export function buildMinimalWrapper({ question = '', presetId = 'none', lang = 'ko' } = {}) {
  return resolveQuestionBody({ question, presetId, lang });
}

/**
 * Combines single lossless chart text block(s) with optional user question wrapper.
 */
export function buildPromptPayload({
  chartBlocks = [],
  includeWrapper = false,
  question = '',
  presetId = 'none',
  lang = 'ko',
}) {
  const validBlocks = (Array.isArray(chartBlocks) ? chartBlocks : [chartBlocks])
    .map((block) => String(block ?? '').replace(/\s+$/, ''))
    .filter((block) => block.length > 0);

  const rawDataSection = validBlocks.join('\n\n============================================================\n\n');

  if (!includeWrapper) {
    return rawDataSection;
  }

  const wrapper = buildMinimalWrapper({ question, presetId, lang });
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
  lang = 'ko',
}) {
  const sections = bundleItems
    .map((item) => {
      const cleanBlock = String(item.rawText ?? '').replace(/\s+$/, '');
      if (!cleanBlock) return '';
      const headerTitle =
        lang === 'en' ? item.nameEn || item.nameKo : item.nameKo;
      return `=== ${headerTitle} ===\n${cleanBlock}`;
    })
    .filter(Boolean);

  const bodySection = sections.join('\n\n');
  if (!includeWrapper) {
    return bodySection;
  }

  const questionBody = resolveQuestionBody({ question, presetId, lang });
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

/**
 * Brutalist WYSIWYG Rich Text Editor (Zero Dependencies, Attachment-Free, DOM-Sanitized)
 */

const ALLOWED_TAGS = new Set([
  'P',
  'BR',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'S',
  'DEL',
  'H2',
  'H3',
  'H4',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'PRE',
  'CODE',
  'HR',
  'A',
  'DIV',
]);

export function sanitizeClientHtml(rawHtml) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(String(rawHtml || ''), 'text/html');

  function cleanNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.textContent || '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return document.createDocumentFragment();
    }

    let tag = node.tagName.toUpperCase();
    if (tag === 'H1') tag = 'H2';
    if (tag === 'STRIKE') tag = 'S';

    const dropSubtreeTags = new Set([
      'SCRIPT',
      'STYLE',
      'IFRAME',
      'OBJECT',
      'EMBED',
      'SVG',
      'MATH',
      'IMG',
      'VIDEO',
      'AUDIO',
      'FORM',
      'INPUT',
      'BUTTON',
      'TEXTAREA',
      'SELECT',
    ]);
    if (dropSubtreeTags.has(tag)) {
      return document.createDocumentFragment();
    }

    if (!ALLOWED_TAGS.has(tag)) {
      const frag = document.createDocumentFragment();
      Array.from(node.childNodes).forEach((child) => {
        frag.appendChild(cleanNode(child));
      });
      return frag;
    }

    const el = document.createElement(tag.toLowerCase());
    if (tag === 'A') {
      const href = String(node.getAttribute('href') || '').trim();
      if (/^(https?:\/\/|mailto:)/i.test(href)) {
        el.setAttribute('href', href);
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer nofollow');
      }
    }

    if (tag !== 'BR' && tag !== 'HR') {
      Array.from(node.childNodes).forEach((child) => {
        el.appendChild(cleanNode(child));
      });
    }
    return el;
  }

  const outContainer = document.createElement('div');
  Array.from(doc.body.childNodes).forEach((child) => {
    outContainer.appendChild(cleanNode(child));
  });
  return outContainer.innerHTML.trim();
}

export function createRichEditor({
  initialHtml = '',
  placeholder = '',
  lang = 'ko',
  onFileBlocked = null,
} = {}) {
  const isEn = lang === 'en';
  const root = document.createElement('div');
  root.className = 'rich-editor';

  const toolbar = document.createElement('div');
  toolbar.className = 'rich-editor-toolbar';
  toolbar.setAttribute('role', 'toolbar');
  toolbar.setAttribute('aria-label', isEn ? 'Formatting toolbar' : '편집 도구 모음');

  const editable = document.createElement('div');
  editable.className = 'rich-editor-area';
  editable.contentEditable = 'true';
  editable.setAttribute('role', 'textbox');
  editable.setAttribute('aria-multiline', 'true');
  editable.dataset.placeholder =
    placeholder ||
    (isEn
      ? 'Write your post content here... (File attachments are disabled)'
      : '본문 내용을 입력하세요... (파일·이미지 첨부는 지원하지 않습니다)');

  if (initialHtml) {
    editable.innerHTML = sanitizeClientHtml(initialHtml);
  }

  const syncEmptyAttr = () => {
    const text = (editable.textContent || '').trim();
    const hasHr = Boolean(editable.querySelector('hr'));
    editable.classList.toggle('is-empty', !text && !hasHr);
  };

  const exec = (cmd, val = null) => {
    editable.focus();
    document.execCommand(cmd, false, val);
    syncEmptyAttr();
  };

  const tools = [
    { label: 'H2', title: isEn ? 'Heading 2' : '소제목 (H2)', run: () => exec('formatBlock', 'H2') },
    { label: 'H3', title: isEn ? 'Heading 3' : '작은 제목 (H3)', run: () => exec('formatBlock', 'H3') },
    { label: isEn ? 'P' : '본문', title: isEn ? 'Paragraph' : '기본 문단', run: () => exec('formatBlock', 'P') },
    { divider: true },
    { label: 'B', bold: true, title: isEn ? 'Bold (Ctrl+B)' : '굵게 (Ctrl+B)', run: () => exec('bold') },
    { label: 'I', italic: true, title: isEn ? 'Italic (Ctrl+I)' : '기울임 (Ctrl+I)', run: () => exec('italic') },
    { label: 'U', underline: true, title: isEn ? 'Underline (Ctrl+U)' : '밑줄 (Ctrl+U)', run: () => exec('underline') },
    { label: 'S', strike: true, title: isEn ? 'Strikethrough' : '취소선', run: () => exec('strikeThrough') },
    { divider: true },
    { label: isEn ? '• List' : '• 목록', title: isEn ? 'Bullet list' : '글머리 기호 목록', run: () => exec('insertUnorderedList') },
    { label: isEn ? '1. List' : '1. 목록', title: isEn ? 'Numbered list' : '번호 매기기 목록', run: () => exec('insertOrderedList') },
    { label: isEn ? '❝ Quote' : '❝ 인용', title: isEn ? 'Blockquote' : '인용구', run: () => exec('formatBlock', 'BLOCKQUOTE') },
    { label: '</>', title: isEn ? 'Code block' : '코드 블록', run: () => exec('formatBlock', 'PRE') },
    { label: '―', title: isEn ? 'Horizontal divider' : '구분선 삽입', run: () => exec('insertHorizontalRule') },
    {
      label: isEn ? '🔗 Link' : '🔗 링크',
      title: isEn ? 'Insert URL link' : '하이퍼링크 삽입',
      run: () => {
        const rawUrl = window.prompt(
          isEn ? 'Enter link URL (https://...):' : '연결할 주소(https://...)를 입력하세요:',
          'https://'
        );
        if (!rawUrl) return;
        const trimmed = rawUrl.trim();
        if (!/^https?:\/\//i.test(trimmed) && !/^mailto:/i.test(trimmed)) {
          if (onFileBlocked) {
            onFileBlocked(
              isEn
                ? 'Only http:// or https:// links are allowed.'
                : 'http:// 또는 https:// 로 시작하는 주소만 입력할 수 있습니다.'
            );
          }
          return;
        }
        exec('createLink', trimmed);
      },
    },
    { divider: true },
    {
      label: isEn ? 'Clear' : '서식해제',
      title: isEn ? 'Clear formatting' : '선택 영역 서식 지우기',
      run: () => {
        exec('removeFormat');
        exec('formatBlock', 'P');
      },
    },
  ];

  tools.forEach((t) => {
    if (t.divider) {
      const sep = document.createElement('span');
      sep.className = 'rich-toolbar-sep';
      sep.setAttribute('aria-hidden', 'true');
      toolbar.appendChild(sep);
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-mono rich-tool-btn';
    if (t.bold) btn.style.fontWeight = '700';
    if (t.italic) btn.style.fontStyle = 'italic';
    if (t.underline) btn.style.textDecoration = 'underline';
    if (t.strike) btn.style.textDecoration = 'line-through';
    btn.textContent = t.label;
    btn.title = t.title;
    btn.addEventListener('mousedown', (e) => {
      // Preserve text selection inside contentEditable when clicking toolbar buttons
      e.preventDefault();
    });
    btn.addEventListener('click', () => {
      t.run();
    });
    toolbar.appendChild(btn);
  });

  // Block file drag & drop (no file attachments allowed)
  editable.addEventListener('drop', (e) => {
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      e.preventDefault();
      if (onFileBlocked) {
        onFileBlocked(
          isEn
            ? 'File and image attachments are not supported.'
            : '파일 및 이미지 첨부는 지원하지 않습니다.'
        );
      }
    }
  });

  // Sanitize pasted content and strip pasted images/files
  editable.addEventListener('paste', (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const hasFile = items.some((it) => it.kind === 'file');
    const htmlData = e.clipboardData?.getData('text/html') || '';
    const textData = e.clipboardData?.getData('text/plain') || '';

    if (hasFile && !htmlData && !textData) {
      e.preventDefault();
      if (onFileBlocked) {
        onFileBlocked(
          isEn
            ? 'File and image attachments are not supported.'
            : '파일 및 이미지 첨부는 지원하지 않습니다.'
        );
      }
      return;
    }

    e.preventDefault();
    if (htmlData) {
      const clean = sanitizeClientHtml(htmlData);
      document.execCommand('insertHTML', false, clean);
    } else if (textData) {
      const escaped = textData
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\r?\n/g, '<br>');
      document.execCommand('insertHTML', false, escaped);
    }
    syncEmptyAttr();
  });

  editable.addEventListener('input', syncEmptyAttr);
  syncEmptyAttr();

  root.append(toolbar, editable);

  return {
    el: root,
    focus() {
      editable.focus();
    },
    getHtml() {
      return sanitizeClientHtml(editable.innerHTML);
    },
    getText() {
      return (editable.innerText || editable.textContent || '').trim();
    },
    setHtml(html) {
      editable.innerHTML = sanitizeClientHtml(html || '');
      syncEmptyAttr();
    },
  };
}

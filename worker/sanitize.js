/**
 * Strict Server-Side Rich HTML Sanitizer for Cloudflare Workers (Zero-Dependency, No File/Image Embeds)
 * Allows safe formatting tags only: p, br, strong, b, em, i, u, s, del, h2, h3, h4, ul, ol, li, blockquote, pre, code, hr, a, div, span
 */

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'strike',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'hr',
  'a',
  'div',
]);

const VOID_TAGS = new Set(['br', 'hr']);

const DANGEROUS_BLOCK_RE =
  /<(script|style|iframe|object|embed|svg|math|form|input|button|textarea|select|meta|link|base|noscript|template)[^>]*>[\s\S]*?<\/\1>/gi;
const DANGEROUS_SELF_RE =
  /<(script|style|iframe|object|embed|svg|math|form|input|button|textarea|select|meta|link|base|img|video|audio|source|track)[^>]*\/?>/gi;
const HTML_COMMENTS_RE = /<!--[\s\S]*?-->/g;

function escapeAttr(val) {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sanitizeHref(rawHref) {
  const trimmed = String(rawHref || '')
    .replace(/[\u0000-\u0020]+/g, '')
    .trim();
  if (!trimmed) return null;
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) {
    return trimmed.slice(0, 1024);
  }
  return null;
}

export function decodeBasicEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&');
}

/**
 * Sanitizes untrusted Rich Editor HTML into safe, attachment-free markup.
 */
export function sanitizeRichHtml(rawHtml) {
  let html = String(rawHtml || '').slice(0, 120000);
  html = html.replace(HTML_COMMENTS_RE, '');
  html = html.replace(DANGEROUS_BLOCK_RE, '');
  html = html.replace(DANGEROUS_SELF_RE, '');

  // Sanitize remaining HTML tags via strict allowlist
  html = html.replace(/<\/?([a-zA-Z0-9-]+)([^>]*)>/g, (_full, rawTag, rawAttrs) => {
    const isClosing = _full.startsWith('</');
    const tag = String(rawTag || '').toLowerCase();

    // Normalize h1 -> h2 to preserve page heading hierarchy
    const normalizedTag = tag === 'h1' ? 'h2' : tag === 'strike' ? 's' : tag;

    if (!ALLOWED_TAGS.has(normalizedTag)) {
      return '';
    }

    if (isClosing) {
      return VOID_TAGS.has(normalizedTag) ? '' : `</${normalizedTag}>`;
    }

    if (VOID_TAGS.has(normalizedTag)) {
      return `<${normalizedTag} />`;
    }

    if (normalizedTag === 'a') {
      const hrefMatch = String(rawAttrs || '').match(
        /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/i
      );
      const rawUrl = hrefMatch ? hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] : '';
      const cleanUrl = sanitizeHref(decodeBasicEntities(rawUrl));
      if (!cleanUrl) {
        return '<a>';
      }
      return `<a href="${escapeAttr(cleanUrl)}" target="_blank" rel="noopener noreferrer nofollow">`;
    }

    return `<${normalizedTag}>`;
  });

  return html.trim();
}

/**
 * Extracts normalized plain text from sanitized HTML for empty-content validation and search indexing.
 */
export function extractPlainTextFromHtml(sanitizedHtml) {
  const withBreaks = String(sanitizedHtml || '')
    .replace(/<(br|hr)\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h2|h3|h4|li|blockquote|pre)>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return decodeBasicEntities(withBreaks)
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

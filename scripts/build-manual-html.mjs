/**
 * Generates the unified Are.na brutalist single-page bilingual HTML manual
 * (`public/manual.html` and `direction/manual.html`) by merging both Korean and English
 * markdown manuals in `/direction`:
 * - Korean: manual.md, manual-natal.md, manual-horary.md, manual-oracle-eastern.md, manual-oracle-western.md
 * - English: manual-en.md, manual-natal-en.md, manual-horary-en.md, manual-oracle-eastern-en.md, manual-oracle-western-en.md
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'C:/Workspace/if4ever';
const DIR_FOLDER = path.join(ROOT, 'direction');

const ENGINE_SLUGS = new Set([
  'saju',
  'ziwei',
  'qimen-natal',
  'liuren-natal',
  'heluo',
  'sukuyo',
  'kyusei',
  'west-natal',
  'west-transit',
  'vedic-natal',
  'qimen-horary',
  'liuren-horary',
  'taiyi',
  'west-horary',
  'vedic-prashna',
  'iching',
  'liuyao',
  'meihua',
  'tarot',
  'runes',
  'astrodice',
  'lenormand',
  'geomancy',
  'kipper',
  'playing-cards',
  'astragaloi',
]);

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInline(text) {
  let out = escapeHtml(text);

  // Convert math notations cleanly
  out = out.replace(/\$2\^4 = 16\$/g, '2<sup>4</sup> = 16');
  out = out.replace(/\$\{\}_4H_5 = 56\$/g, '<sub>4</sub>H<sub>5</sub> = 56');
  out = out.replace(
    /\$\\binom\{4\+5-1\}\{5\} = \\binom\{8\}\{5\} = 56\$/g,
    'C(4+5−1, 5) = C(8, 5) = 56'
  );

  // Protect inline code spans `...` with placeholders so bold/link regexes don't touch inside code
  const codeSlots = [];
  out = out.replace(/`([^`]+)`/g, (_, codeBody) => {
    const idx = codeSlots.length;
    codeSlots.push(`<code class="inline-code">${codeBody}</code>`);
    return `\u0000CODE_${idx}\u0000`;
  });

  // Markdown links [label](href) — convert inter-file references to single-page anchors
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, rawHref) => {
    let href = rawHref.trim();
    if (href.startsWith('./manual.md#')) {
      href = href.replace('./manual.md', '');
    } else if (href.startsWith('./manual-en.md#')) {
      href = href.replace('./manual-en.md', '');
    } else if (href === './manual.md' || href === './manual-en.md') {
      href = '#top';
    } else if (href.includes('manual-natal.md') || href.includes('manual-natal-en.md')) {
      href = href.includes('#') ? href.slice(href.indexOf('#')) : '#category-natal';
    } else if (href.includes('manual-horary.md') || href.includes('manual-horary-en.md')) {
      href = href.includes('#') ? href.slice(href.indexOf('#')) : '#category-horary';
    } else if (
      href.includes('manual-oracle-eastern.md') ||
      href.includes('manual-oracle-eastern-en.md')
    ) {
      href = href.includes('#') ? href.slice(href.indexOf('#')) : '#category-oracle-eastern';
    } else if (
      href.includes('manual-oracle-western.md') ||
      href.includes('manual-oracle-western-en.md')
    ) {
      href = href.includes('#') ? href.slice(href.indexOf('#')) : '#category-oracle-western';
    }
    return `<a href="${href}" class="manual-inline-link">${label}</a>`;
  });

  // Bold **...**
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // Italic *...*
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Restore inline code spans
  out = out.replace(/\u0000CODE_(\d+)\u0000/g, (_, idx) => codeSlots[Number(idx)]);

  return out;
}

/**
 * Parses a markdown file into structured sections and blocks.
 */
function parseMarkdownToHtml(mdText, { isPartOne = false, lang = 'ko' } = {}) {
  const isEn = lang === 'en';
  const lines = mdText.replace(/\r\n/g, '\n').split('\n');
  const htmlChunks = [];

  let i = 0;
  let openSection = false;

  const closeCurrentSection = () => {
    if (openSection) {
      htmlChunks.push('</section>');
      openSection = false;
    }
  };

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      i++;
      continue;
    }

    // H1: # Title {#id}
    const h1Match = trimmed.match(/^#\s+(.+?)(?:\s*\{#([a-z0-9-]+)\})?$/i);
    if (h1Match) {
      closeCurrentSection();
      const titleText = h1Match[1].trim();
      const id = h1Match[2] || '';
      if (isPartOne && id === 'top') {
        i++;
        while (i < lines.length && (lines[i].trim().startsWith('>') || !lines[i].trim())) {
          if (!lines[i].trim()) {
            i++;
            break;
          }
          i++;
        }
        continue;
      }

      // Category Banner Header (e.g. "제2부. ..." or "Part II. ...")
      const partMatch =
        titleText.match(/^(제\d+부)\.\s*(.+)$/) ||
        titleText.match(/^(Part\s+[IVX]+)\.\s*(.+)$/i);
      htmlChunks.push(
        `<div class="category-banner" id="${escapeHtml(id)}">`,
        `<div class="category-banner-top">`
      );
      if (partMatch) {
        htmlChunks.push(
          `<span class="category-part-tag">${escapeHtml(partMatch[1])}</span>`,
          `<h2 class="category-banner-title">${formatInline(partMatch[2])}</h2>`
        );
      } else {
        htmlChunks.push(`<h2 class="category-banner-title">${formatInline(titleText)}</h2>`);
      }
      htmlChunks.push(
        `<a href="#top" class="btn-mono btn-banner-top">${isEn ? '↑ TOP' : '↑ 맨 위로'}</a>`
      );
      htmlChunks.push(`</div>`);

      // Check if following lines are category blockquote summary
      i++;
      while (i < lines.length && !lines[i].trim()) i++;
      if (i < lines.length && lines[i].trim().startsWith('>')) {
        const quoteLines = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          const qLine = lines[i].trim().replace(/^>\s?/, '').trim();
          if (!qLine.includes('manual.md#toc') && !qLine.includes('manual-en.md#toc')) {
            quoteLines.push(formatInline(qLine));
          }
          i++;
        }
        if (quoteLines.length > 0) {
          htmlChunks.push(`<p class="category-banner-desc">${quoteLines.join('<br />')}</p>`);
        }
      }
      htmlChunks.push(`</div>`);
      continue;
    }

    // H2: ## Title {#id}
    const h2Match = trimmed.match(/^##\s+(.+?)(?:\s*\{#([a-z0-9-]+)\})?$/i);
    if (h2Match) {
      closeCurrentSection();
      const rawTitle = h2Match[1].trim();
      const id = h2Match[2] || '';

      // Skip `#toc` section inside body because we build a dedicated sticky sidebar index
      if (id === 'toc') {
        i++;
        while (i < lines.length && !/^##\s+/.test(lines[i].trim())) {
          i++;
        }
        continue;
      }

      const isEngine = ENGINE_SLUGS.has(id);
      openSection = true;

      htmlChunks.push(
        `<section class="manual-section ${isEngine ? 'is-engine-section' : 'is-guide-section'}" id="${escapeHtml(id)}">`
      );

      // Parse serial number if engine (e.g. "01. 사주팔자 (四柱八字)")
      const engineTitleMatch = isEngine ? rawTitle.match(/^(\d{2})\.\s+(.+)$/) : null;
      htmlChunks.push(`<header class="section-header">`);
      htmlChunks.push(`<div class="section-title-group">`);
      if (engineTitleMatch) {
        htmlChunks.push(`<span class="section-serial">${escapeHtml(engineTitleMatch[1])}</span>`);
        htmlChunks.push(`<h3 class="section-title">${formatInline(engineTitleMatch[2])}</h3>`);
      } else {
        htmlChunks.push(`<h3 class="section-title">${formatInline(rawTitle)}</h3>`);
      }
      htmlChunks.push(`</div>`);

      htmlChunks.push(`<div class="section-header-actions">`);
      if (id) {
        htmlChunks.push(
          isEn
            ? `<a href="#${escapeHtml(id)}" class="badge-mono anchor-pill" title="Direct section bookmark link">Bookmark</a>`
            : `<a href="#${escapeHtml(id)}" class="badge-mono anchor-pill" title="이 항목의 고유 책갈피 링크">책갈피</a>`
        );
      }
      if (isEngine) {
        htmlChunks.push(
          isEn
            ? `<a href="/${escapeHtml(id)}" class="btn-mono btn-solid btn-open-workspace" title="Open this divination workspace">Open Workspace →</a>`
            : `<a href="/${escapeHtml(id)}" class="btn-mono btn-solid btn-open-workspace" title="이 점술 체계의 작업 화면으로 이동">점술 화면 열기 →</a>`
        );
      }
      htmlChunks.push(`</div>`);
      htmlChunks.push(`</header>`);
      htmlChunks.push(`<div class="section-body">`);
      i++;
      continue;
    }

    // H3: ### Title {#id}
    const h3Match = trimmed.match(/^###\s+(.+?)(?:\s*\{#([a-z0-9-]+)\})?$/i);
    if (h3Match) {
      const rawTitle = h3Match[1].trim();
      const subId = h3Match[2] || '';
      const idAttr = subId ? ` id="${escapeHtml(subId)}"` : '';
      const anchorTag = subId
        ? `<a href="#${escapeHtml(subId)}" class="sub-anchor-pill" title="${isEn ? 'Subsection bookmark' : '소항목 책갈피'}">§</a>`
        : '';
      htmlChunks.push(
        `<h4 class="subsection-title"${idAttr}><span>${formatInline(rawTitle)}</span>${anchorTag}</h4>`
      );
      i++;
      continue;
    }

    // Blockquote: > ...
    if (trimmed.startsWith('>')) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        const clean = lines[i].trim().replace(/^>\s?/, '').trim();
        qLines.push(clean);
        i++;
      }
      const joinedRaw = qLines.join(' ');
      if (
        joinedRaw.includes('다음 매뉴얼 이어서 보기') ||
        joinedRaw.includes('처음으로 돌아가기') ||
        joinedRaw.includes('Continue Reading:') ||
        joinedRaw.includes('Return to Beginning:')
      ) {
        continue;
      }
      htmlChunks.push(
        `<blockquote class="manual-blockquote">${qLines.map((l) => formatInline(l)).join('<br />')}</blockquote>`
      );
      continue;
    }

    // List block (unordered `- ` or ordered `1. `)
    if (/^([-*]|\d+\.)\s+/.test(trimmed)) {
      const isOrdered = /^\d+\.\s+/.test(trimmed);
      const listTag = isOrdered ? 'ol' : 'ul';
      const listItems = [];

      while (i < lines.length) {
        const line = lines[i];
        const t = line.trim();
        if (!t) break;

        const topMatch = line.match(/^(\s*)([-*]|\d+\.)\s+(.+)$/);
        if (!topMatch) {
          if (listItems.length > 0 && /^\s{2,}/.test(line)) {
            listItems[listItems.length - 1].lines.push(t);
            i++;
            continue;
          }
          break;
        }

        const indent = topMatch[1].length;
        const itemContent = topMatch[3].trim();

        if (indent >= 2 && listItems.length > 0) {
          listItems[listItems.length - 1].subItems.push(itemContent);
        } else {
          listItems.push({
            text: itemContent,
            lines: [],
            subItems: [],
          });
        }
        i++;
      }

      // Check if this is the 2-line Engine Metadata header list (체계 분류 / Classification)
      const isEngineMetaList =
        !isOrdered &&
        (listItems.length === 2 || listItems.length === 3) &&
        (listItems[0].text.startsWith('**체계 분류:**') ||
          listItems[0].text.startsWith('**바로가기 경로:**') ||
          listItems[0].text.startsWith('**Classification:**'));

      if (isEngineMetaList) {
        htmlChunks.push(`<div class="engine-meta-grid">`);
        for (const item of listItems) {
          const kvMatch = item.text.match(/^\*\*(.+?):\*\*\s*(.+)$/);
          if (kvMatch) {
            htmlChunks.push(
              `<div class="engine-meta-cell"><span class="meta-key">${escapeHtml(kvMatch[1])}</span><span class="meta-val">${formatInline(kvMatch[2])}</span></div>`
            );
          } else {
            htmlChunks.push(`<div class="engine-meta-cell">${formatInline(item.text)}</div>`);
          }
        }
        htmlChunks.push(`</div>`);
      } else {
        htmlChunks.push(`<${listTag} class="manual-list ${isOrdered ? 'is-ordered' : 'is-unordered'}">`);
        for (const item of listItems) {
          let body = formatInline(item.text);
          if (item.lines.length > 0) {
            body += `<div class="list-continuation">${item.lines.map((l) => formatInline(l)).join('<br />')}</div>`;
          }
          if (item.subItems.length > 0) {
            body += `<ul class="manual-sublist">${item.subItems
              .map((sub) => `<li>${formatInline(sub)}</li>`)
              .join('')}</ul>`;
          }
          htmlChunks.push(`<li>${body}</li>`);
        }
        htmlChunks.push(`</${listTag}>`);
      }
      continue;
    }

    // Paragraph
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3}\s+|---+$|>\s*|([-*]|\d+\.)\s+)/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i++;
    }
    if (pLines.length > 0) {
      htmlChunks.push(`<p class="manual-p">${pLines.map((l) => formatInline(l)).join(' ')}</p>`);
    }
  }

  if (openSection) {
    htmlChunks.push(`</div></section>`);
  }

  // Ensure every opened <div class="section-body"> is closed before </section>
  return htmlChunks
    .join('\n')
    .replace(/<\/section>/g, '</div></section>')
    .replace(/<\/div><\/div><\/section>/g, '</div></section>');
}

// Read Korean Markdown manuals
const mdKoPart1 = fs.readFileSync(path.join(DIR_FOLDER, 'manual.md'), 'utf8');
const mdKoPart2 = fs.readFileSync(path.join(DIR_FOLDER, 'manual-natal.md'), 'utf8');
const mdKoPart3 = fs.readFileSync(path.join(DIR_FOLDER, 'manual-horary.md'), 'utf8');
const mdKoPart4 = fs.readFileSync(path.join(DIR_FOLDER, 'manual-oracle-eastern.md'), 'utf8');
const mdKoPart5 = fs.readFileSync(path.join(DIR_FOLDER, 'manual-oracle-western.md'), 'utf8');

const htmlKoPart1 = parseMarkdownToHtml(mdKoPart1, { isPartOne: true, lang: 'ko' });
const htmlKoPart2 = parseMarkdownToHtml(mdKoPart2, { lang: 'ko' });
const htmlKoPart3 = parseMarkdownToHtml(mdKoPart3, { lang: 'ko' });
const htmlKoPart4 = parseMarkdownToHtml(mdKoPart4, { lang: 'ko' });
const htmlKoPart5 = parseMarkdownToHtml(mdKoPart5, { lang: 'ko' });

// Read English Markdown manuals
const mdEnPart1 = fs.readFileSync(path.join(DIR_FOLDER, 'manual-en.md'), 'utf8');
const mdEnPart2 = fs.readFileSync(path.join(DIR_FOLDER, 'manual-natal-en.md'), 'utf8');
const mdEnPart3 = fs.readFileSync(path.join(DIR_FOLDER, 'manual-horary-en.md'), 'utf8');
const mdEnPart4 = fs.readFileSync(path.join(DIR_FOLDER, 'manual-oracle-eastern-en.md'), 'utf8');
const mdEnPart5 = fs.readFileSync(path.join(DIR_FOLDER, 'manual-oracle-western-en.md'), 'utf8');

const htmlEnPart1 = parseMarkdownToHtml(mdEnPart1, { isPartOne: true, lang: 'en' });
const htmlEnPart2 = parseMarkdownToHtml(mdEnPart2, { lang: 'en' });
const htmlEnPart3 = parseMarkdownToHtml(mdEnPart3, { lang: 'en' });
const htmlEnPart4 = parseMarkdownToHtml(mdEnPart4, { lang: 'en' });
const htmlEnPart5 = parseMarkdownToHtml(mdEnPart5, { lang: 'en' });

const tocKoHtml = `
          <div class="sidebar-head">
            <span>전체 목차 색인</span>
            <span>총 26개 체계</span>
          </div>

          <div class="toc-group">
            <a href="#overview" class="toc-group-title">제1부. 기본 원리 및 공통 화면</a>
            <ul class="toc-links">
              <li><a href="#overview" class="toc-link"><span>1. 무손실 원시 데이터 설계 목적</span></a></li>
              <li><a href="#quick-start" class="toc-link"><span>2. 빠른 시작 가이드</span></a></li>
              <li><a href="#topbar" class="toc-link"><span>3. 상단 도구 모음 및 번들</span></a></li>
              <li><a href="#row-01-time" class="toc-link"><span>4. 제1행 — 시공간·진태양시·시드</span></a></li>
              <li><a href="#row-02-geo" class="toc-link"><span>5. 제2행 — 이중 지리정보 좌표</span></a></li>
              <li><a href="#row-03-prompt" class="toc-link"><span>6. 제3행 — 질문 및 분석 초점</span></a></li>
              <li><a href="#row-04-profile" class="toc-link"><span>7. 제4행 — 프로필 및 개인정보</span></a></li>
              <li><a href="#workspace-guide" class="toc-link"><span>8. 개별 화면 및 입체·도상 무대</span></a></li>
            </ul>
          </div>

          <div class="toc-group">
            <a href="#category-natal" class="toc-group-title">제2부. 출생 선천 명반 (10)</a>
            <ul class="toc-links">
              <li><a href="#saju" class="toc-link"><span>01. 사주팔자 (四柱八字)</span></a></li>
              <li><a href="#ziwei" class="toc-link"><span>02. 자미두수 (紫微斗數)</span></a></li>
              <li><a href="#qimen-natal" class="toc-link"><span>03. 기문둔갑 평생국</span></a></li>
              <li><a href="#liuren-natal" class="toc-link"><span>04. 대육임 신수 (身命局)</span></a></li>
              <li><a href="#heluo" class="toc-link"><span>05. 하락이수 (河洛理數)</span></a></li>
              <li><a href="#sukuyo" class="toc-link"><span>06. 숙요점성술 (宿曜占星術)</span></a></li>
              <li><a href="#kyusei" class="toc-link"><span>07. 구성기학 (九星氣學)</span></a></li>
              <li><a href="#west-natal" class="toc-link"><span>08. 서양 네이탈 점성술</span></a></li>
              <li><a href="#west-transit" class="toc-link"><span>09. 서양 트랜짓 점성술</span></a></li>
              <li><a href="#vedic-natal" class="toc-link"><span>10. 인도 베딕 네이탈</span></a></li>
            </ul>
          </div>

          <div class="toc-group">
            <a href="#category-horary" class="toc-group-title">제3부. 점사 시점국·복점 (5)</a>
            <ul class="toc-links">
              <li><a href="#qimen-horary" class="toc-link"><span>01. 기문둔갑 시점국</span></a></li>
              <li><a href="#liuren-horary" class="toc-link"><span>02. 대육임 점사국</span></a></li>
              <li><a href="#taiyi" class="toc-link"><span>03. 태을신수 (太乙神數)</span></a></li>
              <li><a href="#west-horary" class="toc-link"><span>04. 서양 고전 호라리</span></a></li>
              <li><a href="#vedic-prashna" class="toc-link"><span>05. 인도 베딕 프라슈나</span></a></li>
            </ul>
          </div>

          <div class="toc-group">
            <a href="#category-oracle-eastern" class="toc-group-title">제4부. 동양 역학 신탁 (3)</a>
            <ul class="toc-links">
              <li><a href="#iching" class="toc-link"><span>01. 주역 대연설시</span></a></li>
              <li><a href="#liuyao" class="toc-link"><span>02. 육효 문왕괘</span></a></li>
              <li><a href="#meihua" class="toc-link"><span>03. 매화역수</span></a></li>
            </ul>
          </div>

          <div class="toc-group">
            <a href="#category-oracle-western" class="toc-group-title">제5부. 서양 상징·카드 신탁 (8)</a>
            <ul class="toc-links">
              <li><a href="#tarot" class="toc-link"><span>01. 웨이트 타로</span></a></li>
              <li><a href="#runes" class="toc-link"><span>02. 엘더 푸타크 룬</span></a></li>
              <li><a href="#astrodice" class="toc-link"><span>03. 점성술 주사위</span></a></li>
              <li><a href="#lenormand" class="toc-link"><span>04. 프티 레노먼드</span></a></li>
              <li><a href="#geomancy" class="toc-link"><span>05. 중세 지오맨시</span></a></li>
              <li><a href="#kipper" class="toc-link"><span>06. 킵퍼 카드</span></a></li>
              <li><a href="#playing-cards" class="toc-link"><span>07. 플레잉 카드 점</span></a></li>
              <li><a href="#astragaloi" class="toc-link"><span>08. 아스트라갈로만시</span></a></li>
            </ul>
          </div>`;

const tocEnHtml = `
          <div class="sidebar-head">
            <span>MASTER INDEX</span>
            <span>26 SYSTEMS</span>
          </div>

          <div class="toc-group">
            <a href="#overview" class="toc-group-title">Part I. Core Guide &amp; Controls</a>
            <ul class="toc-links">
              <li><a href="#overview" class="toc-link"><span>1. Lossless Raw Data Purpose</span></a></li>
              <li><a href="#quick-start" class="toc-link"><span>2. Quick Start Guide</span></a></li>
              <li><a href="#topbar" class="toc-link"><span>3. Top Bar &amp; Bundle Cart</span></a></li>
              <li><a href="#row-01-time" class="toc-link"><span>4. Row 01 — Time · Solar · Seed</span></a></li>
              <li><a href="#row-02-geo" class="toc-link"><span>5. Row 02 — Dual Geography</span></a></li>
              <li><a href="#row-03-prompt" class="toc-link"><span>6. Row 03 — Inquiry &amp; Focus</span></a></li>
              <li><a href="#row-04-profile" class="toc-link"><span>7. Row 04 — Profiles &amp; Privacy</span></a></li>
              <li><a href="#workspace-guide" class="toc-link"><span>8. Workspaces &amp; 3D/2D Stages</span></a></li>
            </ul>
          </div>

          <div class="toc-group">
            <a href="#category-natal" class="toc-group-title">Part II. Natal Birth Charts (10)</a>
            <ul class="toc-links">
              <li><a href="#saju" class="toc-link"><span>01. Four Pillars (BaZi)</span></a></li>
              <li><a href="#ziwei" class="toc-link"><span>02. Zi Wei Dou Shu</span></a></li>
              <li><a href="#qimen-natal" class="toc-link"><span>03. Qi Men Natal Chart</span></a></li>
              <li><a href="#liuren-natal" class="toc-link"><span>04. Da Liu Ren Natal</span></a></li>
              <li><a href="#heluo" class="toc-link"><span>05. He Luo Li Shu</span></a></li>
              <li><a href="#sukuyo" class="toc-link"><span>06. Sukuyo 27 Mansions</span></a></li>
              <li><a href="#kyusei" class="toc-link"><span>07. Nine Star Ki</span></a></li>
              <li><a href="#west-natal" class="toc-link"><span>08. Western Natal Astrology</span></a></li>
              <li><a href="#west-transit" class="toc-link"><span>09. Western Transits</span></a></li>
              <li><a href="#vedic-natal" class="toc-link"><span>10. Vedic Jyotish Natal</span></a></li>
            </ul>
          </div>

          <div class="toc-group">
            <a href="#category-horary" class="toc-group-title">Part III. Horary &amp; Moment (5)</a>
            <ul class="toc-links">
              <li><a href="#qimen-horary" class="toc-link"><span>01. Qi Men Horary</span></a></li>
              <li><a href="#liuren-horary" class="toc-link"><span>02. Da Liu Ren Horary</span></a></li>
              <li><a href="#taiyi" class="toc-link"><span>03. Tai Yi Shen Shu</span></a></li>
              <li><a href="#west-horary" class="toc-link"><span>04. Classical Western Horary</span></a></li>
              <li><a href="#vedic-prashna" class="toc-link"><span>05. Vedic Prashna Horary</span></a></li>
            </ul>
          </div>

          <div class="toc-group">
            <a href="#category-oracle-eastern" class="toc-group-title">Part IV. Eastern Oracles (3)</a>
            <ul class="toc-links">
              <li><a href="#iching" class="toc-link"><span>01. I Ching 50-Yarrow</span></a></li>
              <li><a href="#liuyao" class="toc-link"><span>02. Liu Yao Wen Wang Gua</span></a></li>
              <li><a href="#meihua" class="toc-link"><span>03. Mei Hua Yi Shu</span></a></li>
            </ul>
          </div>

          <div class="toc-group">
            <a href="#category-oracle-western" class="toc-group-title">Part V. Western Oracles (8)</a>
            <ul class="toc-links">
              <li><a href="#tarot" class="toc-link"><span>01. Rider-Waite-Smith Tarot</span></a></li>
              <li><a href="#runes" class="toc-link"><span>02. Elder Futhark Runes</span></a></li>
              <li><a href="#astrodice" class="toc-link"><span>03. Astrological Dice</span></a></li>
              <li><a href="#lenormand" class="toc-link"><span>04. Petit Lenormand</span></a></li>
              <li><a href="#geomancy" class="toc-link"><span>05. Medieval Geomancy</span></a></li>
              <li><a href="#kipper" class="toc-link"><span>06. Bavarian Kipper Cards</span></a></li>
              <li><a href="#playing-cards" class="toc-link"><span>07. Playing Card Cartomancy</span></a></li>
              <li><a href="#astragaloi" class="toc-link"><span>08. Greek Astragalomancy</span></a></li>
            </ul>
          </div>`;

const mainKoHtml = `
          <div class="category-banner" id="category-core">
            <div class="category-banner-top">
              <span class="category-part-tag">제1부</span>
              <h2 class="category-banner-title">기본 원리 및 공통 화면 사용법</h2>
              <a href="#top" class="btn-mono btn-banner-top">↑ 맨 위로</a>
            </div>
            <p class="category-banner-desc">
              IF4EVER의 무손실 원시 데이터 설계 원칙, 시공간·진태양시·자시 구분·진성 난수 시드 설정, 그리고 프롬프트 번들 장바구니 활용법을 다룹니다.
            </p>
          </div>
          ${htmlKoPart1}
          ${htmlKoPart2}
          ${htmlKoPart3}
          ${htmlKoPart4}
          ${htmlKoPart5}`;

const mainEnHtml = `
          <div class="category-banner" id="category-core">
            <div class="category-banner-top">
              <span class="category-part-tag">Part I</span>
              <h2 class="category-banner-title">Core Principles &amp; Global Interface Guide</h2>
              <a href="#top" class="btn-mono btn-banner-top">↑ TOP</a>
            </div>
            <p class="category-banner-desc">
              Covers IF4EVER's lossless raw telemetry architecture, spatio-temporal &amp; True Solar Time calibration, Zi-hour division modes, cryptographic entropy seeds, and multi-system Bundle Cart cross-verification.
            </p>
          </div>
          ${htmlEnPart1}
          ${htmlEnPart2}
          ${htmlEnPart3}
          ${htmlEnPart4}
          ${htmlEnPart5}`;

const UI_STRINGS = {
  ko: {
    pageTitle: 'IF4EVER // 사용자 및 26대 점술 판독 매뉴얼',
    brandTitle: 'IF4EVER // 통합 매뉴얼',
    brandTitleAttr: 'IF4EVER 전체 목록으로 이동',
    brandSub: '동서양 26대 정통 역학·점성·신탁 무손실 연산 및 판독 해설서',
    navPart1: '제1부. 기본 사용법',
    navPart2: '제2부. 선천 명반 (10)',
    navPart3: '제3부. 시점 복점 (5)',
    navPart4: '제4부. 동양 신탁 (3)',
    navPart5: '제5부. 서양 신탁 (8)',
    langBtnText: '🌐 EN',
    langBtnTitle: 'Switch manual language to English (KO/EN)',
    returnAppDefault: '← 화면으로 돌아가기',
    returnAppWorkspace: '← 점술 화면으로 돌아가기',
    heroEyebrow: 'IF4EVER 통합 문서 // 사용 안내 및 26대 점술 판독 해설',
    heroTitle: 'IF4EVER 사용자 및 26대 점술 판독 매뉴얼',
    heroDescHtml:
      '동서양 26개 정통 명리·점성·삼식(三式)·주역·카드점·고대 신탁 체계를 기기 내부에서 무손실 원시 데이터로 정밀 연산하고, 입체 물리 연출과 도상 다이어그램으로 구현하는 통합 해설서입니다. 각 점술 화면에서 <strong>[📖 매뉴얼 보기]</strong> 버튼을 누르면 해당 점술의 해설 위치로 즉시 이동합니다.',
    quick1: '⚡ 빠른 시작',
    quick2: '☀️ 진태양시·자시 기준',
    quick3: '🎲 진성 난수 시드',
    quick4: '🗂️ 다중 번들 교차검증',
    searchPlaceholder: '점술명·핵심어 검색 (예: 사주, 공망, 레노먼드)...',
    searchAria: '매뉴얼 항목 검색',
    footerLeftHtml:
      '<strong>모든 천문·역학·신탁 연산 및 프로필 기록은 외부 서버 전송 없이 기기 내부에서만 처리됩니다.</strong><small> · 지명 및 시간대 기초 자료 출처: GeoNames (CC-BY 4.0)</small>',
    footerRight: 'IF4EVER // 26대 정통 점술 통합 매뉴얼',
  },
  en: {
    pageTitle: 'IF4EVER // User Guide & 26 Divination Systems Manual',
    brandTitle: 'IF4EVER // MANUAL',
    brandTitleAttr: 'Return to IF4EVER Directory',
    brandSub: 'Lossless Computation & Reading Handbook for 26 Classical Eastern & Western Traditions',
    navPart1: 'Part I. Core Guide',
    navPart2: 'Part II. Natal (10)',
    navPart3: 'Part III. Horary (5)',
    navPart4: 'Part IV. Eastern Oracles (3)',
    navPart5: 'Part V. Western Oracles (8)',
    langBtnText: '🌐 KO',
    langBtnTitle: '매뉴얼 언어를 한국어로 전환 (KO/EN)',
    returnAppDefault: '← Back to Directory',
    returnAppWorkspace: '← Return to Workspace',
    heroEyebrow: 'IF4EVER ARCHIVE DOCUMENTATION // USER GUIDE & 26 DIVINATION CANONS',
    heroTitle: 'IF4EVER User & 26 Divination Systems Reading Manual',
    heroDescHtml:
      'A unified handbook for computing lossless raw telemetry and reading 26 classical Eastern and Western astrological, Three-Style, I Ching, cartomantic, and ancient lot-casting traditions 100% locally on your device. Clicking <strong>[📖 Manual]</strong> inside any workspace jumps directly to that tradition&#39;s section.',
    quick1: '⚡ Quick Start',
    quick2: '☀️ True Solar & Zi-Hour',
    quick3: '🎲 Entropy Seed',
    quick4: '🗂️ Multi-Bundle Cross-Check',
    searchPlaceholder: 'Filter systems or keywords (e.g. BaZi, Horary, Lenormand, Void)...',
    searchAria: 'Filter manual sections',
    footerLeftHtml:
      '<strong>All astronomical, metaphysical, and oracle calculations run 100% locally on your device with zero external transmission.</strong><small> · Geographic &amp; timezone reference data: GeoNames (CC-BY 4.0)</small>',
    footerRight: 'IF4EVER // 26 Classical Divination Systems Manual',
  },
};

const fullHtml = `<!DOCTYPE html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>IF4EVER // 사용자 및 26대 점술 판독 매뉴얼</title>
    <meta
      name="description"
      content="IF4EVER bilingual (KO/EN) user guide and lossless reading manual for 26 classical Eastern and Western divination, astrology, and oracle systems."
    />
    <meta name="theme-color" content="#F7F7F5" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <script>
      if (location.hostname === 'if4ever.ywsz.work' || location.hostname === 'www.if4ever.ywsz.work' || location.hostname === 'www.if4ever.work') {
        location.replace('https://if4ever.work' + location.pathname + location.search + location.hash);
      }
    </script>
    <link rel="canonical" href="https://if4ever.work/manual" />
    <style>
      :root {
        --bg: #f7f7f5;
        --surface: #ffffff;
        --surface-subtle: #f0f0ec;
        --text: #141414;
        --muted: #6e6e6a;
        --border: #d8d8d5;
        --accent: #141414;
        --highlight-bg: #fffbe6;
        --highlight-border: #141414;
      }

      *,
      *::before,
      *::after {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
        border-radius: 0 !important;
        box-shadow: none !important;
      }

      html {
        scroll-behavior: smooth;
        scroll-padding-top: 64px;
        background-color: var(--bg);
        color: var(--text);
        font-family:
          'Pretendard Variable',
          Pretendard,
          -apple-system,
          BlinkMacSystemFont,
          system-ui,
          sans-serif;
        font-size: 14px;
        line-height: 1.65;
        -webkit-font-smoothing: antialiased;
      }

      body {
        min-height: 100vh;
        background-color: var(--bg);
        color: var(--text);
      }

      a {
        color: inherit;
        text-decoration: none;
      }

      /* ==========================================================================
         Sticky Brutalist Topbar
         ========================================================================== */
      .manual-topbar {
        position: sticky;
        top: 0;
        z-index: 100;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px 16px;
        padding: 10px 18px;
        background-color: var(--surface);
        border-bottom: 1px solid var(--border);
        flex-wrap: wrap;
      }

      .topbar-brand-group {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }

      .brand-title {
        font-family: 'JetBrains Mono', 'Pretendard Variable', monospace;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: var(--text);
      }

      .brand-divider {
        color: var(--border);
        font-family: 'JetBrains Mono', monospace;
      }

      .brand-sub {
        font-family: 'JetBrains Mono', 'Pretendard Variable', monospace;
        font-size: 11.5px;
        color: var(--muted);
      }

      .topbar-nav-group {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }

      .btn-mono {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 5px 10px;
        min-height: 28px;
        border: 1px solid var(--border);
        background-color: var(--surface);
        color: var(--text);
        font-family: 'JetBrains Mono', 'Pretendard Variable', monospace;
        font-size: 11.5px;
        font-weight: 500;
        line-height: 1.2;
        cursor: pointer;
        white-space: nowrap;
        transition:
          background-color 80ms linear,
          color 80ms linear,
          border-color 80ms linear;
      }

      .btn-mono:hover {
        background-color: var(--surface-subtle);
        border-color: var(--text);
      }

      .btn-solid {
        background-color: var(--text);
        color: var(--surface);
        border-color: var(--text);
      }

      .btn-solid:hover {
        background-color: #333333;
        color: var(--surface);
      }

      .badge-mono {
        display: inline-flex;
        align-items: center;
        font-family: 'JetBrains Mono', 'Pretendard Variable', monospace;
        font-size: 11px;
        padding: 3px 8px;
        border: 1px solid var(--border);
        background-color: var(--bg);
        color: var(--muted);
      }

      /* ==========================================================================
         Page Shell & 2-Column Archive Layout
         ========================================================================== */
      .manual-shell {
        max-width: 1440px;
        margin: 0 auto;
        padding: 18px;
      }

      .manual-hero {
        border: 1px solid var(--border);\n        background-color: var(--surface);
        padding: 20px 22px;
        margin-bottom: 16px;
      }

      .hero-eyebrow {
        font-family: 'JetBrains Mono', 'Pretendard Variable', monospace;
        font-size: 11px;
        font-weight: 600;
        color: var(--muted);
        letter-spacing: 0.03em;
        margin-bottom: 6px;
      }

      .hero-title {
        font-size: 22px;
        font-weight: 700;
        letter-spacing: -0.02em;
        line-height: 1.3;
        margin-bottom: 8px;
      }

      .hero-desc {
        font-size: 13.5px;
        color: var(--muted);
        max-width: 980px;
      }

      .hero-quick-bar {
        margin-top: 14px;
        padding-top: 12px;
        border-top: 1px solid var(--border);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }

      .hero-filter-cluster {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }

      .hero-search-wrap {
        display: flex;
        align-items: center;
        gap: 6px;
        flex: 1 1 260px;
        max-width: 380px;
      }

      .input-mono {
        width: 100%;
        height: 30px;
        padding: 4px 10px;
        border: 1px solid var(--border);
        background-color: var(--bg);
        color: var(--text);
        font-family: 'JetBrains Mono', 'Pretendard Variable', monospace;
        font-size: 12px;
        outline: none;
      }

      .input-mono:focus {
        border-color: var(--text);
        background-color: var(--surface);
      }

      .manual-layout {
        display: grid;
        grid-template-columns: 280px minmax(0, 1fr);
        gap: 16px;
        align-items: start;
      }

      /* ==========================================================================
         Left Sticky Sidebar Index (#toc)
         ========================================================================== */
      .manual-sidebar {
        position: sticky;
        top: 60px;
        max-height: calc(100vh - 76px);
        overflow-y: auto;
        border: 1px solid var(--border);
        background-color: var(--surface);
      }

      .sidebar-head {
        padding: 10px 12px;
        border-bottom: 1px solid var(--border);
        background-color: var(--surface-subtle);
        font-family: 'JetBrains Mono', 'Pretendard Variable', monospace;
        font-size: 11px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .toc-group {
        border-bottom: 1px solid var(--border);
      }

      .toc-group:last-child {
        border-bottom: none;
      }

      .toc-group-title {
        display: block;
        padding: 8px 12px;
        background-color: var(--bg);
        border-bottom: 1px solid var(--border);
        font-family: 'JetBrains Mono', 'Pretendard Variable', monospace;
        font-size: 11px;
        font-weight: 700;
        color: var(--text);
      }

      .toc-group-title:hover {
        background-color: var(--surface-subtle);
      }

      .toc-links {
        list-style: none;
        display: flex;
        flex-direction: column;
      }

      .toc-links li {
        border-bottom: 1px solid #ecece8;
      }

      .toc-links li:last-child {
        border-bottom: none;
      }

      .toc-link {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 12px;
        font-size: 12.2px;
        color: var(--text);
        transition: background-color 60ms linear;
      }

      .toc-link:hover {
        background-color: var(--surface-subtle);
      }

      .toc-link.is-active {
        background-color: var(--text);
        color: var(--surface);
      }

      /* ==========================================================================
         Right Content Column — Sections & Typography
         ========================================================================== */
      .manual-main {
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-width: 0;
      }

      .category-banner {
        border: 1px solid var(--text);
        background-color: var(--surface);
        padding: 16px 20px;
        margin-top: 10px;
      }

      .category-banner-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }

      .category-part-tag {
        font-family: 'JetBrains Mono', 'Pretendard Variable', monospace;
        font-size: 11px;
        font-weight: 700;
        padding: 3px 8px;
        background-color: var(--text);
        color: var(--surface);
      }

      .category-banner-title {
        font-size: 17px;
        font-weight: 700;
        flex: 1 1 auto;
      }

      .category-banner-desc {
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid var(--border);
        font-size: 13px;
        color: var(--muted);
      }

      .manual-section {
        border: 1px solid var(--border);
        background-color: var(--surface);
        transition: border-color 120ms linear;
      }

      .manual-section:target {
        border: 2px solid var(--highlight-border);
        background-color: var(--surface);
      }

      .manual-section:target > .section-header {
        background-color: var(--highlight-bg);
      }

      .section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px 14px;
        padding: 12px 18px;
        border-bottom: 1px solid var(--border);
        background-color: var(--surface-subtle);
        flex-wrap: wrap;
      }

      .section-title-group {
        display: flex;
        align-items: baseline;
        gap: 8px 10px;
        flex-wrap: wrap;
        min-width: 0;
      }

      .section-serial {
        font-family: 'JetBrains Mono', monospace;
        font-size: 12px;
        font-weight: 700;
        padding: 2px 6px;
        border: 1px solid var(--text);
        background-color: var(--surface);
        color: var(--text);
      }

      .section-title {
        font-size: 16px;
        font-weight: 700;
        line-height: 1.35;
      }

      .section-header-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }

      .anchor-pill:hover {
        border-color: var(--text);
        color: var(--text);
      }

      .section-body {
        padding: 16px 20px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .engine-meta-grid {
        display: grid;
        grid-template-columns: minmax(140px, 180px) minmax(0, 1fr);
        gap: 1px;
        background-color: var(--border);
        border: 1px solid var(--border);
        margin-bottom: 4px;
      }

      .engine-meta-cell {
        background-color: var(--bg);
        padding: 8px 12px;
        display: flex;
        flex-direction: column;
        gap: 3px;
        font-size: 12.5px;
      }

      .meta-key {
        font-family: 'JetBrains Mono', 'Pretendard Variable', monospace;
        font-size: 10.5px;
        font-weight: 700;
        color: var(--muted);
      }

      .meta-val {
        color: var(--text);
        word-break: keep-all;
      }

      html[lang='en'] .meta-val,
      html[lang='en'] .manual-p,
      html[lang='en'] .manual-list > li {
        word-break: normal;
      }

      .subsection-title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 0 4px 0;
        margin-top: 4px;
        border-bottom: 1px solid var(--border);
        font-size: 14.5px;
        font-weight: 700;
        color: var(--text);
      }

      .subsection-title:target {
        background-color: var(--highlight-bg);
        padding-left: 6px;
        padding-right: 6px;
      }

      .sub-anchor-pill {
        font-family: 'JetBrains Mono', monospace;
        font-size: 11px;
        font-weight: 500;
        color: var(--muted);
        padding: 1px 6px;
        border: 1px solid var(--border);
        background-color: var(--bg);
      }

      .manual-p {
        font-size: 13.8px;
        line-height: 1.72;
        color: var(--text);
        word-break: keep-all;
      }

      .manual-blockquote {
        padding: 10px 14px;
        border: 1px solid var(--border);
        border-left: 3px solid var(--text);
        background-color: var(--bg);
        font-size: 13px;
        color: var(--muted);
      }

      .manual-list {
        padding-left: 20px;
        display: flex;
        flex-direction: column;
        gap: 7px;
        font-size: 13.5px;
        line-height: 1.68;
      }

      .manual-list > li {
        word-break: keep-all;
      }

      .manual-sublist {
        margin-top: 5px;
        padding-left: 18px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 13px;
        color: #2a2a28;
      }

      .list-continuation {
        margin-top: 4px;
      }

      .inline-code {
        font-family: 'JetBrains Mono', 'Pretendard Variable', monospace;
        font-size: 12px;
        padding: 1px 5px;
        border: 1px solid var(--border);
        background-color: var(--bg);
        color: var(--text);
      }

      .manual-inline-link {
        text-decoration: underline;
        text-underline-offset: 3px;
        font-weight: 600;
      }

      .manual-footer {
        margin-top: 24px;
        padding: 14px 18px;
        border: 1px solid var(--border);
        background-color: var(--surface);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        font-family: 'JetBrains Mono', 'Pretendard Variable', monospace;
        font-size: 11.5px;
        color: var(--muted);
      }

      @media (max-width: 1024px) {
        .manual-layout {
          grid-template-columns: 1fr;
        }

        .manual-sidebar {
          position: static;
          max-height: none;
        }

        .engine-meta-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 640px) {
        .manual-shell {
          padding: 10px;
        }

        .section-header {
          padding: 10px 12px;
        }

        .section-body {
          padding: 12px 14px;
        }
      }
    </style>
  </head>
  <body id="top">
    <!-- 최상단 고정 탑바 / Sticky Brutalist Topbar -->
    <header class="manual-topbar">
      <div class="topbar-brand-group">
        <a href="/" id="manual-brand-title" class="brand-title" title="IF4EVER 전체 목록으로 이동">IF4EVER // 통합 매뉴얼</a>
        <span class="brand-divider">/</span>
        <span id="manual-brand-sub" class="brand-sub">동서양 26대 정통 역학·점성·신탁 무손실 연산 및 판독 해설서</span>
      </div>
      <nav class="topbar-nav-group" aria-label="Manual Quick Navigation">
        <a href="#overview" id="nav-part-1" class="btn-mono">제1부. 기본 사용법</a>
        <a href="#category-natal" id="nav-part-2" class="btn-mono">제2부. 선천 명반 (10)</a>
        <a href="#category-horary" id="nav-part-3" class="btn-mono">제3부. 시점 복점 (5)</a>
        <a href="#category-oracle-eastern" id="nav-part-4" class="btn-mono">제4부. 동양 신탁 (3)</a>
        <a href="#category-oracle-western" id="nav-part-5" class="btn-mono">제5부. 서양 신탁 (8)</a>
        <button type="button" id="btn-manual-lang-toggle" class="btn-mono" title="Switch manual language (KO/EN)">🌐 EN</button>
        <a href="/" id="btn-return-app" class="btn-mono btn-solid">← 화면으로 돌아가기</a>
      </nav>
    </header>

    <div class="manual-shell">
      <!-- 상단 제목 & 검색 막대 / Hero & Search Bar -->
      <section class="manual-hero">
        <div id="hero-eyebrow" class="hero-eyebrow">IF4EVER 통합 문서 // 사용 안내 및 26대 점술 판독 해설</div>
        <h1 id="hero-title" class="hero-title">IF4EVER 사용자 및 26대 점술 판독 매뉴얼</h1>
        <p id="hero-desc" class="hero-desc">
          동서양 26개 정통 명리·점성·삼식(三式)·주역·카드점·고대 신탁 체계를 기기 내부에서 무손실 원시 데이터로 정밀 연산하고,
          입체 물리 연출과 도상 다이어그램으로 구현하는 통합 해설서입니다.
          각 점술 화면에서 <strong>[📖 매뉴얼 보기]</strong> 버튼을 누르면 해당 점술의 해설 위치로 즉시 이동합니다.
        </p>
        <div class="hero-quick-bar">
          <div class="hero-filter-cluster">
            <a href="#quick-start" id="hero-quick-1" class="btn-mono">⚡ 빠른 시작</a>
            <a href="#true-solar-time" id="hero-quick-2" class="btn-mono">☀️ 진태양시·자시 기준</a>
            <a href="#csprng-seed" id="hero-quick-3" class="btn-mono">🎲 진성 난수 시드</a>
            <a href="#bundle-cart" id="hero-quick-4" class="btn-mono">🗂️ 다중 번들 교차검증</a>
          </div>
          <div class="hero-search-wrap">
            <input
              type="search"
              id="manual-filter-input"
              class="input-mono"
              placeholder="점술명·핵심어 검색 (예: 사주, 공망, 레노먼드)..."
              aria-label="매뉴얼 항목 검색"
            />
          </div>
        </div>
      </section>

      <div class="manual-layout">
        <!-- 좌측 고정 색인 사이드바 (#toc) -->
        <aside class="manual-sidebar" id="toc" aria-label="Manual Index">${tocKoHtml}
        </aside>

        <!-- 우측 본문 영역 -->
        <main class="manual-main" id="manual-content">${mainKoHtml}
        </main>
      </div>

      <footer class="manual-footer">
        <span id="manual-footer-left">
          <strong>모든 천문·역학·신탁 연산 및 프로필 기록은 외부 서버 전송 없이 기기 내부에서만 처리됩니다.</strong>
          <small> · 지명 및 시간대 기초 자료 출처: GeoNames (CC-BY 4.0)</small>
        </span>
        <span id="manual-footer-right">IF4EVER // 26대 정통 점술 통합 매뉴얼</span>
      </footer>
    </div>

    <!-- Inert English templates so there are never duplicate section IDs in live DOM -->
    <template id="tpl-toc-en">${tocEnHtml}
    </template>
    <template id="tpl-main-en">${mainEnHtml}
    </template>

    <script>
      (function () {
        const LANG_STORAGE_KEY = 'if4ever.lang';
        const UI = ${JSON.stringify(UI_STRINGS)};
        const engineSlugs = new Set(${JSON.stringify([...ENGINE_SLUGS])});

        const sidebarEl = document.getElementById('toc');
        const mainEl = document.getElementById('manual-content');
        const tplTocEn = document.getElementById('tpl-toc-en');
        const tplMainEn = document.getElementById('tpl-main-en');

        const koTocHtml = sidebarEl ? sidebarEl.innerHTML : '';
        const koMainHtml = mainEl ? mainEl.innerHTML : '';
        const enTocHtml = tplTocEn ? tplTocEn.innerHTML : '';
        const enMainHtml = tplMainEn ? tplMainEn.innerHTML : '';

        const returnBtn = document.getElementById('btn-return-app');
        const langToggleBtn = document.getElementById('btn-manual-lang-toggle');
        const filterInput = document.getElementById('manual-filter-input');

        let currentLang = 'ko';
        let sections = [];

        function detectBrowserDefaultLang() {
          try {
            const candidates =
              Array.isArray(navigator.languages) && navigator.languages.length > 0
                ? navigator.languages
                : [navigator.language || navigator.userLanguage || ''];
            const primary = String(candidates[0] || '').trim().toLowerCase();
            if (primary === 'ko' || primary.startsWith('ko-') || primary.startsWith('ko_')) {
              return 'ko';
            }
          } catch (_) {
            // Ignore environment access issues
          }
          return 'en';
        }

        function resolveInitialLang() {
          try {
            const params = new URLSearchParams(window.location.search || '');
            const urlLang = (params.get('lang') || '').trim().toLowerCase();
            if (urlLang === 'ko' || urlLang === 'en') {
              try {
                localStorage.setItem(LANG_STORAGE_KEY, urlLang);
              } catch (_) {}
              return urlLang;
            }
          } catch (_) {}

          try {
            const saved = localStorage.getItem(LANG_STORAGE_KEY);
            if (saved === 'ko' || saved === 'en') {
              return saved;
            }
          } catch (_) {}

          return detectBrowserDefaultLang();
        }

        function applyFilterQuery() {
          if (!filterInput) return;
          const q = filterInput.value.trim().toLowerCase();
          sections.forEach((sec) => {
            if (!q) {
              sec.hidden = false;
              return;
            }
            const id = (sec.id || '').toLowerCase();
            const text = (sec.textContent || '').toLowerCase();
            sec.hidden = !(id.includes(q.replace(/^#/, '')) || text.includes(q));
          });
        }

        function syncActiveHashState() {
          const rawHash = (window.location.hash || '').replace(/^#/, '').trim();
          const copy = UI[currentLang] || UI.ko;
          document.querySelectorAll('.toc-link').forEach((link) => {
            const href = (link.getAttribute('href') || '').replace(/^#/, '');
            link.classList.toggle('is-active', Boolean(rawHash && href === rawHash));
          });

          if (returnBtn) {
            if (engineSlugs.has(rawHash)) {
              returnBtn.setAttribute('href', '/' + rawHash);
              returnBtn.textContent = copy.returnAppWorkspace;
            } else {
              returnBtn.setAttribute('href', '/');
              returnBtn.textContent = copy.returnAppDefault;
            }
          }
        }

        function setText(id, text) {
          const el = document.getElementById(id);
          if (el) el.textContent = text;
        }

        function applyManualLang(nextLang, options) {
          const opts = options || {};
          const lang = nextLang === 'en' ? 'en' : 'ko';
          const copy = UI[lang];

          const langChanged = currentLang !== lang || opts.forceSwap;
          currentLang = lang;

          document.documentElement.lang = lang;
          document.title = copy.pageTitle;

          const brandEl = document.getElementById('manual-brand-title');
          if (brandEl) {
            brandEl.textContent = copy.brandTitle;
            brandEl.setAttribute('title', copy.brandTitleAttr);
          }
          setText('manual-brand-sub', copy.brandSub);
          setText('nav-part-1', copy.navPart1);
          setText('nav-part-2', copy.navPart2);
          setText('nav-part-3', copy.navPart3);
          setText('nav-part-4', copy.navPart4);
          setText('nav-part-5', copy.navPart5);

          if (langToggleBtn) {
            langToggleBtn.textContent = copy.langBtnText;
            langToggleBtn.setAttribute('title', copy.langBtnTitle);
          }

          setText('hero-eyebrow', copy.heroEyebrow);
          setText('hero-title', copy.heroTitle);
          const heroDescEl = document.getElementById('hero-desc');
          if (heroDescEl) heroDescEl.innerHTML = copy.heroDescHtml;

          setText('hero-quick-1', copy.quick1);
          setText('hero-quick-2', copy.quick2);
          setText('hero-quick-3', copy.quick3);
          setText('hero-quick-4', copy.quick4);

          if (filterInput) {
            filterInput.setAttribute('placeholder', copy.searchPlaceholder);
            filterInput.setAttribute('aria-label', copy.searchAria);
          }

          const footerLeft = document.getElementById('manual-footer-left');
          if (footerLeft) footerLeft.innerHTML = copy.footerLeftHtml;
          setText('manual-footer-right', copy.footerRight);

          if (langChanged && sidebarEl && mainEl) {
            sidebarEl.innerHTML = lang === 'en' ? enTocHtml : koTocHtml;
            mainEl.innerHTML = lang === 'en' ? enMainHtml : koMainHtml;
          }

          sections = Array.from(document.querySelectorAll('.manual-section'));
          applyFilterQuery();
          syncActiveHashState();

          if (opts.scrollToHash) {
            const rawHash = (window.location.hash || '').replace(/^#/, '').trim();
            if (rawHash) {
              const targetEl = document.getElementById(rawHash);
              if (targetEl) {
                targetEl.scrollIntoView({ block: 'start' });
              }
            }
          }
        }

        const initialLang = resolveInitialLang();
        applyManualLang(initialLang, {
          forceSwap: initialLang === 'en',
          scrollToHash: Boolean(window.location.hash),
        });

        if (langToggleBtn) {
          langToggleBtn.addEventListener('click', () => {
            const nextLang = currentLang === 'ko' ? 'en' : 'ko';
            try {
              localStorage.setItem(LANG_STORAGE_KEY, nextLang);
            } catch (_) {}

            try {
              const url = new URL(window.location.href);
              url.searchParams.set('lang', nextLang);
              window.history.replaceState(null, '', url.pathname + url.search + url.hash);
            } catch (_) {}

            applyManualLang(nextLang, {
              forceSwap: true,
              scrollToHash: Boolean(window.location.hash),
            });
          });
        }

        window.addEventListener('storage', (e) => {
          if (e.key === LANG_STORAGE_KEY && (e.newValue === 'ko' || e.newValue === 'en')) {
            if (e.newValue !== currentLang) {
              applyManualLang(e.newValue, {
                forceSwap: true,
                scrollToHash: Boolean(window.location.hash),
              });
            }
          }
        });

        window.addEventListener('hashchange', syncActiveHashState);

        if (filterInput) {
          filterInput.addEventListener('input', applyFilterQuery);
        }

        if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && window.location.protocol === 'https:') {
          navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((reg) => reg.update()).catch(() => {});
        }
      })();
    </script>
  </body>
</html>
`;

fs.mkdirSync(path.join(ROOT, 'public'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'public', 'manual.html'), fullHtml, 'utf8');
fs.writeFileSync(path.join(DIR_FOLDER, 'manual.html'), fullHtml, 'utf8');

console.log(
  'Generated bilingual public/manual.html and direction/manual.html successfully. Bytes:',
  Buffer.byteLength(fullHtml)
);

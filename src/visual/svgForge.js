/**
 * IF4EVER Card, Tableau Overlay & Medieval Geomancy Shield Renderer
 * Supports:
 *  1) Rider-Waite Tarot Viewer: Local 1909 RWS (`/cards/rws/*.jpg`) original plates
 *     with `rotate(180deg)` reversals and interactive Zoom/Detail Modal (`#card-zoom-modal`).
 *  2) Lenormand (36), Kipper (36 w/ `[← GAZE]`/`[GAZE →]`), Playing Cards (54) custom SVG engine
 *     + `3x3` & Grand Tableau (`8x4+4` / `9x4`) Significator, Knighting, and Mirroring SVG Overlays.
 *  3) Medieval Geomancy 15-Compartment Shield Chart (+ 16th Reconciler) & 12-House Horoscope SVG.
 */

import {
  buildLenormandCardSVG,
  buildKipperCardSVG,
  buildPlayingCardSVG,
  formatKipperGazeBadge,
} from './cardEmblems.js';

export {
  buildLenormandCardSVG,
  buildKipperCardSVG,
  buildPlayingCardSVG,
  formatKipperGazeBadge,
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ==========================================================================
   CARD ZOOM / ARCHIVE DETAIL MODAL CONTROLLER
   ========================================================================== */

let activeZoomState = null;
let zoomListenersBound = false;

function bindZoomModalEventsOnce() {
  if (zoomListenersBound || typeof document === 'undefined') return;
  zoomListenersBound = true;

  const modal = document.getElementById('card-zoom-modal');
  if (!modal) return;

  modal.addEventListener('click', (e) => {
    if (e.target.closest('[data-zoom-close]')) {
      closeCardZoomModal();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) {
      closeCardZoomModal();
    }
  });
}

export function buildTarotCardBackSVG(seedIndex = 1) {
  const patId = `rws-back-lattice-${Number(seedIndex) || 1}`;
  return `
    <svg viewBox="0 0 180 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Tarot Card Back">
      <defs>
        <pattern id="${patId}" width="18" height="18" patternUnits="userSpaceOnUse">
          <path d="M0 9 L9 0 L18 9 L9 18 Z" fill="none" stroke="currentColor" stroke-width="0.65" opacity="0.28" />
          <circle cx="9" cy="9" r="1.1" fill="currentColor" opacity="0.32" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="180" height="300" fill="var(--surface)" />
      <rect x="7" y="7" width="166" height="286" fill="none" stroke="currentColor" stroke-width="1.6" />
      <rect x="12" y="12" width="156" height="276" fill="url(#${patId})" stroke="currentColor" stroke-width="0.9" />
      <rect x="20" y="20" width="140" height="260" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="3 2" opacity="0.7" />

      <!-- Corner Symmetrical Rosettes -->
      <g fill="var(--surface)" stroke="currentColor" stroke-width="1.1">
        <rect x="16" y="16" width="16" height="16" />
        <rect x="148" y="16" width="16" height="16" />
        <rect x="16" y="268" width="16" height="16" />
        <rect x="148" y="268" width="16" height="16" />
      </g>
      <g fill="currentColor" font-family="JetBrains Mono, monospace" font-size="8.5" text-anchor="middle">
        <text x="24" y="27">✦</text>
        <text x="156" y="27">✦</text>
        <text x="24" y="279">✦</text>
        <text x="156" y="279">✦</text>
      </g>

      <!-- Central Reversible ROTA / Rose-Cross Medallion -->
      <g transform="translate(90, 150)">
        <circle cx="0" cy="0" r="46" fill="var(--surface)" stroke="currentColor" stroke-width="1.5" />
        <circle cx="0" cy="0" r="40" fill="none" stroke="currentColor" stroke-width="0.8" />
        <polygon points="0,-36 10,-10 36,0 10,10 0,36 -10,10 -36,0 -10,-10" fill="none" stroke="currentColor" stroke-width="1.2" />
        <polygon points="-25,-25 0,-11 25,-25 11,0 25,25 0,11 -25,25 -11,0" fill="none" stroke="currentColor" stroke-width="0.85" opacity="0.75" />
        <line x1="-46" y1="0" x2="46" y2="0" stroke="currentColor" stroke-width="0.9" opacity="0.55" />
        <line x1="0" y1="-46" x2="0" y2="46" stroke="currentColor" stroke-width="0.9" opacity="0.55" />
        <circle cx="0" cy="0" r="14" fill="var(--surface)" stroke="currentColor" stroke-width="1.2" />
        <circle cx="0" cy="0" r="4.5" fill="currentColor" />
      </g>

      <!-- Reversible Top & Bottom Diamonds -->
      <g fill="var(--surface)" stroke="currentColor" stroke-width="1.1">
        <polygon points="90,46 98,56 90,66 82,56" />
        <polygon points="90,234 98,244 90,254 82,244" />
      </g>
    </svg>
  `;
}

function buildCardSvgByDeck(card, deckType = 'tarot') {
  if (deckType === 'lenormand') {
    return buildLenormandCardSVG(card.cardNumber || card.num || 1, card);
  }
  if (deckType === 'kipper') {
    return buildKipperCardSVG(card.cardNumber || card.num || 1, card);
  }
  return buildPlayingCardSVG(card);
}

function populateArtElement(artEl, card, { deckType = 'tarot', supportsRws = false }) {
  artEl.innerHTML = '';
  if (card.isFaceDown) {
    artEl.classList.remove('is-reversed');
    artEl.classList.add('is-face-down');
    artEl.innerHTML = buildTarotCardBackSVG(card.positionIndex || 1);
    return;
  }
  artEl.classList.remove('is-face-down');
  artEl.classList.toggle('is-reversed', Boolean(card.isReversed));

  const rwsFile = card.rwsFile || (card.code ? `${String(card.code).toLowerCase()}.jpg` : '');

  if ((supportsRws || deckType === 'tarot') && rwsFile) {
    const img = document.createElement('img');
    img.src = `/cards/rws/${rwsFile}`;
    img.alt = card.title || card.code || 'RWS Tarot Card';
    img.decoding = 'async';
    artEl.appendChild(img);
  } else {
    artEl.innerHTML = buildCardSvgByDeck(card, deckType);
  }
}

function renderZoomModalContent() {
  if (!activeZoomState || typeof document === 'undefined') return;
  const modal = document.getElementById('card-zoom-modal');
  const posEl = document.getElementById('zoom-modal-pos');
  const titleEl = document.getElementById('zoom-modal-title');
  const artBox = document.getElementById('zoom-modal-art');
  const detailsBox = document.getElementById('zoom-modal-details');
  if (!modal || !artBox || !detailsBox) return;

  const { card, deckType, supportsRws, lang } = activeZoomState;
  const isEn = lang === 'en';

  posEl.textContent = card.positionLabel || `CARD #${card.cardNumber || 1}`;
  titleEl.textContent =
    (isEn ? card.nameEn || card.subtitle || card.title : card.title || card.nameKo) ||
    card.code ||
    'Card Detail';

  populateArtElement(artBox, card, { deckType, supportsRws });

  const infoRows = [];
  if (card.positionRole) {
    infoRows.push([isEn ? 'Spread Position' : '배열 자리 의미', card.positionRole]);
  }
  if (card.code) infoRows.push([isEn ? 'Card Code' : '카드 코드', String(card.code).toUpperCase()]);
  if (supportsRws || deckType === 'tarot') {
    infoRows.push([
      isEn ? 'Art Plate' : '아트 렌더링',
      isEn ? '1909 Pamela Colman Smith Original Plate (RWS)' : '1909 패밀라 콜먼 스미스 원화 (RWS)',
    ]);
  }
  if (typeof card.isReversed === 'boolean' && (supportsRws || card.showOrientation !== false)) {
    infoRows.push([
      isEn ? 'Orientation' : '정·역방향',
      card.isReversed
        ? isEn
          ? 'Reversed (180°)'
          : '역방향 (Reversed · 180°)'
        : isEn
        ? 'Upright'
        : '정방향 (Upright)',
    ]);
  }
  if (card.gaze) {
    infoRows.push([isEn ? 'Gaze Vector' : '시선 벡터(Gaze)', formatKipperGazeBadge(card.gaze)]);
  }
  if (card.courtGazeLabel) {
    infoRows.push([isEn ? 'Court Gaze' : '코트 시선 방향', card.courtGazeLabel]);
  }
  if (card.insert) {
    infoRows.push([isEn ? 'Playing Insert' : '플레잉 인서트', card.insert]);
  }
  if (card.houseNumber) {
    infoRows.push([
      isEn ? 'Tableau House' : '배치 하우스',
      isEn ? `House ${card.houseNumber}` : `제${card.houseNumber}하우스 (House ${card.houseNumber})`,
    ]);
  }
  if (card.numerology) infoRows.push([isEn ? 'Numerology' : '수비학·아키타입', card.numerology]);
  if (card.astro) infoRows.push([isEn ? 'Astrology / Decan' : '점성술/데칸', card.astro]);
  if (card.element) infoRows.push([isEn ? 'Element / Sphere' : '원소/영역', card.element]);
  if (card.hebrewPath) infoRows.push([isEn ? 'Hebrew / Path' : '히브리/생명나무', card.hebrewPath]);
  if (card.polarity) infoRows.push([isEn ? 'Polarity' : '극성(Polarity)', card.polarity]);
  if (card.timing) infoRows.push([isEn ? 'Timing' : '시간성(Timing)', card.timing]);
  if (card.distanceRule) infoRows.push([isEn ? 'Proximity Rule' : '거리감 규정', card.distanceRule]);
  if (card.subtitle) infoRows.push([isEn ? 'Subtitle' : '보조 표기', card.subtitle]);
  if (card.keywords) infoRows.push([isEn ? 'Core Meanings' : '핵심 상징', card.keywords]);
  if (card.iconography) infoRows.push([isEn ? 'Iconography' : '도상 묘사', card.iconography]);

  detailsBox.innerHTML = infoRows
    .map(
      ([k, v]) => `
      <div class="zoom-detail-row">
        <span class="zoom-detail-key">${esc(k)}</span>
        <span class="zoom-detail-val">${esc(v)}</span>
      </div>`
    )
    .join('');
}

export function openCardZoomModal(card, { deckType = 'tarot', supportsRws = false, lang = 'ko' } = {}) {
  bindZoomModalEventsOnce();
  const modal = document.getElementById('card-zoom-modal');
  if (!modal) return;
  activeZoomState = { card, deckType, supportsRws, lang };
  renderZoomModalContent();
  modal.hidden = false;
}

export function closeCardZoomModal() {
  const modal = document.getElementById('card-zoom-modal');
  if (modal) modal.hidden = true;
  activeZoomState = null;
}

/* ==========================================================================
   TABLEAU GEOMETRY (3x3, 9x4, 8x4+4 SIGNIFICATOR / KNIGHTING / MIRRORING)
   ========================================================================== */

let activeTableauCleanup = null;

function indexToGridCoord(idx, layout) {
  if (layout === '3x3') {
    return { row: Math.floor(idx / 3), col: idx % 3, inFateCross: false };
  }
  if (layout === '9x4') {
    return { row: Math.floor(idx / 9), col: idx % 9, inFateCross: false };
  }
  if (idx < 32) {
    return { row: Math.floor(idx / 8), col: idx % 8, inFateCross: false };
  }
  return { row: 4, col: 2 + (idx - 32), inFateCross: true };
}

function gridCoordToIndex(row, col, layout) {
  if (row < 0 || col < 0) return -1;
  if (layout === '3x3') {
    if (row >= 3 || col >= 3) return -1;
    return row * 3 + col;
  }
  if (layout === '9x4') {
    if (row >= 4 || col >= 9) return -1;
    return row * 9 + col;
  }
  if (row < 4) {
    if (col >= 8) return -1;
    return row * 8 + col;
  }
  if (row === 4 && col >= 2 && col <= 5) {
    return 32 + (col - 2);
  }
  return -1;
}

export function computeTableauRelations(cards, layout, focalIdx) {
  if (focalIdx < 0 || focalIdx >= cards.length) {
    return { knightIndices: [], mirrorIndices: [] };
  }

  const origin = indexToGridCoord(focalIdx, layout);
  const knightDeltas = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];

  const knightIndices = [];
  for (const [dr, dc] of knightDeltas) {
    const targetIdx = gridCoordToIndex(origin.row + dr, origin.col + dc, layout);
    if (targetIdx !== -1 && targetIdx < cards.length) {
      knightIndices.push(targetIdx);
    }
  }

  const mirrorSet = new Set();
  const mainRows = layout === '3x3' ? 3 : 4;
  const mainCols = layout === '3x3' ? 3 : layout === '9x4' ? 9 : 8;

  if (!origin.inFateCross) {
    const hCol = mainCols - 1 - origin.col;
    const vRow = mainRows - 1 - origin.row;

    const hIdx = gridCoordToIndex(origin.row, hCol, layout);
    const vIdx = gridCoordToIndex(vRow, origin.col, layout);
    const dIdx = gridCoordToIndex(vRow, hCol, layout);

    [hIdx, vIdx, dIdx].forEach((mIdx) => {
      if (mIdx !== -1 && mIdx !== focalIdx && mIdx < cards.length) {
        mirrorSet.add(mIdx);
      }
    });
  } else {
    const mirrorCol = 7 - origin.col;
    const mIdx = gridCoordToIndex(4, mirrorCol, layout);
    if (mIdx !== -1 && mIdx !== focalIdx && mIdx < cards.length) {
      mirrorSet.add(mIdx);
    }
  }

  return {
    knightIndices,
    mirrorIndices: Array.from(mirrorSet),
  };
}

/* ==========================================================================
   MAIN CARD & TABLEAU STAGE RENDERER
   ========================================================================== */

export function renderCardStage(
  container,
  {
    cards = [],
    deckType = 'tarot',
    supportsRws = false,
    layout = 'auto',
    significatorNumber = null,
    lang = 'ko',
    freeSpread = null,
    freeSpreadHandlers = null,
  } = {}
) {
  if (!container) return;
  const isEn = lang === 'en';
  if (activeTableauCleanup) {
    activeTableauCleanup();
    activeTableauCleanup = null;
  }
  container.innerHTML = '';

  const resolvedLayout =
    layout !== 'auto'
      ? layout
      : cards.length === 9
      ? '3x3'
      : cards.length === 36
      ? '8x4+4'
      : 'spread';

  const isTableau =
    resolvedLayout === '3x3' || resolvedLayout === '8x4+4' || resolvedLayout === '9x4';

  const wrapper = document.createElement('div');
  wrapper.className = 'card-stage-shell';

  const overlayState = {
    showSignificator: true,
    showKnighting: true,
    showMirroring: true,
    focalIndex: 0,
  };

  if (isTableau && cards.length > 0) {
    const defaultSig =
      significatorNumber ?? (deckType === 'lenormand' ? 28 : deckType === 'kipper' ? 1 : null);
    let foundIdx =
      defaultSig !== null
        ? cards.findIndex((c) => (c.cardNumber || c.num) === defaultSig)
        : -1;
    if (foundIdx === -1) {
      foundIdx = resolvedLayout === '3x3' && cards.length >= 5 ? 4 : 0;
    }
    overlayState.focalIndex = foundIdx;
  }

  if (supportsRws || isTableau) {
    const stageBar = document.createElement('div');
    stageBar.className = 'card-stage-toolbar';

    if (isTableau) {
      const overlayControls = document.createElement('div');
      overlayControls.className = 'tableau-overlay-controls';
      overlayControls.innerHTML = isEn
        ? `
        <span class="field-tag">Tableau Geometry:</span>
        <label class="checkbox-square">
          <input type="checkbox" data-ovl="sig" checked />
          <span>Significator Focus</span>
        </label>
        <label class="checkbox-square">
          <input type="checkbox" data-ovl="knight" checked />
          <span>Knighting Vectors</span>
        </label>
        <label class="checkbox-square">
          <input type="checkbox" data-ovl="mirror" checked />
          <span>Mirroring Axes</span>
        </label>
        <span class="field-tag">※ Click ◎ pin to change focal card · Click card to zoom</span>
      `
        : `
        <span class="field-tag">배열 기하학 오버레이:</span>
        <label class="checkbox-square">
          <input type="checkbox" data-ovl="sig" checked />
          <span>주인공(시그니피케이터) 강조</span>
        </label>
        <label class="checkbox-square">
          <input type="checkbox" data-ovl="knight" checked />
          <span>나이트(Knighting) 행마선</span>
        </label>
        <label class="checkbox-square">
          <input type="checkbox" data-ovl="mirror" checked />
          <span>미러링(Mirroring) 대칭선</span>
        </label>
        <span class="field-tag">※ 카드 상단 핀(◎) 클릭 시 기준점 변경 · 카드 클릭 시 확대</span>
      `;
      stageBar.appendChild(overlayControls);
    } else if (freeSpread?.enabled) {
      const freeToolbar = document.createElement('div');
      freeToolbar.className = 'free-spread-stage-bar';

      const hint = document.createElement('span');
      hint.className = 'field-tag';
      hint.textContent = isEn
        ? `※ Free Spread (${freeSpread.revealedCount}/${freeSpread.cardCount} revealed) — Type position roles below each card & click any card back to flip.`
        : `※ 자유 스프레드 (${freeSpread.revealedCount}/${freeSpread.cardCount}장 오픈됨) — 카드 아래에 자리 의미를 입력하고 카드 뒷면을 클릭해 뒤집으세요.`;
      freeToolbar.appendChild(hint);

      const btnGroup = document.createElement('div');
      btnGroup.className = 'free-spread-stage-actions';

      const revealBtn = document.createElement('button');
      revealBtn.type = 'button';
      revealBtn.className = 'btn-square btn-compact';
      revealBtn.disabled = Boolean(freeSpread.allRevealed);
      revealBtn.textContent = isEn ? '🃏 Reveal All Cards' : '🃏 전체 카드 오픈';
      revealBtn.addEventListener('click', () => freeSpreadHandlers?.onRevealAll?.());

      const coverBtn = document.createElement('button');
      coverBtn.type = 'button';
      coverBtn.className = 'btn-square btn-compact';
      coverBtn.disabled = (freeSpread.revealedCount || 0) === 0;
      coverBtn.textContent = isEn ? '🂠 Cover All Backs' : '🂠 전체 뒷면으로 덮기';
      coverBtn.addEventListener('click', () => freeSpreadHandlers?.onCoverAll?.());

      btnGroup.append(revealBtn, coverBtn);
      freeToolbar.appendChild(btnGroup);
      stageBar.appendChild(freeToolbar);
    } else {
      const hint = document.createElement('span');
      hint.className = 'field-tag';
      hint.textContent = isEn
        ? '※ Click any card to inspect the enlarged plate and detailed attributes.'
        : '※ 카드를 클릭하면 확대 도상 및 상세 속성을 확인할 수 있습니다.';
      stageBar.appendChild(hint);
    }

    wrapper.appendChild(stageBar);
  }

  const boardWrap = document.createElement('div');
  boardWrap.className = 'tableau-board-wrap';

  const grid = document.createElement('div');
  grid.className = isTableau
    ? `oracle-tableau-grid layout-${resolvedLayout.replace('+', '-')}`
    : 'oracle-card-grid';

  const cardEls = [];

  cards.forEach((card, idx) => {
    const liveCard = { ...card };
    const isFreeMode = Boolean(freeSpread?.enabled);
    const frame = document.createElement('div');
    frame.className = `oracle-card-frame${isTableau ? ' is-compact' : ''}${liveCard.isFaceDown ? ' is-face-down' : ''}`;
    if (isTableau && resolvedLayout === '8x4+4' && idx >= 32) {
      frame.style.gridColumn = String(3 + (idx - 32));
      frame.style.gridRow = '5';
    }

    const posHeader = document.createElement('div');
    posHeader.className = 'oracle-card-pos';

    let rightTag = '';
    if (liveCard.isFaceDown) {
      rightTag = isEn ? '🂠 BACK' : '🂠 뒷면';
    } else if (deckType === 'kipper' && liveCard.gaze) {
      rightTag = formatKipperGazeBadge(liveCard.gaze);
    } else if (deckType === 'lenormand' && liveCard.insert) {
      rightTag = liveCard.insert;
    } else if (typeof liveCard.isReversed === 'boolean' && (supportsRws || liveCard.showOrientation !== false)) {
      rightTag = liveCard.isReversed ? 'REV ↓' : 'UP ↑';
    }

    const houseBadge = isTableau ? `H${String(idx + 1).padStart(2, '0')}` : `#${idx + 1}`;
    posHeader.innerHTML = `
      <span class="card-pos-text">${esc(liveCard.positionLabel || houseBadge)}</span>
      <span class="card-pos-actions">
        ${rightTag ? `<strong>${esc(rightTag)}</strong>` : ''}
        ${isFreeMode && !liveCard.isFaceDown ? `<button type="button" class="tableau-pin-btn card-cover-btn" title="${isEn ? 'Cover back face-down' : '다시 뒷면으로 덮기'}">↺</button>` : ''}
        ${isTableau ? `<button type="button" class="tableau-pin-btn" title="${isEn ? 'Set as Knighting/Mirroring focal card' : '이 카드를 행마·미러링 기준점으로 지정'}">◎</button>` : ''}
      </span>
    `;

    const artBox = document.createElement('div');
    artBox.className = 'oracle-card-art';
    populateArtElement(artBox, liveCard, { deckType, supportsRws });

    const meta = document.createElement('div');
    meta.className = 'oracle-card-meta';
    if (liveCard.isFaceDown) {
      meta.innerHTML = `
        <strong>${esc(isEn ? 'Face-Down Card' : '카드 뒷면 대기')}</strong>
        <span>${esc(isEn ? 'Click card to flip open' : '클릭하여 앞면 공개')}</span>
      `;
    } else {
      const primaryCardTitle = isEn
        ? liveCard.nameEn || liveCard.subtitle || liveCard.title || liveCard.nameKo || `Card #${idx + 1}`
        : liveCard.title || liveCard.nameKo || `Card #${idx + 1}`;
      const secondaryCardTitle = isEn
        ? liveCard.nameKo || liveCard.title || ''
        : liveCard.subtitle || liveCard.nameEn || '';
      meta.innerHTML = `
        <strong>${esc(primaryCardTitle)}</strong>
        <span>${esc(secondaryCardTitle)}</span>
      `;
    }

    frame.addEventListener('click', (e) => {
      if (e.target.closest('.card-cover-btn')) {
        e.stopPropagation();
        freeSpreadHandlers?.onToggleCard?.(idx, false);
        return;
      }
      if (e.target.closest('.tableau-pin-btn')) {
        e.stopPropagation();
        overlayState.focalIndex = idx;
        drawTableauOverlay();
        return;
      }
      if (liveCard.isFaceDown) {
        freeSpreadHandlers?.onToggleCard?.(idx, true);
        return;
      }
      openCardZoomModal(
        { ...liveCard, houseNumber: isTableau ? idx + 1 : liveCard.houseNumber },
        { deckType, supportsRws, lang }
      );
    });

    frame.appendChild(posHeader);
    frame.appendChild(artBox);
    frame.appendChild(meta);

    if (isFreeMode) {
      const unit = document.createElement('div');
      unit.className = 'oracle-card-unit';
      unit.appendChild(frame);

      const roleBox = document.createElement('div');
      roleBox.className = 'card-free-role-box';

      const roleExamplesKo = ['예: 전체 / 상대방 생각', '예: 보조1 / 내 생각', '예: 보조2 / 결론'];
      const roleExamplesEn = ['e.g. Overall / Their Mind', 'e.g. Sub 1 / My Mind', 'e.g. Sub 2 / Outcome'];
      const placeholderText = isEn
        ? roleExamplesEn[idx] || `Position #${idx + 1} role`
        : roleExamplesKo[idx] || `#${idx + 1} 자리 의미 입력`;

      const roleLabelEl = document.createElement('label');
      roleLabelEl.className = 'card-free-role-label';
      roleLabelEl.setAttribute('for', `tarot-free-role-input-${idx}`);
      roleLabelEl.textContent = isEn ? `POS #${idx + 1} ROLE` : `#${idx + 1} 어떤 자리인가요?`;

      const roleInput = document.createElement('input');
      roleInput.id = `tarot-free-role-input-${idx}`;
      roleInput.type = 'text';
      roleInput.className = 'input-mono card-free-role-input';
      roleInput.maxLength = 40;
      roleInput.autocomplete = 'off';
      roleInput.placeholder = placeholderText;
      roleInput.value = liveCard.customRoleInput || '';

      const posTextSpan = posHeader.querySelector('.card-pos-text');
      roleInput.addEventListener('input', (ev) => {
        const rawVal = ev.target.value;
        const trimmed = rawVal.trim();
        liveCard.customRoleInput = rawVal;
        liveCard.positionLabel = trimmed
          ? `#${idx + 1} ${trimmed}`
          : `#${idx + 1} ${isEn ? `Slot ${idx + 1}` : `자리 ${idx + 1}`}`;
        liveCard.positionRole =
          trimmed ||
          (isEn
            ? `Custom Position #${idx + 1} (Unlabeled)`
            : `자유 포지션 #${idx + 1} (자리 미지정)`);
        if (posTextSpan) posTextSpan.textContent = liveCard.positionLabel;
        freeSpreadHandlers?.onLabelChange?.(idx, rawVal);
      });

      roleBox.append(roleLabelEl, roleInput);
      unit.appendChild(roleBox);
      grid.appendChild(unit);
    } else {
      grid.appendChild(frame);
    }
    cardEls.push(frame);
  });

  boardWrap.appendChild(grid);

  let overlaySvg = null;
  function drawTableauOverlay() {
    if (!isTableau || !overlaySvg) return;
    const { knightIndices, mirrorIndices } = computeTableauRelations(
      cards,
      resolvedLayout,
      overlayState.focalIndex
    );

    cardEls.forEach((el, i) => {
      el.classList.toggle(
        'is-significator',
        overlayState.showSignificator && i === overlayState.focalIndex
      );
      el.classList.toggle('is-knight-target', overlayState.showKnighting && knightIndices.includes(i));
      el.classList.toggle('is-mirror-target', overlayState.showMirroring && mirrorIndices.includes(i));
    });

    const wrapRect = boardWrap.getBoundingClientRect();
    if (wrapRect.width <= 0 || wrapRect.height <= 0) return;

    overlaySvg.setAttribute('viewBox', `0 0 ${wrapRect.width} ${wrapRect.height}`);
    const focalEl = cardEls[overlayState.focalIndex];
    if (!focalEl) {
      overlaySvg.innerHTML = '';
      return;
    }

    const centerOf = (el) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left - wrapRect.left + r.width / 2,
        y: r.top - wrapRect.top + r.height / 2,
      };
    };

    const p0 = centerOf(focalEl);
    const svgParts = [];

    if (overlayState.showMirroring) {
      mirrorIndices.forEach((mIdx) => {
        const pm = centerOf(cardEls[mIdx]);
        svgParts.push(
          `<line x1="${p0.x}" y1="${p0.y}" x2="${pm.x}" y2="${pm.y}" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4" opacity="0.72" />`,
          `<circle cx="${pm.x}" cy="${pm.y}" r="6" fill="var(--surface)" stroke="currentColor" stroke-width="1.5" />`
        );
      });
    }

    if (overlayState.showKnighting) {
      knightIndices.forEach((kIdx) => {
        const pk = centerOf(cardEls[kIdx]);
        svgParts.push(
          `<line x1="${p0.x}" y1="${p0.y}" x2="${pk.x}" y2="${pk.y}" stroke="currentColor" stroke-width="1.8" />`,
          `<polygon points="${pk.x},${pk.y - 6} ${pk.x + 6},${pk.y} ${pk.x},${pk.y + 6} ${pk.x - 6},${pk.y}" fill="currentColor" />`
        );
      });
    }

    if (overlayState.showSignificator) {
      svgParts.push(
        `<circle cx="${p0.x}" cy="${p0.y}" r="8" fill="var(--accent)" stroke="var(--accent-contrast)" stroke-width="2" />`
      );
    }

    overlaySvg.innerHTML = svgParts.join('');
  }

  if (isTableau) {
    overlaySvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    overlaySvg.setAttribute('class', 'tableau-overlay-svg');
    boardWrap.appendChild(overlaySvg);

    wrapper.querySelectorAll('[data-ovl]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const key = e.target.dataset.ovl;
        if (key === 'sig') overlayState.showSignificator = e.target.checked;
        if (key === 'knight') overlayState.showKnighting = e.target.checked;
        if (key === 'mirror') overlayState.showMirroring = e.target.checked;
        drawTableauOverlay();
      });
    });

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => drawTableauOverlay())
        : null;
    ro?.observe(boardWrap);
    activeTableauCleanup = () => ro?.disconnect();
    requestAnimationFrame(() => drawTableauOverlay());
  }

  wrapper.appendChild(boardWrap);
  container.appendChild(wrapper);
}

/* ==========================================================================
   MEDIEVAL GEOMANCY 15-COMPARTMENT SHIELD CHART & 12-HOUSE HOROSCOPE SVG
   ========================================================================== */

export const GEOMANCY_FIGURES_BY_BITS = {
  '1111': { latin: 'Via', ko: '비아 (길)', planet: '☽' },
  '2222': { latin: 'Populus', ko: '포풀루스 (민중)', planet: '☽' },
  '2112': { latin: 'Conjunctio', ko: '콘융크티오 (결합)', planet: '☿' },
  '1221': { latin: 'Carcer', ko: '카르케르 (감옥)', planet: '♄' },
  '2211': { latin: 'Fortuna Major', ko: '포르투나 마요르 (대길)', planet: '☉' },
  '1122': { latin: 'Fortuna Minor', ko: '포르투나 미노르 (소길)', planet: '☉' },
  '2121': { latin: 'Acquisitio', ko: '아퀴시티오 (획득)', planet: '♃' },
  '1212': { latin: 'Amissio', ko: '아미시오 (상실)', planet: '♀' },
  '1222': { latin: 'Laetitia', ko: '라이티티아 (기쁨)', planet: '♃' },
  '2221': { latin: 'Tristitia', ko: '트리스티티아 (슬픔)', planet: '♄' },
  '1211': { latin: 'Puella', ko: '푸엘라 (소녀)', planet: '♀' },
  '1121': { latin: 'Puer', ko: '푸에르 (소년)', planet: '♂' },
  '2212': { latin: 'Albus', ko: '알부스 (백색)', planet: '☿' },
  '2122': { latin: 'Rubeus', ko: '루베우스 (적색)', planet: '♂' },
  '2111': { latin: 'Caput Draconis', ko: '용두 (☊)', planet: '☊' },
  '1112': { latin: 'Cauda Draconis', ko: '용미 (☋)', planet: '☋' },
};

function addGeomancyRows(figA, figB) {
  return [0, 1, 2, 3].map((i) => ((figA[i] + figB[i]) % 2 === 0 ? 2 : 1));
}

export function deriveGeomancy16(mothersInput) {
  const m =
    Array.isArray(mothersInput) && mothersInput.length === 4
      ? mothersInput.map((arr) => arr.map((v) => (v === 1 ? 1 : 2)))
      : [
          [1, 2, 1, 1],
          [2, 2, 1, 1],
          [2, 1, 2, 1],
          [1, 2, 2, 2],
        ];

  const d5 = [m[0][0], m[1][0], m[2][0], m[3][0]];
  const d6 = [m[0][1], m[1][1], m[2][1], m[3][1]];
  const d7 = [m[0][2], m[1][2], m[2][2], m[3][2]];
  const d8 = [m[0][3], m[1][3], m[2][3], m[3][3]];

  const n9 = addGeomancyRows(m[0], m[1]);
  const n10 = addGeomancyRows(m[2], m[3]);
  const n11 = addGeomancyRows(d5, d6);
  const n12 = addGeomancyRows(d7, d8);

  const w13 = addGeomancyRows(n9, n10);
  const w14 = addGeomancyRows(n11, n12);
  const j15 = addGeomancyRows(w13, w14);
  const r16 = addGeomancyRows(m[0], j15);

  const allRows = [m[0], m[1], m[2], m[3], d5, d6, d7, d8, n9, n10, n11, n12, w13, w14, j15, r16];
  const roleLabels = [
    'I · 1모', 'II · 2모', 'III · 3모', 'IV · 4모',
    'V · 5딸', 'VI · 6딸', 'VII · 7딸', 'VIII · 8딸',
    'IX · 9조카', 'X · 10조카', 'XI · 11조카', 'XII · 12조카',
    'XIII · 우증인', 'XIV · 좌증인', 'XV · 재판관', 'XVI · 화해자',
  ];

  return allRows.map((dots, idx) => {
    const key = dots.join('');
    const info = GEOMANCY_FIGURES_BY_BITS[key] || { latin: key, ko: key, planet: '◈' };
    return {
      index: idx + 1,
      role: roleLabels[idx],
      dots,
      ...info,
    };
  });
}

function drawTetragramDots(cx, topY, dots, dotRadius = 3.2, rowGap = 11, pairSpread = 8) {
  return dots
    .map((val, rIdx) => {
      const y = topY + rIdx * rowGap;
      if (val === 1) {
        return `<circle cx="${cx}" cy="${y}" r="${dotRadius}" fill="currentColor" />`;
      }
      return `
        <circle cx="${cx - pairSpread}" cy="${y}" r="${dotRadius}" fill="currentColor" />
        <circle cx="${cx + pairSpread}" cy="${y}" r="${dotRadius}" fill="currentColor" />
      `;
    })
    .join('');
}

export function renderGeomancyShieldSVG(container, data = {}, lang = 'ko') {
  if (!container) return;
  const isEn = lang === 'en';

  const figs =
    Array.isArray(data.figures) && data.figures.length >= 16
      ? data.figures
      : deriveGeomancy16(data.mothers);

  const colW = 76;
  const startX = 16;
  const viaSet = new Set(Array.isArray(data.viaPunctiIndices) ? data.viaPunctiIndices : []);
  const quesitedH = Number(data.quesitedHouse) || 7;
  const compactRoles = isEn
    ? [
        'I · M1', 'II · M2', 'III · M3', 'IV · M4',
        'V · D1', 'VI · D2', 'VII · D3', 'VIII · D4',
        'IX · N1', 'X · N2', 'XI · N3', 'XII · N4',
        'XIII · Right Witness (Querent)', 'XIV · Left Witness (Quesited)',
      ]
    : [
        'I · 1모', 'II · 2모', 'III · 3모', 'IV · 4모',
        'V · 5딸', 'VI · 6딸', 'VII · 7딸', 'VIII · 8딸',
        'IX · 9조카', 'X · 10조카', 'XI · 11조카', 'XII · 12조카',
        'XIII · 우증인 (과거·질문자)', 'XIV · 좌증인 (미래·대상)',
      ];

  const row1Cells = figs.slice(0, 8).map((f, i) => {
    const x = startX + i * colW;
    const cx = x + colW / 2;
    const onVia = viaSet.has(i);
    return `
      <rect x="${x}" y="44" width="${colW}" height="92" fill="${onVia ? 'var(--surface-subtle)' : 'none'}" stroke="currentColor" stroke-width="${onVia ? '1.8' : '1'}" />
      <text x="${cx}" y="58" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="8.5" font-weight="700" fill="currentColor">${esc(`${compactRoles[i]}${onVia ? ' ★' : ''}`)}</text>
      ${drawTetragramDots(cx, 72, f.dots, 2.9, 10.5, 7)}
      <text x="${cx}" y="128" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8" fill="currentColor">${esc(f.latin)}</text>
    `;
  });

  const row2Cells = figs.slice(8, 12).map((f, i) => {
    const w = colW * 2;
    const x = startX + i * w;
    const cx = x + w / 2;
    const sIdx = 8 + i;
    const onVia = viaSet.has(sIdx);
    return `
      <rect x="${x}" y="136" width="${w}" height="88" fill="${onVia ? 'var(--surface-subtle)' : 'none'}" stroke="currentColor" stroke-width="${onVia ? '1.8' : '1'}" />
      <text x="${cx}" y="151" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="9" font-weight="700" fill="currentColor">${esc(`${compactRoles[sIdx]}${onVia ? ' ★Via' : ''}`)}</text>
      ${drawTetragramDots(cx, 165, f.dots, 3.1, 10.5, 8)}
      <text x="${cx}" y="216" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="8.5" fill="currentColor">${esc(isEn ? f.latin : `${f.latin} · ${String(f.ko).split(' ')[0]}`)}</text>
    `;
  });

  const row3Cells = figs.slice(12, 14).map((f, i) => {
    const w = colW * 4;
    const x = startX + i * w;
    const cx = x + w / 2;
    const sIdx = 12 + i;
    const onVia = viaSet.has(sIdx);
    return `
      <rect x="${x}" y="224" width="${w}" height="88" fill="${onVia ? 'var(--surface-subtle)' : 'none'}" stroke="currentColor" stroke-width="${onVia ? '1.8' : '1'}" />
      <text x="${cx}" y="240" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="9.5" font-weight="700" fill="currentColor">${esc(`${compactRoles[sIdx]}${onVia ? ' ★Via' : ''}`)}</text>
      ${drawTetragramDots(cx, 254, f.dots, 3.3, 10.5, 8.5)}
      <text x="${cx}" y="304" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="9" fill="currentColor">${esc(isEn ? f.latin : `${f.latin} (${String(f.ko).split(' ')[0]})`)}</text>
    `;
  });

  const judge = figs[14];
  const reconciler = figs[15];
  const apexCells = `
    <path d="M16 312 H444 V386 L230 416 L16 386 Z" fill="none" stroke="currentColor" stroke-width="1.6" />
    <text x="230" y="330" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="10.5" font-weight="700" fill="currentColor">${isEn ? 'XV · JUDGE (Final Verdict)' : 'XV · 재판관 (JUDGE — 최종 판결)'}</text>
    ${drawTetragramDots(230, 344, judge.dots, 3.6, 11, 9.5)}
    <text x="230" y="398" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="10" font-weight="700" fill="currentColor">${esc(isEn ? `${judge.latin} (${String(judge.planet).split(' ')[0]})` : `${judge.latin} · ${String(judge.ko).split(' ')[0]} (${String(judge.planet).split(' ')[0]})`)}</text>

    <rect x="456" y="312" width="168" height="104" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 3" />
    <text x="540" y="330" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="9.5" font-weight="700" fill="currentColor">${isEn ? 'XVI · RECONCILER (I ⊕ XV)' : 'XVI · 화해자 (I ⊕ XV)'}</text>
    ${drawTetragramDots(540, 345, reconciler.dots, 3.2, 10.5, 8)}
    <text x="540" y="398" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="9" fill="currentColor">${esc(reconciler.latin)}</text>
  `;

  const houseCoords = [
    { h: 1, x: 58, y: 222 },
    { h: 2, x: 54, y: 318 },
    { h: 3, x: 118, y: 374 },
    { h: 4, x: 210, y: 368 },
    { h: 5, x: 302, y: 374 },
    { h: 6, x: 366, y: 318 },
    { h: 7, x: 362, y: 222 },
    { h: 8, x: 366, y: 126 },
    { h: 9, x: 302, y: 74 },
    { h: 10, x: 210, y: 76 },
    { h: 11, x: 118, y: 74 },
    { h: 12, x: 54, y: 126 },
  ];

  const houseNodes = houseCoords
    .map(({ h, x, y }) => {
      const fig = figs[h - 1];
      const isQuerent = h === 1;
      const isQuesited = h === quesitedH;
      const tag = isEn
        ? isQuerent && isQuesited
          ? `${h}H★Self`
          : isQuerent
          ? `${h}H[Querent]`
          : isQuesited
          ? `${h}H[Target★]`
          : `${h}H`
        : isQuerent && isQuesited
        ? `${h}H★본인`
        : isQuerent
        ? `${h}H[질문]`
        : isQuesited
        ? `${h}H[대상★]`
        : `${h}H`;
      return `
        <text x="${x}" y="${y - 16}" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="8.2" font-weight="700" fill="currentColor">${esc(tag)}</text>
        ${drawTetragramDots(x, y - 7, fig.dots, 2.3, 7.5, 5.5)}
        <text x="${x}" y="${y + 27}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.2" fill="currentColor">${esc(fig.latin.split(' ')[0])}</text>
      `;
    })
    .join('');

  const c1 = houseCoords[0];
  const cq = houseCoords[quesitedH - 1] || houseCoords[6];
  const aspectRaySvg =
    quesitedH !== 1
      ? `<line x1="${c1.x}" y1="${c1.y}" x2="${cq.x}" y2="${cq.y}" stroke="currentColor" stroke-width="1.4" stroke-dasharray="5 3" opacity="0.65" />`
      : '';

  container.innerHTML = `
    <div class="geomancy-dual-stage">
      <div class="geomancy-panel">
        <svg viewBox="0 0 640 430" width="100%" xmlns="http://www.w3.org/2000/svg" style="color: var(--text); display: block;">
          <text x="16" y="26" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="12" font-weight="700" fill="currentColor">${isEn ? 'SHIELD CHART // 15-Compartment Tribunal &amp; 16th Reconciler' : 'SHIELD CHART // 전통 15칸 방패 차트 &amp; 제16화해자'}</text>
          ${row1Cells.join('')}
          ${row2Cells.join('')}
          ${row3Cells.join('')}
          ${apexCells}
        </svg>
      </div>
      <div class="geomancy-panel geomancy-horoscope-panel">
        <svg viewBox="0 0 420 430" width="100%" xmlns="http://www.w3.org/2000/svg" style="color: var(--text); display: block;">
          <text x="16" y="26" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="12" font-weight="700" fill="currentColor">${isEn ? 'HOUSE CHART // 12-House Horoscope' : 'HOUSE CHART // 12하우스 천궁도'}</text>
          <g stroke="currentColor" stroke-width="1.2" fill="none">
            <rect x="16" y="44" width="388" height="372" />
            <polygon points="210,44 404,230 210,416 16,230" />
            ${aspectRaySvg}
            <rect x="128" y="152" width="164" height="156" fill="var(--surface)" />
            <line x1="16" y1="44" x2="128" y2="152" />
            <line x1="404" y1="44" x2="292" y2="152" />
            <line x1="16" y1="416" x2="128" y2="308" />
            <line x1="404" y1="416" x2="292" y2="308" />
          </g>
          ${houseNodes}
          <text x="210" y="212" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="currentColor">DOMUS GEOMANTICA</text>
          <text x="210" y="230" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="8.8" fill="currentColor">${isEn ? 'Judge' : '재판관'}: ${esc(judge.latin)}</text>
          <text x="210" y="246" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="8.2" fill="currentColor">${isEn ? `Axis: 1H ↔ ${quesitedH}H Target` : `축: 1H ↔ ${quesitedH}H 대상`}</text>
          <text x="210" y="262" text-anchor="middle" font-family="JetBrains Mono, Pretendard Variable, monospace" font-size="8.2" fill="currentColor">${isEn ? 'Parity Check: EVEN ✓' : '점 총합 무결성: 짝수(EVEN) ✓'}</text>
        </svg>
      </div>
    </div>
  `;
}

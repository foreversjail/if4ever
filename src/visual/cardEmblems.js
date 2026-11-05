/**
 * IF4TUNE Classical Woodcut & Copperplate Vector Card Engine
 * Self-contained single-module SVG generator (viewBox 0 0 180 300):
 *  1) Petit Lenormand ? 36 Handcrafted Woodcut Plates + Playing-Card Inserts
 *  2) Bavarian Kipper Cards ? 36 Handcrafted Biedermeier Plates + Gaze Vectors
 *  3) Classical Playing Cards ? 52 Cards + 2 Jokers
 */

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const PAPER = '#F7F7F5';
const CRIMSON = '#9E2A2B';

/* ==========================================================================
   1. PETIT LENORMAND (36 HANDCRAFTED WOODCUT PLATES)
   ========================================================================== */

export const LENORMAND_DECK_META = [
  { num: 1, ko: '기수', en: 'Rider', insert: '9♥' },
  { num: 2, ko: '클로버', en: 'Clover', insert: '6♦' },
  { num: 3, ko: '배', en: 'Ship', insert: '10♠' },
  { num: 4, ko: '집', en: 'House', insert: 'K♥' },
  { num: 5, ko: '나무', en: 'Tree', insert: '7♥' },
  { num: 6, ko: '구름', en: 'Clouds', insert: 'K♣' },
  { num: 7, ko: '뱀', en: 'Snake', insert: 'Q♣' },
  { num: 8, ko: '관', en: 'Coffin', insert: '9♦' },
  { num: 9, ko: '꽃다발', en: 'Bouquet', insert: 'Q♠' },
  { num: 10, ko: '낫', en: 'Scythe', insert: 'J♦' },
  { num: 11, ko: '채찍', en: 'Whip', insert: 'J♣' },
  { num: 12, ko: '새', en: 'Birds', insert: '7♦' },
  { num: 13, ko: '어린아이', en: 'Child', insert: 'J♠' },
  { num: 14, ko: '여우', en: 'Fox', insert: '9♣' },
  { num: 15, ko: '곰', en: 'Bear', insert: '10♣' },
  { num: 16, ko: '별', en: 'Stars', insert: '6♥' },
  { num: 17, ko: '황새', en: 'Stork', insert: 'Q♥' },
  { num: 18, ko: '개', en: 'Dog', insert: '10♥' },
  { num: 19, ko: '탑', en: 'Tower', insert: '6♠' },
  { num: 20, ko: '정원', en: 'Garden', insert: '8♠' },
  { num: 21, ko: '산', en: 'Mountain', insert: '8♣' },
  { num: 22, ko: '갈림길', en: 'Crossroads', insert: 'Q♦' },
  { num: 23, ko: '쥐', en: 'Mice', insert: '7♣' },
  { num: 24, ko: '심장', en: 'Heart', insert: 'J♥' },
  { num: 25, ko: '반지', en: 'Ring', insert: 'A♣' },
  { num: 26, ko: '책', en: 'Book', insert: '10♦' },
  { num: 27, ko: '편지', en: 'Letter', insert: '7♠' },
  { num: 28, ko: '신사', en: 'Gentleman', insert: 'A♥' },
  { num: 29, ko: '숙녀', en: 'Lady', insert: 'A♠' },
  { num: 30, ko: '백합', en: 'Lily', insert: 'K♠' },
  { num: 31, ko: '태양', en: 'Sun', insert: 'A♦' },
  { num: 32, ko: '달', en: 'Moon', insert: '8♥' },
  { num: 33, ko: '열쇠', en: 'Key', insert: '8♦' },
  { num: 34, ko: '물고기', en: 'Fish', insert: 'K♦' },
  { num: 35, ko: '닻', en: 'Anchor', insert: '9♠' },
  { num: 36, ko: '십자가', en: 'Cross', insert: '6♣' },
];

function miniSuitGlyph(suit, cx, cy, s = 1, color = 'currentColor') {
  if (suit === '♥') {
    return `<path transform="translate(${cx},${cy}) scale(${s})" d="M0 5.4 C-6.2 0.2, -6.4 -5.2, -2.8 -5.2 C-0.8 -5.2, 0 -3.2, 0 -2.4 C0 -3.2, 0.8 -5.2, 2.8 -5.2 C6.4 -5.2, 6.2 0.2, 0 5.4 Z" fill="${color}" stroke="none"/>`;
  }
  if (suit === '♦') {
    return `<polygon transform="translate(${cx},${cy}) scale(${s})" points="0,-6 4.6,0 0,6 -4.6,0" fill="${color}" stroke="none"/>`;
  }
  if (suit === '♣') {
    return `<g transform="translate(${cx},${cy}) scale(${s})" fill="${color}" stroke="none">
      <circle cx="0" cy="-3.1" r="2.5"/><circle cx="-2.9" cy="1.1" r="2.5"/><circle cx="2.9" cy="1.1" r="2.5"/>
      <polygon points="0,1.2 -1.8,5.8 1.8,5.8"/>
    </g>`;
  }
  return `<g transform="translate(${cx},${cy}) scale(${s})" fill="${color}" stroke="none">
    <path d="M0 -6 C-6 -0.4, -5.6 3.6, -2.1 3.6 C-0.7 3.6, 0 2.2, 0 2.2 C0 2.2, 0.7 3.6, 2.1 3.6 C5.6 3.6, 6 -0.4, 0 -6 Z"/>
    <polygon points="0,2.2 -1.9,6 1.9,6"/>
  </g>`;
}

function renderInsertBadge(insert) {
  const suitMatch = String(insert).match(/[♠♥♦♣]/);
  const suit = suitMatch ? suitMatch[0] : '♠';
  const rank = String(insert).replace(/[♠♥♦♣]/g, '');
  const isRed = suit === '♥' || suit === '♦';
  const ink = isRed ? CRIMSON : 'currentColor';

  return `
    <g>
      <rect x="120" y="13" width="46" height="26" fill="${PAPER}" stroke="currentColor" stroke-width="1.1"/>
      <line x1="143" y1="15" x2="143" y2="37" stroke="currentColor" stroke-width="0.6" stroke-opacity="0.35"/>
      <text x="131.5" y="30.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="${ink}" stroke="none">${esc(rank)}</text>
      ${miniSuitGlyph(suit, 154.5, 26, 0.95, ink)}
    </g>
  `;
}

/* ==========================================================================
   36 BESPOKE WOODCUT PLATES (Artwork Viewport: x=18..162, y=54..234, center 90,144)
   ========================================================================== */

const LENORMAND_PLATES = {
  // 01. 기수 (Rider) — Prancing horse & messenger holding sealed dispatch
  1: `
    <g stroke-width="0.75" opacity="0.45">
      <line x1="26" y1="216" x2="154" y2="216"/><line x1="36" y1="222" x2="144" y2="222"/>
      <path d="M24 94 H58 M30 102 H52"/>
    </g>
    <!-- Horse hind & body -->
    <path d="M44 198 L54 166 C48 150, 54 134, 70 132 L106 130 C116 116, 124 98, 134 94 L144 106 C140 116, 130 120, 124 126 C128 138, 126 152, 118 160 L134 184 L126 192 M112 162 L118 206 M66 164 L58 210 M52 142 C38 144, 30 158, 32 174 C38 164, 44 158, 50 156" fill="${PAPER}" stroke-width="1.7"/>
    <!-- Rider torso, cape, tricorne hat & letter -->
    <path d="M78 132 L74 102 L92 100 L98 130 Z" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M74 104 C58 108, 46 116, 40 126 C52 126, 64 122, 75 118" fill="${PAPER}" stroke-width="1.2"/>
    <circle cx="84" cy="88" r="8.5" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M71 84 L84 75 L98 84 Z" fill="currentColor"/>
    <path d="M84 132 L80 160 L88 162" stroke-width="1.4"/>
    <!-- Bridle reins & dispatch letter -->
    <path d="M94 110 L132 108 M132 96 L141 108" stroke-width="1"/>
    <g transform="translate(52,82) rotate(-14)">
      <rect x="0" y="0" width="20" height="14" fill="${PAPER}" stroke-width="1.2"/>
      <polyline points="0,0 10,8 20,0" stroke-width="0.9"/>
    </g>
    <path d="M68 144 H98 M72 150 H94" stroke-width="0.8"/>
  `,

  // 02. 클로버 (Clover) — Lush four-leaf clover specimen with veins, roots & dew
  2: `
    <circle cx="90" cy="142" r="54" stroke-width="0.7" stroke-dasharray="3 3" opacity="0.45"/>
    <!-- Stem & small side sprout -->
    <path d="M90 144 C90 174, 96 196, 110 216" stroke-width="2.2"/>
    <path d="M95 186 C80 184, 70 194, 68 206 C80 206, 90 198, 95 186 Z" fill="${PAPER}" stroke-width="1.2"/>
    <!-- Four heart-shaped leaflets -->
    <path d="M90 140 C68 118, 62 88, 78 82 C86 79, 90 87, 90 92 C90 87, 94 79, 102 82 C118 88, 112 118, 90 140 Z" fill="${PAPER}" stroke-width="1.7"/>
    <path d="M90 140 C112 162, 118 192, 102 198 C94 201, 90 193, 90 188 C90 193, 86 201, 78 198 C62 192, 68 162, 90 140 Z" fill="${PAPER}" stroke-width="1.7"/>
    <path d="M90 140 C68 162, 38 168, 32 152 C29 144, 37 140, 42 140 C37 140, 29 136, 32 128 C38 112, 68 118, 90 140 Z" fill="${PAPER}" stroke-width="1.7"/>
    <path d="M90 140 C112 118, 142 112, 148 128 C151 136, 143 140, 138 140 C143 140, 151 144, 148 152 C142 168, 112 162, 90 140 Z" fill="${PAPER}" stroke-width="1.7"/>
    <!-- Botanical veins & center calyx -->
    <g stroke-width="0.85">
      <line x1="90" y1="140" x2="90" y2="98"/><line x1="90" y1="140" x2="90" y2="182"/>
      <line x1="90" y1="140" x2="48" y2="140"/><line x1="90" y1="140" x2="132" y2="140"/>
      <path d="M84 112 L90 118 L96 112 M84 168 L90 162 L96 168 M62 134 L68 140 L62 146 M118 134 L112 140 L118 146"/>
    </g>
    <circle cx="90" cy="140" r="4.5" fill="currentColor"/>
    <circle cx="54" cy="96" r="2.2"/><circle cx="130" cy="98" r="1.8"/><circle cx="52" cy="186" r="2"/>
  `,

  // 03. 배 (Ship) — Three-masted brigantine under billowing sails over engraved waves
  3: `
    <!-- Seagulls & clouds -->
    <path d="M40 82 Q46 76 52 82 Q58 76 64 82 M124 76 Q129 71 134 76 Q139 71 144 76" stroke-width="0.9"/>
    <!-- Rigging & masts -->
    <line x1="90" y1="74" x2="90" y2="178" stroke-width="1.6"/>
    <line x1="60" y1="92" x2="60" y2="178" stroke-width="1.3"/>
    <line x1="120" y1="96" x2="120" y2="176" stroke-width="1.3"/>
    <line x1="126" y1="172" x2="154" y2="154" stroke-width="1.4"/>
    <line x1="90" y1="78" x2="152" y2="155" stroke-width="0.7" opacity="0.6"/>
    <!-- Pennant -->
    <polygon points="90,74 108,79 90,84" fill="currentColor"/>
    <!-- Billowing square sails -->
    <path d="M72 88 H108 C114 102, 114 114, 108 124 H72 C76 112, 76 100, 72 88 Z" fill="${PAPER}" stroke-width="1.4"/>
    <path d="M68 128 H112 C119 144, 118 158, 110 168 H68 C74 156, 74 142, 68 128 Z" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M44 106 H70 C74 122, 74 140, 68 164 H44 C50 144, 50 124, 44 106 Z" fill="${PAPER}" stroke-width="1.3"/>
    <path d="M120 106 L148 156 L120 164 Z" fill="${PAPER}" stroke-width="1.3"/>
    <!-- Timber hull with gunports -->
    <path d="M34 174 H142 L128 202 H50 Z" fill="${PAPER}" stroke-width="1.8"/>
    <line x1="39" y1="184" x2="137" y2="184" stroke-width="1"/>
    <g fill="currentColor" stroke="none">
      <rect x="58" y="188" width="5" height="5"/><rect x="74" y="188" width="5" height="5"/>
      <rect x="90" y="188" width="5" height="5"/><rect x="106" y="188" width="5" height="5"/>
    </g>
    <!-- Layered ocean waves -->
    <path d="M24 204 Q38 196 52 204 T80 204 T108 204 T136 204 T156 204" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M28 214 Q42 207 56 214 T84 214 T112 214 T140 214" stroke-width="1"/>
    <path d="M40 223 Q56 218 72 223 T104 223 T136 223" stroke-width="0.8" opacity="0.65"/>
  `,

  // 04. 집 (House) — Gabled manor house with chimney smoke, mullioned windows & garden fence
  4: `
    <!-- Chimney & smoke -->
    <rect x="114" y="88" width="12" height="30" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M120 84 C118 76, 128 74, 126 66 C125 62, 134 60, 136 56" stroke-width="1" opacity="0.65"/>
    <!-- Pitched roof with shingle lines -->
    <polygon points="34,136 90,84 146,136" fill="${PAPER}" stroke-width="1.8"/>
    <polygon points="42,136 90,92 138,136" fill="none" stroke-width="0.8"/>
    <circle cx="90" cy="116" r="8" fill="${PAPER}" stroke-width="1.2"/>
    <line x1="82" y1="116" x2="98" y2="116" stroke-width="0.8"/><line x1="90" y1="108" x2="90" y2="124" stroke-width="0.8"/>
    <!-- Facade -->
    <rect x="44" y="136" width="92" height="74" fill="${PAPER}" stroke-width="1.7"/>
    <!-- Windows -->
    <rect x="54" y="148" width="18" height="22" stroke-width="1.2"/>
    <line x1="63" y1="148" x2="63" y2="170" stroke-width="0.8"/><line x1="54" y1="159" x2="72" y2="159" stroke-width="0.8"/>
    <rect x="108" y="148" width="18" height="22" stroke-width="1.2"/>
    <line x1="117" y1="148" x2="117" y2="170" stroke-width="0.8"/><line x1="108" y1="159" x2="126" y2="159" stroke-width="0.8"/>
    <!-- Arched oak door & steps -->
    <path d="M80 210 V174 A10 10 0 0 1 100 174 V210 Z" fill="${PAPER}" stroke-width="1.5"/>
    <circle cx="95" cy="193" r="1.5" fill="currentColor"/>
    <rect x="74" y="210" width="32" height="5" fill="${PAPER}" stroke-width="1.2"/>
    <!-- Picket fence & shrubs -->
    <path d="M26 210 H154 M30 196 V210 M38 196 V210 M142 196 V210 M150 196 V210 M26 201 H44 M136 201 H154" stroke-width="1.1"/>
    <line x1="36" y1="221" x2="144" y2="221" stroke-width="0.8" opacity="0.5"/>
  `,

  // 05. 나무 (Tree) — Ancient oak with spreading canopy, bark grain & visible root network
  5: `
    <!-- Layered foliage crown -->
    <path d="M52 146 C34 144, 28 122, 44 110 C38 92, 56 76, 74 82 C82 68, 102 68, 110 82 C128 76, 144 94, 136 112 C152 122, 146 144, 128 146 C118 154, 62 154, 52 146 Z" fill="${PAPER}" stroke-width="1.8"/>
    <path d="M58 118 C64 106, 78 106, 84 114 M98 108 C108 100, 122 104, 124 116 M68 92 C78 84, 96 84, 106 92" stroke-width="0.9" opacity="0.65"/>
    <!-- Trunk, boughs & roots -->
    <path d="M82 144 C83 166, 80 188, 66 208 M98 144 C97 166, 100 188, 114 208" stroke-width="1.8"/>
    <path d="M84 148 L66 130 M96 148 L116 128 M90 144 L90 122" stroke-width="1.5"/>
    <path d="M87 154 V196 M92 160 V192" stroke-width="0.8" opacity="0.6"/>
    <!-- Intertwining root system & turf -->
    <path d="M52 214 C68 206, 80 204, 90 212 C100 204, 112 206, 128 214 M76 206 C82 216, 86 220, 90 222 C94 220, 98 216, 104 206" stroke-width="1.3"/>
    <path d="M34 214 H64 M116 214 H146" stroke-width="1"/>
  `,

  // 06. 구름 (Clouds) — Classic Lenormand dual-aspect clouds: dark hatched storm left, sunlit clear right
  6: `
    <!-- Sun rays breaking on right side -->
    <g stroke-width="0.9" opacity="0.7">
      <line x1="132" y1="88" x2="148" y2="74"/><line x1="140" y1="100" x2="158" y2="94"/>
      <line x1="122" y1="82" x2="128" y2="66"/>
    </g>
    <circle cx="128" cy="104" r="16" fill="${PAPER}" stroke-width="1.3"/>
    <!-- Bright cumulus right -->
    <path d="M84 156 H146 C156 156, 160 140, 148 134 C152 118, 136 108, 122 116 C114 104, 94 108, 90 122" fill="${PAPER}" stroke-width="1.6"/>
    <!-- Heavy storm cloud left with woodcut cross-hatching -->
    <path d="M28 168 H114 C124 168, 126 150, 114 146 C118 128, 100 116, 84 124 C76 106, 48 108, 44 128 C28 128, 20 152, 28 168 Z" fill="${PAPER}" stroke-width="1.8"/>
    <g stroke-width="0.85" opacity="0.75">
      <line x1="34" y1="162" x2="108" y2="162"/><line x1="30" y1="156" x2="112" y2="156"/>
      <line x1="34" y1="150" x2="104" y2="150"/><line x1="42" y1="144" x2="96" y2="144"/>
      <line x1="48" y1="138" x2="86" y2="138"/><line x1="54" y1="132" x2="78" y2="132"/>
    </g>
    <!-- Rain streaks on left vs calm horizon on right -->
    <g stroke-width="1" stroke-dasharray="5 4">
      <line x1="44" y1="176" x2="36" y2="212"/><line x1="60" y1="176" x2="52" y2="212"/>
      <line x1="76" y1="176" x2="68" y2="212"/><line x1="92" y1="176" x2="86" y2="206"/>
    </g>
    <path d="M30 218 H150" stroke-width="1"/>
  `,

  // 07. 뱀 (Snake) — Coiled serpent with scales, raised hood & forked tongue in tall grass
  7: `
    <!-- Coiled double-loop body -->
    <path d="M52 208 C32 204, 32 182, 62 180 C94 178, 134 186, 134 164 C134 144, 52 154, 52 130 C52 108, 108 116, 108 94" stroke-width="10" stroke-linecap="round"/>
    <path d="M52 208 C32 204, 32 182, 62 180 C94 178, 134 186, 134 164 C134 144, 52 154, 52 130 C52 108, 108 116, 108 94" stroke="${PAPER}" stroke-width="6.8" stroke-linecap="round"/>
    <!-- Scale cross-bands -->
    <g stroke-width="0.9">
      <line x1="74" y1="176" x2="76" y2="184"/><line x1="92" y1="177" x2="92" y2="185"/><line x1="110" y1="176" x2="112" y2="184"/>
      <line x1="74" y1="144" x2="76" y2="152"/><line x1="92" y1="145" x2="92" y2="153"/><line x1="108" y1="146" x2="110" y2="154"/>
      <line x1="68" y1="113" x2="72" y2="120"/><line x1="86" y1="110" x2="88" y2="118"/>
    </g>
    <!-- Viper head & forked tongue -->
    <path d="M98 92 C98 80, 114 78, 124 86 C118 96, 106 98, 98 92 Z" fill="${PAPER}" stroke-width="1.6"/>
    <circle cx="112" cy="86" r="1.5" fill="currentColor"/>
    <path d="M124 86 L136 84 M136 84 L142 80 M136 84 L142 88" stroke-width="1.1"/>
    <!-- Tail tip & grass tufts -->
    <path d="M52 208 C64 212, 74 216, 82 214" stroke-width="2.2"/>
    <path d="M36 216 L32 202 M40 216 L44 204 M136 216 L132 202 M140 216 L146 204 M28 216 H152" stroke-width="1"/>
  `,

  // 08. 관 (Coffin) — Perspective hexagonal draperied coffin with funeral candle & cross
  8: `
    <!-- Lit memorial candle behind -->
    <rect x="86" y="78" width="8" height="24" fill="${PAPER}" stroke-width="1.2"/>
    <path d="M90 64 C85 71, 86 76, 90 78 C94 76, 95 71, 90 64 Z" fill="${PAPER}" stroke-width="1.2"/>
    <circle cx="90" cy="72" r="10" stroke-width="0.6" stroke-dasharray="2 2" opacity="0.5"/>
    <!-- 3D Hexagonal Coffin Lid & Base -->
    <polygon points="36,154 64,134 116,134 144,154 138,194 114,208 66,208 42,194" fill="${PAPER}" stroke-width="1.8"/>
    <polygon points="36,154 64,134 116,134 144,154 116,168 64,168" fill="${PAPER}" stroke-width="1.5"/>
    <line x1="64" y1="168" x2="66" y2="208" stroke-width="1.3"/>
    <line x1="116" y1="168" x2="114" y2="208" stroke-width="1.3"/>
    <!-- Engraved lid cross -->
    <line x1="72" y1="151" x2="108" y2="151" stroke-width="1.5"/>
    <line x1="86" y1="142" x2="86" y2="160" stroke-width="1.5"/>
    <!-- Pall drapery shading -->
    <path d="M66 182 Q90 194 114 182 M66 192 Q90 202 114 192" stroke-width="0.9" opacity="0.7"/>
    <line x1="28" y1="216" x2="152" y2="216" stroke-width="1"/>
  `,

  // 09. 꽃다발 (Bouquet) — Ribbon-tied floral arrangement of roses, tulips & foliage
  9: `
    <!-- Background leaves & stems -->
    <path d="M90 132 L56 90 M90 132 L124 90 M90 132 V78" stroke-width="1.2"/>
    <path d="M56 124 C40 116, 38 102, 52 104 C60 106, 66 118, 66 128 Z" fill="${PAPER}" stroke-width="1.2"/>
    <path d="M124 124 C140 116, 142 102, 128 104 C120 106, 114 118, 114 128 Z" fill="${PAPER}" stroke-width="1.2"/>
    <!-- Three richly petaled blossoms -->
    <circle cx="68" cy="116" r="16" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M62 114 C64 108, 72 108, 74 114 C74 120, 64 122, 62 114 Z" stroke-width="1"/>
    <circle cx="112" cy="116" r="16" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M106 114 C108 108, 116 108, 118 114 C118 120, 108 122, 106 114 Z" stroke-width="1"/>
    <circle cx="90" cy="98" r="20" fill="${PAPER}" stroke-width="1.7"/>
    <circle cx="90" cy="98" r="11" stroke-width="1.1"/>
    <circle cx="90" cy="98" r="4" fill="currentColor"/>
    <!-- Bundled stems & flowing silk ribbon bow -->
    <path d="M74 134 L84 176 L76 212 M106 134 L96 176 L104 212 M90 136 V214" stroke-width="1.5"/>
    <path d="M90 174 C70 160, 56 172, 70 184 C78 188, 86 180, 90 174 Z" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M90 174 C110 160, 124 172, 110 184 C102 188, 94 180, 90 174 Z" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M88 176 C80 192, 68 202, 62 208 M92 176 C100 192, 112 202, 118 208" stroke-width="1.3"/>
    <circle cx="90" cy="174" r="4" fill="currentColor"/>
  `,

  // 10. 낫 (Scythe) — Long curved harvest scythe with wooden nibs & wheat stalks
  10: `
    <!-- Standing & cut wheat stalks -->
    <g stroke-width="1.1">
      <path d="M116 214 C118 186, 124 166, 132 146 M126 214 C128 190, 134 172, 142 154"/>
      <ellipse cx="132" cy="144" rx="3" ry="8" transform="rotate(20 132 144)" fill="${PAPER}"/>
      <ellipse cx="142" cy="152" rx="3" ry="8" transform="rotate(22 142 152)" fill="${PAPER}"/>
    </g>
    <!-- Curved snath handle & side grips -->
    <path d="M58 214 C72 176, 94 136, 120 86" stroke-width="3"/>
    <path d="M86 154 L104 158 M102 122 L118 126" stroke-width="2.2"/>
    <!-- Crescent steel blade pointing sharply right/down -->
    <path d="M120 86 C82 74, 44 90, 34 126 C54 106, 86 98, 114 98 Z" fill="${PAPER}" stroke-width="1.8"/>
    <path d="M112 92 C82 84, 54 96, 42 118" stroke-width="0.75" opacity="0.65"/>
    <line x1="34" y1="216" x2="148" y2="216" stroke-width="1"/>
  `,

  // 11. 채찍 (Whip) — Crossed birch rod broom (Rute) & braided leather whip
  11: `
    <!-- Crossed birch switch bundle (left-bottom to right-top) -->
    <line x1="48" y1="208" x2="96" y2="146" stroke-width="3.2"/>
    <g stroke-width="1.2">
      <path d="M96 146 L128 84 M96 146 L138 92 M96 146 L144 104 M96 146 L118 82 M96 146 L142 116"/>
    </g>
    <rect x="88" y="142" width="14" height="8" transform="rotate(-52 95 146)" fill="${PAPER}" stroke-width="1.3"/>
    <!-- Crossed leather riding whip (right-bottom to left-top) -->
    <line x1="132" y1="208" x2="62" y2="112" stroke-width="3"/>
    <circle cx="133" cy="209" r="3.5" fill="currentColor"/>
    <path d="M62 112 C42 92, 30 112, 46 130 C58 144, 42 162, 34 156" stroke-width="1.5"/>
    <path d="M34 156 L28 152 M34 156 L30 163" stroke-width="1.1"/>
  `,

  // 12. 새 (Birds) — Pair of songbirds perched conversing on a blossoming branch
  12: `
    <!-- Blossoming bough -->
    <path d="M26 178 C66 172, 110 158, 154 142" stroke-width="2.2"/>
    <path d="M74 168 L58 188 M118 154 L138 168" stroke-width="1.3"/>
    <circle cx="144" cy="144" r="5" fill="${PAPER}" stroke-width="1.1"/>
    <circle cx="42" cy="175" r="4.5" fill="${PAPER}" stroke-width="1.1"/>
    <!-- Left bird facing right -->
    <path d="M52 168 C44 152, 50 132, 66 132 C76 132, 82 142, 78 154 L64 170 Z" fill="${PAPER}" stroke-width="1.6"/>
    <circle cx="68" cy="122" r="10" fill="${PAPER}" stroke-width="1.6"/>
    <polygon points="78,120 86,123 78,126" fill="currentColor"/>
    <circle cx="71" cy="120" r="1.4" fill="currentColor"/>
    <path d="M52 166 L36 188 L44 190 L58 168" fill="${PAPER}" stroke-width="1.3"/>
    <path d="M58 142 C64 146, 68 154, 62 160" stroke-width="1"/>
    <!-- Right bird perched higher facing left -->
    <path d="M128 150 C136 134, 130 114, 114 114 C104 114, 98 124, 102 136 L116 152 Z" fill="${PAPER}" stroke-width="1.6"/>
    <circle cx="112" cy="104" r="10" fill="${PAPER}" stroke-width="1.6"/>
    <polygon points="102,102 94,105 102,108" fill="currentColor"/>
    <circle cx="109" cy="102" r="1.4" fill="currentColor"/>
    <path d="M128 148 L144 170 L136 172 L122 150" fill="${PAPER}" stroke-width="1.3"/>
    <!-- Chirp lines between beaks -->
    <path d="M88 114 L92 112 M87 119 L92 118" stroke-width="1"/>
  `,

  // 13. 어린아이 (Child) — Classical child portrait in collared tunic holding a pinwheel/hoop
  13: `
    <!-- Soft oval portrait frame -->
    <ellipse cx="90" cy="144" rx="52" ry="66" stroke-width="0.8" stroke-dasharray="4 3" opacity="0.45"/>
    <!-- Child head, curls & gentle face -->
    <circle cx="84" cy="108" r="16" fill="${PAPER}" stroke-width="1.6"/>
    <path d="M68 106 C66 92, 78 86, 88 88 C98 88, 102 96, 100 106 C94 98, 76 98, 68 106 Z" fill="${PAPER}" stroke-width="1.3"/>
    <circle cx="79" cy="108" r="1.3" fill="currentColor"/><circle cx="89" cy="108" r="1.3" fill="currentColor"/>
    <path d="M80 115 Q84 118 88 115" stroke-width="1.1"/>
    <!-- Collared smock & puffed sleeves -->
    <path d="M60 184 L68 128 H100 L108 184 Z" fill="${PAPER}" stroke-width="1.6"/>
    <path d="M72 126 Q84 138 96 126" fill="${PAPER}" stroke-width="1.3"/>
    <path d="M68 130 L52 154 L60 160 L70 144 M100 130 L122 146 L116 154 L98 142" fill="${PAPER}" stroke-width="1.4"/>
    <line x1="76" y1="184" x2="76" y2="208" stroke-width="1.6"/><line x1="92" y1="184" x2="92" y2="208" stroke-width="1.6"/>
    <!-- Wooden pinwheel toy held in right hand -->
    <line x1="120" y1="150" x2="132" y2="96" stroke-width="1.4"/>
    <g transform="translate(132,96)">
      <polygon points="0,0 -12,-6 -4,-14" fill="${PAPER}" stroke-width="1.1"/>
      <polygon points="0,0 6,-12 14,-4" fill="${PAPER}" stroke-width="1.1"/>
      <polygon points="0,0 12,6 4,14" fill="${PAPER}" stroke-width="1.1"/>
      <polygon points="0,0 -6,12 -14,4" fill="${PAPER}" stroke-width="1.1"/>
      <circle cx="0" cy="0" r="2.2" fill="currentColor"/>
    </g>
  `,

  // 14. 여우 (Fox) — Alert Seated Red Fox looking back with lush white-tipped brush tail
  14: `
    <line x1="30" y1="210" x2="150" y2="210" stroke-width="1"/>
    <!-- seated fox body & chest -->
    <path d="M64 208 C58 176, 64 146, 78 130 L98 132 C106 154, 108 182, 102 208 Z" fill="${PAPER}" stroke-width="1.7"/>
    <!-- White bib -->
    <path d="M78 132 C74 150, 78 164, 86 168 C94 164, 96 150, 94 132" stroke-width="1"/>
    <!-- Sharp fox head & upright ears -->
    <path d="M72 114 L68 92 L82 104 L94 104 L106 90 L104 114 L118 122 L96 132 H78 Z" fill="${PAPER}" stroke-width="1.7"/>
    <circle cx="96" cy="116" r="1.6" fill="currentColor"/>
    <circle cx="117" cy="122" r="2.2" fill="currentColor"/>
    <!-- Sweeping bushy tail with white tip -->
    <path d="M64 202 C36 202, 26 176, 40 160 C52 148, 60 164, 54 176 C48 186, 56 194, 68 194" fill="${PAPER}" stroke-width="1.8"/>
    <path d="M40 160 C46 162, 48 168, 44 172" stroke-width="1.1"/>
    <line x1="82" y1="176" x2="80" y2="208" stroke-width="1.5"/>
    <line x1="92" y1="176" x2="92" y2="208" stroke-width="1.5"/>
  `,

  // 15. 곰 (Bear) — Powerful striding European brown bear with textured fur & rocky outcrop
  15: `
    <path d="M26 208 L54 202 L128 204 L154 210" stroke-width="1.2"/>
    <!-- Massive humped bear silhouette -->
    <path d="M38 202 L42 168 C36 146, 44 118, 68 112 C80 108, 92 108, 106 116 L124 114 L138 124 L146 132 L140 140 L126 142 C126 160, 124 182, 122 204 H108 L106 176 C92 178, 76 178, 62 174 L56 202 Z" fill="${PAPER}" stroke-width="1.8"/>
    <!-- Rounded ears, eye & snout -->
    <circle cx="116" cy="112" r="6" fill="${PAPER}" stroke-width="1.5"/>
    <circle cx="128" cy="114" r="5.5" fill="${PAPER}" stroke-width="1.5"/>
    <circle cx="131" cy="126" r="1.6" fill="currentColor"/>
    <circle cx="145" cy="132" r="2.2" fill="currentColor"/>
    <!-- Fur engraving strokes -->
    <g stroke-width="0.85" opacity="0.7">
      <path d="M58 128 L66 124 M70 122 L80 120 M86 122 L96 124 M54 142 L64 140 M72 140 L84 140 M92 142 L104 144 M62 156 L74 156 M84 156 L96 156"/>
    </g>
    <line x1="78" y1="176" x2="76" y2="203" stroke-width="1.5"/>
    <line x1="96" y1="176" x2="98" y2="203" stroke-width="1.5"/>
  `,

  // 16. 별 (Stars) — Grand 8-pointed compass star surrounded by a constellation of 6 stars
  16: `
    <circle cx="90" cy="138" r="46" stroke-width="0.7" stroke-dasharray="2 3" opacity="0.5"/>
    <!-- Central 8-point North Star -->
    <polygon points="90,82 99,124 142,138 99,152 90,194 81,152 38,138 81,124" fill="${PAPER}" stroke-width="1.6"/>
    <polygon points="90,104 97,131 124,138 97,145 90,172 83,145 56,138 83,131" transform="rotate(45 90 138)" fill="${PAPER}" stroke-width="1.2"/>
    <circle cx="90" cy="138" r="6" fill="currentColor"/>
    <!-- Constellation lines & minor 4-point stars -->
    <g stroke-width="0.7" stroke-dasharray="3 3" opacity="0.55">
      <line x1="50" y1="90" x2="90" y2="82"/><line x1="130" y1="90" x2="90" y2="82"/>
      <line x1="46" y1="184" x2="90" y2="194"/><line x1="134" y1="184" x2="90" y2="194"/>
    </g>
    <path d="M50 82 V98 M42 90 H58 M130 82 V98 M122 90 H138 M46 176 V192 M38 184 H54 M134 176 V192 M126 184 H142" stroke-width="1.2"/>
    <path d="M32 214 Q90 202 148 214" stroke-width="1.1"/>
  `,

  // 17. 황새 (Stork) — Elegant white stork standing on rooftop nest among reeds
  17: `
    <!-- Rooftop nest & twigs -->
    <ellipse cx="90" cy="208" rx="42" ry="9" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M54 208 L126 208 M62 204 L118 212 M66 212 L114 204" stroke-width="0.9"/>
    <!-- Long wading legs -->
    <line x1="86" y1="158" x2="86" y2="206" stroke-width="1.6"/>
    <polyline points="94,158 106,180 82,184" stroke-width="1.5"/>
    <!-- Graceful S-neck, feathered wing & long beak -->
    <path d="M98 92 C90 92, 88 106, 98 118 C108 130, 82 126, 62 144 C72 162, 102 164, 114 148 C120 138, 116 116, 106 102" fill="${PAPER}" stroke-width="1.7"/>
    <circle cx="102" cy="92" r="8" fill="${PAPER}" stroke-width="1.6"/>
    <polygon points="110,90 142,95 110,96" fill="currentColor"/>
    <circle cx="104" cy="90" r="1.4" fill="currentColor"/>
    <!-- Black tail/wing tips -->
    <path d="M62 144 L44 156 L58 158 L50 166 L68 156" fill="currentColor" stroke-width="1"/>
    <path d="M76 138 C86 140, 96 144, 102 152" stroke-width="1"/>
  `,

  // 18. 개 (Dog) — Loyal hound seated attentively wearing studded collar
  18: `
    <line x1="32" y1="210" x2="148" y2="210" stroke-width="1.1"/>
    <!-- Hound body & haunches -->
    <path d="M54 210 C48 184, 54 156, 72 138 L98 136 C106 156, 104 182, 104 210 H92 L90 174 L74 210 Z" fill="${PAPER}" stroke-width="1.7"/>
    <!-- Noble head & floppy hound ear -->
    <path d="M76 136 L78 104 C84 94, 98 94, 106 104 L126 110 L124 122 L104 124 L98 138 Z" fill="${PAPER}" stroke-width="1.7"/>
    <path d="M84 104 C76 112, 76 126, 84 130 C90 128, 90 114, 86 104 Z" fill="${PAPER}" stroke-width="1.3"/>
    <circle cx="102" cy="108" r="1.6" fill="currentColor"/>
    <circle cx="125" cy="112" r="2.2" fill="currentColor"/>
    <!-- Studded collar -->
    <path d="M74 136 L100 139" stroke-width="3.2"/>
    <circle cx="101" cy="142" r="3" fill="${PAPER}" stroke-width="1.2"/>
    <!-- Wagging tail -->
    <path d="M52 196 C36 188, 32 170, 40 158" stroke-width="2"/>
  `,

  // 19. 탑 (Tower) — Lofty medieval stone watchtower with battlements, banner & arched lancets
  19: `
    <!-- Distant hills & clouds -->
    <path d="M26 206 Q54 188 70 200 M110 200 Q130 188 154 206" stroke-width="1"/>
    <!-- Flagpole & pennant -->
    <line x1="90" y1="68" x2="90" y2="90" stroke-width="1.4"/>
    <polygon points="90,70 112,76 90,82" fill="currentColor"/>
    <!-- Crenellated parapet -->
    <path d="M58 90 V102 H122 V90 H112 V96 H102 V90 H94 V96 H86 V90 H78 V96 H68 V90 Z" fill="${PAPER}" stroke-width="1.5"/>
    <!-- Stone tower shaft -->
    <polygon points="64,102 116,102 122,212 58,212" fill="${PAPER}" stroke-width="1.8"/>
    <!-- Masonry courses -->
    <g stroke-width="0.75" opacity="0.6">
      <line x1="63" y1="122" x2="117" y2="122"/><line x1="61" y1="158" x2="119" y2="158"/>
      <line x1="60" y1="182" x2="120" y2="182"/>
    </g>
    <!-- Lancet windows & portal -->
    <path d="M84 144 V128 A6 6 0 0 1 96 128 V144 Z" fill="currentColor"/>
    <path d="M85 174 V164 A5 5 0 0 1 95 164 V174 Z" fill="currentColor"/>
    <path d="M80 212 V192 A10 10 0 0 1 100 192 V212 Z" fill="${PAPER}" stroke-width="1.5"/>
    <line x1="90" y1="182" x2="90" y2="212" stroke-width="1"/>
    <line x1="28" y1="212" x2="152" y2="212" stroke-width="1.3"/>
  `,

  // 20. 정원 (Garden) — Wrought-iron pergola archway framing a classical tiered fountain & cypresses
  20: `
    <!-- Cypress trees flanking -->
    <path d="M38 198 C32 168, 34 132, 40 112 C46 132, 48 168, 42 198 Z" fill="${PAPER}" stroke-width="1.3"/>
    <path d="M138 198 C132 168, 134 132, 140 112 C146 132, 148 168, 142 198 Z" fill="${PAPER}" stroke-width="1.3"/>
    <!-- Classical stone arch / pavilion -->
    <path d="M50 206 V132 A40 40 0 0 1 130 132 V206" stroke-width="1.8"/>
    <path d="M56 206 V134 A34 34 0 0 1 124 134 V206" stroke-width="0.9"/>
    <!-- Tiered marble fountain & water jets -->
    <ellipse cx="90" cy="196" rx="28" ry="7" fill="${PAPER}" stroke-width="1.5"/>
    <line x1="90" y1="146" x2="90" y2="194" stroke-width="2"/>
    <path d="M72 168 Q90 178 108 168 Z" fill="${PAPER}" stroke-width="1.4"/>
    <path d="M90 144 C80 128, 68 136, 70 154 M90 144 C100 128, 112 136, 110 154 M90 144 V120" stroke-width="1.1"/>
    <line x1="26" y1="208" x2="154" y2="208" stroke-width="1.3"/>
  `,

  // 21. 산 (Mountain) — Rugged Alpine massif with shaded crags, snowcaps & clouds
  21: `
    <circle cx="132" cy="92" r="11" stroke-width="1" opacity="0.6"/>
    <!-- Distant peak -->
    <polygon points="84,208 124,116 158,208" fill="${PAPER}" stroke-width="1.6"/>
    <polyline points="113,142 120,148 126,140 135,147" stroke-width="1"/>
    <!-- Main towering peak -->
    <polygon points="22,208 76,88 128,208" fill="${PAPER}" stroke-width="1.9"/>
    <!-- Ridge divide & shaded east face -->
    <path d="M76 88 L82 128 L72 158 L84 208" stroke-width="1.3"/>
    <polyline points="59,126 68,134 76,124 85,134 93,127" stroke-width="1.1"/>
    <g stroke-width="0.8" opacity="0.65">
      <line x1="80" y1="118" x2="94" y2="132"/><line x1="82" y1="134" x2="104" y2="154"/>
      <line x1="76" y1="154" x2="112" y2="180"/><line x1="80" y1="176" x2="118" y2="200"/>
    </g>
    <line x1="20" y1="208" x2="160" y2="208" stroke-width="1.4"/>
  `,

  // 22. 갈림길 (Crossroads) — Winding country path splitting at a wooden signpost toward two horizons
  22: `
    <!-- Distant horizon hills -->
    <path d="M24 124 Q54 106 90 120 Q126 104 156 124" stroke-width="1.1"/>
    <!-- Left fork & Right fork perspective roads -->
    <path d="M72 216 C74 184, 62 156, 36 122 M90 166 C74 148, 56 132, 48 120" stroke-width="1.6"/>
    <path d="M108 216 C106 184, 118 156, 144 122 M90 166 C106 148, 124 132, 132 120" stroke-width="1.6"/>
    <!-- Wooden directional signpost at the fork -->
    <line x1="90" y1="90" x2="90" y2="166" stroke-width="2.2"/>
    <polygon points="90,98 56,98 48,104 56,110 90,110" fill="${PAPER}" stroke-width="1.4"/>
    <polygon points="90,112 124,112 132,118 124,124 90,124" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="90" cy="88" r="3" fill="currentColor"/>
    <!-- Road pebble texture -->
    <path d="M84 192 H96 M80 204 H100" stroke-width="0.8" opacity="0.6"/>
  `,

  // 23. 쥐 (Mice) — Two field mice nibbling a wedge of grain/cheese
  23: `
    <line x1="26" y1="208" x2="154" y2="208" stroke-width="1.1"/>
    <!-- Wedge of cheese / grain sack -->
    <polygon points="68,162 114,148 114,180 68,180" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="88" cy="170" r="3" stroke-width="1"/><circle cx="104" cy="164" r="2.2" stroke-width="1"/>
    <!-- Foreground mouse facing right -->
    <path d="M38 198 C38 178, 58 172, 74 182 L88 188 L74 198 Z" fill="${PAPER}" stroke-width="1.6"/>
    <circle cx="72" cy="178" r="5" fill="${PAPER}" stroke-width="1.3"/>
    <circle cx="79" cy="184" r="1.3" fill="currentColor"/>
    <path d="M38 196 C24 196, 22 212, 42 214" stroke-width="1.3"/>
    <!-- Second mouse perched right facing left -->
    <path d="M142 198 C142 178, 122 172, 106 182 L94 188 L106 198 Z" fill="${PAPER}" stroke-width="1.6"/>
    <circle cx="108" cy="178" r="5" fill="${PAPER}" stroke-width="1.3"/>
    <circle cx="101" cy="184" r="1.3" fill="currentColor"/>
    <path d="M142 196 C156 196, 158 212, 138 214" stroke-width="1.3"/>
    <!-- Whiskers -->
    <path d="M86 186 L92 183 M86 189 L92 191" stroke-width="0.8"/>
  `,

  // 24. 심장 (Heart) — Radiant Baroque heart with engraved shading & floral filigree
  24: `
    <!-- Radiating glory lines -->
    <g stroke-width="0.8" opacity="0.55">
      <line x1="90" y1="74" x2="90" y2="90"/><line x1="44" y1="96" x2="56" y2="106"/>
      <line x1="136" y1="96" x2="124" y2="106"/><line x1="32" y1="142" x2="46" y2="142"/>
      <line x1="148" y1="142" x2="134" y2="142"/>
    </g>
    <!-- Classical full heart -->
    <path d="M90 204 C44 170, 36 124, 58 104 C72 92, 86 102, 90 116 C94 102, 108 92, 122 104 C144 124, 136 170, 90 204 Z" fill="${PAPER}" stroke-width="1.9"/>
    <path d="M90 194 C54 166, 46 126, 63 111 C74 102, 85 110, 90 122" stroke-width="0.9" opacity="0.7"/>
    <!-- Woodcut shading on right lobe -->
    <g stroke-width="0.8" opacity="0.55">
      <path d="M114 114 C126 124, 126 146, 110 168 M108 122 C118 130, 118 148, 104 166"/>
    </g>
    <!-- Delicate laurel sprigs below -->
    <path d="M62 208 Q90 220 118 208" stroke-width="1.1"/>
  `,

  // 25. 반지 (Ring) — Faceted solitaire gemstone signet ring with sparkle rays
  25: `
    <!-- Brilliance rays -->
    <g stroke-width="1">
      <line x1="90" y1="72" x2="90" y2="86"/><line x1="64" y1="82" x2="74" y2="92"/>
      <line x1="116" y1="82" x2="106" y2="92"/><line x1="56" y1="104" x2="68" y2="106"/>
      <line x1="124" y1="104" x2="112" y2="106"/>
    </g>
    <!-- Gold band -->
    <circle cx="90" cy="158" r="38" fill="${PAPER}" stroke-width="1.9"/>
    <circle cx="90" cy="158" r="27" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M58 158 A32 32 0 0 0 90 190" stroke-width="0.8" opacity="0.6"/>
    <!-- Prong-set faceted diamond -->
    <polygon points="74,104 106,104 114,114 90,132 66,114" fill="${PAPER}" stroke-width="1.6"/>
    <polyline points="66,114 114,114" stroke-width="1"/>
    <polyline points="74,104 82,114 90,132 98,114 106,104" stroke-width="0.9"/>
  `,

  // 26. 책 (Book) — Clasped leather grimoire / codex with raised spine hubs & ribbon marker
  26: `
    <!-- Perspective closed folio -->
    <polygon points="48,96 124,88 134,96 134,194 58,202 48,194" fill="${PAPER}" stroke-width="1.8"/>
    <!-- Page block edges -->
    <polygon points="58,202 134,194 128,186 58,194" fill="${PAPER}" stroke-width="1.2"/>
    <line x1="58" y1="104" x2="58" y2="202" stroke-width="1.6"/>
    <!-- Spine hubs -->
    <path d="M48 116 L58 122 M48 140 L58 146 M48 164 L58 170 M48 184 L58 190" stroke-width="1.5"/>
    <!-- Embossed cover frame & centerpiece -->
    <polygon points="68,108 122,102 122,178 68,184" stroke-width="0.9"/>
    <polygon points="95,128 107,142 95,156 83,142" stroke-width="1.2"/>
    <!-- Brass lock clasp & bookmark ribbon -->
    <rect x="122" y="136" width="15" height="14" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="129" cy="143" r="1.6" fill="currentColor"/>
    <path d="M86 199 L84 218 L90 213 L96 218 L94 198" fill="${PAPER}" stroke-width="1.2"/>
  `,

  // 27. 편지 (Letter) — Wax-sealed parchment envelope with quill pen
  27: `
    <!-- Envelope -->
    <rect x="34" y="118" width="112" height="72" fill="${PAPER}" stroke-width="1.8"/>
    <polyline points="34,190 74,154 M146,190 106,154" stroke-width="1"/>
    <polygon points="34,118 90,162 146,118" fill="${PAPER}" stroke-width="1.6"/>
    <!-- Wax seal -->
    <circle cx="90" cy="160" r="9.5" fill="currentColor"/>
    <circle cx="90" cy="160" r="6.5" fill="none" stroke="${PAPER}" stroke-width="0.9"/>
    <!-- Feather quill resting diagonally above -->
    <path d="M58 112 L134 78" stroke-width="1.4"/>
    <path d="M82 101 C92 82, 118 72, 138 76 C126 92, 106 102, 82 101 Z" fill="${PAPER}" stroke-width="1.3"/>
  `,

  // 28. 신사 (Gentleman) — 19th-century gentleman in cravat, tailcoat & top hat (facing right →)
  28: `
    <ellipse cx="90" cy="144" rx="54" ry="68" stroke-width="0.8" opacity="0.4"/>
    <!-- Top hat -->
    <path d="M68 98 L70 72 H106 L108 98 Z" fill="currentColor"/>
    <path d="M58 98 H118" stroke-width="2.4"/>
    <!-- Profile head facing right -->
    <path d="M74 98 C72 114, 76 128, 88 130 L98 128 L102 120 L107 115 L102 111 L102 98 Z" fill="${PAPER}" stroke-width="1.6"/>
    <circle cx="96" cy="108" r="1.4" fill="currentColor"/>
    <path d="M97 121 H102" stroke-width="1.1"/>
    <!-- High collar, cravat & Regency lapels -->
    <path d="M48 206 C52 166, 64 144, 78 136 L98 136 C114 144, 124 166, 128 206 Z" fill="${PAPER}" stroke-width="1.8"/>
    <polygon points="78,136 90,174 102,136 94,132 84,132" fill="${PAPER}" stroke-width="1.3"/>
    <path d="M70 140 L86 178 M108 140 L92 178" stroke-width="1.4"/>
    <circle cx="90" cy="186" r="1.8" fill="currentColor"/><circle cx="90" cy="196" r="1.8" fill="currentColor"/>
  `,

  // 29. 숙녀 (Lady) — 19th-century lady with chignon coiffure, cameo collar & fan (facing left ←)
  29: `
    <ellipse cx="90" cy="144" rx="54" ry="68" stroke-width="0.8" opacity="0.4"/>
    <!-- Coiffure chignon & ribbon -->
    <circle cx="106" cy="94" r="10" fill="currentColor"/>
    <path d="M76 98 C78 82, 102 82, 106 98 C108 110, 102 122, 94 126" fill="currentColor"/>
    <!-- Profile head facing left -->
    <path d="M100 98 C102 114, 98 128, 88 130 L78 128 L75 120 L70 115 L75 111 L77 98 Z" fill="${PAPER}" stroke-width="1.6"/>
    <circle cx="81" cy="109" r="1.4" fill="currentColor"/>
    <!-- Lace-trimmed gown bodice & cameo brooch -->
    <path d="M48 206 C54 168, 66 146, 80 138 H100 C114 146, 126 168, 132 206 Z" fill="${PAPER}" stroke-width="1.8"/>
    <path d="M72 142 Q90 158 108 142" stroke-width="1.2"/>
    <ellipse cx="90" cy="148" rx="4" ry="5.5" fill="currentColor"/>
    <!-- Pleated hand fan -->
    <path d="M82 192 L58 170 A28 28 0 0 1 96 164 Z" fill="${PAPER}" stroke-width="1.3"/>
    <line x1="82" y1="192" x2="70" y2="165" stroke-width="0.8"/><line x1="82" y1="192" x2="82" y2="162" stroke-width="0.8"/>
  `,

  // 30. 백합 (Lily) — Royal Madonna Lily / Heraldic Fleur-de-Lis stem with buds & stamens
  30: `
    <!-- Stem & lance leaves -->
    <line x1="90" y1="146" x2="90" y2="214" stroke-width="2"/>
    <path d="M90 198 C66 190, 52 172, 50 156 C68 166, 82 180, 90 198 Z" fill="${PAPER}" stroke-width="1.4"/>
    <path d="M90 198 C114 190, 128 172, 130 156 C112 166, 98 180, 90 198 Z" fill="${PAPER}" stroke-width="1.4"/>
    <!-- Heraldic / Botanical 3-petal lily bloom -->
    <path d="M90 78 C74 102, 74 130, 90 148 C106 130, 106 102, 90 78 Z" fill="${PAPER}" stroke-width="1.8"/>
    <path d="M90 146 C72 118, 42 118, 40 140 C38 154, 54 158, 62 148 C68 140, 78 142, 90 148" fill="${PAPER}" stroke-width="1.7"/>
    <path d="M90 146 C108 118, 138 118, 140 140 C142 154, 126 158, 118 148 C112 140, 102 142, 90 148" fill="${PAPER}" stroke-width="1.7"/>
    <!-- Stamens & collar band -->
    <path d="M90 112 L80 94 M90 112 L100 94" stroke-width="1"/>
    <circle cx="80" cy="93" r="2" fill="currentColor"/><circle cx="100" cy="93" r="2" fill="currentColor"/>
    <rect x="78" y="146" width="24" height="6" fill="${PAPER}" stroke-width="1.4"/>
  `,

  // 31. 태양 (Sun) — Classical Sol Invictus woodcut sun with alternating straight & wavy rays
  31: `
    <!-- 8 Straight + 8 Flamboyant rays -->
    <g stroke-width="1.5">
      <line x1="90" y1="74" x2="90" y2="104"/><line x1="90" y1="184" x2="90" y2="214"/>
      <line x1="26" y1="144" x2="56" y2="144"/><line x1="124" y1="144" x2="154" y2="144"/>
      <line x1="44" y1="98" x2="66" y2="120"/><line x1="114" y1="168" x2="136" y2="190"/>
      <line x1="136" y1="98" x2="114" y2="120"/><line x1="66" y1="168" x2="44" y2="190"/>
    </g>
    <g stroke-width="1.1">
      <path d="M74 106 Q68 92 64 80 M106 106 Q112 92 116 80 M74 182 Q68 196 64 208 M106 182 Q112 196 116 208"/>
      <path d="M52 128 Q38 122 30 118 M128 128 Q142 122 150 118 M52 160 Q38 166 30 170 M128 160 Q142 166 150 170"/>
    </g>
    <!-- Solar disc with serene classical face -->
    <circle cx="90" cy="144" r="32" fill="${PAPER}" stroke-width="1.9"/>
    <circle cx="90" cy="144" r="27" stroke-width="0.8"/>
    <path d="M76 138 Q81 134 86 138 M94 138 Q99 134 104 138" stroke-width="1.2"/>
    <circle cx="81" cy="140" r="1.5" fill="currentColor"/><circle cx="99" cy="140" r="1.5" fill="currentColor"/>
    <path d="M90 138 L88 148 H92" stroke-width="1.1"/>
    <path d="M82 154 Q90 159 98 154" stroke-width="1.2"/>
  `,

  // 32. 달 (Moon) — Serene crescent moon in profile over starry nocturnal waters
  32: `
    <!-- Night stars -->
    <g stroke-width="1.1">
      <path d="M48 96 V108 M42 102 H54 M134 92 V102 M129 97 H139 M56 150 V158 M52 154 H60"/>
    </g>
    <!-- Sculpted Crescent Moon -->
    <path d="M108 84 A52 52 0 1 0 108 192 A39 48 0 1 1 108 84 Z" fill="${PAPER}" stroke-width="1.9"/>
    <!-- Subtle lunar profile & shading -->
    <path d="M72 126 L66 136 L72 140 M76 130 C78 130, 80 130, 80 132 M74 148 Q78 150 81 148" stroke-width="1"/>
    <!-- Reflected shimmer on water below -->
    <path d="M30 206 H150 M54 212 H126 M70 218 H110" stroke-width="1.1"/>
  `,

  // 33. 열쇠 (Key) — Ornate antique skeleton ward key with trefoil bow
  33: `
    <!-- Ornate trefoil bow -->
    <circle cx="90" cy="104" r="22" fill="${PAPER}" stroke-width="1.9"/>
    <circle cx="82" cy="100" r="6" stroke-width="1.2"/>
    <circle cx="98" cy="100" r="6" stroke-width="1.2"/>
    <circle cx="90" cy="112" r="6" stroke-width="1.2"/>
    <!-- Collared shaft -->
    <rect x="86" y="126" width="8" height="84" fill="${PAPER}" stroke-width="1.6"/>
    <rect x="83" y="132" width="14" height="5" fill="${PAPER}" stroke-width="1.3"/>
    <circle cx="90" cy="212" r="3.5" fill="currentColor"/>
    <!-- Intricate ward bit -->
    <path d="M94 176 H118 V204 H94 M104 176 V188 H112 M104 204 V194" stroke-width="1.6"/>
  `,

  // 34. 물고기 (Fish) — Three silver fish swimming through rippling currents & bubbles
  34: `
    <!-- Water currents & bubbles -->
    <path d="M26 98 Q58 88 90 98 T154 98 M26 206 Q58 196 90 206 T154 206" stroke-width="1"/>
    <circle cx="136" cy="116" r="3" stroke-width="1"/><circle cx="144" cy="108" r="2" stroke-width="1"/>
    <!-- Large central fish swimming right -->
    <path d="M48 144 C68 118, 108 118, 134 144 C108 170, 68 170, 48 144 Z" fill="${PAPER}" stroke-width="1.8"/>
    <polygon points="48,144 30,128 36,144 30,160" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M80 124 L68 114 L92 122 M84 164 L72 174 L94 166" fill="${PAPER}" stroke-width="1.3"/>
    <path d="M110 132 C104 140, 104 148, 110 156" stroke-width="1.2"/>
    <circle cx="118" cy="141" r="2" fill="currentColor"/>
    <path d="M72 138 Q78 144 72 150 M86 136 Q92 144 86 152 M98 138 Q103 144 98 150" stroke-width="0.9"/>
    <!-- Companion smaller fish swimming below -->
    <path d="M72 184 C86 172, 110 172, 124 184 C110 196, 86 196, 72 184 Z" fill="${PAPER}" stroke-width="1.4"/>
    <polygon points="124,184 136,175 133,184 136,193" fill="${PAPER}" stroke-width="1.3"/>
    <circle cx="84" cy="182" r="1.4" fill="currentColor"/>
  `,

  // 35. 닻 (Anchor) — Admiralty fouled anchor wrapped with heavy hemp hawser rope
  35: `
    <!-- Ring & wooden stock -->
    <circle cx="90" cy="88" r="9" fill="${PAPER}" stroke-width="1.8"/>
    <rect x="56" y="106" width="68" height="8" fill="${PAPER}" stroke-width="1.6"/>
    <!-- Iron shank & fluked arms -->
    <line x1="90" y1="97" x2="90" y2="204" stroke-width="4"/>
    <path d="M44 166 C48 194, 68 206, 90 206 C112 206, 132 194, 136 166" stroke-width="3.2"/>
    <polygon points="42,160 54,170 40,174" fill="currentColor"/>
    <polygon points="138,160 126,170 140,174" fill="currentColor"/>
    <!-- Intertwined nautical rope -->
    <path d="M84 94 C64 104, 64 134, 90 144 C116 154, 114 184, 82 192" stroke-width="2" stroke-dasharray="1 0"/>
  `,

  // 36. 십자가 (Cross) — Stepped stone Calvary cross with trefoil finials & radiant halo
  36: `
    <!-- Halo glory circle & rays -->
    <circle cx="90" cy="126" r="26" stroke-width="0.9" stroke-dasharray="3 3"/>
    <g stroke-width="0.9" opacity="0.65">
      <line x1="60" y1="96" x2="70" y2="106"/><line x1="120" y1="96" x2="110" y2="106"/>
      <line x1="60" y1="156" x2="70" y2="146"/><line x1="120" y1="156" x2="110" y2="146"/>
    </g>
    <!-- Monumental cross -->
    <polygon points="84,82 96,82 96,120 128,120 128,132 96,132 96,194 84,194 84,132 52,132 52,120 84,120" fill="${PAPER}" stroke-width="1.8"/>
    <!-- Two-tier stone pedestal -->
    <rect x="66" y="194" width="48" height="9" fill="${PAPER}" stroke-width="1.6"/>
    <rect x="52" y="203" width="76" height="10" fill="${PAPER}" stroke-width="1.7"/>
  `,
};

export function buildLenormandCardSVG(cardNum, card = {}) {
  const n = Math.max(1, Math.min(36, Number(cardNum) || 1));
  const meta = LENORMAND_DECK_META[n - 1];
  const insert = card.insert || meta.insert;
  const titleKo = card.nameKo || card.titleKo || meta.ko;
  const titleEn = card.nameEn || card.titleEn || meta.en;

  return `
    <svg viewBox="0 0 180 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(`${n} ${titleKo} ${insert}`)}">
      <!-- Outer & inner woodcut frame -->
      <rect x="5" y="5" width="170" height="290" fill="${PAPER}" stroke="currentColor" stroke-width="1.6"/>
      <rect x="9" y="9" width="162" height="282" fill="none" stroke="currentColor" stroke-width="0.75"/>
      <line x1="9" y1="45" x2="171" y2="45" stroke="currentColor" stroke-width="1"/>
      <line x1="9" y1="244" x2="171" y2="244" stroke="currentColor" stroke-width="1"/>

      <!-- Vignette framing corners inside illustration plate -->
      <g stroke="currentColor" stroke-width="0.75" fill="none" opacity="0.55">
        <polyline points="15,59 15,51 23,51"/><polyline points="157,51 165,51 165,59"/>
        <polyline points="15,230 15,238 23,238"/><polyline points="157,238 165,238 165,230"/>
      </g>

      <!-- Card number & Playing Card Insert -->
      <text x="16" y="31" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="currentColor">${String(n).padStart(2, '0')}</text>
      <text x="40" y="30" font-family="JetBrains Mono, monospace" font-size="8.5" fill="currentColor" opacity="0.6">LEN</text>
      ${renderInsertBadge(insert)}

      <!-- Bespoke Woodcut Plate -->
      <g stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
        ${LENORMAND_PLATES[n] || LENORMAND_PLATES[1]}
      </g>

      <!-- Footer Typography Plate -->
      <text x="90" y="264" text-anchor="middle" font-family="Pretendard Variable, Pretendard, sans-serif" font-size="12.5" font-weight="700" fill="currentColor">${esc(titleKo)}</text>
      <text x="90" y="280" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.8" letter-spacing="0.06em" fill="currentColor" opacity="0.78">${esc(titleEn.toUpperCase())}</text>
    </svg>
  `;
}

/* ==========================================================================
   2. BAVARIAN KIPPER CARDS (36 HANDCRAFTED BIEDERMEIER PLATES)
   ========================================================================== */

export const KIPPER_DECK_META = [
  { num: 1, ko: '남주인공', en: 'Main Male', gaze: 'right' },
  { num: 2, ko: '여주인공', en: 'Main Female', gaze: 'left' },
  { num: 3, ko: '결혼·결합', en: 'Marriage', gaze: 'front' },
  { num: 4, ko: '만남·회동', en: 'Rendezvous', gaze: 'front' },
  { num: 5, ko: '선한 신사', en: 'Good Gentleman', gaze: 'right' },
  { num: 6, ko: '선한 부인', en: 'Good Lady', gaze: 'left' },
  { num: 7, ko: '기쁜 편지', en: 'Pleasant Letter', gaze: 'front' },
  { num: 8, ko: '거짓된 인물', en: 'False Person', gaze: 'left' },
  { num: 9, ko: '변화', en: 'A Change', gaze: 'right' },
  { num: 10, ko: '여행', en: 'A Journey', gaze: 'right' },
  { num: 11, ko: '많은 재물 획득', en: 'Gain Lots of Money', gaze: 'front' },
  { num: 12, ko: '부유한 소녀', en: 'Rich Girl', gaze: 'left' },
  { num: 13, ko: '부유한 신사', en: 'Rich Good Gentleman', gaze: 'right' },
  { num: 14, ko: '슬픈 소식', en: 'Sad News', gaze: 'left' },
  { num: 15, ko: '사랑의 성취', en: 'Success in Love', gaze: 'front' },
  { num: 16, ko: '그의 생각', en: 'His Thoughts', gaze: 'left' },
  { num: 17, ko: '선물 수령', en: 'Receiving a Gift', gaze: 'front' },
  { num: 18, ko: '어린아이', en: 'A Small Child', gaze: 'right' },
  { num: 19, ko: '장례·종결', en: 'A Funeral', gaze: 'stop' },
  { num: 20, ko: '가택·저택', en: 'House', gaze: 'front' },
  { num: 21, ko: '거실', en: 'Living Room', gaze: 'front' },
  { num: 22, ko: '제복·군인 인물', en: 'Military Person', gaze: 'left' },
  { num: 23, ko: '법원', en: 'Courthouse', gaze: 'stop' },
  { num: 24, ko: '도둑·손실', en: 'Theft', gaze: 'left' },
  { num: 25, ko: '높은 영예', en: 'High Honor', gaze: 'front' },
  { num: 26, ko: '큰 행운', en: 'Great Fortune', gaze: 'right' },
  { num: 27, ko: '뜻밖의 횡재', en: 'Unexpected Money', gaze: 'front' },
  { num: 28, ko: '기대와 대기', en: 'Expectation', gaze: 'left' },
  { num: 29, ko: '감옥·고립', en: 'Prison', gaze: 'stop' },
  { num: 30, ko: '법관·중재자', en: 'Judiciary Person', gaze: 'right' },
  { num: 31, ko: '단기 병환', en: 'Short Illness', gaze: 'stop' },
  { num: 32, ko: '근심과 역경', en: 'Grief and Adversity', gaze: 'right' },
  { num: 33, ko: '암울한 생각', en: 'Gloomy Thoughts', gaze: 'front' },
  { num: 34, ko: '일·직업', en: 'Work & Occupation', gaze: 'right' },
  { num: 35, ko: '먼 길', en: 'A Long Way', gaze: 'right' },
  { num: 36, ko: '큰 희망·먼 바다', en: 'Hope, Great Water', gaze: 'front' },
];

export function formatKipperGazeBadge(gaze) {
  if (gaze === 'left') return '[← GAZE]';
  if (gaze === 'right') return '[GAZE →]';
  if (gaze === 'stop') return '[■ STOP]';
  return '[● FRONT]';
}

function renderGazeVectorStrip(gaze) {
  if (gaze === 'right') {
    return `
      <g stroke="currentColor" stroke-width="1.4" fill="none">
        <line x1="108" y1="60" x2="156" y2="60" stroke-dasharray="3 2"/>
        <polygon points="158,60 149,55.5 149,64.5" fill="currentColor" stroke="none"/>
      </g>`;
  }
  if (gaze === 'left') {
    return `
      <g stroke="currentColor" stroke-width="1.4" fill="none">
        <line x1="72" y1="60" x2="24" y2="60" stroke-dasharray="3 2"/>
        <polygon points="22,60 31,55.5 31,64.5" fill="currentColor" stroke="none"/>
      </g>`;
  }
  if (gaze === 'stop') {
    return `
      <g stroke="${CRIMSON}" stroke-width="1.3" fill="none">
        <line x1="58" y1="60" x2="82" y2="60"/><line x1="98" y1="60" x2="122" y2="60"/>
        <rect x="85.5" y="55.5" width="9" height="9" fill="${CRIMSON}" stroke="none"/>
      </g>`;
  }
  return `
    <g stroke="currentColor" stroke-width="1" fill="none" opacity="0.55">
      <line x1="68" y1="60" x2="83" y2="60"/><line x1="97" y1="60" x2="112" y2="60"/>
      <circle cx="90" cy="60" r="3" fill="currentColor" stroke="none"/>
    </g>`;
}

/* Helper for Biedermeier profile head facing dir (+1 right, -1 left) */
function profileBust({ cx = 90, cy = 112, dir = 1, beard = false, hat = 'none', hairBun = false }) {
  const f = (dx) => cx + dir * dx;
  let headgear = '';
  if (hat === 'tophat') {
    headgear = `<path d="M${f(-18)} ${cy - 12} L${f(-15)} ${cy - 36} H${f(15)} L${f(18)} ${cy - 12} Z" fill="currentColor"/><line x1="${f(-26)}" y1="${cy - 12}" x2="${f(26)}" y2="${cy - 12}" stroke-width="2.4"/>`;
  } else if (hat === 'bonnet') {
    headgear = `<path d="M${f(-16)} ${cy - 8} C${f(-18)} ${cy - 28}, ${f(12)} ${cy - 30}, ${f(20)} ${cy - 8} C${f(10)} ${cy - 14}, ${f(-6)} ${cy - 14}, ${f(-16)} ${cy - 8} Z" fill="${PAPER}" stroke-width="1.5"/>`;
  } else if (hat === 'helmet') {
    headgear = `<path d="M${f(-18)} ${cy - 10} C${f(-18)} ${cy - 28}, ${f(16)} ${cy - 28}, ${f(18)} ${cy - 10} Z" fill="currentColor"/><line x1="${cx}" y1="${cy - 26}" x2="${cx}" y2="${cy - 36}" stroke-width="2.2"/><line x1="${f(-20)}" y1="${cy - 10}" x2="${f(23)}" y2="${cy - 8}" stroke-width="2"/>`;
  } else if (hat === 'slouch') {
    headgear = `<path d="M${f(-16)} ${cy - 11} Q${cx} ${cy - 28} ${f(15)} ${cy - 11} Z" fill="currentColor"/><path d="M${f(-24)} ${cy - 10} Q${cx} ${cy - 14} ${f(25)} ${cy - 7}" stroke-width="2.2"/>`;
  } else if (hairBun) {
    headgear = `<circle cx="${f(-18)}" cy="${cy - 4}" r="8.5" fill="currentColor"/><path d="M${f(-14)} ${cy - 10} C${f(-12)} ${cy - 24}, ${f(12)} ${cy - 24}, ${f(14)} ${cy - 10}" fill="currentColor"/>`;
  } else {
    headgear = `<path d="M${f(-15)} ${cy - 6} C${f(-16)} ${cy - 24}, ${f(12)} ${cy - 24}, ${f(14)} ${cy - 10}" fill="currentColor"/>`;
  }

  const beardPath = beard
    ? `<path d="M${f(4)} ${cy + 8} C${f(16)} ${cy + 14}, ${f(14)} ${cy + 24}, ${f(2)} ${cy + 24} C${f(-4)} ${cy + 20}, ${f(-2)} ${cy + 12}, ${f(4)} ${cy + 8} Z" fill="currentColor"/>`
    : '';

  return `
    <path d="M${f(-14)} ${cy - 10} C${f(-16)} ${cy + 6}, ${f(-10)} ${cy + 18}, ${f(2)} ${cy + 18} L${f(11)} ${cy + 16} L${f(14)} ${cy + 8} L${f(19)} ${cy + 3} L${f(14)} ${cy - 2} L${f(14)} ${cy - 12} Z" fill="${PAPER}" stroke-width="1.6"/>
    <circle cx="${f(8)}" cy="${cy - 2}" r="1.5" fill="currentColor" stroke="none"/>
    ${beardPath}
    ${headgear}
  `;
}

/* ==========================================================================
   36 BESPOKE KIPPER PLATES (Viewport: x=18..162, y=68..236)
   ========================================================================== */

const KIPPER_PLATES = {
  // 01. 남주인공 (Main Male) [GAZE →] — Biedermeier gentleman in frock coat with cane looking right
  1: `
    <line x1="28" y1="224" x2="152" y2="224" stroke-width="1.1"/>
    ${profileBust({ cx: 84, cy: 106, dir: 1, hat: 'tophat' })}
    <path d="M54 222 L62 132 H104 L112 222 Z" fill="${PAPER}" stroke-width="1.8"/>
    <polygon points="74,132 88,166 100,132" fill="${PAPER}" stroke-width="1.3"/>
    <path d="M98 140 L124 164 L118 172 L94 154" fill="${PAPER}" stroke-width="1.5"/>
    <line x1="122" y1="166" x2="132" y2="224" stroke-width="1.8"/>
    <circle cx="122" cy="165" r="2.6" fill="currentColor"/>
    <line x1="84" y1="168" x2="84" y2="222" stroke-width="1.2"/>
  `,

  // 02. 여주인공 (Main Female) [← GAZE] — Biedermeier lady in bell gown holding fan looking left
  2: `
    <line x1="28" y1="224" x2="152" y2="224" stroke-width="1.1"/>
    ${profileBust({ cx: 96, cy: 106, dir: -1, hairBun: true })}
    <path d="M80 132 H108 L114 162 H74 Z" fill="${PAPER}" stroke-width="1.6"/>
    <path d="M50 222 C58 182, 68 164, 74 162 H114 C120 164, 130 182, 136 222 Z" fill="${PAPER}" stroke-width="1.8"/>
    <path d="M74 162 Q94 176 114 162 M60 208 Q94 218 126 208" stroke-width="1"/>
    <!-- Left hand holding open fan -->
    <path d="M80 138 L62 158 L68 164 L84 148" fill="${PAPER}" stroke-width="1.4"/>
    <path d="M62 160 L40 144 A22 22 0 0 1 68 136 Z" fill="${PAPER}" stroke-width="1.3"/>
  `,

  // 03. 결혼·결합 (Marriage) [● FRONT] — Two joined hands beneath laurel & interlocked rings over altar
  3: `
    <!-- Interlocked wedding rings & floral arch -->
    <path d="M40 148 A50 50 0 0 1 140 148" stroke-width="1.1" stroke-dasharray="4 3"/>
    <circle cx="80" cy="108" r="16" stroke-width="2"/>
    <circle cx="100" cy="108" r="16" stroke-width="2"/>
    <!-- Altar pedestal & clasped hands -->
    <rect x="64" y="176" width="52" height="44" fill="${PAPER}" stroke-width="1.6"/>
    <rect x="56" y="170" width="68" height="7" fill="${PAPER}" stroke-width="1.5"/>
    <line x1="90" y1="184" x2="90" y2="210" stroke-width="1.4"/><line x1="78" y1="194" x2="102" y2="194" stroke-width="1.4"/>
    <path d="M36 146 L72 146 L88 156 L74 164 L36 158 Z" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M144 146 L108 146 L92 156 L106 164 L144 158 Z" fill="${PAPER}" stroke-width="1.5"/>
    <circle cx="90" cy="154" r="8" fill="${PAPER}" stroke-width="1.5"/>
  `,

  // 04. 만남·회동 (Rendezvous) [● FRONT] — Park arbor / salon table with two facing chairs & tea service
  4: `
    <path d="M36 220 V116 A54 44 0 0 1 144 116 V220" stroke-width="1.2"/>
    <!-- Round pedestal salon table -->
    <ellipse cx="90" cy="168" rx="28" ry="8" fill="${PAPER}" stroke-width="1.7"/>
    <line x1="90" y1="176" x2="90" y2="218" stroke-width="2.2"/>
    <path d="M74 220 L90 212 L106 220" stroke-width="1.8"/>
    <!-- Teapot & two cups -->
    <ellipse cx="90" cy="158" rx="7" ry="9" fill="${PAPER}" stroke-width="1.4"/>
    <path d="M83 156 L77 152 M97 155 C102 155, 102 162, 97 162" stroke-width="1.1"/>
    <rect x="68" y="160" width="6" height="5" fill="${PAPER}" stroke-width="1.1"/>
    <rect x="106" y="160" width="6" height="5" fill="${PAPER}" stroke-width="1.1"/>
    <!-- Two facing Biedermeier chairs -->
    <path d="M46 138 V220 M46 184 H64 V220" stroke-width="1.8"/>
    <path d="M134 138 V220 M134 184 H116 V220" stroke-width="1.8"/>
    <line x1="28" y1="220" x2="152" y2="220" stroke-width="1.1"/>
  `,

  // 05. 선한 신사 (Good Gentleman) [GAZE →] — Distinguished bearded elder gentleman facing right
  5: `
    <ellipse cx="90" cy="150" rx="54" ry="66" stroke-width="0.8" opacity="0.4"/>
    ${profileBust({ cx: 84, cy: 112, dir: 1, beard: true })}
    <path d="M46 218 C52 172, 64 146, 78 138 H100 C116 148, 126 174, 130 218 Z" fill="${PAPER}" stroke-width="1.8"/>
    <!-- Broad velvet collar & pocket watch chain -->
    <polygon points="72,138 92,176 104,138" fill="${PAPER}" stroke-width="1.4"/>
    <path d="M88 184 Q104 198 116 184" stroke-width="1.2"/>
    <circle cx="116" cy="184" r="3" fill="${PAPER}" stroke-width="1.1"/>
  `,

  // 06. 선한 부인 (Good Lady) [← GAZE] — Kind elder matron in lace bonnet & shawl facing left
  6: `
    <ellipse cx="90" cy="150" rx="54" ry="66" stroke-width="0.8" opacity="0.4"/>
    ${profileBust({ cx: 96, cy: 112, dir: -1, hat: 'bonnet' })}
    <path d="M48 218 C54 172, 66 146, 80 138 H104 C118 148, 128 174, 134 218 Z" fill="${PAPER}" stroke-width="1.8"/>
    <!-- Fringed shawl & brooch -->
    <path d="M62 152 Q90 188 120 152" fill="${PAPER}" stroke-width="1.5"/>
    <circle cx="84" cy="148" r="4" fill="currentColor"/>
    <path d="M68 174 L64 182 M78 180 L76 188 M90 182 L90 190 M102 180 L104 188" stroke-width="1"/>
  `,

  // 07. 기쁜 편지 (Pleasant Letter) [● FRONT] — Carrier dove delivering wax-sealed letter over laurel
  7: `
    <!-- Dove with spread wings above -->
    <path d="M90 112 C74 96, 52 88, 38 98 C52 110, 68 116, 82 118" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M90 112 C106 96, 128 88, 142 98 C128 110, 112 116, 98 118" fill="${PAPER}" stroke-width="1.5"/>
    <circle cx="90" cy="108" r="7" fill="${PAPER}" stroke-width="1.4"/>
    <!-- Sealed letter -->
    <rect x="42" y="132" width="96" height="64" fill="${PAPER}" stroke-width="1.8"/>
    <polygon points="42,132 90,168 138,132" fill="${PAPER}" stroke-width="1.5"/>
    <circle cx="90" cy="168" r="8" fill="currentColor"/>
    <!-- Olive/flower sprigs -->
    <path d="M54 210 Q90 222 126 210" stroke-width="1.3"/>
  `,

  // 08. 거짓된 인물 (False Person) [← GAZE] — Cloaked figure looking left while hiding theater mask behind back
  8: `
    <line x1="28" y1="224" x2="152" y2="224" stroke-width="1.1"/>
    ${profileBust({ cx: 88, cy: 108, dir: -1, hat: 'slouch' })}
    <!-- Heavy dark-trimmed cape -->
    <path d="M52 222 C54 168, 66 140, 80 132 H104 C122 144, 130 176, 126 222 Z" fill="${PAPER}" stroke-width="1.8"/>
    <path d="M62 150 C82 162, 102 158, 116 146" stroke-width="1.3"/>
    <!-- Hidden smiling mask held behind back on right -->
    <ellipse cx="132" cy="176" rx="12" ry="15" fill="${PAPER}" stroke-width="1.5"/>
    <circle cx="128" cy="172" r="1.5" fill="currentColor"/><circle cx="136" cy="172" r="1.5" fill="currentColor"/>
    <path d="M127 182 Q132 186 137 182" stroke-width="1.2"/>
    <line x1="114" y1="168" x2="122" y2="174" stroke-width="1.4"/>
  `,

  // 09. 변화 (A Change) [GAZE →] — Horse-drawn moving wagon loaded with trunks rolling right
  9: `
    <line x1="22" y1="214" x2="158" y2="214" stroke-width="1.3"/>
    <!-- Stacked household trunks & furniture on wagon -->
    <rect x="40" y="132" width="38" height="24" fill="${PAPER}" stroke-width="1.5"/>
    <rect x="78" y="122" width="32" height="34" fill="${PAPER}" stroke-width="1.5"/>
    <line x1="40" y1="144" x2="78" y2="144" stroke-width="1"/>
    <!-- Wagon bed -->
    <polygon points="32,156 122,156 116,184 38,184" fill="${PAPER}" stroke-width="1.8"/>
    <line x1="120" y1="172" x2="152" y2="162" stroke-width="2"/>
    <!-- Spoked wooden wheels -->
    <circle cx="54" cy="196" r="17" fill="${PAPER}" stroke-width="1.8"/>
    <circle cx="54" cy="196" r="4" fill="currentColor"/>
    <line x1="54" y1="179" x2="54" y2="213" stroke-width="1"/><line x1="37" y1="196" x2="71" y2="196" stroke-width="1"/>
    <circle cx="102" cy="198" r="15" fill="${PAPER}" stroke-width="1.8"/>
    <circle cx="102" cy="198" r="3.5" fill="currentColor"/>
    <line x1="102" y1="183" x2="102" y2="213" stroke-width="1"/><line x1="87" y1="198" x2="117" y2="198" stroke-width="1"/>
    <!-- Motion lines behind -->
    <path d="M22 146 H34 M20 166 H30" stroke-width="1.1"/>
  `,

  // 10. 여행 (A Journey) [GAZE →] — Covered Biedermeier stagecoach advancing briskly right
  10: `
    <line x1="22" y1="214" x2="158" y2="214" stroke-width="1.3"/>
    <!-- Stagecoach cabin facing right -->
    <path d="M40 124 H104 C114 124, 118 148, 112 182 H44 C38 154, 38 134, 40 124 Z" fill="${PAPER}" stroke-width="1.8"/>
    <rect x="64" y="136" width="24" height="20" fill="${PAPER}" stroke-width="1.3"/>
    <path d="M106 138 H124 L128 164 H112" fill="${PAPER}" stroke-width="1.5"/>
    <!-- Lead horse silhouette pulling right -->
    <path d="M126 168 L142 146 L154 152 L148 164 L152 192 M134 176 L132 212" stroke-width="1.7"/>
    <line x1="114" y1="172" x2="144" y2="164" stroke-width="1.4"/>
    <!-- Wheels -->
    <circle cx="54" cy="196" r="17" fill="${PAPER}" stroke-width="1.8"/><circle cx="54" cy="196" r="4" fill="currentColor"/>
    <circle cx="102" cy="198" r="15" fill="${PAPER}" stroke-width="1.8"/><circle cx="102" cy="198" r="3.5" fill="currentColor"/>
  `,

  // 11. 많은 재물 획득 (Gain Lots of Money) [● FRONT] — Ironbound treasure chest overflowing with coins & bills
  11: `
    <!-- Radiance -->
    <g stroke-width="1" opacity="0.6">
      <line x1="90" y1="80" x2="90" y2="96"/><line x1="56" y1="88" x2="66" y2="100"/><line x1="124" y1="88" x2="114" y2="100"/>
    </g>
    <!-- Open chest lid & base -->
    <polygon points="44,136 54,104 126,104 136,136" fill="${PAPER}" stroke-width="1.7"/>
    <rect x="42" y="146" width="96" height="62" fill="${PAPER}" stroke-width="1.8"/>
    <line x1="64" y1="146" x2="64" y2="208" stroke-width="1.4"/><line x1="116" y1="146" x2="116" y2="208" stroke-width="1.4"/>
    <rect x="84" y="156" width="12" height="16" fill="${PAPER}" stroke-width="1.4"/>
    <!-- Mound of gold coins & banknotes -->
    <circle cx="64" cy="138" r="9" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="78" cy="134" r="10" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="94" cy="132" r="10" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="110" cy="136" r="9" fill="${PAPER}" stroke-width="1.4"/>
    <polygon points="96,118 128,110 132,126 100,134" fill="${PAPER}" stroke-width="1.3"/>
    <!-- Stacked coins beside chest -->
    <ellipse cx="34" cy="206" rx="9" ry="3.5" fill="${PAPER}" stroke-width="1.2"/>
    <ellipse cx="34" cy="200" rx="9" ry="3.5" fill="${PAPER}" stroke-width="1.2"/>
    <ellipse cx="146" cy="206" rx="9" ry="3.5" fill="${PAPER}" stroke-width="1.2"/>
  `,

  // 12. 부유한 소녀 (Rich Girl) [← GAZE] — Young society lady with lace parasol & pearls facing left
  12: `
    <!-- Tilted lace parasol behind shoulder -->
    <path d="M88 76 A44 44 0 0 1 150 134 Z" fill="${PAPER}" stroke-width="1.4"/>
    <line x1="78" y1="158" x2="130" y2="96" stroke-width="1.4"/>
    ${profileBust({ cx: 90, cy: 114, dir: -1, hairBun: true })}
    <!-- Pearl necklace & ruffled gown -->
    <path d="M52 220 C58 176, 68 150, 80 140 H102 C114 150, 124 176, 130 220 Z" fill="${PAPER}" stroke-width="1.8"/>
    <path d="M78 140 Q90 150 102 140" stroke-width="2" stroke-dasharray="2 3"/>
    <path d="M56 196 Q90 208 124 196 M52 210 Q90 222 128 210" stroke-width="1.1"/>
  `,

  // 13. 부유한 신사 (Rich Good Gentleman) [GAZE →] — Young banker/merchant in top hat holding coin pouch right
  13: `
    ${profileBust({ cx: 80, cy: 110, dir: 1, hat: 'tophat' })}
    <path d="M46 220 C50 174, 62 146, 74 138 H96 C108 146, 118 174, 122 220 Z" fill="${PAPER}" stroke-width="1.8"/>
    <polygon points="72,138 86,172 98,138" fill="${PAPER}" stroke-width="1.3"/>
    <!-- Extended right arm holding plump money pouch -->
    <path d="M96 148 L126 154 L124 166 L94 162" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M132 162 C122 168, 120 186, 132 190 C144 186, 142 168, 132 162 Z" fill="${PAPER}" stroke-width="1.6"/>
    <path d="M128 162 H136 M130 156 L132 162 L134 156" stroke-width="1.3"/>
  `,

  // 14. 슬픈 소식 (Sad News) [← GAZE] — Woman seated bowing left with handkerchief & opened letter on floor
  14: `
    <line x1="26" y1="220" x2="154" y2="220" stroke-width="1.1"/>
    <!-- Bowed figure leaning left on parlor table -->
    <line x1="34" y1="164" x2="78" y2="164" stroke-width="2"/>
    <line x1="44" y1="164" x2="44" y2="220" stroke-width="1.8"/>
    <circle cx="84" cy="122" r="14" fill="${PAPER}" stroke-width="1.6"/>
    <path d="M80 108 C88 102, 102 108, 102 122" fill="currentColor"/>
    <!-- Handkerchief held to eyes on left -->
    <polygon points="62,122 74,116 74,134 60,138" fill="${PAPER}" stroke-width="1.3"/>
    <path d="M76 138 H108 L124 220 H68 Z" fill="${PAPER}" stroke-width="1.8"/>
    <!-- Dropped letter on table -->
    <polygon points="36,156 58,150 64,160 42,164" fill="${PAPER}" stroke-width="1.2"/>
  `,

  // 15. 사랑의 성취 (Success in Love) [● FRONT] — Twin hearts crowned by rose wreath & paired doves
  15: `
    <!-- Rose & myrtle wreath -->
    <circle cx="90" cy="150" r="50" stroke-width="1.5" stroke-dasharray="6 3"/>
    <circle cx="90" cy="100" r="7" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="42" cy="150" r="6" fill="${PAPER}" stroke-width="1.3"/>
    <circle cx="138" cy="150" r="6" fill="${PAPER}" stroke-width="1.3"/>
    <!-- Twin overlapping hearts -->
    <path d="M78 182 C50 160, 46 132, 62 122 C70 116, 78 122, 78 130 C78 122, 86 116, 94 122 C110 132, 106 160, 78 182 Z" fill="${PAPER}" stroke-width="1.7"/>
    <path d="M104 186 C76 164, 72 136, 88 126 C96 120, 104 126, 104 134 C104 126, 112 120, 120 126 C136 136, 132 164, 104 186 Z" fill="${PAPER}" stroke-width="1.7"/>
    <!-- Ribbon bow below -->
    <path d="M70 202 L90 194 L110 202 M82 214 L90 196 L98 214" stroke-width="1.5"/>
  `,

  // 16. 그의 생각 (His Thoughts) [← GAZE] — Seated thinker gazing left into cloud medallion
  16: `
    <!-- Thought cloud on upper left -->
    <path d="M26 114 H68 A10 10 0 0 0 66 94 A14 14 0 0 0 40 90 A10 10 0 0 0 26 114 Z" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="70" cy="122" r="3.5" fill="${PAPER}" stroke-width="1.2"/>
    <circle cx="78" cy="128" r="2" fill="currentColor"/>
    <!-- Thinker facing left, chin resting on hand -->
    ${profileBust({ cx: 108, cy: 120, dir: -1 })}
    <path d="M80 220 C84 176, 94 152, 104 146 H128 L136 220 Z" fill="${PAPER}" stroke-width="1.8"/>
    <polyline points="104,178 86,168 92,138" stroke-width="1.8"/>
  `,

  // 17. 선물 수령 (Receiving a Gift) [● FRONT] — Ribboned gift box, ornate goblet & flower vase on table
  17: `
    <line x1="28" y1="208" x2="152" y2="208" stroke-width="1.6"/>
    <!-- Ribbon-tied gift box -->
    <rect x="44" y="150" width="52" height="58" fill="${PAPER}" stroke-width="1.8"/>
    <rect x="40" y="142" width="60" height="10" fill="${PAPER}" stroke-width="1.6"/>
    <line x1="70" y1="142" x2="70" y2="208" stroke-width="1.6"/>
    <line x1="44" y1="176" x2="96" y2="176" stroke-width="1.4"/>
    <path d="M70 142 C54 126, 46 138, 60 142 C66 142, 70 142, 70 142 C70 142, 86 126, 94 138 C84 144, 74 142, 70 142 Z" fill="${PAPER}" stroke-width="1.5"/>
    <!-- Ornate silver chalice beside gift -->
    <path d="M110 132 H142 C140 156, 134 166, 126 168 C118 166, 112 156, 110 132 Z" fill="${PAPER}" stroke-width="1.6"/>
    <line x1="126" y1="168" x2="126" y2="204" stroke-width="1.8"/>
    <line x1="114" y1="206" x2="138" y2="206" stroke-width="2"/>
  `,

  // 18. 어린아이 (A Small Child) [GAZE →] — Joyful child stepping right rolling a wooden hoop
  18: `
    <line x1="26" y1="220" x2="154" y2="220" stroke-width="1.1"/>
    <!-- Child facing right -->
    <circle cx="72" cy="118" r="13" fill="${PAPER}" stroke-width="1.6"/>
    <circle cx="77" cy="116" r="1.4" fill="currentColor"/>
    <path d="M60 112 C62 100, 78 100, 82 110" fill="currentColor"/>
    <path d="M54 184 L62 134 H82 L92 184 Z" fill="${PAPER}" stroke-width="1.7"/>
    <path d="M78 142 L106 156" stroke-width="1.7"/>
    <line x1="66" y1="184" x2="62" y2="220" stroke-width="1.7"/>
    <line x1="80" y1="184" x2="90" y2="220" stroke-width="1.7"/>
    <!-- Rolling wooden hoop on right -->
    <circle cx="124" cy="190" r="26" stroke-width="2"/>
    <circle cx="124" cy="190" r="22" stroke-width="0.8"/>
    <line x1="102" y1="154" x2="122" y2="174" stroke-width="1.4"/>
  `,

  // 19. 장례·종결 (A Funeral) [■ STOP] — Draped coffin catafalque, stone Latin cross & cypresses
  19: `
    <!-- Twin mourning cypresses -->
    <path d="M34 214 C28 176, 30 132, 36 106 C42 132, 44 176, 38 214 Z" fill="${PAPER}" stroke-width="1.4"/>
    <path d="M142 214 C136 176, 138 132, 144 106 C150 132, 152 176, 146 214 Z" fill="${PAPER}" stroke-width="1.4"/>
    <!-- Stone cross behind coffin -->
    <polygon points="86,88 94,88 94,108 112,108 112,116 94,116 94,154 86,154 86,116 68,116 68,108 86,108" fill="${PAPER}" stroke-width="1.6"/>
    <!-- Catafalque coffin -->
    <polygon points="48,170 64,154 116,154 132,170 126,214 54,214" fill="${PAPER}" stroke-width="1.9"/>
    <line x1="48" y1="170" x2="132" y2="170" stroke-width="1.4"/>
    <path d="M64 184 Q90 198 116 184" stroke-width="1.1"/>
    <line x1="24" y1="214" x2="156" y2="214" stroke-width="1.4"/>
  `,

  // 20. 가택·저택 (House) [● FRONT] — Stately Bavarian two-story town mansion with pediment & balcony
  20: `
    <!-- Mansard roof & central pediment -->
    <polygon points="34,122 50,94 130,94 146,122" fill="${PAPER}" stroke-width="1.7"/>
    <polygon points="68,122 90,98 112,122" fill="${PAPER}" stroke-width="1.6"/>
    <!-- Two-story stone facade -->
    <rect x="40" y="122" width="100" height="96" fill="${PAPER}" stroke-width="1.8"/>
    <line x1="40" y1="166" x2="140" y2="166" stroke-width="1.2"/>
    <!-- Upper windows -->
    <rect x="52" y="134" width="16" height="22" stroke-width="1.2"/>
    <rect x="82" y="134" width="16" height="22" stroke-width="1.2"/>
    <rect x="112" y="134" width="16" height="22" stroke-width="1.2"/>
    <!-- Balcony & arched carriage portal -->
    <rect x="74" y="158" width="32" height="8" fill="${PAPER}" stroke-width="1.3"/>
    <path d="M78 218 V184 A12 12 0 0 1 102 184 V218 Z" fill="currentColor"/>
    <rect x="52" y="178" width="16" height="22" stroke-width="1.2"/>
    <rect x="112" y="178" width="16" height="22" stroke-width="1.2"/>
    <line x1="26" y1="218" x2="154" y2="218" stroke-width="1.4"/>
  `,

  // 21. 거실 (Living Room) [● FRONT] — Biedermeier parlor interior: wall clock, framed art, armchair & rug
  21: `
    <!-- Wainscoting wall line & rug -->
    <line x1="24" y1="184" x2="156" y2="184" stroke-width="1"/>
    <ellipse cx="90" cy="216" rx="52" ry="8" fill="${PAPER}" stroke-width="1.2"/>
    <!-- Framed picture on wall -->
    <rect x="40" y="92" width="36" height="44" fill="${PAPER}" stroke-width="1.5"/>
    <rect x="45" y="97" width="26" height="34" stroke-width="0.8"/>
    <!-- Grandfather clock on right -->
    <rect x="116" y="94" width="24" height="96" fill="${PAPER}" stroke-width="1.6"/>
    <circle cx="128" cy="110" r="8" stroke-width="1.2"/>
    <polyline points="128,105 128,110 132,112" stroke-width="1"/>
    <line x1="128" y1="126" x2="128" y2="162" stroke-width="1.1"/><circle cx="128" cy="164" r="3.5" fill="currentColor"/>
    <!-- Upholstered wingback armchair center-left -->
    <path d="M54 148 C54 134, 88 134, 88 148 V184 H54 Z" fill="${PAPER}" stroke-width="1.6"/>
    <rect x="48" y="176" width="46" height="14" fill="${PAPER}" stroke-width="1.6"/>
    <line x1="54" y1="190" x2="52" y2="212" stroke-width="1.6"/><line x1="88" y1="190" x2="90" y2="212" stroke-width="1.6"/>
  `,

  // 22. 제복·군인 인물 (Military Person) [← GAZE] — Bavarian officer in spiked helmet & epaulettes facing left
  22: `
    ${profileBust({ cx: 94, cy: 112, dir: -1, hat: 'helmet' })}
    <path d="M52 220 C56 172, 68 146, 80 138 H108 C120 146, 128 172, 132 220 Z" fill="${PAPER}" stroke-width="1.8"/>
    <!-- Epaulettes & double row of brass buttons -->
    <ellipse cx="76" cy="140" rx="10" ry="5" fill="${PAPER}" stroke-width="1.5"/>
    <ellipse cx="112" cy="140" rx="10" ry="5" fill="${PAPER}" stroke-width="1.5"/>
    <g fill="currentColor" stroke="none">
      <circle cx="84" cy="154" r="2"/><circle cx="100" cy="154" r="2"/>
      <circle cx="85" cy="168" r="2"/><circle cx="99" cy="168" r="2"/>
      <circle cx="86" cy="182" r="2"/><circle cx="98" cy="182" r="2"/>
    </g>
    <!-- Cavalry saber hilt at hip -->
    <line x1="108" y1="192" x2="128" y2="222" stroke-width="2"/>
    <path d="M102 194 Q108 184 114 194" stroke-width="1.5"/>
  `,

  // 23. 법원 (Courthouse) [■ STOP] — Classical Temple of Justice facade with columns & balanced scales
  23: `
    <!-- Pediment -->
    <polygon points="28,124 90,86 152,124" fill="${PAPER}" stroke-width="1.8"/>
    <polygon points="42,120 90,93 138,120" stroke-width="0.9"/>
    <rect x="34" y="124" width="112" height="8" fill="${PAPER}" stroke-width="1.5"/>
    <!-- 4 Doric pillars & stepped stylobate -->
    <rect x="42" y="132" width="10" height="72" fill="${PAPER}" stroke-width="1.4"/>
    <rect x="128" y="132" width="10" height="72" fill="${PAPER}" stroke-width="1.4"/>
    <rect x="30" y="204" width="120" height="7" fill="${PAPER}" stroke-width="1.5"/>
    <rect x="24" y="211" width="132" height="7" fill="${PAPER}" stroke-width="1.6"/>
    <!-- Scales of Justice in center intercolumniation -->
    <line x1="90" y1="138" x2="90" y2="198" stroke-width="1.8"/>
    <line x1="66" y1="150" x2="114" y2="150" stroke-width="1.6"/>
    <path d="M66 150 L58 172 H74 Z M114 150 L106 172 H122 Z" fill="${PAPER}" stroke-width="1.3"/>
  `,

  // 24. 도둑·손실 (Theft) [← GAZE] — Sneaking thief tiptoeing left carrying slung sack
  24: `
    <line x1="26" y1="220" x2="154" y2="220" stroke-width="1.1"/>
    ${profileBust({ cx: 78, cy: 112, dir: -1, hat: 'slouch' })}
    <!-- Heavy loot sack slung over right shoulder -->
    <path d="M92 118 C118 112, 142 134, 136 164 C130 184, 102 182, 92 162 Z" fill="${PAPER}" stroke-width="1.8"/>
    <!-- Crouched striding coat & legs moving left -->
    <path d="M62 136 L98 138 L106 184 H56 Z" fill="${PAPER}" stroke-width="1.7"/>
    <polyline points="68,184 52,204 44,220" stroke-width="2"/>
    <polyline points="92,184 106,204 118,220" stroke-width="2"/>
  `,

  // 25. 높은 영예 (High Honor) [● FRONT] — Grand Maltese Star Order of Merit & laurel crown
  25: `
    <!-- Ribbons suspending the medal -->
    <polygon points="74,82 90,114 106,82 96,82 90,96 84,82" fill="${PAPER}" stroke-width="1.5"/>
    <!-- 8-point Chivalric Star Cross -->
    <polygon points="90,108 102,134 128,122 116,148 142,160 116,172 128,198 102,186 90,212 78,186 52,198 64,172 38,160 64,148 52,122 78,134" fill="${PAPER}" stroke-width="1.7"/>
    <circle cx="90" cy="160" r="16" fill="${PAPER}" stroke-width="1.6"/>
    <circle cx="90" cy="160" r="10" stroke-width="1"/>
    <!-- Crown emblem inside medallion -->
    <polygon points="83,164 83,156 87,160 90,154 93,160 97,156 97,164" fill="currentColor" stroke="none"/>
  `,

  // 26. 큰 행운 (Great Fortune) [GAZE →] — Ornate Cornucopia (Horn of Plenty) pouring coins & stars right
  26: `
    <!-- Spiraled Horn of Plenty curving from left, opening wide toward right -->
    <path d="M36 112 C28 148, 52 188, 108 184 L116 130 C74 138, 52 126, 44 104 Z" fill="${PAPER}" stroke-width="1.9"/>
    <ellipse cx="112" cy="157" rx="10" ry="27" fill="${PAPER}" stroke-width="1.7"/>
    <path d="M56 126 C50 144, 56 160, 66 168 M76 134 C72 152, 76 168, 86 178" stroke-width="1.1"/>
    <!-- Cascade of gold coins, blossoms & four-point stars pouring RIGHT -->
    <circle cx="126" cy="146" r="7" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="138" cy="160" r="8" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="128" cy="174" r="7.5" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="146" cy="184" r="7" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="134" cy="198" r="6.5" fill="${PAPER}" stroke-width="1.4"/>
    <path d="M144 128 V142 M137 135 H151 M150 148 V158 M145 153 H155" stroke-width="1.3"/>
  `,

  // 27. 뜻밖의 횡재 (Unexpected Money) [● FRONT] — Clasped vintage coin purse spilling bright coins
  27: `
    <!-- Framed coin purse -->
    <path d="M58 124 H122 L134 176 C134 194, 46 194, 46 176 Z" fill="${PAPER}" stroke-width="1.8"/>
    <path d="M64 124 V112 H116 V124" stroke-width="1.6"/>
    <circle cx="84" cy="108" r="3.5" fill="currentColor"/><circle cx="96" cy="108" r="3.5" fill="currentColor"/>
    <!-- Cascading coins below -->
    <circle cx="72" cy="198" r="8" fill="${PAPER}" stroke-width="1.5"/>
    <circle cx="90" cy="204" r="9" fill="${PAPER}" stroke-width="1.5"/>
    <circle cx="108" cy="198" r="8" fill="${PAPER}" stroke-width="1.5"/>
    <circle cx="60" cy="212" r="7" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="120" cy="212" r="7" fill="${PAPER}" stroke-width="1.4"/>
  `,

  // 28. 기대와 대기 (Expectation) [← GAZE] — Woman at open casement window looking out to the left
  28: `
    <!-- Casement window frame & curtains -->
    <rect x="30" y="88" width="120" height="128" fill="${PAPER}" stroke-width="1.8"/>
    <line x1="30" y1="198" x2="150" y2="198" stroke-width="2.2"/>
    <path d="M126 88 C120 132, 130 166, 146 198" stroke-width="1.3"/>
    <!-- Distant landscape visible on left pane -->
    <line x1="78" y1="88" x2="78" y2="198" stroke-width="1.1"/>
    <path d="M34 166 Q54 152 76 164" stroke-width="1"/>
    <circle cx="52" cy="116" r="8" stroke-width="1"/>
    <!-- Lady standing right looking wistfully left -->
    ${profileBust({ cx: 106, cy: 132, dir: -1, hairBun: true })}
    <path d="M84 198 C88 170, 96 156, 104 154 H122 C128 160, 132 176, 134 198 Z" fill="${PAPER}" stroke-width="1.7"/>
  `,

  // 29. 감옥·고립 (Prison) [■ STOP] — Heavy rusticated stone bastion with iron-barred window & shackles
  29: `
    <!-- Rusticated stone wall -->
    <rect x="32" y="88" width="116" height="130" fill="${PAPER}" stroke-width="1.9"/>
    <g stroke-width="0.8" opacity="0.55">
      <line x1="32" y1="112" x2="148" y2="112"/><line x1="32" y1="140" x2="148" y2="140"/>
      <line x1="32" y1="168" x2="148" y2="168"/><line x1="32" y1="194" x2="148" y2="194"/>
    </g>
    <!-- Recessed arched prison window with heavy iron bars -->
    <path d="M60 176 V128 A30 30 0 0 1 120 128 V176 Z" fill="${PAPER}" stroke-width="2"/>
    <line x1="75" y1="102" x2="75" y2="176" stroke-width="2.2"/>
    <line x1="90" y1="98" x2="90" y2="176" stroke-width="2.2"/>
    <line x1="105" y1="102" x2="105" y2="176" stroke-width="2.2"/>
    <line x1="60" y1="134" x2="120" y2="134" stroke-width="2"/>
    <line x1="60" y1="156" x2="120" y2="156" stroke-width="2"/>
    <!-- Iron chain & shackle hanging from sill -->
    <line x1="90" y1="176" x2="90" y2="202" stroke-width="1.8" stroke-dasharray="3 2"/>
    <circle cx="90" cy="207" r="5.5" fill="currentColor"/>
  `,

  // 30. 법관·중재자 (Judiciary Person) [GAZE →] — Magistrate in legal robe & jabot gesturing right over codex
  30: `
    ${profileBust({ cx: 76, cy: 110, dir: 1 })}
    <!-- Magistrate mortarboard / cap & legal robe -->
    <polygon points="56,96 78,88 98,96 78,102" fill="currentColor"/>
    <path d="M42 220 C46 170, 58 144, 70 136 H94 C106 144, 114 174, 118 220 Z" fill="${PAPER}" stroke-width="1.8"/>
    <!-- White jabot bands -->
    <polygon points="78,136 86,136 88,162 76,162" fill="${PAPER}" stroke-width="1.3"/>
    <!-- Raised right arm & lectern with open statute book -->
    <path d="M92 148 L124 140 L126 150 L94 160" fill="${PAPER}" stroke-width="1.5"/>
    <line x1="134" y1="168" x2="134" y2="220" stroke-width="2"/>
    <polygon points="116,168 152,160 152,170 116,178" fill="${PAPER}" stroke-width="1.5"/>
  `,

  // 31. 단기 병환 (Short Illness) [■ STOP] — Biedermeier sickbed with resting figure & medicine table
  31: `
    <!-- Headboard & footboard -->
    <line x1="34" y1="126" x2="34" y2="218" stroke-width="2.4"/>
    <line x1="146" y1="152" x2="146" y2="218" stroke-width="2.4"/>
    <!-- Pillow, resting head & quilt -->
    <ellipse cx="52" cy="158" rx="14" ry="8" fill="${PAPER}" stroke-width="1.4"/>
    <circle cx="58" cy="150" r="9" fill="${PAPER}" stroke-width="1.5"/>
    <path d="M34 166 C66 158, 108 162, 146 174 V196 H34 Z" fill="${PAPER}" stroke-width="1.8"/>
    <!-- Small bedside stand & apothecary bottle above -->
    <rect x="108" y="102" width="14" height="22" fill="${PAPER}" stroke-width="1.4"/>
    <rect x="111" y="96" width="8" height="6" fill="currentColor"/>
    <line x1="100" y1="124" x2="132" y2="124" stroke-width="1.6"/>
  `,

  // 32. 근심과 역경 (Grief and Adversity) [GAZE →] — Weary figure seated leaning right under dark cloud
  32: `
    <!-- Dark hatched cloud overhead -->
    <path d="M84 106 H148 A12 12 0 0 0 144 86 A16 16 0 0 0 110 82 A12 12 0 0 0 84 106 Z" fill="${PAPER}" stroke-width="1.5"/>
    <line x1="92" y1="98" x2="140" y2="98" stroke-width="0.9"/><line x1="98" y1="92" x2="134" y2="92" stroke-width="0.9"/>
    <!-- Seated figure facing/leaning right -->
    <rect x="40" y="182" width="34" height="36" fill="${PAPER}" stroke-width="1.5"/>
    <circle cx="88" cy="130" r="13" fill="${PAPER}" stroke-width="1.6"/>
    <circle cx="94" cy="129" r="1.4" fill="currentColor"/>
    <path d="M56 184 C58 156, 70 144, 84 144 L104 182 L100 218 H84 L82 188 H56 Z" fill="${PAPER}" stroke-width="1.8"/>
    <polyline points="80,152 104,162 96,138" stroke-width="1.6"/>
    <line x1="26" y1="218" x2="154" y2="218" stroke-width="1.2"/>
  `,

  // 33. 암울한 생각 (Gloomy Thoughts) [● FRONT] — Brooding storm clouds, lightning & tangled briars
  33: `
    <!-- Heavy layered storm clouds -->
    <path d="M26 142 H152 C160 142, 160 120, 144 116 C146 96, 120 86, 102 98 C90 80, 56 84, 50 106 C30 106, 20 126, 26 142 Z" fill="${PAPER}" stroke-width="1.9"/>
    <g stroke-width="0.9" opacity="0.75">
      <line x1="34" y1="134" x2="144" y2="134"/><line x1="38" y1="126" x2="138" y2="126"/>
      <line x1="48" y1="118" x2="128" y2="118"/><line x1="58" y1="110" x2="114" y2="110"/>
    </g>
    <!-- Jagged bolt & thorny brambles below -->
    <polyline points="94,142 80,168 96,168 82,198" stroke-width="1.8"/>
    <path d="M32 212 C58 194, 122 194, 148 212 M44 202 C72 218, 108 218, 136 202" stroke-width="1.4"/>
  `,

  // 34. 일·직업 (Work & Occupation) [GAZE →] — Craftsman hammering right at an iron anvil
  34: `
    <line x1="26" y1="220" x2="154" y2="220" stroke-width="1.3"/>
    <!-- Craftsman facing right -->
    ${profileBust({ cx: 66, cy: 112, dir: 1 })}
    <path d="M44 220 L50 138 H80 L86 220 Z" fill="${PAPER}" stroke-width="1.8"/>
    <!-- Raised arm wielding hammer toward right -->
    <polyline points="74,146 102,126 116,138" stroke-width="2"/>
    <rect x="110" y="132" width="16" height="9" transform="rotate(35 118 136)" fill="currentColor"/>
    <!-- Blacksmith anvil on timber block -->
    <polygon points="104,174 148,174 156,180 138,188 138,198 116,198 116,186" fill="currentColor"/>
    <rect x="110" y="198" width="34" height="22" fill="${PAPER}" stroke-width="1.6"/>
    <!-- Sparks -->
    <path d="M126 166 L132 158 M134 168 L142 162" stroke-width="1.1"/>
  `,

  // 35. 먼 길 (A Long Way) [GAZE →] — Avenue of poplars & long road curving far to the right horizon
  35: `
    <!-- Horizon hills & distant sun on far right -->
    <path d="M24 128 Q84 114 156 124" stroke-width="1.1"/>
    <circle cx="140" cy="104" r="10" fill="${PAPER}" stroke-width="1.3"/>
    <!-- Long perspective road sweeping from bottom-left to far-right -->
    <path d="M28 220 C58 190, 96 156, 138 124 M78 220 C98 190, 122 156, 146 124" stroke-width="1.8"/>
    <!-- Receding poplar trees -->
    <path d="M38 182 C34 156, 36 132, 40 116 C44 132, 46 156, 42 182 Z" fill="${PAPER}" stroke-width="1.3"/>
    <path d="M74 158 C71 140, 72 122, 75 112 C78 122, 79 140, 77 158 Z" fill="${PAPER}" stroke-width="1.2"/>
    <path d="M106 140 C104 128, 105 116, 107 108 C109 116, 110 128, 108 140 Z" fill="${PAPER}" stroke-width="1.1"/>
    <!-- Milestone stone -->
    <path d="M108 214 V196 A6 6 0 0 1 120 196 V214 Z" fill="${PAPER}" stroke-width="1.4"/>
  `,

  // 36. 큰 희망·먼 바다 (Hope, Great Water) [● FRONT] — Radiant sun rising over open sea, sailboat & anchor
  36: `
    <!-- Rising sun & rays over horizon -->
    <path d="M58 156 A32 32 0 0 1 122 156" fill="${PAPER}" stroke-width="1.7"/>
    <g stroke-width="1.1">
      <line x1="90" y1="88" x2="90" y2="116"/><line x1="54" y1="102" x2="68" y2="122"/>
      <line x1="126" y1="102" x2="112" y2="122"/><line x1="36" y1="132" x2="54" y2="140"/>
      <line x1="144" y1="132" x2="126" y2="140"/>
    </g>
    <line x1="22" y1="156" x2="158" y2="156" stroke-width="1.6"/>
    <!-- Distant ship on left & Anchor of Hope in foreground right -->
    <polygon points="44,154 54,134 54,154" fill="${PAPER}" stroke-width="1.2"/>
    <path d="M32 174 Q58 166 84 174 T136 174 M28 192 Q58 184 88 192 T148 192 M36 210 Q66 204 96 210 T144 210" stroke-width="1.2"/>
    <!-- Small anchor emblem -->
    <circle cx="128" cy="176" r="4" fill="${PAPER}" stroke-width="1.3"/>
    <line x1="128" y1="180" x2="128" y2="212" stroke-width="1.8"/>
    <line x1="118" y1="188" x2="138" y2="188" stroke-width="1.5"/>
    <path d="M114 202 A14 12 0 0 0 142 202" stroke-width="1.6"/>
  `,
};

export function buildKipperCardSVG(cardNum, card = {}) {
  const n = Math.max(1, Math.min(36, Number(cardNum) || 1));
  const meta = KIPPER_DECK_META[n - 1];
  const rawGaze = card.gaze || meta.gaze;
  const gaze = rawGaze === 'center' ? 'front' : rawGaze;
  const gazeBadge = formatKipperGazeBadge(gaze);
  const titleKo = card.nameKo || card.titleKo || meta.ko;
  const titleEn = card.nameEn || card.titleEn || meta.en;
  const badgeColor = gaze === 'stop' ? CRIMSON : 'currentColor';

  return `
    <svg viewBox="0 0 180 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(`${n} ${titleKo} ${gazeBadge}`)}">
      <!-- Outer & inner copperplate frame -->
      <rect x="5" y="5" width="170" height="290" fill="${PAPER}" stroke="currentColor" stroke-width="1.6"/>
      <rect x="9" y="9" width="162" height="282" fill="none" stroke="currentColor" stroke-width="0.75"/>
      <line x1="9" y1="45" x2="171" y2="45" stroke="currentColor" stroke-width="1"/>
      <line x1="9" y1="244" x2="171" y2="244" stroke="currentColor" stroke-width="1"/>

      <!-- Header index & Gaze Vector Badge -->
      <text x="16" y="31" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="currentColor">${String(n).padStart(2, '0')}</text>
      <text x="40" y="30" font-family="JetBrains Mono, monospace" font-size="8.5" fill="currentColor" opacity="0.6">KIP</text>
      <rect x="96" y="14" width="69" height="23" fill="${PAPER}" stroke="${badgeColor}" stroke-width="1"/>
      <text x="130.5" y="29.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.8" font-weight="700" fill="${badgeColor}">${esc(gazeBadge)}</text>

      <!-- Subtle Directional Sightline Bar -->
      ${renderGazeVectorStrip(gaze)}

      <!-- Bespoke Biedermeier Copperplate Scene -->
      <g stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
        ${KIPPER_PLATES[n] || KIPPER_PLATES[1]}
      </g>

      <!-- Footer Typography Plate -->
      <text x="90" y="264" text-anchor="middle" font-family="Pretendard Variable, Pretendard, sans-serif" font-size="12.2" font-weight="700" fill="currentColor">${esc(titleKo)}</text>
      <text x="90" y="280" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" letter-spacing="0.05em" fill="currentColor" opacity="0.78">${esc(titleEn.toUpperCase())}</text>
    </svg>
  `;
}

/* ==========================================================================
   3. CLASSICAL PLAYING CARDS (52 + 2 JOKERS)
   ========================================================================== */

const PIP_LAYOUTS = {
  1: [[90, 150]],
  2: [[90, 108], [90, 192]],
  3: [[90, 98], [90, 150], [90, 202]],
  4: [[60, 108], [120, 108], [60, 192], [120, 192]],
  5: [[58, 104], [122, 104], [90, 150], [58, 196], [122, 196]],
  6: [[58, 98], [122, 98], [58, 150], [122, 150], [58, 202], [122, 202]],
  7: [[58, 94], [122, 94], [90, 122], [58, 154], [122, 154], [58, 206], [122, 206]],
  8: [[58, 92], [122, 92], [58, 130], [122, 130], [58, 168], [122, 168], [58, 208], [122, 208]],
  9: [[56, 90], [124, 90], [56, 128], [124, 128], [90, 150], [56, 172], [124, 172], [56, 210], [124, 210]],
  10: [[56, 88], [124, 88], [90, 110], [56, 134], [124, 134], [56, 168], [124, 168], [90, 190], [56, 212], [124, 212]],
};

function suitVectorPath(suit, cx, cy, scale = 1, color = 'currentColor') {
  const s = scale;
  if (suit === 'H' || suit === '♥') {
    return `<path transform="translate(${cx},${cy}) scale(${s})" d="M0 10 C-12 0, -12 -10, -5 -10 C-1 -10, 0 -6, 0 -5 C0 -6, 1 -10, 5 -10 C12 -10, 12 0, 0 10 Z" fill="${color}" stroke="none" />`;
  }
  if (suit === 'D' || suit === '♦') {
    return `<polygon transform="translate(${cx},${cy}) scale(${s})" points="0,-12 9,0 0,12 -9,0" fill="${color}" stroke="none" />`;
  }
  if (suit === 'C' || suit === '♣') {
    return `<g transform="translate(${cx},${cy}) scale(${s})" fill="${color}" stroke="none">
      <circle cx="0" cy="-6" r="4.8" /><circle cx="-5.5" cy="2" r="4.8" /><circle cx="5.5" cy="2" r="4.8" />
      <path d="M0 3 L-3 11 H3 Z" />
    </g>`;
  }
  return `<g transform="translate(${cx},${cy}) scale(${s})" fill="${color}" stroke="none">
    <path d="M0 -12 C-12 -1, -11 7, -4 7 C-1 7, 0 4, 0 4 C0 4, 1 7, 4 7 C11 7, 12 -1, 0 -12 Z" />
    <path d="M0 5 L-3.5 12 H3.5 Z" />
  </g>`;
}

export function buildPlayingCardSVG(card = {}) {
  const rank = String(card.rank || 'A').toUpperCase();
  const rawSuit = String(card.suit || '♠').toLowerCase();
  const suitSymbol =
    rawSuit === 's' || rawSuit === 'spades' || rawSuit === '♠'
      ? '♠'
      : rawSuit === 'h' || rawSuit === 'hearts' || rawSuit === '♥'
      ? '♥'
      : rawSuit === 'd' || rawSuit === 'diamonds' || rawSuit === '♦'
      ? '♦'
      : rawSuit === 'c' || rawSuit === 'clubs' || rawSuit === '♣'
      ? '♣'
      : card.suit || '♠';

  if (rank.startsWith('JOKER')) {
    const isRed = Boolean(card.isRedJoker || rawSuit === 'red');
    const ink = isRed ? CRIMSON : 'currentColor';
    const label = isRed ? 'RED JOKER' : 'BLACK JOKER';
    return `
      <svg viewBox="0 0 180 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}">
        <rect x="5" y="5" width="170" height="290" fill="${PAPER}" stroke="currentColor" stroke-width="1.6" />
        <rect x="11" y="11" width="158" height="278" fill="none" stroke="currentColor" stroke-width="0.75" />
        <g stroke="${ink}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="90,88 104,128 146,128 112,152 124,194 90,168 56,194 68,152 34,128 76,128" fill="${PAPER}" />
          <circle cx="90" cy="146" r="14" />
        </g>
        <text x="18" y="34" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="${ink}">★ JKR</text>
        <text x="90" y="264" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="${ink}">${esc(label)}</text>
      </svg>
    `;
  }

  const isRedSuit = suitSymbol === '♥' || suitSymbol === '♦';
  const ink = isRedSuit ? CRIMSON : 'currentColor';
  const numVal = rank === 'A' ? 1 : parseInt(rank, 10);
  let bodyMarkup = '';

  if (numVal >= 1 && numVal <= 10) {
    const coords = PIP_LAYOUTS[numVal] || PIP_LAYOUTS[1];
    const sc = numVal === 1 ? 2.4 : numVal <= 4 ? 1.25 : 0.95;
    bodyMarkup = coords.map(([x, y]) => suitVectorPath(suitSymbol, x, y, sc, ink)).join('');
  } else {
    bodyMarkup = `
      <rect x="38" y="58" width="104" height="184" stroke="currentColor" stroke-width="1.1" fill="none" />
      <line x1="38" y1="150" x2="142" y2="150" stroke="currentColor" stroke-width="0.9" stroke-dasharray="3 3" />
      ${suitVectorPath(suitSymbol, 90, 106, 1.85, ink)}
      <text x="90" y="206" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="36" font-weight="700" fill="${ink}" stroke="none">${esc(rank)}</text>
    `;
  }

  return `
    <svg viewBox="0 0 180 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(`${rank}${suitSymbol}`)}">
      <rect x="5" y="5" width="170" height="290" fill="${PAPER}" stroke="currentColor" stroke-width="1.6" />
      <rect x="10" y="10" width="160" height="280" fill="none" stroke="currentColor" stroke-width="0.7" opacity="0.55" />
      ${bodyMarkup}
      <text x="16" y="30" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="${ink}">${esc(rank)}${esc(suitSymbol)}</text>
      <g transform="rotate(180 90 150)">
        <text x="16" y="30" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="${ink}">${esc(rank)}${esc(suitSymbol)}</text>
      </g>
    </svg>
  `;
}

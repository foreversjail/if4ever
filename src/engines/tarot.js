/**
 * [01] 웨이트 타로 (Rider-Waite-Smith Tarot — 78-Card Golden Dawn & 1909 PCS Lossless Engine)
 * Route: #/tarot
 *
 * Includes:
 *  - Complete 78-card Master DB (22 Major Arcana + 56 Minor Arcana: 4 Aces, 36 Decan Pips, 16 Courts)
 *  - Golden Dawn astrological/decan rulerships, 4 Elements, Hebrew letters & Tree of Life paths
 *  - 1909 Pamela Colman Smith visual iconography & Upright/Reversed core meanings
 *  - Spreads: One Card, Three Card (Past/Present/Future & Situation/Action/Outcome),
 *             Celtic Cross (10), Horseshoe (7), Relationship (5), Either/Or Choice (5)
 *  - Automatic Elemental Dignities (adjacent + triadic flanking) & Numerology/Arcana distribution
 *  - Workspace Slot UI: Spread dropdown, RWS ⇄ SVG quick switch, per-position Manual Input
 */

import { createSeededRng } from '../core/entropy.js';
import { formatRitualTimestamp } from '../core/state.js';

export const TAROT_SPREADS = [
  {
    id: 'three-ppf',
    nameKo: '쓰리카드 — 과거·현재·미래 (3장)',
    nameEn: 'Three Card — Past / Present / Future',
    positions: [
      { idx: 1, role: '과거 / 근본 원인 (Past & Root Cause)' },
      { idx: 2, role: '현재 / 핵심 국면 (Present & Core State)' },
      { idx: 3, role: '미래 / 귀결 방향 (Future & Trajectory)' },
    ],
  },
  {
    id: 'three-sar',
    nameKo: '쓰리카드 — 상황·행동·결과 (3장)',
    nameEn: 'Three Card — Situation / Action / Outcome',
    positions: [
      { idx: 1, role: '상황 진단 (Current Situation)' },
      { idx: 2, role: '요구되는 행동·조언 (Recommended Action)' },
      { idx: 3, role: '예상 결과 (Projected Outcome)' },
    ],
  },
  {
    id: 'one-card',
    nameKo: '원카드 — 단일 핵심 신탁 (1장)',
    nameEn: 'Single Card — Core Essence',
    positions: [
      { idx: 1, role: '핵심 본질·즉답 징조 (Core Oracle Essence)' },
    ],
  },
  {
    id: 'celtic-cross',
    nameKo: '켈틱 크로스 — 정통 10장 배열 (10장)',
    nameEn: 'Traditional Celtic Cross (10 Cards)',
    positions: [
      { idx: 1, role: '현재의 핵심 상황 (The Significator / Present Cover)' },
      { idx: 2, role: '교차하는 장애물·당면 과제 (The Crossing Challenge)' },
      { idx: 3, role: '의식적 목표·최선의 이상 (Crowning Conscious Goal)' },
      { idx: 4, role: '무의식적 기반·심층 뿌리 (Beneath / Root Foundation)' },
      { idx: 5, role: '지나간 과거의 영향 (Behind / Recent Past)' },
      { idx: 6, role: '다가오는 가까운 미래 (Before / Near Future)' },
      { idx: 7, role: '질문자 자신의 태도·내적 위치 (Self & Attitude)' },
      { idx: 8, role: '외부 환경·타인의 시선과 개입 (Environment & Others)' },
      { idx: 9, role: '내면의 희망과 두려움 (Hopes & Fears)' },
      { idx: 10, role: '최종 종합 귀결 (Final Outcome)' },
    ],
  },
  {
    id: 'horseshoe',
    nameKo: '호스슈 — 말발굽 7장 전개 (7장)',
    nameEn: 'Horseshoe Spread (7 Cards)',
    positions: [
      { idx: 1, role: '과거의 배경 동인 (Past Influences)' },
      { idx: 2, role: '현재 당면 현실 (Present Circumstances)' },
      { idx: 3, role: '보이지 않는 숨은 변수 (Hidden Influences)' },
      { idx: 4, role: '극복해야 할 핵심 장애물 (Obstacles & Friction)' },
      { idx: 5, role: '주변 인물·외부 환경의 태도 (External Attitudes)' },
      { idx: 6, role: '취해야 할 최선의 행동 지침 (Best Course of Action)' },
      { idx: 7, role: '최종 전망 및 결과 (Probable Outcome)' },
    ],
  },
  {
    id: 'relationship-5',
    nameKo: '관계 투시 스프레드 (5장)',
    nameEn: 'Relationship Mirror Spread (5 Cards)',
    positions: [
      { idx: 1, role: '질문자의 시선과 속마음 (Querent Mind & Stance)' },
      { idx: 2, role: '상대방의 시선과 속마음 (Partner Mind & Stance)' },
      { idx: 3, role: '두 사람을 잇는 현재 유대·현실 (Current Bond)' },
      { idx: 4, role: '관계의 갈등 요인·해결 과제 (Friction & Shadow)' },
      { idx: 5, role: '관계의 향후 흐름과 귀결 (Future Relational Flow)' },
    ],
  },
  {
    id: 'choice-5',
    nameKo: '양자택일 A vs B 스프레드 (5장)',
    nameEn: 'Either/Or Decision Spread (5 Cards)',
    positions: [
      { idx: 1, role: '현재 갈림길의 본질과 질문자 상태 (Crossroads Core)' },
      { idx: 2, role: '선택지 A를 택했을 때의 전개 과정 (Path A Process)' },
      { idx: 3, role: '선택지 A의 최종 결과 (Path A Outcome)' },
      { idx: 4, role: '선택지 B를 택했을 때의 전개 과정 (Path B Process)' },
      { idx: 5, role: '선택지 B의 최종 결과 (Path B Outcome)' },
    ],
  },
  {
    id: 'free-spread',
    nameKo: '자유 스프레드 — 카드 수·자리 직접 입력 (1~12장)',
    nameEn: 'Free Spread — Custom Count & Position Roles (1–12 Cards)',
    isFreeSpread: true,
    positions: [],
  },
];

export const TAROT_FREE_MIN_CARDS = 1;
export const TAROT_FREE_MAX_CARDS = 12;

const freeSpreadRevealSession = {
  sessionKey: '',
  revealedSet: new Set(),
};

function makeFreeSessionKey(seed, count) {
  return `${String(seed ?? '')}::${Number(count) || 3}`;
}

export function clampFreeCardCount(raw) {
  const n = Math.trunc(Number(raw));
  if (!Number.isFinite(n)) return 3;
  return Math.max(TAROT_FREE_MIN_CARDS, Math.min(TAROT_FREE_MAX_CARDS, n));
}

export function normalizeFreeLabels(rawLabels) {
  const src = Array.isArray(rawLabels) ? rawLabels : [];
  return Array.from({ length: TAROT_FREE_MAX_CARDS }, (_, i) => String(src[i] ?? ''));
}

export function getTarotFreeRevealedIndices(seed, count) {
  const key = makeFreeSessionKey(seed, count);
  if (freeSpreadRevealSession.sessionKey !== key) {
    return [];
  }
  const limit = clampFreeCardCount(count);
  return Array.from(freeSpreadRevealSession.revealedSet)
    .filter((idx) => idx >= 0 && idx < limit)
    .sort((a, b) => a - b);
}

export function setTarotFreeCardRevealed(seed, count, index, revealed = true) {
  const limit = clampFreeCardCount(count);
  const key = makeFreeSessionKey(seed, limit);
  if (freeSpreadRevealSession.sessionKey !== key) {
    freeSpreadRevealSession.sessionKey = key;
    freeSpreadRevealSession.revealedSet = new Set();
  }
  if (index >= 0 && index < limit) {
    if (revealed) freeSpreadRevealSession.revealedSet.add(index);
    else freeSpreadRevealSession.revealedSet.delete(index);
  }
}

export function setAllTarotFreeCardsRevealed(seed, count, revealed = true) {
  const limit = clampFreeCardCount(count);
  const key = makeFreeSessionKey(seed, limit);
  freeSpreadRevealSession.sessionKey = key;
  freeSpreadRevealSession.revealedSet = revealed
    ? new Set(Array.from({ length: limit }, (_, i) => i))
    : new Set();
}

/* ==========================================================================
   78-CARD LOSSLESS MASTER DATABASE (MAJOR 22 + MINOR 56)
   ========================================================================== */

const MAJOR_DB = [
  {
    code: 'ar00', num: 0, numeral: '0', arcana: 'major',
    nameKo: '0. 광대', nameEn: 'The Fool',
    numerology: '0 (무한 잠재력 · 경계 이전의 순수 영혼 · 원초적 자유)',
    astro: '🜁 천왕성(♅ Uranus) / 공기 원소 — 자유로운 영의 숨결',
    elementKey: 'Air', element: '공기 (Air · 🜁)',
    hebrewPath: 'א 알레프(Aleph, 황소) · 생명나무 제11경로 (케테르 ↔ 호크마)',
    iconography: '벼랑 끝에서 하늘을 우러르는 청년, 왼손의 순결한 백장미, 어깨에 멘 경험의 보따리, 발치에서 경고하듯 짖는 흰 개, 황금빛 태양과 설산',
    upright: '순수한 출발, 모험, 미지의 도약, 자유분방함, 고정관념 탈피, 신뢰에 기반한 첫걸음',
    reversed: '무모한 경솔함, 계획 없는 일탈, 현실 도피, 부주의로 인한 실족, 시작에 대한 주저',
  },
  {
    code: 'ar01', num: 1, numeral: 'I', arcana: 'major',
    nameKo: 'I. 마법사', nameEn: 'The Magician',
    numerology: '1 (창조적 의지 · 단일 초점 · 현현의 시초)',
    astro: '☿ 수성(Mercury) — 지성·언어·연금술적 매개자',
    elementKey: 'Air', element: '공기 (Air · 🜁)',
    hebrewPath: 'ב 베트(Beth, 집) · 생명나무 제12경로 (케테르 ↔ 비나)',
    iconography: '하늘과 땅을 잇는 지팡이(As above, so below), 머리 위 무한대(∞) 뫼비우스 고리, 탁자 위 4원소 성물(완드·컵·소드·펜타클), 붉은 장미와 흰 백합 정원',
    upright: '주도적 창조력, 능숙한 수완, 자원 통합, 명확한 의지 관철, 언변과 기술 발휘',
    reversed: '기만과 술수, 재능의 오남용, 산만한 집중력, 허세, 실행력 부재의 공언',
  },
  {
    code: 'ar02', num: 2, numeral: 'II', arcana: 'major',
    nameKo: 'II. 여사제', nameEn: 'The High Priestess',
    numerology: '2 (이원성의 균형 · 수용적 직관 · 베일 뒤의 비의)',
    astro: '☽ 달(Moon) — 무의식·기억·침묵의 직관',
    elementKey: 'Water', element: '물 (Water · 🜄)',
    hebrewPath: 'ג 김멜(Gimel, 낙타) · 생명나무 제13경로 (케테르 ↔ 티파레트)',
    iconography: '흑기둥 보아즈(B)와 백기둥 야킨(J) 사이의 여사제, 석류와 종려나무 장막, 무릎 위 토라(TORA) 두루마리, 발치의 초승달과 푸른 물결 자락',
    upright: '예리한 직관, 숨겨진 진실, 신비적 통찰, 내면 성찰, 행동보다 관조와 비밀 유지',
    reversed: '직관의 차단, 표면적 지식에 매몰됨, 비밀의 누설, 감정적 폐쇄성, 억압된 불안',
  },
  {
    code: 'ar03', num: 3, numeral: 'III', arcana: 'major',
    nameKo: 'III. 여황제', nameEn: 'The Empress',
    numerology: '3 (생명력의 결실 · 풍요로운 결합 · 모성적 창조)',
    astro: '♀ 금성(Venus) — 사랑·미·자연의 번성',
    elementKey: 'Earth', element: '흙 (Earth · 🜃)',
    hebrewPath: 'ד 달레트(Daleth, 문) · 생명나무 제14경로 (호크마 ↔ 비나)',
    iconography: '12별 왕관을 쓴 여황제, 석류 문양 드레스, 금성(♀) 각인 하트 방패, 무르익은 황금 밀밭과 울창한 삼나무 숲을 흐르는 폭포수',
    upright: '물질적·정서적 풍요, 다산과 창작의 결실, 감각적 기쁨, 돌봄과 포용, 자연스러운 성장',
    reversed: '과잉보호, 나태와 탐닉, 창조적 고갈, 물질적 낭비, 감정적 의존성',
  },
  {
    code: 'ar04', num: 4, numeral: 'IV', arcana: 'major',
    nameKo: 'IV. 황제', nameEn: 'The Emperor',
    numerology: '4 (질서와 구조 · 세속적 권위 · 견고한 통치)',
    astro: '♈ 양자리(Aries) — 개척적 통솔력·주권·질서 수립',
    elementKey: 'Fire', element: '불 (Fire · 🜂)',
    hebrewPath: 'ה 헤(Heh, 창문) · 생명나무 제15경로 (호크마 ↔ 티파레트)',
    iconography: '숫양 머리 조각이 새겨진 석재 옥좌, 오른손의 앙크(생명 십자) 홀과 왼손의 황금 보주, 붉은 망토 아래의 강철 갑옷, 뒤편의 험준한 바위 산맥',
    upright: '확고한 권위, 체계와 규율, 책임감 있는 리더십, 현실적 안정 구축, 경계와 방어',
    reversed: '독선과 권위주의, 경직된 통제욕, 융통성 결여, 무책임하거나 유약한 지배력',
  },
  {
    code: 'ar05', num: 5, numeral: 'V', arcana: 'major',
    nameKo: 'V. 교황', nameEn: 'The Hierophant',
    numerology: '5 (전통과 교의 · 영적 가교 · 사회적 규범 전수)',
    astro: '♉ 황소자리(Taurus) — 정통 학문·제도·불변의 가치',
    elementKey: 'Earth', element: '흙 (Earth · 🜃)',
    hebrewPath: 'ו 바브(Vav, 못) · 생명나무 제16경로 (호크마 ↔ 헤세드)',
    iconography: '삼중관과 삼중 십자장을 든 교황, 회색 석조 기둥, 발치에 교차된 천국과 지상의 두 열쇠, 장미·백합 법의를 입고 무릎 꿇은 두 제자',
    upright: '전통과 정석 준수, 스승·멘토의 조언, 공인된 기관·학업·결혼, 도덕적 신념과 연대',
    reversed: '독단적 도그마, 낡은 관습에 대한 반발, 비정통적 해법 모색, 위선적 권위',
  },
  {
    code: 'ar06', num: 6, numeral: 'VI', arcana: 'major',
    nameKo: 'VI. 연인', nameEn: 'The Lovers',
    numerology: '6 (조화와 선택 · 대극의 합일 · 가치관의 결단)',
    astro: '♊ 쌍둥이자리(Gemini) — 이원성의 교감·식별·선택',
    elementKey: 'Air', element: '공기 (Air · 🜁)',
    hebrewPath: 'ז 자인(Zayin, 검) · 생명나무 제17경로 (비나 ↔ 티파레트)',
    iconography: '대천사 라파엘의 축복 아래 선 남녀, 여성 뒤 선악과 나무와 뱀, 남성 뒤 12불꽃 생명나무, 중앙에 솟은 통섭의 산',
    upright: '깊은 사랑과 파트너십, 가치관에 부합하는 중대 선택, 조화로운 결합, 진심 어린 교감',
    reversed: '선택의 갈등과 우유부단, 관계의 불협화음, 유혹에 흔들림, 가치관 충돌',
  },
  {
    code: 'ar07', num: 7, numeral: 'VII', arcana: 'major',
    nameKo: 'VII. 전차', nameEn: 'The Chariot',
    numerology: '7 (의지의 승리 · 상반된 본능의 통어 · 전진 돌파)',
    astro: '♋ 게자리(Cancer) — 성벽의 수호와 단호한 원정',
    elementKey: 'Water', element: '물 (Water · 🜄)',
    hebrewPath: 'ח 헤트(Cheth, 울타리) · 생명나무 제18경로 (비나 ↔ 게부라)',
    iconography: '별빛 천개 아래 초승달 견장을 찬 전사, 고삐 없이 의지만으로 통제하는 흑백 스핑크스 두 마리, 날개 달린 태양 원반과 성채 배경',
    upright: '강력한 추진력, 난관 돌파와 승리, 자기 통제, 목표 지향적 질주, 원정·이동 성취',
    reversed: '방향 상실과 폭주, 상충하는 욕망에 휘둘림, 지연·제동, 과도한 공격성',
  },
  {
    code: 'ar08', num: 8, numeral: 'VIII', arcana: 'major',
    nameKo: 'VIII. 힘', nameEn: 'Strength',
    numerology: '8 (내면의 용기 · 부드러움이 강함을 제압함 · 인내)',
    astro: '♌ 사자자리(Leo) — 고귀한 심장·야성의 승화',
    elementKey: 'Fire', element: '불 (Fire · 🜂)',
    hebrewPath: 'ט 테트(Teth, 뱀) · 생명나무 제19경로 (헤세드 ↔ 게부라)',
    iconography: '머리 위 무한대(∞) 표식을 띄운 백의의 여인이 사나운 붉은 사자의 입을 맨손으로 부드럽게 어루만져 길들이는 장면, 꽃 화관과 허리띠',
    upright: '외유내강의 인내, 본능과 두려움의 승화, 흔들림 없는 자존감, 자비로운 설득력',
    reversed: '자기 의심과 무기력, 감정·분노 조절 실패, 억지스러운 강압, 소진된 기력',
  },
  {
    code: 'ar09', num: 9, numeral: 'IX', arcana: 'major',
    nameKo: 'IX. 은둔자', nameEn: 'The Hermit',
    numerology: '9 (내적 완성 · 고독한 진리 탐구 · 성숙한 성찰)',
    astro: '♍ 처녀자리(Virgo) — 치밀한 분별·고독한 등불·정화',
    elementKey: 'Earth', element: '흙 (Earth · 🜃)',
    hebrewPath: 'י 요드(Yod, 손) · 생명나무 제20경로 (헤세드 ↔ 티파레트)',
    iconography: '눈 덮인 정상에서 회색 망토를 두른 노인이 오른손에 육망성(솔로몬의 별)이 빛나는 등불을 높이 들고 왼손의 지팡이에 의지해 아래를 비추는 모습',
    upright: '깊은 사색과 성찰, 자발적 고독, 내면의 지혜 발견, 신중한 검토, 영적 길잡이',
    reversed: '고립과 소외, 지나친 염세주의·편협함, 조언 거부, 현실 회피적 은둔',
  },
  {
    code: 'ar10', num: 10, numeral: 'X', arcana: 'major',
    nameKo: 'X. 운명의 수레바퀴', nameEn: 'Wheel of Fortune',
    numerology: '10 / 1 (주기의 대전환 · 카르마의 순환 · 새로운 장)',
    astro: '♃ 목성(Jupiter) — 확장·섭리·운명적 기회와 순환',
    elementKey: 'Fire', element: '불 (Fire · 🜂)',
    hebrewPath: 'כ 카프(Kaph, 손바닥) · 생명나무 제21경로 (헤세드 ↔ 네차흐)',
    iconography: 'TARO/TORA와 신성 4문자(יהוה), 연금술 4기호가 새겨진 바퀴, 위쪽 스핑크스와 아래쪽 아누비스·세트(뱀), 네 모서리에서 책을 읽는 4복음서 유익수(천사·독수리·사자·황소)',
    upright: '운명적 전환점, 호운과 타이밍 도래, 피할 수 없는 변화 수용, 인과의 순환',
    reversed: '불운한 침체기, 변화에 대한 저항, 타이밍 어긋남, 통제 밖의 변수로 인한 차질',
  },
  {
    code: 'ar11', num: 11, numeral: 'XI', arcana: 'major',
    nameKo: 'XI. 정의', nameEn: 'Justice',
    numerology: '11 / 2 (엄정한 균형 · 인과응보 · 객관적 판결)',
    astro: '♎ 천칭자리(Libra) — 형평·법률·이성적 심판',
    elementKey: 'Air', element: '공기 (Air · 🜁)',
    hebrewPath: 'ל 라메드(Lamed, 소몰이 막대) · 생명나무 제22경로 (게부라 ↔ 티파레트)',
    iconography: '보랏빛 휘장과 두 기둥 사이에 정면으로 앉아 오른손에 양날의 검을 수직으로 세우고 왼손에 황금 천칭을 든 심판자',
    upright: '공정한 판단, 계약·법적 정당성, 정직한 대가와 책임, 객관적 진실 규명, 균형 회복',
    reversed: '편파적 판정, 불공정한 대우, 책임 회피, 법적 분쟁 불리, 내적 양심의 가책',
  },
  {
    code: 'ar12', num: 12, numeral: 'XII', arcana: 'major',
    nameKo: 'XII. 매달린 사람', nameEn: 'The Hanged Man',
    numerology: '12 / 3 (관점의 역전 · 자발적 정지 · 희생을 통한 깨달음)',
    astro: '🜄 해왕성(♆ Neptune) / 물 원소 — 자아의 내려놓음과 초월',
    elementKey: 'Water', element: '물 (Water · 🜄)',
    hebrewPath: 'מ 멤(Mem, 물) · 생명나무 제23경로 (게부라 ↔ 호드)',
    iconography: '살아 있는 T자 나무에 한 발로 거꾸로 매달린 채 다리로 숫자 4 십자를 만들고, 고통 대신 평온한 광배(후광)를 빛내는 청년',
    upright: '관점의 완전한 전환, 더 큰 가치를 위한 자발적 유예·헌신, 수용과 통찰의 대기기',
    reversed: '헛된 희생, 무의미한 지체와 정체, 고집스러운 집착, 순교자 콤플렉스',
  },
  {
    code: 'ar13', num: 13, numeral: 'XIII', arcana: 'major',
    nameKo: 'XIII. 죽음', nameEn: 'Death',
    numerology: '13 / 4 (근원적 종결과 탈바꿈 · 불필요한 껍질의 해체)',
    astro: '♏ 전갈자리(Scorpio) — 소멸을 통한 재생과 변용',
    elementKey: 'Water', element: '물 (Water · 🜄)',
    hebrewPath: 'נ 눈(Nun, 물고기) · 생명나무 제24경로 (티파레트 ↔ 네차흐)',
    iconography: '검은 갑옷의 해골 기사가 백마를 타고 신비의 5잎 백장미 깃발을 든 모습, 쓰러진 왕과 기도하는 사제·아이, 멀리 두 탑 사이로 떠오르는 불멸의 일출',
    upright: '한 시대의 완전한 종결, 불가피한 이별·청산, 근본적 변혁, 새벽을 위한 정화',
    reversed: '끝난 것에 대한 미련과 집착, 변화를 거부하는 고통스러운 정체, 서서히 진행되는 쇠퇴',
  },
  {
    code: 'ar14', num: 14, numeral: 'XIV', arcana: 'major',
    nameKo: 'XIV. 절제', nameEn: 'Temperance',
    numerology: '14 / 5 (연금술적 중용 · 대립물의 조화로운 배합 · 치유)',
    astro: '♐ 사수자리(Sagittarius) — 고차원의 통합과 시련을 거친 정련',
    elementKey: 'Fire', element: '불 (Fire · 🜂)',
    hebrewPath: 'ס 사메크(Samekh, 버팀목) · 생명나무 제25경로 (티파레트 ↔ 예소드)',
    iconography: '한 발은 물에, 한 발은 대지에 디딘 대천사가 두 황금 잔 사이로 생명수를 대각선으로 부어 섞는 장면, 가슴의 정사각형 속 삼각형 문양, 저 멀리 왕관 빛으로 이어지는 오솔길과 붓꽃',
    upright: '균형과 절제, 이질적 요소의 융합, 점진적 치유와 조율, 인내심 있는 중재',
    reversed: '극단과 과잉, 조율 실패와 부조화, 조급함, 에너지 낭비와 생활 리듬 붕괴',
  },
  {
    code: 'ar15', num: 15, numeral: 'XV', arcana: 'major',
    nameKo: 'XV. 악마', nameEn: 'The Devil',
    numerology: '15 / 6 (물질적 속박 · 그림자 욕망 · 집착의 사슬)',
    astro: '♑ 염소자리(Capricorn) — 물질계의 중력·탐욕·검증되는 그림자',
    elementKey: 'Earth', element: '흙 (Earth · 🜃)',
    hebrewPath: 'ע 아인(Ayin, 눈) · 생명나무 제26경로 (티파레트 ↔ 호드)',
    iconography: '역오망성을 이마에 단 바포메트 형상이 검은 직육면체 단 위에 앉아 횃불을 아래로 향한 모습, 단에 묶였으나 스스로 벗을 수 있을 만큼 느슨한 쇠사슬을 목에 건 남녀',
    upright: '강렬한 유혹과 집착, 중독적 관계·물질 구속, 그림자 직면, 쾌락과 종속의 거래',
    reversed: '사슬からの 해방과 각성, 유해한 집착·관계 끊어내기, 통제권 회복의 시작',
  },
  {
    code: 'ar16', num: 16, numeral: 'XVI', arcana: 'major',
    nameKo: 'XVI. 탑', nameEn: 'The Tower',
    numerology: '16 / 7 (허상 구조의 붕괴 · 번개 같은 각성 · 급변)',
    astro: '♂ 화성(Mars) — 급격한 파열·거짓 요새의 타파',
    elementKey: 'Fire', element: '불 (Fire · 🜂)',
    hebrewPath: 'פ 페(Peh, 입) · 생명나무 제27경로 (네차흐 ↔ 호드)',
    iconography: '암벽 꼭대기 높은 석탑의 황금 왕관을 강타하는 벼락, 치솟는 불길과 추락하는 두 인물, 허공에 흩날리는 22개의 요드(불꽃 물방울)',
    upright: '예상치 못한 충격과 급변, 거짓된 기반의 해체, 진실의 폭로, 붕괴 뒤의 해방적 재건',
    reversed: '충격의 유예 또는 내면적 파열, 재난의 피해 최소화, 무너질 것을 알면서도 버티는 불안',
  },
  {
    code: 'ar17', num: 17, numeral: 'XVII', arcana: 'major',
    nameKo: 'XVII. 별', nameEn: 'The Star',
    numerology: '17 / 8 (순수한 희망 · 치유와 영감 · 우주적 인도)',
    astro: '♒ 물병자리(Aquarius) — 생명수의 공유·청정한 비전',
    elementKey: 'Air', element: '공기 (Air · 🜁)',
    hebrewPath: 'צ 차디(Tzaddi, 낚시바늘) · 생명나무 제28경로 (네차흐 ↔ 예소드)',
    iconography: '폭풍이 지나간 밤하늘의 거대한 8각 황금별과 7개의 작은 별 아래, 나신의 여인이 한 무릎을 꿇고 물병 두 개로 연못과 대지에 물을 붓는 모습, 나무 위 따오기(이비스) 새',
    upright: '희망의 회복, 정서적·영적 치유, 순수한 영감과 비전, 고요한 평온과 신뢰',
    reversed: '희망 상실과 회의감, 영감의 고갈, 비현실적 공상, 자기 확신 저하',
  },
  {
    code: 'ar18', num: 18, numeral: 'XVIII', arcana: 'major',
    nameKo: 'XVIII. 달', nameEn: 'The Moon',
    numerology: '18 / 9 (황혼의 환영 · 심연의 불안 · 무의식 미로 통과)',
    astro: '♓ 물고기자리(Pisces) — 꿈·환각·심연에서 떠오르는 원초 기억',
    elementKey: 'Water', element: '물 (Water · 🜄)',
    hebrewPath: 'ק 코프(Qoph, 뒤통수) · 생명나무 제29경로 (네차흐 ↔ 말쿠트)',
    iconography: '보름달 속 초승달 얼굴에서 떨어지는 이슬, 물속에서 기어 나오는 가재, 달을 향해 짖는 개와 늑대, 두 개의 회색 경계 탑 사이로 아득히 굽이치는 오솔길',
    upright: '불확실성과 모호함, 숨은 기만·착각 주의, 예민한 꿈과 무의식 활성화, 안개 속 신중한 행보',
    reversed: '안개와 오해가 걷힘, 숨겨졌던 진실의 노출, 막연한 공포로부터의 진정',
  },
  {
    code: 'ar19', num: 19, numeral: 'XIX', arcana: 'major',
    nameKo: 'XIX. 태양', nameEn: 'The Sun',
    numerology: '19 / 10 / 1 (완전한 광명 · 생명의 환희 · 명백한 성공)',
    astro: '☉ 태양(Sun) — 생명력·명료함·의식의 중심 광휘',
    elementKey: 'Fire', element: '불 (Fire · 🜂)',
    hebrewPath: 'ר 레쉬(Resh, 머리) · 생명나무 제30경로 (호드 ↔ 예소드)',
    iconography: '직선과 물결 광선을 내뿜는 찬란한 태양 아래, 붉은 깃발을 든 어린아이가 백마를 타고 기뻐하는 장면, 담장 너머 만개한 네 송이 해바라기',
    upright: '압도적 성공과 활력, 투명한 진실, 기쁨과 축복, 건강과 긍정적 성취, 명확한 해답',
    reversed: '일시적 지연이나 구름 낀 성공, 과신·허영 주의, 결과는 긍정적이나 체감 활력 저하',
  },
  {
    code: 'ar20', num: 20, numeral: 'XX', arcana: 'major',
    nameKo: 'XX. 심판', nameEn: 'Judgement',
    numerology: '20 / 2 (부활과 소명 · 과거 결산 · 고차원적 각성)',
    astro: '🜂 불/영(Fire & Spirit, ♇ Pluto) — 부활의 나팔·업보의 총결산',
    elementKey: 'Fire', element: '불 (Fire · 🜂)',
    hebrewPath: 'ש 신(Shin, 이빨/성령의 불) · 생명나무 제31경로 (호드 ↔ 말쿠트)',
    iconography: '구름 위 대천사 가브리엘이 적십자 깃발이 달린 나팔을 불자, 바다 위 관에서 회색빛 남녀와 아이가 두 팔을 벌리고 일제히 부활해 응답하는 장면',
    upright: '소명의 자각과 부활, 과거 노력의 최종 결산, 재회·패자부활·재기, 중대한 결단의 부름',
    reversed: '소명을 외면하는 주저함, 과거 후회에 발목 잡힘, 가혹한 자기비판, 판결 지연',
  },
  {
    code: 'ar21', num: 21, numeral: 'XXI', arcana: 'major',
    nameKo: 'XXI. 세계', nameEn: 'The World',
    numerology: '21 / 3 (우주적 통합 · 대단원의 완성 · 온전한 성취)',
    astro: '♄ 토성(Saturn) — 시공간 경계의 완성과 물질계의 구현',
    elementKey: 'Earth', element: '흙 (Earth · 🜃)',
    hebrewPath: 'ת 타브(Tav, 십자 표식) · 생명나무 제32경로 (예소드 ↔ 말쿠트)',
    iconography: '붉은 리본으로 묶인 거대한 월계관 안에서 두 개의 마법봉을 들고 춤추는 존재, 네 모퉁이에서 완성된 원소를 지키는 천사·독수리·사자·황소',
    upright: '완벽한 성취와 대단원, 목표 달성, 세계 무대·해외 확장, 조화로운 통합, 다음 차원으로의 졸업',
    reversed: '완성 직전의 마지막 미비점, 마무리의 지연, 닫히지 않은 매듭(미완결 과제)',
  },
];

const SUIT_META = {
  wa: { ko: '완드', en: 'Wands', elementKey: 'Fire', element: '불 (Fire · 🜂 — 의지·열정·창조·행동)' },
  cu: { ko: '컵', en: 'Cups', elementKey: 'Water', element: '물 (Water · 🜄 — 감정·사랑·관계·직관)' },
  sw: { ko: '소드', en: 'Swords', elementKey: 'Air', element: '공기 (Air · 🜁 — 이성·갈등·언어·결단)' },
  pe: { ko: '펜타클', en: 'Pentacles', elementKey: 'Earth', element: '흙 (Earth · 🜃 — 물질·재정·노동·신체)' },
};

const SEPHIROTH_KO = {
  1: '1 · 케테르(Kether, 왕관 — 순수 원소 씨앗)',
  2: '2 · 호크마(Chokmah, 지혜 — 역동적 발현)',
  3: '3 · 비나(Binah, 이해 — 구조적 형상화)',
  4: '4 · 헤세드(Chesed, 자비 — 안정과 질서)',
  5: '5 · 게부라(Geburah, 준엄 — 시험과 균열)',
  6: '6 · 티파레트(Tiphareth, 미 — 중심 조화와 조율)',
  7: '7 · 네차흐(Netzach, 승리 — 욕망과 시련의 분기)',
  8: '8 · 호드(Hod, 영광 — 체계·속도·정밀성)',
  9: '9 · 예소드(Yesod, 기초 — 결집과 자립 완성)',
  10: '10 · 말쿠트(Malkuth, 왕국 — 극한 현현과 다음 순환)',
};

const MINOR_CARDS_RAW = [
  // ===================== WANDS (완드 01~14) =====================
  ['wa', 1, '에이스', 'Ace of Wands', '불의 권능의 뿌리 (Root of the Powers of Fire)', '구름에서 뻗어 나온 빛나는 손이 새싹이 돋아나는 굵은 나무 지팡이를 움켜쥐고, 멀리 강과 성채가 보이는 풍경', '창조적 불꽃 점화, 강렬한 열정과 영감, 신규 사업·기획 착수, 생명력 폭발', '추진력 지연, 방향 없는 열정 소모, 착수 보류, 창작 슬럼프'],
  ['wa', 2, '2', 'Two of Wands', '♂ 화성 / ♈ 양자리 제1데칸 (0°–10° · 지배 Dominion)', '성벽 위 붉은 모자의 영주가 오른손에 지구본을 들고 왼손으로 지팡이를 짚은 채 바다 너머 먼 대륙을 조망함', '장기 비전 수립, 세계 확장 계획, 주도권 장악, 안전지대 너머로의 출항 준비', '미지의 영역에 대한 두려움, 계획만 세우고 실행 주저, 편협한 시야'],
  ['wa', 3, '3', 'Three of Wands', '☉ 태양 / ♈ 양자리 제2데칸 (10°–20° · 확립된 힘 Virtue)', '황금빛 바다 위 항해하는 범선 세 척을 등 뒤에서 내려다보는 상인의 뒷모습과 세 개의 지팡이', '초기 성과의 가시화, 무역·해외·원거리 확장, 선견지명, 순조로운 전진과 귀환 대기', '출항·유통의 지연, 예상보다 더딘 회수, 협력망 차질'],
  ['wa', 4, '4', 'Four of Wands', '♀ 금성 / ♈ 양자리 제3데칸 (20°–30° · 완성된 과업 Completion)', '꽃과 과일 화환이 걸린 네 개의 지팡이 아치 너머 성채 앞에서 꽃다발을 흔들며 축제를 벌이는 사람들', '기쁜 축하와 환영, 안정된 보금자리·합격·성혼, 1차 목표 완수, 공동체의 화합', '가정·조직 내 미묘한 불화, 불안정한 정착, 연기된 기념식'],
  ['wa', 5, '5', 'Five of Wands', '♄ 토성 / ♌ 사자자리 제1데칸 (0°–10° · 투쟁 Strife)', '서로 다른 색 옷을 입은 다섯 청년이 각자 지팡이를 휘두르며 뒤엉켜 치열하게 겨루는 난전', '치열한 경쟁과 의견 충돌, 브레인스토밍 과정의 마찰, 서열 다툼, 에너지의 분산', '불필요한 소모전 회피, 갈등의 봉합 시도, 혹은 내면으로 숨은 암투'],
  ['wa', 6, '6', 'Six of Wands', '♃ 목성 / ♌ 사자자리 제2데칸 (10°–20° · 승리 Victory)', '월계관을 쓰고 월계 화환 지팡이를 높이 든 기수가 백마를 타고 군중의 환호 속에 개선 행진함', '공적인 승리와 명예, 대중적 인정, 시험·경쟁의 통쾌한 합격, 자신감 넘치는 리더십', '자만심으로 인한 실점, 지연된 보상, 타인의 시기·질투, 명성의 허울'],
  ['wa', 7, '7', 'Seven of Wands', '♂ 화성 / ♌ 사자자리 제3데칸 (20°–30° · 용기 Valour)', '가파른 언덕 위에서 짝짝이 신발을 신은 남자가 아래에서 치솟는 여섯 개의 지팡이를 홀로 막아내는 고군분투', '유리한 고지 사수, 압박 속 소신 방어, 치열한 도전 격퇴, 꺾이지 않는 투지', '방어선 피로 누적, 수세에 몰려 압도당함, 자신감 약화로 인한 양보'],
  ['wa', 8, '8', 'Eight of Wands', '☿ 수성 / ♐ 사수자리 제1데칸 (0°–10° · 신속함 Swiftness)', '인물 없이 맑은 하늘을 가로질러 일제히 대각선 아래 대지로 급강하하는 여덟 개의 새순 돋은 지팡이', '초고속 전개, 급박한 소식·연락 도착, 일사천리 진행, 항공·이동 운 활성화', '성급함으로 인한 혼선, 일정 지연·연착, 한꺼번에 몰려드는 과부하'],
  ['wa', 9, '9', 'Nine of Wands', '☽ 달 / ♐ 사수자리 제2데칸 (10°–20° · 위대한 힘 Great Strength)', '머리에 붕대를 감은 전사가 여덟 지팡이 울타리 앞에서 아홉 번째 지팡이를 짚고 경계 태세로 버티는 모습', '산전수전 끝의 불굴의 인내, 최후의 방어선 유지, 신중한 경계심, 완주 직전의 지구력', '극심한 번아웃, 편집증적 방어 태세, 고집으로 인한 고립, 방어선 균열'],
  ['wa', 10, '10', 'Ten of Wands', '♄ 토성 / ♐ 사수자리 제3데칸 (20°–30° · 압박 Oppression)', '열 개의 무거운 지팡이 다발을 온몸으로 끌어안고 허리를 깊이 숙인 채 먼 마을을 향해 힘겹게 걷는 남자', '과중한 책임과 업무 독박, 성공의 무거운 대가, 완수를 위해 홀로 짊어진 중압감', '짐 내려놓기와 위임 필요, 한계 초과로 인한 탈진, 부당한 책임 거부'],
  ['wa', 11, '시종 (Page)', 'Page of Wands', '흙 중의 불 (Earth of Fire) · 열정의 메신저', '사막의 피라미드 배경 속 도롱뇽(불의 정령) 무늬 튜닉을 입은 소년이 지팡이의 새순을 경이롭게 올려다봄', '반가운 새 소식, 호기심 어린 탐구, 잠재된 창조적 재능 발견, 생동하는 열의', '변덕스러운 삼일천하, 미숙한 충동, 소문의 왜곡이나 계획 미확정'],
  ['wa', 12, '기사 (Knight)', 'Knight of Wands', '불 중의 불 (Fire of Fire) · 사수자리 초입의 돌격가', '불꽃 갈기와 도롱뇽 갑옷을 입은 기사가 앞발을 높이 든 적토마를 타고 사막을 질주함', '과감한 행동력과 돌파, 모험적 원정·이사·출장, 뜨거운 정열과 카리스마', '앞뒤 안 가리는 성급함과 분노, 용두사미, 무모한 충돌과 중도 이탈'],
  ['wa', 13, '여왕 (Queen)', 'Queen of Wands', '물 중의 불 (Water of Fire) · 물고기자리 말~양자리', '사자 조각 왕좌에 앉아 오른손에 지팡이, 왼손에 해바라기를 들고 발치에 검은 고양이를 둔 당당한 여왕', '따뜻한 카리스마와 매력, 독립적 실행력, 사회적 인기, 주체적이고 낙천적인 리더십', '질투와 지배욕, 감정 기복 섞인 독단, 자신감 위축 또는 과시욕'],
  ['wa', 14, '왕 (King)', 'King of Wands', '공기 중의 불 (Air of Fire) · 전갈자리 말~사수자리', '사자와 도롱뇽이 새겨진 왕좌와 망토를 입고 살아 있는 지팡이를 쥔 비전가 군주, 옆을 지키는 작은 도롱뇽', '탁월한 비전과 기업가 정신, 대담한 결단력과 통솔, 명예로운 성취, 영감을 주는 지도자', '독재적 강요, 조급한 성과 압박, 오만함으로 인한 주변 반발'],

  // ===================== CUPS (컵 01~14) =====================
  ['cu', 1, '에이스', 'Ace of Cups', '물의 권능의 뿌리 (Root of the Powers of Water)', '구름 속 손이 받친 황금 성배에서 다섯 줄기 생명수가 수련 연못으로 넘쳐흐르고, 흰 비둘기가 성체를 물고 내려옴', '넘쳐나는 사랑과 감동, 새로운 인연·감정의 개화, 영적 충만함과 치유, 직관의 개방', '감정의 메마름이나 억눌림, 짝사랑·헛된 감정 소모, 수용성 차단'],
  ['cu', 2, '2', 'Two of Cups', '♀ 금성 / ♋ 게자리 제1데칸 (0°–10° · 사랑 Love)', '화관을 쓴 남녀가 마주 서서 성배를 교환하고, 그 위로 날개 달린 사자 머리와 헤르메스의 카두세우스가 솟아오름', '상호 존중의 사랑과 연인 결합, 진실한 동업·화해, 영혼이 통하는 교감과 파트너십', '감정 온도차, 오해와 소통 단절, 불균형한 애정 관계, 약속 균열'],
  ['cu', 3, '3', 'Three of Cups', '☿ 수성 / ♋ 게자리 제2데칸 (10°–20° · 풍요 Abundance)', '풍성한 호박과 포도 수확물 한가운데서 세 여인이 성배를 높이 치켜들고 원을 그리며 춤추는 잔치', '우정과 연대의 기쁨, 경사스러운 모임·파티, 협업 성취 축하, 정서적 유대감', '과음·유흥 과잉, 인간관계 구설이나 소외감, 삼각관계 등 감정의 혼선'],
  ['cu', 4, '4', 'Four of Cups', '☽ 달 / ♋ 게자리 제3데칸 (20°–30° · 혼합된 쾌락/권태 Luxury)', '나무 아래 팔짱을 끼고 앉은 청년이 앞의 세 컵을 무심하게 보며 구름에서 내미는 네 번째 컵조차 외면함', '정서적 권태와 매너리즘, 주어진 기회에 대한 무감각, 내면 침잠과 재평가 필요', '무기력을 털고 현실 복귀, 놓칠 뻔한 새 기회의 자각, 새로운 동기 부여'],
  ['cu', 5, '5', 'Five of Cups', '♂ 화성 / ♏ 전갈자리 제1데칸 (0°–10° · 쾌락의 상실 Loss in Pleasure)', '검은 망토를 두르고 고개 숙인 인물이 엎질러진 세 개의 컵만 애통해하며 등 뒤에 온전히 선 두 컵과 강 다리를 보지 못함', '상실감과 후회, 이별·실망의 슬픔, 잃어버린 것에 갇힌 시야(남은 두 컵의 희망 존재)', '슬픔을 딛고 수용과 회복 시작, 남은 자원과 인연 재발견, 과거 용서'],
  ['cu', 6, '6', 'Six of Cups', '☉ 태양 / ♏ 전갈자리 제2데칸 (10°–20° · 기쁨/추억 Pleasure)', '고즈넉한 옛 마을 정원에서 소년이 흰 백합이 담긴 성배를 어린 소녀에게 다정하게 건네는 동심의 풍경', '따뜻한 향수와 추억, 옛 인연·동창의 재회, 순수한 호의와 베풂, 내면아이의 위로', '과거 미화에 발목 잡힘, 미성숙한 의존, 이제는 추억을 떠나 성장해야 할 시점'],
  ['cu', 7, '7', 'Seven of Cups', '♀ 금성 / ♏ 전갈자리 제3데칸 (20°–30° · 환상적 성공 Illusionary Success)', '검은 실루엣의 인물이 구름 위에 떠 있는 일곱 개의 성배(성·보석·월계관·용·가려진 형상·뱀 등) 앞에서 황홀해함', '수많은 선택지와 매혹적 공상, 유혹과 신기루, 상상력의 폭발, 옥석 가리기가 시급함', '환상에서 깨어나 현실 직시, 우선순위 압축과 명확한 선택 실행'],
  ['cu', 8, '8', 'Eight of Cups', '♄ 토성 / ♓ 물고기자리 제1데칸 (0°–10° · 포기된 성공 Abandoned Success)', '일식과 보름달이 겹친 밤하늘 아래, 가지런히 쌓아 둔 여덟 개의 컵을 등지고 지팡이를 짚은 채 험준한 산으로 떠나는 뒷모습', '익숙하지만 공허한 현실과의 결별, 더 깊은 본질과 의미를 찾아 떠나는 구도의 발걸음', '떠나야 할 곳을 떠나지 못하는 미련, 목적 없는 방황, 혹은 미진했던 자리로의 귀환'],
  ['cu', 9, '9', 'Nine of Cups', '♃ 목성 / ♓ 물고기자리 제2데칸 (10°–20° · 물질적 행복 Material Happiness)', '푸른 휘장 위 아치형으로 진열된 아홉 개의 황금 컵 앞에서 팔짱을 끼고 흡족한 미소를 짓는 상인(소원 성취 카드)', '소원 성취(Wish Card), 정서적·물질적 만족감, 자긍심과 풍족한 향유, 노력의 달콤한 보상', '표면적 만족 뒤의 공허, 탐식·자기만족 과잉, 아직 채워지지 않은 마지막 2%'],
  ['cu', 10, '10', 'Ten of Cups', '♂ 화성 / ♓ 물고기자리 제3데칸 (20°–30° · 완성된 행복 Satiety)', '하늘을 수놓은 무지개와 열 개의 성배 아래 서로 팔을 두른 부부와 기뻐 뛰어노는 두 아이, 평화로운 강변 가옥', '감정의 완전한 충만과 평화, 화목한 가정·공동체, 지속 가능한 행복과 축복의 정점', '겉보기와 다른 가족·관계 내 불화, 이상적 행복 기준에 대한 괴리감'],
  ['cu', 11, '시종 (Page)', 'Page of Cups', '흙 중의 물 (Earth of Water) · 감수성의 전령', '물결치는 바닷가에서 연꽃 무늬 옷을 입은 소년이 성배 밖으로 고개를 내민 파란 물고기와 눈을 맞춤', '다정한 고백·호감의 메시지, 예술적 영감과 풍부한 상상력, 순수한 공감 능력', '감정적 미성숙과 투정, 상처받기 쉬운 예민함, 현실성 부족한 백일몽'],
  ['cu', 12, '기사 (Knight)', 'Knight of Cups', '불 중의 물 (Fire of Water) · 물병자리 말~물고기자리', '날개 달린 투구와 발목을 한 기사가 백마를 타고 강가에서 성배를 정중히 받쳐 든 채 우아하게 나아감', '로맨틱한 제안과 청혼·초대, 예술적 이상 추구, 부드럽고 매너 있는 외교적 접근', '감언이설과 변덕, 실행력 없는 낭만주의, 기분에 좌우되는 회피'],
  ['cu', 13, '여왕 (Queen)', 'Queen of Cups', '물 중의 물 (Water of Water) · 쌍둥이자리 말~게자리', '조개와 인어 부조가 새겨진 해변 왕좌에서 천사 손잡이가 달린 닫힌 성배를 깊이 응시하는 여왕', '깊은 공감과 치유의 모성, 영매적 직관력, 조건 없는 경청과 정서적 포용', '감정 과몰입과 경계 상실, 타인의 감정에 휩쓸림, 수동적 서운함·의존'],
  ['cu', 14, '왕 (King)', 'King of Cups', '공기 중의 물 (Air of Water) · 물병자리~물고기자리 초입', '거친 파도가 치는 바다 한가운데 돌 왕좌에서 흔들림 없이 성배와 홀을 들고 물고기 목걸이를 찬 군주', '성숙한 감정 통제력, 자애로운 포용과 지혜로운 상담자, 격랑 속에서도 평정을 지키는 외교력', '겉으로는 온화하나 속을 알 수 없는 감정 조종, 억압된 우울, 우유부단'],

  // ===================== SWORDS (소드 01~14) =====================
  ['sw', 1, '에이스', 'Ace of Swords', '공기의 권능의 뿌리 (Root of the Powers of Air)', '구름 속 손이 수직으로 치켜든 양날 검 끝에 월계수·종려 가지가 걸린 황금 왕관이 씌워져 있고 아래 험준한 산맥이 펼쳐짐', '예리한 지성과 명쾌한 돌파구, 단호한 결단과 진실 규명, 승리의 선언, 핵심 관통', '혼란스러운 판단, 독설과 파괴적 언쟁, 무리한 강행으로 인한 역효과'],
  ['sw', 2, '2', 'Two of Swords', '☽ 달 / ♎ 천칭자리 제1데칸 (0°–10° · 회복된 평화 Peace Restored)', '초승달이 뜬 고요한 암초 바다를 등지고 눈가리개를 한 여인이 두 자루의 검을 가슴 앞에 X자로 교차해 방어함', '팽팽한 교착 상태와 유보된 결정, 감정 개입을 차단한 방어적 균형, 직면 회피', '눈가리개를 벗고 진실 대면, 교착 상태 타파, 혹은 정보 과부하 속 어쩔 수 없는 선택'],
  ['sw', 3, '3', 'Three of Swords', '♄ 토성 / ♎ 천칭자리 제2데칸 (10°–20° · 슬픔 Sorrow)', '먹구름과 장대비가 쏟아지는 하늘 한가운데 붉은 심장을 세 자루의 검이 정통으로 관통한 상징 도상', '가슴 아픈 상처와 이별, 냉혹한 진실 확인, 배신감·애도, 고통스럽지만 필요한 감정 정화', '상처로부터의 서서히 아물어감, 용서와 회복 국면 진입, 혹은 곪아 있는 슬픔 억압'],
  ['sw', 4, '4', 'Four of Swords', '♃ 목성 / ♎ 천칭자리 제3데칸 (20°–30° · 투쟁 뒤의 휴식 Rest from Strife)', '성당 스테인드글라스 아래 석관 위에 누워 합장한 기사와 벽에 걸린 세 검, 아래 놓인 한 자루의 검', '전략적 휴식과 재충전, 병환·소진으로부터의 요양, 일시적 후퇴와 명상적 정비', '강제된 정체에서 벗어나 활동 재개, 혹은 휴식조차 취하지 못하는 만성 탈진'],
  ['sw', 5, '5', 'Five of Swords', '♀ 금성 / ♒ 물병자리 제1데칸 (0°–10° · 패배 Defeat)', '찢어진 구름 아래 냉소를 띤 남자가 검 세 자루를 거두어들고, 패배한 두 인물이 땅에 놓인 두 검을 뒤로한 채 떠나감', '상처뿐인 승리(피로스의 승리), 이기적 쟁취와 신뢰 파탄, 굴욕감, 손절이 현명한 싸움', '자존심 싸움 중단과 화해 모색, 패배 인정 후 손실 최소화'],
  ['sw', 6, '6', 'Six of Swords', '☿ 수성 / ♒ 물병자리 제2데칸 (10°–20° · 획득된 성공 Earned Success)', '거친 물결을 등지고 잔잔한 수면을 향해 뱃사공이 모녀를 태우고 배 앞에 여섯 자루 검을 꽂은 채 건너감', '고통스러운 국면에서 평온한 곳으로의 이행, 이사·이직·여행, 슬픔을 안고 나아가는 점진적 회복', '과거 문제에서 완전히 벗어나지 못한 지체, 거친 물살 속 난항'],
  ['sw', 7, '7', 'Seven of Swords', '☽ 달 / ♒ 물병자리 제3데칸 (20°–30° · 불안정한 노력 Unstable Effort)', '군 막사 진영에서 한 남자가 다섯 자루의 검을 몰래 훔쳐 안고 뒤를 힐끔거리며 발소리를 죽여 빠져나감(남은 두 검)', '은밀한 전략과 우회 전술, 속임수·기만·배신 주의, 정면 돌파 대신 독자적 꾀 사용', '거짓말·은폐의 탄로, 양심의 가책과 자백, 허술한 계책의 실패'],
  ['sw', 8, '8', 'Eight of Swords', '♃ 목성 / ♊ 쌍둥이자리 제1데칸 (0°–10° · 방해받은 힘 Shortened Force)', '눈가리개와 포박을 당한 여인이 진흙탕 위 여덟 자루 검의 반원 울타리 안에 서 있으나 발은 묶여 있지 않음', '스스로 만든 생각의 감옥, 무력감과 딜레마, 사방이 막힌 듯한 압박감(실제로는 탈출로 존재)', '자기 제한적 공포에서 풀려남, 객관적 시각 회복과 구속 탈피'],
  ['sw', 9, '9', 'Nine of Swords', '♂ 화성 / ♊ 쌍둥이자리 제2데칸 (10°–20° · 절망과 잔혹 Despair & Cruelty)', '칠흑 같은 벽에 아홉 자루 검이 수평으로 걸려 있고, 별자리·장미 조각 침대 위에서 두 손으로 얼굴을 감싸 쥐고 흐느끼는 인물', '불면의 밤과 극심한 불안·죄책감, 실제보다 부풀려진 머릿속 공포, 정신적 고뇌', '최악의 악몽 통과와 새벽 도래, 불안의 실체 확인 후 심리적 진정'],
  ['sw', 10, '10', 'Ten of Swords', '☉ 태양 / ♊ 쌍둥이자리 제3데칸 (20°–30° · 파멸 Ruin)', '검은 하늘 아래 열 자루의 검이 등에 꽂혀 쓰러진 인물, 그러나 지평선 너머로 황금빛 여명이 이미 밝아오는 장면', '완전한 바닥과 종결, 더 이상 나빠질 수 없는 한계점 도달, 고통의 마감과 여명의 시작', '바닥을 치고 일어서는 소생, 치명타 회피, 길었던 시련의 마침표'],
  ['sw', 11, '시종 (Page)', 'Page of Swords', '흙 중의 공기 (Earth of Air) · 기민한 정찰자', '거센 바람에 나뭇가지와 새떼가 흩날리는 언덕 위에서 양손으로 검을 치켜들고 주위를 예리하게 경계하는 청년', '날카로운 관찰력과 정보 수집, 직설적 질문, 지적인 호기심, 소문·동향 감시', '가시 돋친 말실수와 험담, 검증 안 된 정보 유포, 신경질적 방어'],
  ['sw', 12, '기사 (Knight)', 'Knight of Swords', '불 중의 공기 (Fire of Air) · 황소자리 말~쌍둥이자리', '강풍을 거슬러 검을 높이 빼 들고 전속력으로 돌진하는 백마 탄 기사, 나비와 새 문양의 마구', '전광석화 같은 결단과 정면 돌파, 날카로운 논리 공세, 타협 없는 목표 직진', '타인을 베는 냉혹한 독설과 무모한 돌진, 조급함으로 인한 사고·고립'],
  ['sw', 13, '여왕 (Queen)', 'Queen of Swords', '물 중의 공기 (Water of Air) · 처녀자리 말~천칭자리', '구름 위 돌 왕좌에서 오른손에 수직으로 세운 검을 들고 왼손을 내밀어 명확한 경계를 긋는 지적인 여왕', '감정에 치우치지 않는 명석한 통찰, 시련을 겪어 얻은 독립성, 정직하고 단호한 경계 설정', '차갑고 가혹한 비판, 상처로 인한 냉소주의, 타인을 밀어내는 단절'],
  ['sw', 14, '왕 (King)', 'King of Swords', '공기 중의 공기 (Air of Air) · 염소자리 말~물병자리', '나비와 초승달이 조각된 높은 왕좌에서 정면을 응시하며 오른손에 법과 이성의 검을 든 최고 재판관 군주', '최고 수준의 지성과 객관적 전략, 법·원칙·전문성 기반의 공정한 권위, 냉철한 의사결정', '피도 눈물도 없는 냉혈함, 권력과 논리를 이용한 탄압, 편협한 교조주의'],

  // ===================== PENTACLES (펜타클 01~14) =====================
  ['pe', 1, '에이스', 'Ace of Pentacles', '흙의 권능의 뿌리 (Root of the Powers of Earth)', '구름 속 손이 황금 오망성 주화를 받쳐 들고, 아래에는 백합 정원과 장미 아치문 너머 먼 푸른 산봉우리가 이어짐', '실질적 재물·수익·기회의 씨앗, 안정된 직장·계약·건강 기반 확보, 현실로 구현되는 번영', '기회 비용 손실, 자금 지연, 탐욕이나 준비 부족으로 놓치는 실리'],
  ['pe', 2, '2', 'Two of Pentacles', '♃ 목성 / ♑ 염소자리 제1데칸 (0°–10° · 조화로운 변화 Harmonious Change)', '거친 파도 위를 항해하는 배들 앞에서 무한대(∞) 리본 안에 든 두 펜타클을 유연하게 저글링하며 춤추는 청년', '유연한 자금·일정 멀티태스킹, 변화하는 파도 속 균형 감각, 현금 흐름 순환 관리', '감당하기 벅찬 일정·지출 불균형, 우선순위 상실로 둘 다 놓칠 위기'],
  ['pe', 3, '3', 'Three of Pentacles', '♂ 화성 / ♑ 염소자리 제2데칸 (10°–20° · 물질적 과업 Material Works)', '성당 아치에 세 개의 오망성이 조각된 가운데, 젊은 석공이 설계도를 든 수도사·건축가와 진지하게 협업 논의함', '전문 기술의 인정, 숙련된 팀워크와 분업 시너지, 장인정신, 자격·실무 검증 통과', '협업 내 손발 불일치, 완성도 미달의 날림 작업, 실력 저평가'],
  ['pe', 4, '4', 'Four of Pentacles', '☉ 태양 / ♑ 염소자리 제3데칸 (20°–30° · 세속적 권능 Earthly Power)', '도시를 등진 채 머리 위·양발 아래·가슴 한가운데 네 개의 펜타클을 철통같이 끌어안고 앉은 인물', '철저한 자산 방어와 저축, 기득권·안전자산 수성, 보수적 통제와 소유욕', '지나친 인색함과 변화 거부로 인한 고립, 혹은 막혔던 지출·집착의 이완'],
  ['pe', 5, '5', 'Five of Pentacles', '☿ 수성 / ♉ 황소자리 제1데칸 (0°–10° · 물질적 시련 Material Trouble)', '다섯 펜타클 스테인드글라스가 빛나는 따뜻한 성당 창문 바로 아래, 눈보라 속을 목발 짚고 지나가는 궁핍한 두 사람', '재정적·신체적 결핍과 한파, 소외감과 고립, 바로 머리 위 구원의 창문(도움 요청처)을 못 봄', '경제적 바닥 탈출과 회복의 실마리, 주변 지원 연결, 고난의 끝자락'],
  ['pe', 6, '6', 'Six of Pentacles', '☽ 달 / ♉ 황소자리 제2데칸 (10°–20° · 물질적 성공 Material Success)', '왼손에 균형 저울을 든 부유한 상인이 무릎 꿇은 두 사람에게 공정하게 금화를 나누어 주는 장면', '공정한 보상과 상호 호혜, 투자·후원·자금 융통, 주고받음의 균형 잡힌 배분', '수직적 갑을 관계의 불공정, 대가성 시혜, 빚·채무 불균형 주의'],
  ['pe', 7, '7', 'Seven of Pentacles', '♄ 토성 / ♉ 황소자리 제3데칸 (20°–30° · 미완의 성공 Success Unfulfilled)', '여섯 개의 펜타클이 영근 덩굴 앞에서 괭이에 턱을 괴고 발치의 일곱 번째 펜타클과 수확량을 묵묵히 점검하는 농부', '중간 점검과 장기 투자 숙성 대기, 지금까지의 노력 대비 효율 평가, 인내의 시간', '투입 대비 실망스러운 수익률, 조급한 포기의 유혹, 전략 수정 필요'],
  ['pe', 8, '8', 'Eight of Pentacles', '☉ 태양 / ♍ 처녀자리 제1데칸 (0°–10° · 신중함/장인 Prudence)', '마을에서 떨어진 작업대 앞에 앉아 망치와 정으로 여덟 번째 펜타클을 묵묵히 정교하게 새기는 장인', '성실한 반복 수련과 기술 연마, 자격증·실무 몰입, 디테일이 만드는 확실한 실력 축적', '영혼 없는 단순 반복 노동, 완벽주의 강박, 요령 피우다 놓치는 기본기'],
  ['pe', 9, '9', 'Nine of Pentacles', '♀ 금성 / ♍ 처녀자리 제2데칸 (10°–20° · 물질적 성취 Material Gain)', '풍성한 포도원과 아홉 펜타클 한가운데 화려한 가운을 입은 여인이 왼손에 두건 씌운 매를 얹고 우아하게 산책함(발치의 달팽이)', '자수성가와 경제적 독립, 품격 있는 여유와 자기 관리의 결실, 온전한 자족감', '화려한 외양 뒤의 외로움, 과소비로 인한 재정 누수, 타인 의존 경계'],
  ['pe', 10, '10', 'Ten of Pentacles', '☿ 수성 / ♍ 처녀자리 제3데칸 (20°–30° · 부와 유산 Wealth)', '생명나무 배열로 배치된 열 개의 펜타클 아치 아래 백발의 가주와 젊은 부부·아이·사냥개 두 마리가 어우러진 대저택', '세대를 잇는 탄탄한 부와 유산, 가문·대기업·장기 부동산의 영속적 안정, 완성된 물질 기반', '유산·가족 재산 분쟁, 가문·전통의 구속감, 장기 기반의 균열 주의'],
  ['pe', 11, '시종 (Page)', 'Page of Pentacles', '흙 중의 흙 (Earth of Earth) · 성실한 학도', '비옥하게 일궈진 들판과 숲 앞에서 소년이 두 손으로 황금 펜타클 하나를 보석처럼 높이 받쳐 들고 진지하게 탐구함', '착실한 학업·자격 준비, 실속 있는 재테크·취업 소식, 기초부터 다지는 현실적 실행', '실행 미루기와 주의 산만, 단기 요행심리, 사소한 디테일 누락'],
  ['pe', 12, '기사 (Knight)', 'Knight of Pentacles', '불 중의 흙 (Fire of Earth) · 사자자리 말~처녀자리', '갈아 놓은 밭을 내려다보며 묵직한 검은 농경마 위에 정지해 펜타클을 응시하는 가장 우직하고 성실한 기사', '흔들림 없는 책임감과 우직한 완수, 느리지만 100% 확실한 수익과 약속 이행, 루틴의 힘', '답답할 정도의 보수성과 완고함, 타성에 젖은 정체, 융통성 부족'],
  ['pe', 13, '여왕 (Queen)', 'Queen of Pentacles', '물 중의 흙 (Water of Earth) · 사수자리 말~염소자리', '장미 넝쿨과 산양 조각 왕좌에서 무릎 위 펜타클을 자애롭게 감싸 안은 여왕, 우측 하단에서 뛰어가는 야생 토끼', '현실적 풍요와 따뜻한 살림·재무 감각, 몸과 마음을 동시에 먹여 살리는 실용적 배려', '물질적 불안감으로 인한 과잉 통제, 일·가사 과부하로 자기 돌봄 소홀'],
  ['pe', 14, '왕 (King)', 'King of Pentacles', '공기 중의 흙 (Air of Earth) · 양자리 말~황소자리', '황소 조각 왕좌와 포도 덩굴 옷을 입고 오른손에 홀, 왼손에 펜타클을 든 채 성채 정원 한가운데 군림하는 대부호 군주', '최고의 재력·경영 수완·물질적 제국 완성, 신뢰할 수 있는 후원자, 흔들리지 않는 현실 안정', '물질만능주의와 완고한 탐욕, 안전제일주의로 인한 매너리즘'],
];

const MINOR_DB = MINOR_CARDS_RAW.map(([prefix, rankNum, rankKo, nameEn, astro, iconography, upright, reversed]) => {
  const suit = SUIT_META[prefix];
  const code = `${prefix}${String(rankNum).padStart(2, '0')}`;
  const isCourt = rankNum >= 11;
  const numerology = isCourt
    ? `코트 인물원형 (${rankKo} — ${astro.split('·')[0].trim()})`
    : SEPHIROTH_KO[rankNum];

  return {
    code,
    num: rankNum,
    numeral: `${suit.en.toUpperCase()} ${rankNum}`,
    arcana: 'minor',
    suitPrefix: prefix,
    suitKo: suit.ko,
    suitEn: suit.en,
    isCourt,
    nameKo: `${suit.ko} ${rankKo}`,
    nameEn,
    numerology,
    astro,
    elementKey: suit.elementKey,
    element: suit.element,
    hebrewPath: '',
    iconography,
    upright,
    reversed,
  };
});

export const TAROT_MASTER_DB = [...MAJOR_DB, ...MINOR_DB].map((c) => ({
  ...c,
  rwsFile: `${c.code}.jpg`,
}));

export const TAROT_BY_CODE = Object.fromEntries(TAROT_MASTER_DB.map((c) => [c.code, c]));

/* ==========================================================================
   GOLDEN DAWN ELEMENTAL DIGNITIES & NUMEROLOGY ANALYZERS
   ========================================================================== */

const ELEMENT_KO_SHORT = {
  Fire: '불(🜂)',
  Water: '물(🜄)',
  Air: '공기(🜁)',
  Earth: '흙(🜃)',
};

export function classifyElementPair(elA, elB) {
  if (!elA || !elB) return { status: '중립', detail: '원소 미지정' };
  if (elA === elB) {
    return {
      status: '동일 원소 공명 (강화 +2)',
      detail: `${ELEMENT_KO_SHORT[elA]} + ${ELEMENT_KO_SHORT[elB]} → 동질 에너지가 중첩되어 순수 성질이 배가됨`,
    };
  }
  const pair = [elA, elB].sort().join('-');
  if (pair === 'Air-Fire') {
    return {
      status: '능동 우호 상생 (Friendly +1)',
      detail: `${ELEMENT_KO_SHORT[elA]} + ${ELEMENT_KO_SHORT[elB]} → 바람이 불길을 키워 추진력·사고력이 활발히 상승함`,
    };
  }
  if (pair === 'Earth-Water') {
    return {
      status: '수용 우호 상생 (Friendly +1)',
      detail: `${ELEMENT_KO_SHORT[elA]} + ${ELEMENT_KO_SHORT[elB]} → 수분이 대지를 적셔 감정과 현실 결실이 안정적으로 자라남`,
    };
  }
  if (pair === 'Fire-Water') {
    return {
      status: '상극 적대 충돌 (Contrary -2)',
      detail: `${ELEMENT_KO_SHORT[elA]} + ${ELEMENT_KO_SHORT[elB]} → 열기와 수분이 정면 충돌하여 의지·감정이 서로 약화·증발함`,
    };
  }
  if (pair === 'Air-Earth') {
    return {
      status: '상극 적대 충돌 (Contrary -2)',
      detail: `${ELEMENT_KO_SHORT[elA]} + ${ELEMENT_KO_SHORT[elB]} → 추상적 이성과 무거운 현실이 엇갈려 실행 마찰이 발생함`,
    };
  }
  return {
    status: '중립 보완 작용 (Neutral 0)',
    detail: `${ELEMENT_KO_SHORT[elA]} + ${ELEMENT_KO_SHORT[elB]} → 직접 충돌 없이 서로 다른 영역의 배경 조건으로 병존함`,
  };
}

function analyzeElementalDignities(drawnCards) {
  if (drawnCards.length <= 1) {
    const only = drawnCards[0];
    return [
      `- 단일 원카드 배열: 단독 원소 [${only.element}] 에너지가 순수하게 발현됨 (인접 상호작용 없음)`,
    ];
  }

  const lines = [];
  for (let i = 0; i < drawnCards.length - 1; i += 1) {
    const a = drawnCards[i];
    const b = drawnCards[i + 1];
    const rel = classifyElementPair(a.elementKey, b.elementKey);
    lines.push(
      `- [인접 #${i + 1} ↔ #${i + 2}] ${a.nameKo}(${ELEMENT_KO_SHORT[a.elementKey]}) × ${b.nameKo}(${ELEMENT_KO_SHORT[b.elementKey]}): [${rel.status}] — ${rel.detail}`
    );
  }

  // Golden Dawn Classic Triadic Flanking Dignity (for 3+ cards)
  if (drawnCards.length >= 3) {
    for (let i = 1; i < drawnCards.length - 1; i += 1) {
      const prev = drawnCards[i - 1];
      const curr = drawnCards[i];
      const next = drawnCards[i + 1];
      const r1 = classifyElementPair(curr.elementKey, prev.elementKey);
      const r2 = classifyElementPair(curr.elementKey, next.elementKey);
      let triadVerdict = '복합 변증법 상태 (좌우 상반된 힘의 교차)';
      if (r1.status.includes('강화') || r1.status.includes('우호')) {
        if (r2.status.includes('강화') || r2.status.includes('우호')) {
          triadVerdict = '매우 강한 품위(Well-Dignified) — 양측 보좌 카드가 중심 에너지를 전폭 지지함';
        }
      }
      if (r1.status.includes('상극') && r2.status.includes('상극')) {
        triadVerdict = '심각한 품위 손상(Ill-Dignified) — 양측 상극 원소에 포위되어 본래 역량이 억제됨';
      } else if (prev.elementKey === next.elementKey && prev.elementKey !== curr.elementKey) {
        const flankRel = classifyElementPair(curr.elementKey, prev.elementKey);
        if (flankRel.status.includes('상극')) {
          triadVerdict = `동일 상극 포위(${ELEMENT_KO_SHORT[prev.elementKey]}×2) — 중심 카드가 주변 환경에 압도됨`;
        } else if (flankRel.status.includes('우호')) {
          triadVerdict = `동일 우호 호위(${ELEMENT_KO_SHORT[prev.elementKey]}×2) — 중심 카드가 든든한 보호막을 얻음`;
        }
      }
      lines.push(
        `- [황금새벽회 3연속 중심 품위 — 포지션 #${i + 1} ${curr.nameKo}]: 좌(${prev.nameKo}·${ELEMENT_KO_SHORT[prev.elementKey]}) / 중(${ELEMENT_KO_SHORT[curr.elementKey]}) / 우(${next.nameKo}·${ELEMENT_KO_SHORT[next.elementKey]}) ➔ ${triadVerdict}`
      );
    }
  }

  return lines;
}

function analyzeDistributionAndNumerology(drawnCards) {
  const total = drawnCards.length;
  const majors = drawnCards.filter((c) => c.arcana === 'major');
  const courts = drawnCards.filter((c) => c.isCourt);
  const reversedList = drawnCards.filter((c) => c.isReversed);

  const suitCounts = { wa: 0, cu: 0, sw: 0, pe: 0 };
  const elemCounts = { Fire: 0, Water: 0, Air: 0, Earth: 0 };
  const numberFreq = new Map();

  drawnCards.forEach((c) => {
    if (c.suitPrefix && suitCounts[c.suitPrefix] !== undefined) {
      suitCounts[c.suitPrefix] += 1;
    }
    if (elemCounts[c.elementKey] !== undefined) {
      elemCounts[c.elementKey] += 1;
    }
    const numKey = c.arcana === 'major' ? `메이저#${c.num}` : c.isCourt ? c.nameKo.split(' ')[1] : `숫자 ${c.num}`;
    const rankBucket = c.arcana === 'minor' ? (c.isCourt ? `코트[${c.num === 11 ? 'Page' : c.num === 12 ? 'Knight' : c.num === 13 ? 'Queen' : 'King'}]` : `수비학 숫자 [${c.num}]`) : `수비학 원형 [${c.num}]`;
    numberFreq.set(rankBucket, [...(numberFreq.get(rankBucket) || []), c.nameKo]);
    void numKey;
  });

  const repeated = Array.from(numberFreq.entries())
    .filter(([, arr]) => arr.length >= 2)
    .map(([k, arr]) => `${k} ×${arr.length}회 (${arr.join(', ')})`);

  const missingElements = Object.entries(elemCounts)
    .filter(([, cnt]) => cnt === 0)
    .map(([el]) => ELEMENT_KO_SHORT[el]);

  return [
    `- 메이저 아르카나 비중: ${majors.length}장 / ${total}장 (${Math.round((majors.length / total) * 100)}%)${
      majors.length > 0 ? ` — [${majors.map((m) => m.nameKo).join(', ')}] (거시적 숙명·원형 에너지 작동)` : ' — 일상적·실무적 선택과 자유의지 중심 국면'
    }`,
    `- 마이너 4수트 분포: 완드(불) ${suitCounts.wa}장 · 컵(물) ${suitCounts.cu}장 · 소드(공기) ${suitCounts.sw}장 · 펜타클(흙) ${suitCounts.pe}장`,
    `- 전체 4원소 합산(메이저 포함): 불(🜂) ${elemCounts.Fire} · 물(🜄) ${elemCounts.Water} · 공기(🜁) ${elemCounts.Air} · 흙(🜃) ${elemCounts.Earth}${
      missingElements.length > 0 ? ` | 결핍 원소: ${missingElements.join(', ')}` : ' | 4원소 전수 균형 출현'
    }`,
    `- 코트(인물) 카드 출현: ${courts.length}장${
      courts.length > 0 ? ` (${courts.map((c) => c.nameKo).join(', ')})` : ' (외부 특정 인물 개입보다 사건·내면 흐름 중심)'
    }`,
    `- 정·역방향 비율: 정방향 ${total - reversedList.length}장 / 역방향 ${reversedList.length}장`,
    `- 반복 등장 숫자·계급 공명: ${
      repeated.length > 0 ? repeated.join(' | ') : '중복 숫자 없음 (단계별 고유 국면이 고르게 전개됨)'
    }`,
  ];
}

/* ==========================================================================
   EVALUATION & WORKSPACE SLOT UI
   ========================================================================== */

export function evaluateTarot(context = {}, meta = {}) {
  const {
    lang = 'ko',
    seed = 'IF4E-TAROT',
    ritualTimestamp = { date: '', time: '' },
    question = '',
    config = {},
    forceRevealAll = false,
  } = context;

  const isEn = lang === 'en';
  const reversalsEnabled = Boolean(config.reversalsEnabled);
  const spreadId = config.spreadId || 'three-ppf';
  const spread = TAROT_SPREADS.find((s) => s.id === spreadId) || TAROT_SPREADS[0];
  const isFreeSpread = Boolean(spread.isFreeSpread);
  const freeCardCount = clampFreeCardCount(config.freeCardCount ?? 3);
  const freeLabels = normalizeFreeLabels(config.freeLabels);

  const activePositions = isFreeSpread
    ? Array.from({ length: freeCardCount }, (_, i) => {
        const customRole = freeLabels[i].trim();
        return {
          idx: i + 1,
          customRole,
          role:
            customRole ||
            (isEn
              ? `Custom Position #${i + 1} (Unlabeled)`
              : `자유 포지션 #${i + 1} (자리 미지정)`),
        };
      })
    : spread.positions;

  const rngDomain = isFreeSpread ? `tarot-free-${freeCardCount}` : `tarot-${spread.id}`;
  const rng = createSeededRng(seed, rngDomain);
  const tsFormatted = formatRitualTimestamp(ritualTimestamp);

  const revealedSet = isFreeSpread
    ? forceRevealAll
      ? new Set(Array.from({ length: freeCardCount }, (_, i) => i))
      : new Set(getTarotFreeRevealedIndices(seed, freeCardCount))
    : null;

  const rawSelection = rng.drawUnique(TAROT_MASTER_DB, activePositions.length).map((card) => ({
    card,
    isReversed: reversalsEnabled ? rng.nextBool(0.5) : false,
  }));

  const drawnCards = rawSelection.map(({ card, isReversed }, idx) => {
    const pos = activePositions[idx];
    const activeMeaning = isReversed ? card.reversed : card.upright;
    const isFaceDown = isFreeSpread ? !revealedSet.has(idx) : false;
    const shortLabel = isFreeSpread
      ? pos.customRole
        ? `#${pos.idx} ${pos.customRole}`
        : `#${pos.idx} ${isEn ? `Slot ${pos.idx}` : `자리 ${pos.idx}`}`
      : `${pos.idx}. ${pos.role.split('(')[0].trim()}`;

    return {
      ...card,
      isReversed,
      isFaceDown,
      customRoleInput: isFreeSpread ? freeLabels[idx] : '',
      positionIndex: pos.idx,
      positionRole: pos.role,
      positionLabel: shortLabel,
      title: `${card.nameKo} (${card.nameEn})`,
      subtitle: `${card.astro.split('—')[0].trim()}`,
      keywords: activeMeaning,
      hebrew: card.hebrewPath ? card.hebrewPath.split('·')[0].trim() : '',
      showOrientation: true,
    };
  });

  const revealedCount = isFreeSpread
    ? drawnCards.filter((c) => !c.isFaceDown).length
    : drawnCards.length;
  const allRevealed = !isFreeSpread || forceRevealAll || revealedCount === drawnCards.length;

  const dignityLines = allRevealed
    ? analyzeElementalDignities(drawnCards)
    : [
        isEn
          ? `- [Face-Down Guard Active]: Flip all ${drawnCards.length} cards (${revealedCount}/${drawnCards.length} revealed) to compute full Elemental Dignities. (Copying the prompt automatically reveals and exports all cards.)`
          : `- [카드 뒷면 스포일러 방지 대기 중]: 전체 ${drawnCards.length}장 중 ${revealedCount}장 공개됨 — 모든 카드를 뒤집어 오픈하면 황금새벽회 원소 품위 연산이 표시됩니다. (복사 버튼 클릭 시 전체 결과가 즉시 공개·복사됩니다.)`,
      ];
  const distLines = allRevealed
    ? analyzeDistributionAndNumerology(drawnCards)
    : [
        isEn
          ? `- [Face-Down Guard Active]: ${revealedCount}/${drawnCards.length} cards revealed. Click each card back or press "Reveal All Cards" to view distribution statistics.`
          : `- [카드 뒷면 스포일러 방지 대기 중]: 현재 ${revealedCount}/${drawnCards.length}장 오픈됨 — 각 카드 뒷면을 클릭하거나 [전체 카드 오픈] 버튼을 눌러 공개하세요.`,
      ];

  const cardDetailLines = drawnCards.map((c) => {
    if (c.isFaceDown && !forceRevealAll) {
      return isEn
        ? `[#${c.positionIndex} · ${c.positionRole}]: [🂠 Face-Down Card Back — Click the card or "Reveal All" to flip]`
        : `[#${c.positionIndex} · ${c.positionRole}]: [🂠 카드 뒷면 대기 중 — 카드를 클릭하거나 '전체 카드 오픈' 버튼을 눌러 뒤집으세요]`;
    }
    const orientLabel = c.isReversed ? '역방향 (Reversed ↓)' : '정방향 (Upright ↑)';
    return [
      `[#${c.positionIndex} · ${c.positionRole}]: [${c.code.toUpperCase()}] ${c.nameKo} (${c.nameEn}) — ${orientLabel}`,
      `  ├─ 구분 / 원소 / 점성·데칸 배속: ${c.arcana} | 원소: ${c.element} | ${c.astro}${c.hebrewPath ? ` | 카발라 경로: ${c.hebrewPath}` : ''}`,
      `  ├─ 1909 패밀라 콜먼 스미스 원화 도상(Iconography): ${c.iconography}`,
      `  └─ 활성 판독 의미(${c.isReversed ? '역방향' : '정방향'}): ${c.keywords} (참고 — 정: ${c.upright} / 역: ${c.reversed})`,
    ].join('\n');
  });

  const serial = meta.serial || 'ORACLE-WESTERN-01';
  const titleKo = meta.titleKo || '웨이트 타로';
  const titleEn = meta.titleEn || 'Rider-Waite-Smith Tarot';
  const spreadDisplayKo = isFreeSpread ? `자유 스프레드 (${drawnCards.length}장 사용자 정의 배열)` : spread.nameKo;
  const spreadDisplayEn = isFreeSpread ? `Custom Free Spread (${drawnCards.length} Cards)` : spread.nameEn;

  const rawLines = [
    `[IF4EVER ORACLE TELEMETRY // ${serial}. ${titleKo} (${titleEn})]`,
    `- 질문(Question): ${String(question ?? '').trim() || '(미지정 — 현재 시점의 전반적 원형 흐름 리딩)'}`,
    `- 점사 시각(Ritual Timestamp): ${tsFormatted}`,
    `- 스프레드 명칭(Spread): ${spreadDisplayKo} [${spreadDisplayEn}] (${drawnCards.length}장)`,
    `- 작동 모드 & 재현 시드(Seed): 디지털 CSPRNG 셔플 (Digital Sortilege) | Seed=${rng.seed} (PRNG Digest: 0x${rng.fingerprint})`,
    `- 역방향(Reversed) 옵션: ${reversalsEnabled ? 'ON (역방향 활성)' : 'OFF (정방향 전용 — 기본값)'}`,
    '',
    '[1. 수비학 및 아르카나·4원소 분포 요약 (Arcana & Numerological Distribution)]',
    ...distLines,
    '',
    '[2. 황금새벽회 원소 품위 자동 연산 (Elemental Dignities — 상생·상극·포위 역학)]',
    ...dignityLines,
    '',
    '[3. 포지션별 78장 웨이트 타로 마스터 DB 무손실 명세]',
    ...cardDetailLines,
  ];

  return {
    engineId: 'tarot',
    serial,
    titleKo,
    titleEn,
    category: meta.category || 'ORACLE-WESTERN',
    seed: rng.seed,
    fingerprint: rng.fingerprint,
    timestamp: tsFormatted,
    reversalsEnabled,
    visualPayload: {
      type: 'card',
      deckType: 'tarot',
      supportsRws: true,
      layout: 'spread',
      cards: drawnCards,
      freeSpread: isFreeSpread
        ? {
            enabled: true,
            cardCount: freeCardCount,
            labels: freeLabels.slice(0, freeCardCount),
            revealedCount,
            allRevealed,
          }
        : null,
    },
    rawText: rawLines.join('\n'),
  };
}

export function renderTarotSlot(slotEl, { state, config, setConfig, onRecompute }) {
  const spreadId = config.spreadId || 'three-ppf';
  const spread = TAROT_SPREADS.find((s) => s.id === spreadId) || TAROT_SPREADS[0];
  const reversalsEnabled = Boolean(config.reversalsEnabled);
  const isFreeSpread = Boolean(spread.isFreeSpread);
  const freeCardCount = clampFreeCardCount(config.freeCardCount ?? 3);
  const seed = state?.seed || 'IF4E-TAROT';
  const revealedCount = isFreeSpread ? getTarotFreeRevealedIndices(seed, freeCardCount).length : 0;
  const allRevealed = isFreeSpread && revealedCount >= freeCardCount;

  const spreadOptionsHtml = TAROT_SPREADS.map(
    (sp) => `<option value="${sp.id}" ${sp.id === spread.id ? 'selected' : ''}>${sp.nameKo}</option>`
  ).join('');

  const countOptionsHtml = Array.from({ length: TAROT_FREE_MAX_CARDS }, (_, i) => {
    const cnt = i + 1;
    return `<option value="${cnt}" ${cnt === freeCardCount ? 'selected' : ''}>${cnt}장</option>`;
  }).join('');

  const freeControlsHtml = isFreeSpread
    ? `
      <div class="slot-controls-row tarot-free-controls-row">
        <label class="field-inline">
          <span class="field-tag">뽑을 카드 개수 (1~12장):</span>
          <select id="select-tarot-free-count" class="input-mono">${countOptionsHtml}</select>
        </label>
        <button type="button" id="btn-tarot-free-reveal-all" class="btn-square btn-compact" ${allRevealed ? 'disabled' : ''}>
          🃏 전체 카드 오픈
        </button>
        <button type="button" id="btn-tarot-free-cover-all" class="btn-square btn-compact" ${revealedCount === 0 ? 'disabled' : ''}>
          🂠 전체 뒷면으로 덮기
        </button>
        <button type="button" id="btn-tarot-free-clear-labels" class="btn-square btn-compact">
          ✕ 자리 입력 비우기
        </button>
      </div>
      <p class="tarot-free-guide-note">
        ※ 아래 화면에 뜬 각 카드 뒷면 하단 입력칸에 자리 의미를 자유롭게 입력하세요 (예: 전체 - 보조1 - 보조2 / 상대방 생각 - 내 생각 - 결론). 카드를 클릭하면 앞면이 공개됩니다.
      </p>
    `
    : '';

  slotEl.innerHTML = `
    <div class="slot-panel">
      <div class="slot-controls-row">
        <label class="field-inline">
          <span class="field-tag">타로 스프레드 배열법:</span>
          <select id="select-tarot-spread" class="input-mono">${spreadOptionsHtml}</select>
        </label>
        <label class="checkbox-square">
          <input type="checkbox" id="chk-tarot-reversals" ${reversalsEnabled ? 'checked' : ''} />
          <span>역방향(Reversed) 허용</span>
        </label>
      </div>
      ${freeControlsHtml}
    </div>
  `;

  slotEl.querySelector('#select-tarot-spread')?.addEventListener('change', (e) => {
    const nextSpreadId = e.target.value;
    if (nextSpreadId === 'free-spread') {
      setAllTarotFreeCardsRevealed(seed, freeCardCount, false);
    }
    setConfig({ spreadId: nextSpreadId }, 'tarot-spread');
    onRecompute(true);
  });

  slotEl.querySelector('#chk-tarot-reversals')?.addEventListener('change', (e) => {
    setConfig({ reversalsEnabled: e.target.checked }, 'tarot-reversals');
    onRecompute(true);
  });

  slotEl.querySelector('#select-tarot-free-count')?.addEventListener('change', (e) => {
    const nextCount = clampFreeCardCount(e.target.value);
    setAllTarotFreeCardsRevealed(seed, nextCount, false);
    setConfig({ freeCardCount: nextCount }, 'tarot-free-count');
    onRecompute(true);
  });

  slotEl.querySelector('#btn-tarot-free-reveal-all')?.addEventListener('click', () => {
    setAllTarotFreeCardsRevealed(seed, freeCardCount, true);
    setConfig({}, 'tarot-free-flip-slot');
    onRecompute(true);
  });

  slotEl.querySelector('#btn-tarot-free-cover-all')?.addEventListener('click', () => {
    setAllTarotFreeCardsRevealed(seed, freeCardCount, false);
    setConfig({}, 'tarot-free-flip-slot');
    onRecompute(true);
  });

  slotEl.querySelector('#btn-tarot-free-clear-labels')?.addEventListener('click', () => {
    setConfig({ freeLabels: normalizeFreeLabels([]) }, 'tarot-free-clear');
    onRecompute(true);
  });
}

export const tarotEngine = {
  id: 'tarot',
  defaultOptions: {
    spreadId: 'three-ppf',
    reversalsEnabled: false,
    freeCardCount: 3,
    freeLabels: Array.from({ length: TAROT_FREE_MAX_CARDS }, () => ''),
  },
  evaluate: evaluateTarot,
  renderSlot: renderTarotSlot,
};

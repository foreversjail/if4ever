/**
 * [05] 프티 레노먼드 (Petit Lenormand — 36-Card Classical Cartomancy & Grand Tableau Engine)
 * Route: #/lenormand
 *
 * Includes:
 *  - Complete 36-card Master DB (#01 Rider [9♥] ~ #36 Cross [6♣]) with Playing Card Inserts,
 *    Polarity, Traditional Timing, House Themes, and Core Combination Meanings
 *  - Spreads: Pair (2), Trio (3), Line of Five (5), Box Spread (3x3, 9),
 *             Grand Tableau 8x4+4 (36) & Grand Tableau 9x4 (36)
 *  - Querent Significator selector: 28 Gentleman (신사) or 29 Lady (숙녀)
 *  - Full Mathematical Relational Engine:
 *      * 36 Houses Mapping + Own-House Resonance + Mutual Reception pairs
 *      * Complete House Chain cycle tracing (from House 01, Significator House, and all disjoint cycles)
 *      * Significator Axes (Above/Conscious, Below/Root, Left/Past, Right/Future)
 *      * 8-Directional Halo, Mirroring (H/V/Diag), Chess Knighting, 4 Corners, 8x4+4 Cross of Fate
 */

import { createSeededRng } from '../core/entropy.js';
import { formatRitualTimestamp } from '../core/state.js';
import { computeTableauRelations } from '../visual/svgForge.js';

export const LENORMAND_SPREADS = [
  { id: 'gt-8x4+4', nameKo: '그랑 태블로 8×4+4 — 정통 피케 & 운명의 십자가 (36장)', nameEn: 'Grand Tableau 8x4+4 (36 Cards)', count: 36, layout: '8x4+4' },
  { id: 'gt-9x4', nameKo: '그랑 태블로 9×4 — 정통 직사각형 전체 배열 (36장)', nameEn: 'Grand Tableau 9x4 (36 Cards)', count: 36, layout: '9x4' },
  { id: 'box-3x3', nameKo: '박스 스프레드 3×3 — 9장 초상화 배열 (9장)', nameEn: 'Box Portrait Spread 3x3 (9 Cards)', count: 9, layout: '3x3' },
  { id: 'line-5', nameKo: '라인 오브 파이브 — 5장 중심축 & 대칭 배열 (5장)', nameEn: 'Line of Five (5 Cards)', count: 5, layout: 'spread' },
  { id: 'trio-3', nameKo: '트리오 — 3장 문장 직독 배열 (3장)', nameEn: 'Lenormand Trio (3 Cards)', count: 3, layout: 'spread' },
  { id: 'pair-2', nameKo: '페어 — 2장 주어+수식어 조합 (2장)', nameEn: 'Lenormand Pair (2 Cards)', count: 2, layout: 'spread' },
];

const LENORMAND_RAW = [
  [1, '기수', 'Rider', '9♥', '긍정 (Positive)', '1일~1주 이내 / 매우 빠름 · 1월', '소식·방문·신규 유입의 집', '소식 도착, 방문객, 빠른 전달, 새로운 시작, 기동성', '달려오는 기수가 전하는 즉각적인 소식·제안·인물의 등장과 빠른 국면 전환'],
  [2, '클로버', 'Clover', '6♦', '긍정 (Positive)', '2~4일 이내 / 단기 행운 · 2월', '작은 행운·기회·우연의 집', '뜻밖의 소소한 행운, 타이밍, 낙관, 단기 기회, 유쾌함', '순간적으로 찾아오는 뜻밖의 호재와 위기 모면, 가벼운 기쁨(지속성은 짧으므로 즉시 포착 필요)'],
  [3, '배', 'Ship', '10♠', '긍정·중립 (Positive/Neutral)', '3주~3개월 / 원거리 이동기 · 3월', '여정·무역·확장·갈망의 집', '여행, 해외·원거리, 무역·비즈니스 확장, 이주, 변화의 물결', '물리적·심리적 거리 이동과 교역, 더 넓은 세계로의 출항 및 점진적 전진'],
  [4, '집', 'House', 'K♥', '긍정·안정 (Positive)', '4개월 / 사계절 고정 · 4월', '가정·부동산·안정 기반의 집', '가족, 가택·부동산, 사적 안전지대, 가풍, 내실 다지기', '가정과 주거지, 흔들리지 않는 사적 기반과 내부 구성원들의 결속·보호'],
  [5, '나무', 'Tree', '7♥', '중립 (Neutral)', '5개월~1년 이상 / 장기 숙성 · 5월', '건강·생명력·뿌리·업보의 집', '건강 상태, 느린 성장, 가계 뿌리, 영적 연결, 인내와 지구력', '깊이 뿌리내려 오랜 시간에 걸쳐 자라나는 건강·생명력·숙명적 인연'],
  [6, '구름', 'Clouds', 'K♣', '부정 (Challenging)', '6일~6주 / 안개 걷힐 때까지 · 6월', '혼란·의구심·불확실성의 집', '혼동, 오해, 일시적 먹구름, 모호함(밝은 면과 어두운 면 공존)', '시야를 가리는 일시적 혼선과 불안, 성급한 판단을 보류하고 구름이 걷히길 기다려야 함'],
  [7, '뱀', 'Snake', 'Q♣', '부정 (Challenging)', '7일~7주 / 우회·지연 · 7월', '우회·질투·기만·지혜의 집', '질투와 배신, 교묘한 유혹, 복잡한 우회로, 경쟁자(혹은 치밀한 지략)', '직선으로 가지 못하고 꼬여드는 문제, 숨은 시기심이나 기만적 인물·복잡한 절차 경계'],
  [8, '관', 'Coffin', '9♦', '부정 (Challenging)', '8일~8개월 / 완전 종결 시점 · 8월', '종결·상실·전환점의 집', '완전한 끝맺음, 중단, 방전·질환, 애도, 비워냄을 통한 재탄생', '한 주기의 불가피한 마감과 정지, 더 이상 유효하지 않은 것을 묻어야 새 국면이 열림'],
  [9, '꽃다발', 'Bouquet', 'Q♠', '긍정 (Positive)', '9일~9주 / 봄철 개화기 · 9월', '선물·초대·호감·품격의 집', '기쁜 선물, 초대, 매력과 칭찬, 사교적 호의, 아름다운 조화', '진심 어린 환대와 감사, 매력 발산 및 사교적·감정적 기쁨의 만개'],
  [10, '낫', 'Scythe', 'J♦', '부정·급변 (Challenging/Sharp)', '즉각·돌발적 / 가을 수확기 · 10월', '돌발 절단·결단·수확의 집', '갑작스러운 단절, 외과적 결단, 사고·경고, 혹은 단번의 수확', '예고 없이 날아드는 예리한 절단(칼날 방향의 카드를 베어내며 자루 쪽은 거두어들임)'],
  [11, '채찍', 'Whip', 'J♣', '부정 (Challenging)', '반복적 주기 / 11일~11주 · 11월', '언쟁·반복·훈련·갈등의 집', '언쟁과 마찰, 반복되는 스트레스, 자책, 육체 훈련·경합', '되풀이되는 말다툼과 채찍질하듯 몰아붙이는 긴장, 혹은 고강도 반복 단련'],
  [12, '새', 'Birds', '7♦', '중립·긴장 (Neutral)', '12시간~12일 / 단기 소란 · 12월', '대화·소문·초조함·커플의 집', '수다와 전화·메시지, 구설·가십, 신경성 분주함, 2인 협상', '쉴 새 없이 오가는 연락과 입소문, 들뜬 설렘과 자잘한 신경성 불안의 교차'],
  [13, '어린아이', 'Child', 'J♠', '긍정·중립 (Positive/Neutral)', '곧 시작 / 초기 유아기 단계', '새출발·순수함·소규모의 집', '새출발, 순진무구함, 작은 규모, 자녀·연하, 미숙하지만 신선한 첫걸음', '작고 순수하게 막 태동하는 초기 단계, 편견 없는 호기심 또는 경험 부족'],
  [14, '여우', 'Fox', '9♣', '부정·경계 (Challenging/Work)', '타이밍 관망 / 야간·은밀한 시기', '생업·전략·사기 경계의 집', '기민한 처세와 전략, 직장 생업, 속임수·의심, 자기 이익 보호', '생존을 위한 영리한 눈치와 실무 수완, 동시에 아전인수격 기만·함정에 대한 철저한 검증 요구'],
  [15, '곰', 'Bear', '10♣', '긍정·권력 (Positive/Power)', '15일~15개월 / 장기 보유', '권력·재력·보스·모성의 집', '강력한 권위자·상사, 목돈·자산 운용, 든든한 보호(과잉 통제 주의)', '묵직한 재정 규모와 주도권, 조직의 실권자나 강한 보호 본능의 영향력'],
  [16, '별', 'Stars', '6♥', '긍정 (Positive)', '야간 / 겨울 밤 · 이상 실현기', '희망·네트워크·청사진의 집', '명확한 이정표와 희망, 영감, 온라인·확산 네트워크, 명성', '어둠 속 정확한 방향을 안내하는 북극성 같은 비전, 순조로운 평판 확산과 소망의 정렬'],
  [17, '황새', 'Stork', 'Q♥', '긍정 (Positive)', '계절 전환기 / 봄 · 17일~17주', '변화·이사·승진·개선의 집', '긍정적 변화와 업그레이드, 이사·이직, 순환 복귀, 출산·새 국면', '더 나은 환경으로 둥지를 옮기는 생산적 이동과 단계 상승'],
  [18, '개', 'Dog', '10♥', '긍정 (Positive)', '지속적·변함없음 / 18일 · 여름', '우정·충성·신뢰 조력자의 집', '진실한 친구, 변치 않는 충성심, 믿을 만한 동료·전문가, 지지', '조건 없이 곁을 지키는 신의와 검증된 조력자의 든든한 동행'],
  [19, '탑', 'Tower', '6♠', '중립 (Neutral)', '장기간 / 1년 이상 · 과거 유산', '공공기관·대기업·경계·고독의 집', '관공서·법원·대학·대기업, 법규와 제도, 자립적 고독, 높은 시야', '공식 제도와 거대 기관의 울타리, 혹은 스스로 성벽을 쌓고 거리를 두는 독립성'],
  [20, '정원', 'Garden', '8♠', '긍정·중립 (Positive/Neutral)', '모임 당일 / 낮 시간 · 20일', '대중·사교계·커뮤니티의 집', '모임·행사·네트워킹, 대중 공개, 여론과 평판, 오픈된 광장', '닫힌 문을 나와 다수의 사람들과 교류하는 공적 무대와 사회적 노출'],
  [21, '산', 'Mountain', '8♣', '부정 (Challenging)', '장기 정체·지연 / 겨울철', '장애물·지연·장벽의 집', '거대한 장벽과 교착, 완강한 지연, 우회 필요, 무거운 부담', '정면 돌파가 어려운 높은 물리적·제도적 장애물, 인내심 있는 우회로 개척이 요구됨'],
  [22, '갈림길', 'Crossroads', 'Q♦', '중립 (Neutral)', '2일·2주·2개월 / 분기점 도래', '선택·대안·복수 경로의 집', '중대한 양자택일, 복수의 대안, 투잡·다각화, 자유의지 결정', '하나의 길이 둘 이상으로 나뉘는 의사결정 국면, 주체적 결단이 운명을 가름'],
  [23, '쥐', 'Mice', '7♣', '부정 (Challenging)', '점진적·즉각 누수 진행 중', '손실·불안·누수·소모의 집', '야금야금 갉아먹는 손실, 스트레스·불안, 도난·분실, 에너지 고갈', '눈에 띄지 않게 축적되는 금전·체력·신뢰의 누수와 신경 쇠약 경보'],
  [24, '심장', 'Heart', 'J♥', '긍정 (Positive)', '봄~여름 / 감정 고조기 · 24일', '사랑·열정·진심·애착의 집', '뜨거운 애정과 로맨스, 진심 어린 호감, 열정, 자비와 헌신', '계산을 넘어선 순수한 마음의 끌림과 가슴 뛰는 열정의 중심'],
  [25, '반지', 'Ring', 'A♣', '긍정 (Positive)', '약속 기한 / 반복 순환 주기', '계약·결혼·서약·순환의 집', '정식 계약 체결, 약혼·결혼, 확고한 파트너십, 책임 있는 순환 고리', '구속력 있는 합의와 신의의 서약, 끊어지지 않고 완결되는 공식 결속'],
  [26, '책', 'Book', '10♦', '중립 (Neutral)', '아직 미공개 / 밝혀질 때까지', '비밀·학문·전문지식의 집', '감춰진 비밀, 미공개 정보, 학업·연구·자격, 장부·문서 기록', '아직 책장이 열리지 않은 미지의 진실이거나 깊이 파고들어야 할 전문 학식'],
  [27, '편지', 'Letter', '7♠', '중립 (Neutral)', '수일 내 / 단기 문서 도착 · 27일', '문서·서류·통지·메시지의 집', '이메일·문자·우편, 계약서·이력서·통지서, 성적표·처방전, 공식 소식', '기록으로 남는 서면 통지와 명확한 정보 전달'],
  [28, '신사', 'Gentleman', 'A♥', '중립·인물 (Significator)', '현재 시점 (인물 주체)', '남성 질문자·핵심 파트너의 집', '남성 질문자 본인, 혹은 여성/타 질문자의 핵심 남성 상대·배우자·중요 인물', '태블로 내 능동적 주체 또는 핵심 남성 파트너를 대변하는 제1시그니피케이터'],
  [29, '숙녀', 'Lady', 'A♠', '중립·인물 (Significator)', '현재 시점 (인물 주체)', '여성 질문자·핵심 파트너의 집', '여성 질문자 본인, 혹은 남성/타 질문자의 핵심 여성 상대·배우자·중요 인물', '태블로 내 수용적·직관적 주체 또는 핵심 여성 파트너를 대변하는 제2시그니피케이터'],
  [30, '백합', 'Lily', 'K♠', '긍정 (Positive)', '겨울 / 장기·원숙기 · 30일 이상', '성숙·평화·도덕·연륜의 집', '품위와 도덕적 순결, 평온함, 원로·후원자, 오랜 숙성, 깊은 관능적 조화', '세월이 빚어낸 고결한 명예와 흔들림 없는 평화, 어른스러운 성숙함'],
  [31, '태양', 'Sun', 'A♦', '대길 긍정 (Highly Positive)', '낮 시간 / 여름 · 확실한 성사', '성공·승리·명료함·활력의 집', '압도적 성공과 승리, 카리스마, 진실의 조명, 넘치는 생명 에너지', '어두운 그림자를 단번에 걷어내는 최고의 길성(吉星), 명백한 성취와 활력'],
  [32, '달', 'Moon', '8♥', '긍정·감성 (Positive/Subtle)', '한 달(음력 주기) / 저녁~밤', '명성·감수성·직관·로맨스의 집', '사회적 인지도와 명예, 깊은 감수성과 로맨스, 무의식·직관, 창의력', '타인의 마음속에 각인되는 매력·명성과 밤마다 차오르는 섬세한 정서적 공명'],
  [33, '열쇠', 'Key', '8♦', '대길 긍정 (Highly Positive)', '지금 즉시 / 결정적 순간', '해결책·운명적 개방·필연의 집', '확실한 해결책, 닫힌 문 개방, 필연적 중요성(Yes 확정), 핵심 단서', '막혀 있던 난제를 여는 마스터키이자 운명적으로 반드시 일어날 핵심 포인트'],
  [34, '물고기', 'Fish', 'K♦', '긍정 (Positive)', '유동적 흐름 / 4일·4주', '재물·현금흐름·자유·풍요의 집', '현금 유동성과 수익, 독립 사업·프리랜스, 풍요로운 자원, 유연한 흐름', '막힘없이 흐르는 자금줄과 실리적 풍요, 구속받지 않는 자유로운 교류'],
  [35, '닻', 'Anchor', '9♠', '긍정·고정 (Positive/Stable)', '9월 / 장기 정착·영속', '안정·직업 소명·정착의 집', '흔들림 없는 안정, 평생 직업·핵심 기반 도달, 끈기(지나치면 고착화)', '폭풍우 속에서도 배를 단단히 고정하는 안전한 항구와 장기적 성취 정착'],
  [36, '십자가', 'Cross', '6♣', '부정·숙명 (Challenging/Karmic)', '즉시 작동 또는 피할 수 없는 기한', '숙명·시험·신념·무거운 짐의 집', '카르마적 시련과 무거운 책임, 피할 수 없는 통과의례, 영적 신념과 구원', '삶이 부여한 묵직한 과업과 시련, 회피 대신 정면으로 짊어질 때 완성되는 소명'],
];

export const LENORMAND_MASTER_DB = LENORMAND_RAW.map(
  ([cardNumber, nameKo, nameEn, insert, polarity, timing, houseTheme, keywords, coreMeaning]) => ({
    cardNumber,
    code: `LEN-${String(cardNumber).padStart(2, '0')}`,
    nameKo,
    nameEn,
    insert,
    polarity,
    timing,
    houseTheme,
    keywords,
    coreMeaning,
    iconography: `프티 레노먼드 #${String(cardNumber).padStart(2, '0')} [${nameKo} · ${nameEn}] 목판화 도상 및 플레잉 인서트 [${insert}]`,
  })
);

export const LENORMAND_BY_NUM = Object.fromEntries(
  LENORMAND_MASTER_DB.map((c) => [c.cardNumber, c])
);

/* ==========================================================================
   GEOMETRIC GRID COORDINATE & HOUSE CHAIN SOLVERS
   ========================================================================== */

function coordOf(idx, layout) {
  if (layout === '3x3') {
    return { row: Math.floor(idx / 3), col: idx % 3, inFateCross: false };
  }
  if (layout === '9x4') {
    return { row: Math.floor(idx / 9), col: idx % 9, inFateCross: false };
  }
  // '8x4+4'
  if (idx < 32) {
    return { row: Math.floor(idx / 8), col: idx % 8, inFateCross: false };
  }
  return { row: 4, col: 2 + (idx - 32), inFateCross: true };
}

function indexAt(row, col, layout) {
  if (row < 0 || col < 0) return -1;
  if (layout === '3x3') {
    return row < 3 && col < 3 ? row * 3 + col : -1;
  }
  if (layout === '9x4') {
    return row < 4 && col < 9 ? row * 9 + col : -1;
  }
  if (row < 4) {
    return col < 8 ? row * 8 + col : -1;
  }
  if (row === 4 && col >= 2 && col <= 5) {
    return 32 + (col - 2);
  }
  return -1;
}

function cardShort(c) {
  return `#${String(c.cardNumber).padStart(2, '0')} ${c.nameKo}[${c.insert}]`;
}

function traceAllHouseChains(cards36, significatorNumber) {
  // House h (1..36) holds cards36[h - 1] with cardNumber = nextHouse
  const visited = new Set();
  const cycles = [];

  const traceFrom = (startHouse) => {
    if (visited.has(startHouse)) return null;
    const chain = [];
    let curr = startHouse;
    while (!visited.has(curr)) {
      visited.add(curr);
      const placed = cards36[curr - 1];
      chain.push({ house: curr, card: placed });
      curr = placed.cardNumber;
    }
    return { startHouse, steps: chain, closesAt: curr };
  };

  // Prioritize House 1 (Rider) and Significator House (28 or 29) first, then all remaining cycles
  const priorityStarts = [1, significatorNumber, significatorNumber === 28 ? 29 : 28];
  priorityStarts.forEach((h) => {
    const c = traceFrom(h);
    if (c) cycles.push(c);
  });
  for (let h = 1; h <= 36; h += 1) {
    const c = traceFrom(h);
    if (c) cycles.push(c);
  }

  return cycles.map((cyc, idx) => {
    const pathText = cyc.steps
      .map((s) => `H${String(s.house).padStart(2, '0')}(${LENORMAND_BY_NUM[s.house].nameKo}의 집)→[${cardShort(s.card)}]`)
      .join(' ➔ ');
    const tag =
      cyc.startHouse === 1
        ? '제1기수 체인(주 서사)'
        : cyc.startHouse === significatorNumber
        ? '시그니피케이터 고유 체인'
        : `독립 순환 체인 #${idx + 1}`;
    return `- [${tag} (${cyc.steps.length}단계 순환)]: ${pathText} ➔ H${String(cyc.closesAt).padStart(2, '0')} 귀환`;
  });
}

function analyzeGrandTableauGeometry(cards36, layout, significatorNumber) {
  const lines = [];
  const partnerNumber = significatorNumber === 28 ? 29 : 28;

  // 1. Self-housed & Mutual Reception
  const ownHouseCards = [];
  const mutualPairs = [];
  cards36.forEach((c, idx) => {
    const h = idx + 1;
    if (c.cardNumber === h) {
      ownHouseCards.push(`제${h}하우스 [${cardShort(c)}] (자기 집 귀환 — 본연의 힘 200% 발현)`);
    } else if (c.cardNumber > h) {
      const otherPlaced = cards36[c.cardNumber - 1];
      if (otherPlaced && otherPlaced.cardNumber === h) {
        mutualPairs.push(
          `제${h}하우스(${LENORMAND_BY_NUM[h].nameKo}의 집) ↔ 제${c.cardNumber}하우스(${c.nameKo}의 집): [${cardShort(c)}] ⇄ [${cardShort(otherPlaced)}] 맞교환(Mutual Reception)`
        );
      }
    }
  });

  lines.push(
    `- 자가 하우스 귀환(In Own House): ${ownHouseCards.length > 0 ? ownHouseCards.join(' | ') : '없음'}`
  );
  lines.push(
    `- 상호 하우스 맞교환(Mutual Reception): ${mutualPairs.length > 0 ? mutualPairs.join(' | ') : '없음'}`
  );

  // 2. Corners & Cross of Fate
  const cornerIndices = layout === '9x4' ? [0, 8, 27, 35] : [0, 7, 24, 31];
  lines.push(
    `- 4대 코너 카드 (질문 전체의 거시적 테두리·진단 프레임): ${cornerIndices
      .map((i) => `H${String(i + 1).padStart(2, '0')}:${cardShort(cards36[i])}`)
      .join(' / ')}`
  );

  if (layout === '8x4+4') {
    const fateCross = [32, 33, 34, 35].map(
      (i) => `H${i + 1}(${LENORMAND_BY_NUM[i + 1].nameKo}의 집):${cardShort(cards36[i])}`
    );
    lines.push(`- 운명의 십자가 (8×4 하단 4장 — 피할 수 없는 당면 결론): ${fateCross.join(' ➔ ')}`);
  } else {
    const centerHeart = [13, 14, 22, 23].map(
      (i) => `H${i + 1}:${cardShort(cards36[i])}`
    );
    lines.push(`- 9×4 중앙 심장부 코어 4장 (H14·H15·H23·H24): ${centerHeart.join(' / ')}`);
  }

  // 3. Significator Coordinate Axes, 8-Direction Halo, Mirroring, Knighting
  const sigIdx = cards36.findIndex((c) => c.cardNumber === significatorNumber);
  const partIdx = cards36.findIndex((c) => c.cardNumber === partnerNumber);
  const sigCoord = coordOf(sigIdx, layout);
  const partCoord = coordOf(partIdx, layout);

  lines.push('');
  lines.push(`[시그니피케이터 주인공 (${cardShort(LENORMAND_BY_NUM[significatorNumber])}) 정밀 기하학 좌표 판독]`);
  lines.push(
    `- 주인공 현재 위치: 제${sigIdx + 1}하우스 [${LENORMAND_BY_NUM[sigIdx + 1].nameKo}의 집 — ${LENORMAND_BY_NUM[sigIdx + 1].houseTheme}] (${sigCoord.row + 1}행 ${sigCoord.col + 1}열${sigCoord.inFateCross ? ' · 운명의 십자가 내부!' : ''})`
  );
  lines.push(
    `- 상대 인격 카드 (${cardShort(LENORMAND_BY_NUM[partnerNumber])}) 위치: 제${partIdx + 1}하우스 [${LENORMAND_BY_NUM[partIdx + 1].nameKo}의 집] (${partCoord.row + 1}행 ${partCoord.col + 1}열) | 격자 거리: 행편차 ${Math.abs(sigCoord.row - partCoord.row)}, 열편차 ${Math.abs(sigCoord.col - partCoord.col)}`
  );

  // Above / Below / Left / Right rays
  const maxRows = layout === '8x4+4' ? 5 : 4;
  const maxCols = layout === '9x4' ? 9 : 8;

  const aboveCards = [];
  for (let r = sigCoord.row - 1; r >= 0; r -= 1) {
    const idx = indexAt(r, sigCoord.col, layout);
    if (idx !== -1) aboveCards.push(`H${String(idx + 1).padStart(2, '0')}:${cardShort(cards36[idx])}`);
  }
  const belowCards = [];
  for (let r = sigCoord.row + 1; r < maxRows; r += 1) {
    const idx = indexAt(r, sigCoord.col, layout);
    if (idx !== -1) belowCards.push(`H${String(idx + 1).padStart(2, '0')}:${cardShort(cards36[idx])}`);
  }
  const leftCards = [];
  for (let c = sigCoord.col - 1; c >= 0; c -= 1) {
    const idx = indexAt(sigCoord.row, c, layout);
    if (idx !== -1) leftCards.push(`H${String(idx + 1).padStart(2, '0')}:${cardShort(cards36[idx])}`);
  }
  const rightCards = [];
  for (let c = sigCoord.col + 1; c < maxCols; c += 1) {
    const idx = indexAt(sigCoord.row, c, layout);
    if (idx !== -1) rightCards.push(`H${String(idx + 1).padStart(2, '0')}:${cardShort(cards36[idx])}`);
  }

  lines.push(`- 상단 수직축 (의식·생각·머릿속 과업): ${aboveCards.length > 0 ? aboveCards.join(' ↑ ') : '(최상단 위치 — 머릿속을 누르는 상위 압박 없음)'}`);
  lines.push(`- 하단 수직축 (발밑·무의식·현실 통제 영역): ${belowCards.length > 0 ? belowCards.join(' ↓ ') : '(최하단 위치 — 발밑에 숨긴 요소 없이 현재 현실과 직결됨)'}`);
  lines.push(`- 좌측 수평축 (지나온 과거 궤적): ${leftCards.length > 0 ? leftCards.join(' ← ') : '(행의 최좌측 시작점 — 과거를 뒤로하고 완전히 새 국면 진입)'}`);
  lines.push(`- 우측 수평축 (다가올 미래 진행선): ${rightCards.length > 0 ? rightCards.join(' → ') : '(행의 최우측 끝점 — 현재 장의 마무리 및 전환 임박)'}`);

  // 8-direction Halo
  const dirs8 = [
    [-1, -1, '좌상(과거의식)'], [-1, 0, '상(직접생각)'], [-1, 1, '우상(미래염원)'],
    [0, -1, '좌(직전과거)'], [0, 1, '우(직후미래)'],
    [1, -1, '좌하(과거기반)'], [1, 0, '하(발밑토대)'], [1, 1, '우하(현실행보)'],
  ];
  const haloItems = dirs8
    .map(([dr, dc, label]) => {
      const tIdx = indexAt(sigCoord.row + dr, sigCoord.col + dc, layout);
      return tIdx !== -1 ? `${label}: ${cardShort(cards36[tIdx])}(H${String(tIdx + 1).padStart(2, '0')})` : null;
    })
    .filter(Boolean);
  lines.push(`- 주인공 포위 8방향 카드 (Immediate Halo): ${haloItems.join(' | ')}`);

  // Knighting & Mirroring via canonical svgForge solver
  const { knightIndices, mirrorIndices } = computeTableauRelations(cards36, layout, sigIdx);
  lines.push(
    `- 나이트 행마(Knighting — 체스 L자 행마 변칙·숨은 연결): ${
      knightIndices.length > 0
        ? knightIndices.map((k) => `H${String(k + 1).padStart(2, '0')}:${cardShort(cards36[k])}`).join(' | ')
        : '없음'
    }`
  );
  lines.push(
    `- 미러링(Mirroring — 수평·수직·대각 대칭 공명 카드): ${
      mirrorIndices.length > 0
        ? mirrorIndices.map((m) => `H${String(m + 1).padStart(2, '0')}:${cardShort(cards36[m])}`).join(' | ')
        : '없음'
    }`
  );

  return lines;
}

function analyzeBox3x3Geometry(cards9) {
  const lines = [
    `- 중앙 심장 카드 (#5 핵심 주제): ${cardShort(cards9[4])} — ${cards9[4].keywords}`,
    `- 가로 1행 (의식·생각·외적 계기 #1-#2-#3): ${[0, 1, 2].map((i) => cardShort(cards9[i])).join(' ➔ ')}`,
    `- 가로 2행 (현재 핵심 전개선 #4-#5-#6): ${[3, 4, 5].map((i) => cardShort(cards9[i])).join(' ➔ ')}`,
    `- 가로 3행 (기반·무의식·현실 귀결 #7-#8-#9): ${[6, 7, 8].map((i) => cardShort(cards9[i])).join(' ➔ ')}`,
    `- 세로 좌열 (과거 원인 #1-#4-#7): ${[0, 3, 6].map((i) => cardShort(cards9[i])).join(' ↓ ')}`,
    `- 세로 중열 (현재 실체 #2-#5-#8): ${[1, 4, 7].map((i) => cardShort(cards9[i])).join(' ↓ ')}`,
    `- 세로 우열 (미래 결과 #3-#6-#9): ${[2, 5, 8].map((i) => cardShort(cards9[i])).join(' ↓ ')}`,
    `- 주대각선 (#1-#5-#9 발전축): ${[0, 4, 8].map((i) => cardShort(cards9[i])).join(' ↘ ')}`,
    `- 부대각선 (#3-#5-#7 변수축): ${[2, 4, 6].map((i) => cardShort(cards9[i])).join(' ↙ ')}`,
    `- 코너 4장 테두리 (#1·#3·#7·#9): ${[0, 2, 6, 8].map((i) => cardShort(cards9[i])).join(' / ')}`,
    `- 다이아몬드 십자 (#2·#4·#6·#8 과정 동력): ${[1, 3, 5, 7].map((i) => cardShort(cards9[i])).join(' / ')}`,
    `- 1~9번 미니 하우스 대응: ${cards9
      .map((c, idx) => `H0${idx + 1}(${LENORMAND_BY_NUM[idx + 1].nameKo} 자리)=[${cardShort(c)}]`)
      .join(' | ')}`,
  ];
  return lines;
}

/* ==========================================================================
   EVALUATION & WORKSPACE SLOT UI
   ========================================================================== */

function parseNumberSequence36(seqText, fallbackDeck) {
  const nums = String(seqText || '')
    .split(/[\s,;/]+/)
    .map((t) => parseInt(t, 10))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 36);
  const seen = new Set();
  const ordered = [];
  nums.forEach((n) => {
    if (!seen.has(n)) {
      seen.add(n);
      ordered.push(n);
    }
  });
  fallbackDeck.forEach((c) => {
    if (!seen.has(c.cardNumber)) {
      seen.add(c.cardNumber);
      ordered.push(c.cardNumber);
    }
  });
  return ordered.slice(0, 36);
}

export function evaluateLenormand(context = {}, meta = {}) {
  const {
    seed = 'IF4E-LENORMAND',
    gender = 'M',
    ritualTimestamp = { date: '', time: '' },
    question = '',
    config = {},
  } = context;

  const spreadId = config.spreadId || 'box-3x3';
  const spread = LENORMAND_SPREADS.find((s) => s.id === spreadId) || LENORMAND_SPREADS[2];
  const defaultSig = gender === 'F' ? 29 : 28;
  const significatorNumber =
    Number(config.significatorNumber) === 29
      ? 29
      : Number(config.significatorNumber) === 28
      ? 28
      : defaultSig;

  const rng = createSeededRng(seed, `lenormand-${spread.id}`);
  const tsFormatted = formatRitualTimestamp(ritualTimestamp);
  const selectedCards = rng.drawUnique(LENORMAND_MASTER_DB, spread.count);

  const cards = selectedCards.map((c, idx) => {
    const houseNo = idx + 1;
    const posLabel =
      spread.count === 36
        ? `H${String(houseNo).padStart(2, '0')} (${LENORMAND_BY_NUM[houseNo].nameKo}의 집)`
        : spread.count === 9
        ? `BOX #${houseNo}`
        : `POS #${houseNo}`;
    return {
      ...c,
      houseNumber: houseNo,
      positionLabel: spread.count === 36 ? `H${String(houseNo).padStart(2, '0')}` : posLabel,
      fullPositionLabel: posLabel,
      title: `${String(c.cardNumber).padStart(2, '0')}. ${c.nameKo}`,
      subtitle: `${c.nameEn} (${c.insert})`,
      showOrientation: false,
    };
  });

  const cardDetailLines = cards.map((c) => {
    const houseNote =
      spread.count === 36
        ? ` | 배치 하우스: 제${c.houseNumber}하우스 [${LENORMAND_BY_NUM[c.houseNumber].nameKo}의 집 — ${LENORMAND_BY_NUM[c.houseNumber].houseTheme}]`
        : '';
    return `[${c.fullPositionLabel}]: #${String(c.cardNumber).padStart(2, '0')} ${c.nameKo} (${c.nameEn}) [인서트: ${c.insert}]${houseNote} | 극성: ${c.polarity} | 시간성: ${c.timing} | 핵심 키워드: ${c.keywords} | 정통 의미: ${c.coreMeaning}`;
  });

  const geoSectionLines = [];
  if (spread.count === 36) {
    geoSectionLines.push(...analyzeGrandTableauGeometry(cards, spread.layout, significatorNumber));
    geoSectionLines.push('');
    geoSectionLines.push('[36하우스 체인 연쇄 추적 (Complete Permutation House Chains)]');
    geoSectionLines.push(...traceAllHouseChains(cards, significatorNumber));
  } else if (spread.count === 9) {
    geoSectionLines.push(...analyzeBox3x3Geometry(cards));
    const focalIdx = cards.findIndex((c) => c.cardNumber === significatorNumber);
    const activeFocal = focalIdx !== -1 ? focalIdx : 4;
    const rel = computeTableauRelations(cards, '3x3', activeFocal);
    geoSectionLines.push(
      `- 기준점(#${activeFocal + 1} ${cardShort(cards[activeFocal])}) 나이트 행마: ${rel.knightIndices.map((k) => `#${k + 1} ${cardShort(cards[k])}`).join(' | ')}`
    );
    geoSectionLines.push(
      `- 기준점(#${activeFocal + 1} ${cardShort(cards[activeFocal])}) 대칭 미러링: ${rel.mirrorIndices.map((m) => `#${m + 1} ${cardShort(cards[m])}`).join(' | ')}`
    );
  } else {
    for (let i = 0; i < cards.length - 1; i += 1) {
      geoSectionLines.push(
        `- [연속 조합 #${i + 1}+#${i + 2}]: 주어 [${cardShort(cards[i])}] + 수식어 [${cardShort(cards[i + 1])}] → "${cards[i].nameKo}" 영역이 "${cards[i + 1].keywords.split(',')[0]}" 성질로 전개됨`
      );
    }
    if (cards.length === 5) {
      geoSectionLines.push(`- [라인 오브 파이브 중심축 #3]: ${cardShort(cards[2])} (${cards[2].coreMeaning})`);
      geoSectionLines.push(`- [외곽 미러링 #1 ↔ #5]: ${cardShort(cards[0])} ↔ ${cardShort(cards[4])} (도입 원인과 최종 귀결의 공명)`);
      geoSectionLines.push(`- [내측 미러링 #2 ↔ #4]: ${cardShort(cards[1])} ↔ ${cardShort(cards[3])} (직전 작용과 직후 반응의 대칭)`);
    }
  }

  const serial = meta.serial || 'ORACLE-WESTERN-04';
  const titleKo = meta.titleKo || '레노먼드';
  const titleEn = meta.titleEn || 'Petit Lenormand';

  const rawLines = [
    `[IF4EVER ORACLE TELEMETRY // ${serial}. ${titleKo} (${titleEn})]`,
    `- 질문(Question): ${String(question ?? '').trim() || '(미지정 — 현실 사건 및 관계 인과 리딩)'}`,
    `- 점사 시각(Ritual Timestamp): ${tsFormatted}`,
    `- 배열법(Spread): ${spread.nameKo} [${spread.nameEn}]`,
    `- 지정 질문자 시그니피케이터: #${significatorNumber} ${LENORMAND_BY_NUM[significatorNumber].nameKo} (${LENORMAND_BY_NUM[significatorNumber].nameEn} [${LENORMAND_BY_NUM[significatorNumber].insert}])`,
    `- 작동 모드 & 재현 시드(Seed): 디지털 CSPRNG 셔플 (Digital Sortilege) | Seed=${rng.seed} (PRNG Digest: 0x${rng.fingerprint})`,
    '',
    '[1. 기하학적 배열 관계·하우스·시그니피케이터 자동 연산 (Geometric & House Matrix)]',
    ...geoSectionLines,
    '',
    '[2. 포지션별 36장 프티 레노먼드 마스터 DB 무손실 명세]',
    ...cardDetailLines,
  ];

  return {
    engineId: 'lenormand',
    serial,
    titleKo,
    titleEn,
    category: meta.category || 'ORACLE (WESTERN)',
    seed: rng.seed,
    fingerprint: rng.fingerprint,
    timestamp: tsFormatted,
    reversalsEnabled: false,
    visualPayload: {
      type: 'card',
      deckType: 'lenormand',
      supportsRws: false,
      layout: spread.layout,
      significatorNumber,
      cards,
    },
    rawText: rawLines.join('\n'),
  };
}

export function renderLenormandSlot(slotEl, { state, config, setConfig, onRecompute }) {
  const spreadId = config.spreadId || 'box-3x3';
  const spread = LENORMAND_SPREADS.find((s) => s.id === spreadId) || LENORMAND_SPREADS[2];
  const defaultSig = state.gender === 'F' ? 29 : 28;
  const sigNum =
    Number(config.significatorNumber) === 29
      ? 29
      : Number(config.significatorNumber) === 28
      ? 28
      : defaultSig;

  const spreadOpts = LENORMAND_SPREADS.map(
    (s) => `<option value="${s.id}" ${s.id === spread.id ? 'selected' : ''}>${s.nameKo}</option>`
  ).join('');

  slotEl.innerHTML = `
    <div class="slot-panel">
      <div class="slot-controls-row">
        <label class="field-inline">
          <span class="field-tag">레노먼드 배열 선택:</span>
          <select id="select-len-spread" class="input-mono">${spreadOpts}</select>
        </label>
        <div class="slot-control-block">
          <span class="field-tag">질문자 시그니피케이터 (ROW 01 성별 연동):</span>
          <div class="segmented-group" role="radiogroup" aria-label="레노먼드 주인공 선택">
            <button type="button" class="segmented-btn ${sigNum === 28 ? 'is-active' : ''}" data-len-sig="28">28 신사 (A♥)</button>
            <button type="button" class="segmented-btn ${sigNum === 29 ? 'is-active' : ''}" data-len-sig="29">29 숙녀 (A♠)</button>
          </div>
        </div>
      </div>
    </div>
  `;

  slotEl.querySelector('#select-len-spread')?.addEventListener('change', (e) => {
    setConfig({ spreadId: e.target.value }, 'len-spread');
    onRecompute(true);
  });

  slotEl.querySelectorAll('[data-len-sig]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setConfig({ significatorNumber: Number(btn.dataset.lenSig) }, 'len-sig');
      onRecompute(true);
    });
  });
}

export const lenormandEngine = {
  id: 'lenormand',
  defaultOptions: {
    spreadId: 'box-3x3',
  },
  evaluate: evaluateLenormand,
  renderSlot: renderLenormandSlot,
};

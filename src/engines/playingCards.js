/**
 * [10] 플레잉 카드 점 (52+2 Classical Playing Card Cartomancy & Pattern Synergy Engine)
 * Route: #/playing-cards
 *
 * Includes:
 *  - Complete 54-card Master DB (52 Anglo-French Standard Cards + Red Joker + Black Joker)
 *  - Four Suit Domains: ♥ Hearts (감정·가족), ♦ Diamonds (재물·실리), ♣ Clubs (일·활동·지성), ♠ Spades (시련·장애·결단)
 *  - Spreads: 3-Card, 5-Card, 7-Card Horseshoe, Celtic Cross (10), Gypsy 3x3 Box (9)
 *  - Lossless Combination & Pattern Analyzer:
 *      * Color Balance (Red ♥♦ vs Black ♠♣) & Suit Dominance / Flush Runs
 *      * Identical Rank Multiples (Pair / Triple / Four of a Kind) with classical cartomancy lore
 *      * Sequential Rank Straights (3+ consecutive numbers)
 *      * Court Card (J/Q/K) Anglo-French Facing Vectors (incl. One-Eyed Courts J♠, J♥, K♦) & Neighbor Gaze
 */

import { createSeededRng } from '../core/entropy.js';
import { formatRitualTimestamp } from '../core/state.js';

export const PLAYING_SPREADS = [
  {
    id: 'spread-5',
    nameKo: '5장 파이브카드 라인 — 원인·경과·핵심·전개·결과 (5장)',
    nameEn: '5-Card Cartomancy Line (5 Cards)',
    layout: 'spread',
    positions: [
      '1. 근본 배경·출발점',
      '2. 최근 작용 요인',
      '3. 현재 핵심 초점',
      '4. 당면 전개 방향',
      '5. 귀결 및 조언',
    ],
  },
  {
    id: 'spread-3',
    nameKo: '3장 쓰리카드 배열 — 과거·현재·미래 (3장)',
    nameEn: '3-Card Cartomancy Trio (3 Cards)',
    layout: 'spread',
    positions: ['1. 원인·과거', '2. 현재 실상', '3. 향후 결과'],
  },
  {
    id: 'spread-7',
    nameKo: '7장 호스슈 배열 — 운명 흐름 7단계 (7장)',
    nameEn: '7-Card Horseshoe Spread (7 Cards)',
    layout: 'spread',
    positions: [
      '1. 과거 영향',
      '2. 현재 상황',
      '3. 숨겨진 변수',
      '4. 핵심 장애물',
      '5. 주변 환경·인물',
      '6. 최선의 대처법',
      '7. 최종 결과',
    ],
  },
  {
    id: 'gypsy-3x3',
    nameKo: '집시 3×3 박스 배열 — 9장 전방위 관계망 (9장)',
    nameEn: 'Gypsy 3x3 Tableau (9 Cards)',
    layout: '3x3',
    positions: [
      '1. 과거의 생각(좌상)',
      '2. 현재 의식 초점(중상)',
      '3. 미래의 소망(우상)',
      '4. 직전 과거 사건(좌중)',
      '5. 중심 핵·질문자(중앙)',
      '6. 다가올 직접 사건(우중)',
      '7. 숨은 과거 뿌리(좌하)',
      '8. 발밑 현실 토대(중하)',
      '9. 최종 현실 귀결(우하)',
    ],
  },
  {
    id: 'celtic-10',
    nameKo: '켈틱 10장 배열 — 정통 심층 해독 (10장)',
    nameEn: '10-Card Cartomancy Celtic Cross (10 Cards)',
    layout: 'spread',
    positions: [
      '1. 현재 핵심 국면',
      '2. 교차하는 변수·장애',
      '3. 의식적 목표',
      '4. 무의식·현실 뿌리',
      '5. 지나간 배경',
      '6. 가까운 미래',
      '7. 질문자 내면 태도',
      '8. 외부 환경·타인',
      '9. 희망과 우려',
      '10. 최종 종합 결론',
    ],
  },
];

const SUIT_INFO = {
  hearts: {
    sym: '♥',
    ko: '하트',
    en: 'Hearts',
    color: 'Red (적색·길성)',
    domain: '♥ 감정 · 사랑 · 가족 · 친밀함 · 정서적 조화와 치유 (물 Water)',
  },
  diamonds: {
    sym: '♦',
    ko: '다이아몬드',
    en: 'Diamonds',
    color: 'Red (적색·활성)',
    domain: '♦ 재물 · 실리 · 화폐 · 계약 가치 · 현실 감각과 독립성 (흙/불)',
  },
  clubs: {
    sym: '♣',
    ko: '클로버',
    en: 'Clubs',
    color: 'Black (흑색·역동)',
    domain: '♣ 일 · 활동 · 비즈니스 · 지성 · 사회적 노력과 확장 (불/공기)',
  },
  spades: {
    sym: '♠',
    ko: '스페이드',
    en: 'Spades',
    color: 'Black (흑색·엄정)',
    domain: '♠ 시련 · 장애 · 냉철한 결단 · 카르마 · 단절과 변혁 (공기/검)',
  },
};

const RANK_NUMEROLOGY = {
  1: 'A (1 · 시작·근원·집·절대 신호)',
  2: '2 (교환·대화·파트너십·균형)',
  3: '3 (성장·증식·삼각 역동·확산)',
  4: '4 (기반·틀·고정성·정박)',
  5: '5 (변동·신체·균열·적응 시험)',
  6: '6 (경로·회복·소통·과거와의 연결)',
  7: '7 (미지의 변수·영적 시험·조정)',
  8: '8 (사고·조직·균형 이동·실무)',
  9: '9 (결실·소원·전환 직전의 정점)',
  10: '10 (완성·과잉·대규모 변화·여정)',
  11: 'J (11 · 전령·청년·의도·행동 대리인)',
  12: 'Q (12 · 성숙한 여성성·내면 영향력·진실/수용)',
  13: 'K (13 · 최고 권위자·남성성·책임과 결정권)',
};

const RANK_MULTIPLE_LORE = {
  A: {
    2: '에이스 페어(2장): 중요한 신규 계약·파트너십 체결 또는 주거/거점 이동 징조',
    3: '에이스 트리플(3장): 단기간 내 큰 호기 도래 및 인생 무대의 급격한 전환',
    4: '에이스 포카드(4장): 운명적 대변혁, 사회적 지위·장소의 완전한 재편',
  },
  '2': {
    2: '2 페어: 긴밀한 1:1 협상, 비밀 대화 또는 두 갈래 동시 협력',
    3: '2 트리플: 연이은 미팅·교섭 성사, 중재자 역할 부각',
    4: '2 포카드: 사방에서 몰려드는 협력 제안과 관계망의 재정렬',
  },
  '3': {
    2: '3 페어: 선택지 확장, 다자간 협업 또는 소규모 성장 가속',
    3: '3 트리플: 빠른 입소문·확산, 창작·기획의 눈에 띄는 증식',
    4: '3 포카드: 다방면 동시다발적 확장(에너지 분산 관리 필수)',
  },
  '4': {
    2: '4 페어: 현실 기반 강화, 계약·일정의 안정적 이중 잠금',
    3: '4 트리플: 매우 견고한 방어선 구축(혹은 지나친 보수성으로 인한 정체)',
    4: '4 포카드: 완전한 정착·제도권 편입 또는 사방이 틀에 묶인 고정 국면',
  },
  '5': {
    2: '5 페어: 예상치 못한 일정 변경과 신체·감정 에너지의 술렁임',
    3: '5 트리플: 급격한 환경 변화, 기존의 루틴을 깨는 돌파 필요',
    4: '5 포카드: 전면적 판 흔들림과 역동적 재편성',
  },
  '6': {
    2: '6 페어: 과거 인연·사안의 재등장 및 순조로운 이동 경로 확보',
    3: '6 트리플: 막혔던 길의 개통, 화해와 원거리 연결 성사',
    4: '6 포카드: 모든 방향에서 조율과 소통이 맞물리는 조화로운 이행',
  },
  '7': {
    2: '7 페어: 숨은 변수의 교차, 직관적 통찰과 신중한 사실 검증 요구',
    3: '7 트리플: 반전 사건, 영적·심리적 각성이나 뜻밖의 비공개 전환',
    4: '7 포카드: 불가사의한 운명적 개입과 깊은 내적 전환점',
  },
  '8': {
    2: '8 페어: 활발한 소식·서류 교환, 실무 논의와 사교 모임 증가',
    3: '8 트리플: 바쁜 이동·업무 몰입·집단 프로젝트 가속화',
    4: '8 포카드: 폭주하는 정보·일정 속 대대적 조직 개편',
  },
  '9': {
    2: '9 페어: 가시적 성취와 보상 근접, 바라는 소망의 단계적 실현',
    3: '9 트리플: 큰 만족과 결실 증폭(스페이드 9 포함 시 마지막 고비 통과 후 성취)',
    4: '9 포카드: 한 주기의 대단원 달성과 극적인 성취 완료',
  },
  '10': {
    2: '10 페어: 규모 확장, 원거리 이동 또는 묵직한 금전·업무 결산',
    3: '10 트리플: 환경의 완전한 업그레이드와 거시적 국면 완결',
    4: '10 포카드: 압도적 스케일의 종결과 새 시대의 개막',
  },
  J: {
    2: '잭(J) 페어: 젊은 인물·실무자 간 의견 교차 또는 두 가지 새로운 소식/제안 경쟁',
    3: '잭(J) 트리플: 또래 집단·동료 모임 활성화, 경쾌하지만 산만한 논쟁 주의',
    4: '잭(J) 포카드: 수많은 조언자·전령·청년층이 얽힌 떠들썩한 공론장',
  },
  Q: {
    2: '퀸(Q) 페어: 두 여성 인물(또는 내면 감성과 현실 감각)의 긴밀한 대화·미묘한 신경전',
    3: '퀸(Q) 트리플: 강력한 여론·사교계 영향력, 직관과 관계 정치가 판세를 좌우함',
    4: '퀸(Q) 포카드: 최고 수준의 사교·정서·내적 권위가 총집결한 회의 국면',
  },
  K: {
    2: '킹(K) 페어: 실권자·전문가 간의 고위급 협상, 든든한 동업 또는 권위 대립',
    3: '킹(K) 트리플: 강력한 기관·임원진·후원 세력의 개입으로 중대 결정 확정',
    4: '킹(K) 포카드: 거물급 명예와 최고 의사결정권이 작동하는 절대적 공적 무대',
  },
  JOKER: {
    2: '더블 조커(Red + Black Joker 동시 출현!): 모든 기존 예측을 뛰어넘는 운명적 와일드카드·기적적 반전',
  },
};

// [suitKey, rank, numVal, courtGaze, oneEyed, upright, reversed]
const CARDS_RAW = [
  // HEARTS (♥)
  ['hearts', 'A', 1, null, false, '가택·가정의 중심, 진실한 사랑의 시작, 따뜻한 환대와 기쁜 소식', '가정 내 환경 변화, 감정 표현의 어긋남, 방문·소식 지연'],
  ['hearts', '2', 2, null, false, '깊은 애정 결합, 마음이 통하는 1:1 파트너십, 따뜻한 화해와 교감', '사소한 감정 오해, 파트너 간 일시적 거리감'],
  ['hearts', '3', 3, null, false, '즐거운 사교 모임과 기쁨 확산, 감정의 성장(주변 카드에 따라 삼각 구도 주의)', '감정 분산, 성급한 호감 표출로 인한 혼선'],
  ['hearts', '4', 4, null, false, '정서적 안정과 편안한 안식처, 변함없는 신뢰(지나치면 까다로운 기준·미혼 고수)', '안주하려는 고집, 새로운 인연에 대한 방어벽'],
  ['hearts', '5', 5, null, false, '감정의 출렁임과 질투·그리움, 관계 변화의 진통을 통한 재조정', '지나간 인연에 대한 미련 정리, 감정 기복 진정'],
  ['hearts', '6', 6, null, false, '추억과 옛 인연의 온기, 성실한 배려, 상호 신뢰의 회복', '과거 기억에 머무름, 일방적인 베풂으로 인한 피로'],
  ['hearts', '7', 7, null, false, '복잡미묘한 설렘과 백일몽, 상대의 진심을 확인하고 싶은 심리', '환상을 걷어내고 관계의 현실을 또렷이 직시함'],
  ['hearts', '8', 8, null, false, '초대·파티·축하 방문, 호감 어린 연락과 사교적 인기', '약속 시간 변경, 사교 피로감'],
  ['hearts', '9', 9, null, false, '전통 카토만시 최고의 [소원 성취 카드(Wish Card)], 깊은 정서적 만족과 축복', '소원 성취의 약간의 지연 또는 작은 장애물 제거 후 달성'],
  ['hearts', '10', 10, null, false, '가정과 사랑의 완전한 행복, 경사·결혼·다복한 결실, 흉조를 덮는 길성', '기대치가 너무 높아 생기는 사소한 아쉬움'],
  ['hearts', 'J', 11, 'left', true, '[외안의 잭 · ← 좌측 응시] 순수하고 다정한 청년·연인·절친, 진심 어린 애정과 호의적 생각', '감정적 철부지, 변덕스러운 애정 표현, 짝사랑의 조바심'],
  ['hearts', 'Q', 12, 'left', false, '[← 좌측 응시] 따뜻하고 헌신적인 여성(연인·어머니·배우자), 깊은 공감과 사랑스러움', '감정 과잉보호, 서운함의 누적, 예민한 질투'],
  ['hearts', 'K', 13, 'left', false, '[← 좌측 응시] 너그럽고 다감한 남성(아버지·든든한 보호자·상담자), 진심 어린 후원과 애정', '감정에 치우친 우유부단함, 속마음을 감춘 서운함'],

  // DIAMONDS (♦)
  ['diamonds', 'A', 1, null, false, '중요한 문서·계약서·반지·금전 소식 도착, 가치 있는 신규 제안의 핵', '서류·송금 지연, 조건 재검토가 필요한 계약'],
  ['diamonds', '2', 2, null, false, '실무 비즈니스 파트너십, 자금 이체·수수, 실리적 소식 교환', '금전 거래 조건 이견, 소액 지출 마찰'],
  ['diamonds', '3', 3, null, false, '분업·부업·초기 수익 창출, 실무 역량 인정(법적·금전 배분 명확화 필요)', '수익 배분 불명확, 산만한 지출'],
  ['diamonds', '4', 4, null, false, '탄탄한 저축·예금·부동산 기반, 안정된 재무 관리와 유산·자산 보존', '지나친 구두쇠 기질, 유동성 경직'],
  ['diamonds', '5', 5, null, false, '시장·직무 환경의 변동, 지출 구조 개편, 활동 반경의 실리적 이동', '충동 구매 경계, 변동성 진정 국면'],
  ['diamonds', '6', 6, null, false, '채무 상환·정산, 공정한 보수와 자금 순환 회복, 두 번째 실리 기회', '미수금 회수 지연, 조건부 지원'],
  ['diamonds', '7', 7, null, false, '투자·사업 성과의 중간 점검, 협상 테이블의 줄다리기, 운이 따르는 실무 승부', '투기성 기대 자제, 꼼꼼한 손익 재계산 요구'],
  ['diamonds', '8', 8, null, false, '꾸준한 근로 소득, 실무 출장·소규모 거래 성사, 차곡차곡 쌓이는 재산', '단기 지출 증가, 루틴 업무의 피로'],
  ['diamonds', '9', 9, null, false, '뜻밖의 횡재·수익 실현(New Money), 독립적 실행력과 유리한 기회 선점', '기대 수익 시점의 이연, 기회 포착을 위한 추가 준비'],
  ['diamonds', '10', 10, null, false, '대규모 자금·풍요·성공적 매매, 재정적 안정의 정점과 먼 거리 교역 성취', '큰돈이 오가는 만큼 세밀한 세무·계약 관리 필요'],
  ['diamonds', 'J', 11, 'left', false, '[← 좌측 응시] 영리하고 계산이 빠른 실무자·친척·메신저, 실속 있는 상업 정보 전달', '자기 이익만 챙기는 약삭빠름, 얄팍한 상술 경계'],
  ['diamonds', 'Q', 12, 'left', false, '[← 좌측 응시] 세련되고 사교적이며 경제관념이 뛰어난 독립적 여성, 활발한 네트워킹', '과시적 소비, 가십·체면 치레, 계산적 태도'],
  ['diamonds', 'K', 13, 'left', true, '[외안의 왕 · ← 좌측 응시] 막강한 재력가·CEO·투자 결정권자, 날카로운 수완과 현실 권력(외눈의 단호함)', '냉정한 손익 계산, 독점욕과 완고한 조건 제시'],

  // CLUBS (♣)
  ['clubs', 'A', 1, null, false, '새로운 직업·학업·비즈니스 프로젝트의 힘찬 개시, 공식 기관 인가와 성장 동력', '일정 착수 지연, 서류 보완 후 재시도'],
  ['clubs', '2', 2, null, false, '든든한 업무 조력자 확보, 일대일 실무 협업, 막혔던 일의 돌파구 마련', '의견 조율 시간 소요, 초기 착수 마찰'],
  ['clubs', '3', 3, null, false, '사업·경력의 단계적 확장, 복수의 일거리 확보, 장기적 성장 발판', '업무 다중화로 인한 집중력 분산 주의'],
  ['clubs', '4', 4, null, false, '견고한 직장·팀 기반, 성실히 쌓아 올린 실무 신뢰와 안정된 루틴', '변화 없는 틀에 박힌 업무 매너리즘'],
  ['clubs', '5', 5, null, false, '경쟁 입찰·스포츠·실력 경합, 새로운 분야 도전과 활기찬 분주함', '소모적 논쟁 자제, 체력 안배 필요'],
  ['clubs', '6', 6, null, false, '실무 진척과 목표 가시화, 교통·통신을 통한 원활한 업무 연결', '중간 보고 누락 주의, 이동 일정 조정'],
  ['clubs', '7', 7, null, false, '세부 실무의 까다로운 조율, 작은 변수 점검으로 완성도를 높이는 국면', '사소한 실무 착오 해결, 약속 재확인'],
  ['clubs', '8', 8, null, false, '집중적인 업무·학업 몰입, 면접·회의·실무 협상의 활발한 진행', '과로로 인한 피로 누적, 우선순위 정리 시급'],
  ['clubs', '9', 9, null, false, '장기 목표 달성, 유익한 인맥·원거리 활동 성취, 경험에서 우러나는 성숙한 해법', '고집으로 인한 타협 지연, 유연성 발휘 필요'],
  ['clubs', '10', 10, null, false, '대규모 사업·조직 운영, 해외·장거리 출장, 막중한 책임을 완수한 보람', '어깨를 누르는 과중한 업무량, 권한 위임 필요'],
  ['clubs', 'J', 11, 'right', false, '[→ 우측 응시] 성실하고 믿음직한 동료·후배·조력자, 발로 뛰는 추진력과 학구열', '의욕만 앞선 실수, 직설적인 언행'],
  ['clubs', 'Q', 12, 'right', false, '[→ 우측 응시] 유능하고 자신감 넘치는 커리어 여성·리더, 실용적 조언과 사교적 카리스마', '경쟁심 과열, 타인의 일에 대한 지나친 간섭'],
  ['clubs', 'K', 13, 'left', false, '[← 좌측 응시] 정직하고 책임감 강한 조직 수장·전문가·멘토, 원칙과 신의를 지키는 통솔자', '융통성 없는 원칙주의, 엄격한 문책'],

  // SPADES (♠)
  ['spades', 'A', 1, null, false, '중대한 결단·법적 판결·완전한 종결 후 새 출발(역방향 시 가장 냉혹한 단절 경보)', '고통스러운 집착 단절, 계약 파기·수술적 결단 주의'],
  ['spades', '2', 2, null, false, '관계·협상의 분열이나 별거·거리 두기, 냉정한 선 긋기와 입장 차이 확인', '갈등 봉합 국면 또는 불가피한 결별 수용'],
  ['spades', '3', 3, null, false, '오해·제3자 개입으로 인한 마음고생, 배신감, 눈물 뒤의 냉철한 현실 자각', '혼란을 일으키던 외부 간섭의 정리'],
  ['spades', '4', 4, null, false, '병가·휴지기·일시적 고립, 과열된 상황을 멈추고 숨을 골라야 하는 정비의 시간', '정체기를 끝내고 현장 복귀 준비'],
  ['spades', '5', 5, null, false, '감정 소모와 후회, 패배감이나 분노를 다스리고 손실을 끊어내야 할 고비', '비생산적 싸움에서 발을 빼고 평정 회복'],
  ['spades', '6', 6, null, false, '어려운 환경을 뒤로하고 떠나는 이동·전환, 점진적인 문제 해결과 정리', '미련 때문에 늦어지는 정리 절차'],
  ['spades', '7', 7, null, false, '눈물·상실·배신 주의보, 말 못 할 고민과 철저한 리스크 대비가 요구되는 시점', '나쁜 습관·유해한 인연과의 단호한 손절'],
  ['spades', '8', 8, null, false, '사방이 가로막힌 듯한 제약·유혹·구속감, 성급한 행동을 삼가야 할 경고등', '구속 조건의 실체 파악과 조심스러운 우회 탈출'],
  ['spades', '9', 9, null, false, '실망·지연·극심한 불면과 걱정(전통 카토만시 최대 시련 카드 — 철저한 방어 필요)', '최악의 국면 통과, 무거웠던 짐의 점진적 해소'],
  ['spades', '10', 10, null, false, '거대한 먹구름과 야간·원거리 근심, 한 시대의 완전한 마감과 어둠 끝의 새벽', '위기 정점 통과 후 급속한 상황 반전 모색'],
  ['spades', 'J', 11, 'right', true, '[외안의 잭 · → 우측 응시] 속내를 감춘 감시자·경쟁자·날카로운 비평가(등 뒤를 노리는 시기심 경계)', '얄팍한 계략의 탄로, 미숙한 방해 공작'],
  ['spades', 'Q', 12, 'left', false, '[← 좌측 응시] 독립적이고 냉철한 여성(과부·이혼녀·비평가 원형), 숨김없이 본질을 꿰뚫는 지성', '가혹한 독설과 원한, 차가운 단절'],
  ['spades', 'K', 13, 'right', false, '[→ 우측 응시] 판사·의사·고위 관료·엄정한 권력자, 법과 원칙에 따른 냉혹하리만치 정확한 집행', '권위적 압박, 소송·분쟁 불리 주의'],
];

export const PLAYING_CARDS_MASTER_DB = [
  ...CARDS_RAW.map(([suitKey, rank, numVal, courtGaze, oneEyed, upright, reversed]) => {
    const s = SUIT_INFO[suitKey];
    const code = `${rank}${s.sym}`;
    return {
      code,
      suit: suitKey,
      suitSym: s.sym,
      suitKo: s.ko,
      suitEn: s.en,
      colorGroup: suitKey === 'hearts' || suitKey === 'diamonds' ? 'red' : 'black',
      colorLabel: s.color,
      domain: s.domain,
      rank,
      numVal,
      isCourt: numVal >= 11,
      isJoker: false,
      courtGaze, // 'left' | 'right' | null
      oneEyed,
      numerology: RANK_NUMEROLOGY[numVal],
      upright,
      reversed,
    };
  }),
  {
    code: 'JOKER-RED',
    suit: 'red',
    suitSym: '★',
    suitKo: '레드 조커',
    suitEn: 'Red Joker',
    colorGroup: 'red',
    colorLabel: 'Red Wildcard (태양·외향 변칙)',
    domain: '★ 예측불허의 행운 · 규칙 파괴 · 운명적 와일드카드',
    rank: 'JOKER',
    numVal: 0,
    isCourt: false,
    isJoker: true,
    isRedJoker: true,
    courtGaze: 'front',
    oneEyed: false,
    numerology: '0 / ∞ (모든 수트와 숫자를 초월하는 절대 변수)',
    upright: '기적 같은 반전 찬스, 고정된 틀을 깨는 창조적 돌발 호재, 새 판 짜기',
    reversed: '예상 밖의 해프닝, 계획 수정 불가피, 과도한 모험 경계',
  },
  {
    code: 'JOKER-BLK',
    suit: 'black',
    suitSym: '☆',
    suitKo: '블랙 조커',
    suitEn: 'Black Joker',
    colorGroup: 'black',
    colorLabel: 'Black Wildcard (그림자·내면 변칙)',
    domain: '☆ 숨겨진 트릭 · 카르마적 돌발 변수 · 심연의 전환',
    rank: 'JOKER',
    numVal: 0,
    isCourt: false,
    isJoker: true,
    isRedJoker: false,
    courtGaze: 'front',
    oneEyed: false,
    numerology: '0 / ∞ (무의식과 숨은 조건이 개입하는 절대 변수)',
    upright: '아무도 예상 못 한 히든카드 발동, 위기 속에 숨은 비대칭 기회 포착',
    reversed: '돌발 함정·변수 경보, 불확실성 극대화 시점의 신중한 관망 요구',
  },
];

export const PLAYING_BY_CODE = Object.fromEntries(
  PLAYING_CARDS_MASTER_DB.map((c) => [c.code, c])
);

/* ==========================================================================
   COMBINATION & PATTERN SYNERGY SOLVER
   ========================================================================== */

function effectiveCourtGaze(card) {
  if (!card.courtGaze || card.courtGaze === 'front') return card.courtGaze;
  if (!card.isReversed) return card.courtGaze;
  return card.courtGaze === 'left' ? 'right' : 'left';
}

export function analyzePlayingCardCombinations(drawnCards) {
  const lines = [];
  const total = drawnCards.length;

  // 1. Red vs Black Polarity & Suit Distribution
  const redCount = drawnCards.filter((c) => c.colorGroup === 'red').length;
  const blackCount = total - redCount;
  let colorVerdict = '적·흑 균형 (순풍과 현실 과제가 팽팽히 맞물림)';
  if (redCount === total) {
    colorVerdict = '전수 적색(All-Red ♥♦) — 매우 밝고 순조로운 성사·호조·긍정 활력 우세!';
  } else if (blackCount === total) {
    colorVerdict = '전수 흑색(All-Black ♠♣) — 무거운 현실 과제·치열한 실무 투쟁·엄정한 대비 필요!';
  } else if (redCount > blackCount) {
    colorVerdict = '적색 우세 — 우호적 감정·실리 흐름이 장애물을 압도함';
  } else if (blackCount > redCount) {
    colorVerdict = '흑색 우세 — 감성적 낙관보다 냉철한 일처리와 시련 돌파가 우선됨';
  }
  lines.push(`- 색상 극성 비율: 적색(♥♦) ${redCount}장 vs 흑색(♠♣) ${blackCount}장 ➔ ${colorVerdict}`);

  const suitTally = { hearts: 0, diamonds: 0, clubs: 0, spades: 0 };
  drawnCards.forEach((c) => {
    if (suitTally[c.suit] !== undefined) suitTally[c.suit] += 1;
  });
  const dominantSuits = Object.entries(suitTally)
    .filter(([, cnt]) => cnt >= Math.max(2, Math.ceil(total * 0.4)))
    .map(([k, cnt]) => `${SUIT_INFO[k].sym}${SUIT_INFO[k].ko}(${cnt}장)`);
  const missingSuits = Object.entries(suitTally)
    .filter(([, cnt]) => cnt === 0)
    .map(([k]) => `${SUIT_INFO[k].sym}${SUIT_INFO[k].ko}`);

  lines.push(
    `- 4수트 세력 분포: ♥하트(감정) ${suitTally.hearts} · ♦다이아(재물) ${suitTally.diamonds} · ♣클로버(일/활동) ${suitTally.clubs} · ♠스페이드(시련/결단) ${suitTally.spades}`
  );
  lines.push(
    `- 우세 수트(Flush/Majority): ${
      dominantSuits.length > 0 ? `${dominantSuits.join(', ')} 집중 출현` : '특정 수트 편중 없이 다영역 분산'
    } | 부재 수트: ${missingSuits.length > 0 ? missingSuits.join(', ') : '없음(4수트 모두 출현)'}`
  );

  // Consecutive same-suit runs
  const suitRuns = [];
  let runStart = 0;
  for (let i = 1; i <= drawnCards.length; i += 1) {
    if (i < drawnCards.length && !drawnCards[i].isJoker && drawnCards[i].suit === drawnCards[runStart].suit) {
      continue;
    }
    const len = i - runStart;
    if (len >= 3 && !drawnCards[runStart].isJoker) {
      const sk = drawnCards[runStart].suit;
      suitRuns.push(
        `포지션 #${runStart + 1}~#${i} 연속 ${len}장 [${SUIT_INFO[sk].sym}${SUIT_INFO[sk].ko} 스트림]`
      );
    }
    runStart = i;
  }
  if (suitRuns.length > 0) {
    lines.push(`- 연속 수트 흐름(Suit Stream): ${suitRuns.join(' | ')}`);
  }

  // 2. Multiples (Pair / Triple / Four of a Kind)
  const rankGroups = new Map();
  drawnCards.forEach((c) => {
    const arr = rankGroups.get(c.rank) || [];
    arr.push(c);
    rankGroups.set(c.rank, arr);
  });

  const multipleFindings = [];
  for (const [rk, list] of rankGroups.entries()) {
    if (list.length >= 2) {
      const kindName =
        list.length === 4 ? '포카드(Four of a Kind)' : list.length === 3 ? '트리플(Three of a Kind)' : '페어(Pair)';
      const lore = RANK_MULTIPLE_LORE[rk]?.[Math.min(4, list.length)] || `${rk} 중복 공명`;
      multipleFindings.push(
        `[${rk} ${kindName}: ${list.map((x) => x.code).join(' + ')}] → ${lore}`
      );
    }
  }
  lines.push(
    `- 동일 숫자·계급 족보(Pair / Triple / Four of a Kind): ${
      multipleFindings.length > 0 ? multipleFindings.join(' || ') : '동일 숫자 중복 없음'
    }`
  );

  // 3. Sequential Rank Straights (3+ consecutive unique numeric values among 1..13, plus Ace-high 14)
  const uniqueNums = Array.from(
    new Set(
      drawnCards
        .filter((c) => c.numVal >= 1)
        .flatMap((c) => (c.numVal === 1 ? [1, 14] : [c.numVal]))
    )
  ).sort((a, b) => a - b);

  const straights = [];
  let seq = [];
  for (let i = 0; i < uniqueNums.length; i += 1) {
    if (seq.length === 0 || uniqueNums[i] === seq[seq.length - 1] + 1) {
      seq.push(uniqueNums[i]);
    } else {
      if (seq.length >= 3) straights.push([...seq]);
      seq = [uniqueNums[i]];
    }
  }
  if (seq.length >= 3) straights.push([...seq]);

  const numToRankStr = (n) =>
    n === 1 || n === 14 ? 'A' : n === 11 ? 'J' : n === 12 ? 'Q' : n === 13 ? 'K' : String(n);

  lines.push(
    `- 연속 숫자 스트레이트(Sequential Straight): ${
      straights.length > 0
        ? straights
            .map(
              (st) =>
                `[${st.map(numToRankStr).join(' - ')}] (${st.length}연속 숫자 — 사건이 끊기지 않고 단계별 인과 사슬로 빠르게 이어짐)`
            )
            .join(' | ')
        : '3연속 이상 스트레이트 없음'
    }`
  );

  // 4. Court Cards Facing & Gaze Interactions
  const courtEntries = drawnCards
    .map((c, idx) => ({ card: c, idx }))
    .filter(({ card }) => card.isCourt);

  if (courtEntries.length === 0) {
    lines.push('- 코트(인물 J·Q·K) 시선 분석: 출현한 코트 카드 없음 (인물 간 기싸움보다 객관적 상황·타이밍 중심)');
  } else {
    lines.push(`[코트 인물 카드(${courtEntries.length}장) 시선 벡터 및 주변 상호작용]`);
    courtEntries.forEach(({ card, idx }) => {
      const effGaze = effectiveCourtGaze(card);
      const gazeArrow = effGaze === 'left' ? '← 좌측 응시' : '→ 우측 응시';
      const targetIdx = effGaze === 'left' ? idx - 1 : idx + 1;
      const backIdx = effGaze === 'left' ? idx + 1 : idx - 1;
      const targetCard = targetIdx >= 0 && targetIdx < drawnCards.length ? drawnCards[targetIdx] : null;
      const backCard = backIdx >= 0 && backIdx < drawnCards.length ? drawnCards[backIdx] : null;
      const eyeTag = card.oneEyed ? ' · 외안(One-Eyed — 단면만 보여주는 비공개 의도/결단)' : '';
      lines.push(
        `- [포지션 #${idx + 1} ${card.code} ${card.suitKo} ${card.rank}]: ${gazeArrow}${eyeTag} | 시선이 향한 대상: ${
          targetCard ? `#${targetIdx + 1} [${targetCard.code}]` : '(배열 바깥 미지의 영역)'
        } | 등진 대상: ${backCard ? `#${backIdx + 1} [${backCard.code}]` : '(없음)'}`
      );
    });
  }

  return lines;
}

/* ==========================================================================
   EVALUATION & WORKSPACE SLOT UI
   ========================================================================== */

export function evaluatePlayingCards(context = {}, meta = {}) {
  const {
    seed = 'IF4E-PLAYING',
    ritualTimestamp = { date: '', time: '' },
    question = '',
    config = {},
  } = context;

  const reversalsEnabled = Boolean(config.reversalsEnabled);
  const spreadId = config.spreadId || 'spread-5';
  const spread = PLAYING_SPREADS.find((s) => s.id === spreadId) || PLAYING_SPREADS[0];
  const includeJokers = config.includeJokers !== false;
  const activeDeck = includeJokers
    ? PLAYING_CARDS_MASTER_DB
    : PLAYING_CARDS_MASTER_DB.filter((c) => !c.isJoker);

  const rng = createSeededRng(seed, `playing-${spread.id}-${includeJokers ? '54' : '52'}`);
  const tsFormatted = formatRitualTimestamp(ritualTimestamp);
  const count = spread.positions.length;

  const selection = rng.drawUnique(activeDeck, count).map((card) => ({
    card,
    isReversed: reversalsEnabled && !card.isJoker ? rng.nextBool(0.5) : false,
  }));

  const drawnCards = selection.map(({ card, isReversed }, idx) => {
    const posLabel = spread.positions[idx];
    const effGaze = effectiveCourtGaze({ ...card, isReversed });
    const courtBadge = card.isCourt
      ? `${effGaze === 'left' ? '← 좌측 응시' : '→ 우측 응시'}${card.oneEyed ? ' (외안)' : ''}`
      : '';
    return {
      ...card,
      isReversed,
      positionLabel: posLabel,
      houseNumber: idx + 1,
      title: card.isJoker ? `${card.suitKo} (${card.suitEn})` : `${card.suitKo} ${card.rank} (${card.code})`,
      subtitle: courtBadge ? `${card.suitEn} · ${courtBadge}` : `${card.suitEn} · ${card.colorGroup.toUpperCase()}`,
      courtGazeLabel: courtBadge,
      keywords: isReversed ? card.reversed : card.upright,
      element: card.domain,
      showOrientation: !card.isJoker,
      iconography: card.isJoker
        ? `${card.suitKo} 와일드카드 판화 도상`
        : `${card.suitKo}(${card.suitSym}) ${card.rank} 정통 플레잉 카드 도상${courtBadge ? ` · ${courtBadge}` : ''}`,
    };
  });

  const comboLines = analyzePlayingCardCombinations(drawnCards);

  const detailLines = drawnCards.map((c) => {
    const orient = c.isJoker
      ? '와일드카드(방향 초월)'
      : c.isReversed
      ? '역방향(Reversed / 저항·내면화)'
      : '정방향(Upright)';
    const courtAddon = c.courtGazeLabel ? ` | 코트 시선: ${c.courtGazeLabel}` : '';
    const activeMeaning = c.isReversed ? c.reversed : c.upright;
    return `[${c.positionLabel}]: ${c.title} (${orient}) | 수트 영역: ${c.domain} | 수비학: ${c.numerology}${courtAddon} | 핵심 판독: ${activeMeaning}`;
  });

  const serial = meta.serial || 'ORACLE-WESTERN-07';
  const titleKo = meta.titleKo || '플레잉 카드';
  const titleEn = meta.titleEn || 'Playing Cards Cartomancy';

  const rawLines = [
    `[IF4EVER ORACLE TELEMETRY // ${serial}. ${titleKo} (${titleEn})]`,
    `- 질문(Question): ${String(question ?? '').trim() || '(미지정 — 현실 길흉 및 사건 패턴 리딩)'}`,
    `- 점사 시각(Ritual Timestamp): ${tsFormatted}`,
    `- 스프레드 명칭(Spread): ${spread.nameKo} [${spread.nameEn}] | 덱 구성: ${includeJokers ? '54장 완전체 (52장 + 조커 2장)' : '52장 정통 스탠다드'}`,
    `- 작동 모드 & 재현 시드(Seed): 디지털 CSPRNG 셔플 (Digital Sortilege) | Seed=${rng.seed} (PRNG Digest: 0x${rng.fingerprint})`,
    `- 역방향(Reversed) 옵션: ${reversalsEnabled ? 'ON (역방향 활성)' : 'OFF (정방향 전용 — 기본값)'}`,
    '',
    '[1. 플레잉 카드 전체 조합 패턴 분석 (색상·수트 우세 · 페어/트리플/포카드 · 스트레이트 · 코트 시선)]',
    ...comboLines,
    '',
    '[2. 포지션별 54장 카토만시 마스터 DB 무손실 명세]',
    ...detailLines,
  ];

  return {
    engineId: 'playing-cards',
    serial,
    titleKo,
    titleEn,
    category: meta.category || 'ORACLE (WESTERN)',
    seed: rng.seed,
    fingerprint: rng.fingerprint,
    timestamp: tsFormatted,
    reversalsEnabled,
    visualPayload: {
      type: 'card',
      deckType: 'playing-cards',
      supportsRws: false,
      layout: spread.layout,
      cards: drawnCards,
    },
    rawText: rawLines.join('\n'),
  };
}

export function renderPlayingCardsSlot(slotEl, { config, setConfig, onRecompute }) {
  const spreadId = config.spreadId || 'spread-5';
  const spread = PLAYING_SPREADS.find((s) => s.id === spreadId) || PLAYING_SPREADS[0];
  const includeJokers = config.includeJokers !== false;
  const reversalsEnabled = Boolean(config.reversalsEnabled);

  const spreadOpts = PLAYING_SPREADS.map(
    (s) => `<option value="${s.id}" ${s.id === spread.id ? 'selected' : ''}>${s.nameKo}</option>`
  ).join('');

  slotEl.innerHTML = `
    <div class="slot-panel">
      <div class="slot-controls-row">
        <label class="field-inline">
          <span class="field-tag">플레잉 카드 스프레드:</span>
          <select id="select-play-spread" class="input-mono">${spreadOpts}</select>
        </label>
        <label class="checkbox-square">
          <input type="checkbox" id="chk-play-reversals" ${reversalsEnabled ? 'checked' : ''} />
          <span>역방향(Reversed) 허용</span>
        </label>
        <label class="checkbox-square">
          <input type="checkbox" id="chk-play-jokers" ${includeJokers ? 'checked' : ''} />
          <span>조커 2장(Red/Black Joker) 포함 (54장 체제)</span>
        </label>
      </div>
    </div>
  `;

  slotEl.querySelector('#select-play-spread')?.addEventListener('change', (e) => {
    setConfig({ spreadId: e.target.value }, 'play-spread');
    onRecompute(true);
  });

  slotEl.querySelector('#chk-play-reversals')?.addEventListener('change', (e) => {
    setConfig({ reversalsEnabled: e.target.checked }, 'play-reversals');
    onRecompute(true);
  });

  slotEl.querySelector('#chk-play-jokers')?.addEventListener('change', (e) => {
    setConfig({ includeJokers: e.target.checked }, 'play-jokers');
    onRecompute(true);
  });
}

export const playingCardsEngine = {
  id: 'playing-cards',
  defaultOptions: {
    spreadId: 'spread-5',
    reversalsEnabled: false,
    includeJokers: true,
  },
  evaluate: evaluatePlayingCards,
  renderSlot: renderPlayingCardsSlot,
};

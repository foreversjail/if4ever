/**
 * [09] 킵퍼 카드 (19th-Century Bavarian Kipper Cards — Directional Gaze & Social Network Engine)
 * Route: #/kipper
 *
 * Includes:
 *  - Complete 36-card Bavarian Kipper Master DB (#01 Main Male ~ #36 Distant Horizons)
 *    with German/English/Korean titles, Directional Gaze (`left` / `right` / `front` / `stop`),
 *    Stop-Card mechanics, and Near/Far Distance modifiers
 *  - Spreads: 3-Card Line, 5-Card Line, 9-Card Social Matrix (3x3), Grand Tableau (36-Card 9x4)
 *  - Main Character (Hauptperson) selector: 01 남주인공 ([GAZE →]) or 02 여주인공 ([← GAZE])
 *  - Lossless Gaze & Distance Solver:
 *      * Adjacent Pair Gaze Classification: 대면(Face-to-Face), 외면(Back-to-Back),
 *        사건 정면 응시(Direct Gaze Into Event), 배후 간섭(Behind-the-Back)
 *      * Main Character Line-of-Sight Raycast + Stop Card (정지 카드) Termination Check
 *      * Near / Mid / Far Proximity Distance Law evaluation
 */

import { createSeededRng } from '../core/entropy.js';
import { formatRitualTimestamp } from '../core/state.js';
import { computeTableauRelations, formatKipperGazeBadge } from '../visual/svgForge.js';

export const KIPPER_SPREADS = [
  { id: 'gt-9x4', nameKo: '그랑 태블로 9×4 — 바이에른 정통 36장 전체 배열 (36장)', nameEn: 'Bavarian Grand Tableau 9x4 (36 Cards)', count: 36, layout: '9x4' },
  { id: 'box-3x3', nameKo: '9장 배열 3×3 — 인물 시선 & 사회적 관계망 (9장)', nameEn: 'Kipper 3x3 Social Matrix (9 Cards)', count: 9, layout: '3x3' },
  { id: 'line-5', nameKo: '5장 배열 — 좌우 시선 동선 라인 (5장)', nameEn: 'Kipper 5-Card Gaze Line (5 Cards)', count: 5, layout: 'spread' },
  { id: 'line-3', nameKo: '3장 배열 — 근접 원인·사건·전개 (3장)', nameEn: 'Kipper 3-Card Line (3 Cards)', count: 3, layout: 'spread' },
];

// [num, nameKo, nameEn, german, kind, gaze, isStop, distanceRule, polarity, meaning]
// kind: 'person' | 'movement' | 'event' | 'stop' | 'place'
const KIPPER_RAW = [
  [1, '남주인공', 'Main Male', 'Hauptperson (Männlich)', 'person', 'right', false, '거리 기준 원점(Origin)', '중립·주체', '남성 질문자 본인 또는 여성 질문자의 핵심 남성 파트너. 우측([GAZE →])을 응시하므로 오른쪽 카드가 의식적 목표·직면한 미래가 됨'],
  [2, '여주인공', 'Main Female', 'Hauptperson (Weiblich)', 'person', 'left', false, '거리 기준 원점(Origin)', '중립·주체', '여성 질문자 본인 또는 남성 질문자의 핵심 여성 파트너. 좌측([← GAZE])을 응시하므로 왼쪽 카드가 의식적 초점·당면 관심사가 됨'],
  [3, '결혼·결합', 'Marriage', 'Ehestandskarte', 'event', 'front', false, '주인공 근접 시 결속 확정', '긍정', '정식 결혼·동업·장기 계약 등 상호 구속력과 책임을 동반하는 공고한 결합'],
  [4, '만남·회동', 'Rendezvous', 'Zusammenkunft', 'event', 'front', false, '근접 시 즉각 대면 성사', '긍정', '사교적 만남, 데이트, 비즈니스 미팅, 화기애애한 의견 교환과 모임'],
  [5, '선한 신사', 'Good Gentleman', 'Guter Herr', 'person', 'right', false, '근접 시 실질적 후원 작동', '긍정', '연장자 남성, 아버지·멘토·상사·후원자. 우측([GAZE →])을 바라보며 호의적 보호와 안정된 조언을 제공함'],
  [6, '선한 부인', 'Good Lady', 'Gute Dame', 'person', 'left', false, '근접 시 정서적 지지 작동', '긍정', '연장자 여성, 어머니·신뢰할 수 있는 여성 조언자. 좌측([← GAZE])을 바라보며 따뜻한 배려와 내적 안정을 부여함'],
  [7, '기쁜 편지', 'Pleasant Letter', 'Angenehmer Brief', 'event', 'front', false, '단기(수일 내) 소식 도착', '긍정', '반가운 문서·합격 통지·호의적 연락·계약 제안의 신속한 도착'],
  [8, '거짓된 인물', 'False Person', 'Falsche Person', 'person', 'left', false, '주인공 초근접 시 직접 배신·가면 경보 / 원거리 시 영향 미약', '부정', '겉과 속이 다른 위선자, 시기심, 숨은 계략 또는 본인의 잘못된 판단. 좌측([← GAZE]) 카드를 오염시키거나 엿봄'],
  [9, '변화', 'A Change', 'Eine Veränderung', 'movement', 'right', false, '근접 시 3개월 내 환경 개편', '중립·활성', '주거·부서·생활 방식의 가시적 전환. 우측([GAZE →])으로 굴러가며 정체된 국면을 다음 단계로 이동시킴'],
  [10, '여행', 'A Journey', 'Eine Reise', 'movement', 'right', false, '공간적 이동 및 진전 가속', '긍정·활성', '실제 출장·여행·차량 이동 또는 프로젝트의 본격적 출발. 우측([GAZE →]) 카드를 향해 전진 동력을 실어줌'],
  [11, '많은 재물 획득', 'Gain Lots of Money', 'Viel Geld gewinnen', 'event', 'front', false, '근접 시 목돈 유입·가치 상승', '대길 긍정', '큰 규모의 금전 수익, 보너스·투자 회수, 물질적 풍요의 유입'],
  [12, '부유한 소녀', 'Rich Girl', 'Reiches Mädchen', 'person', 'left', false, '근접 시 여유·매력·신규 호기', '긍정', '유복하고 구김살 없는 젊은 여성, 또는 경쾌하고 세련된 호사·즐거운 생활기. 좌측([← GAZE])을 향해 호감을 투사함'],
  [13, '부유한 신사', 'Rich Good Gentleman', 'Reicher guter Herr', 'person', 'right', false, '근접 시 금융·사업 기회 연결', '긍정', '재력과 실무 역량을 갖춘 젊은 남성·투자자·유능한 파트너. 우측([GAZE →]) 카드로 자본과 추진력을 투입함'],
  [14, '슬픈 소식', 'Sad News', 'Traurige Nachricht', 'event', 'left', false, '초근접 시 단기 낙담 / 원거리 시 가벼운 해프닝', '부정', '실망스러운 통보, 거절 소식, 감정적 눈물이나 가벼운 컨디션 저하. 인물이 좌측([← GAZE])으로 몸을 숙여 슬퍼함'],
  [15, '사랑의 성취', 'Success in Love', 'Guter Ausgang in der Liebe', 'event', 'front', false, '주인공 주변 배치 시 애정·화합 성사', '대길 긍정', '진실한 연애 성취, 관계 회복, 마음이 온전히 통하는 행복과 일에 대한 애정'],
  [16, '그의 생각', 'His Thoughts', 'Seine Gedanken', 'person', 'left', false, '시선 좌측 카드가 머릿속 핵심 계획임', '중립', '깊은 골몰과 구상, 설계 중인 계획. 좌측([← GAZE])에 놓인 카드가 바로 그 인물이 골똘히 생각하는 대상임'],
  [17, '선물 수령', 'Receiving a Gift', 'Geschenk bekommen', 'event', 'front', false, '근접 시 보너스·칭찬·호의 수령', '긍정', '물질적 선물, 인정과 포상, 뜻밖의 호의와 도움의 손길'],
  [18, '어린아이', 'A Small Child', 'Ein kleines Kind', 'person', 'right', false, '근접 시 신규 시작·순수함', '긍정', '실제 자녀·신생 프로젝트·새출발·순수한 신뢰. 우측([GAZE →])을 향해 자라나는 초기 생명력'],
  [19, '장례·종결', 'A Funeral', 'Ein Todesfall', 'stop', 'stop', true, '절대 정지 카드(Hard Stop) — 이전 흐름을 완전히 종료', '부정·종결', '[정지 카드] 한 국면의 완전한 끝맺음과 이별. 좌우 연쇄 흐름을 여기서 단절시키고 완전히 새로운 장을 요구함'],
  [20, '가택·저택', 'House', 'Haus', 'place', 'front', false, '장기 기반·부동산·안정권', '긍정·안정', '견고한 집·건물·가정 기반·장기 자산과 흔들리지 않는 울타리'],
  [21, '거실', 'Living Room', 'Wohnzimmer', 'place', 'front', false, '초근거리 증폭자(Near Amplifier — 수일~4주 이내 사적 공간)', '중립·근접', '가장 사적인 내부 공간과 친밀감. 함께 놓인 사건이 먼 미래가 아니라 바로 코앞의 일상·집안에서 즉시 벌어짐을 뜻함'],
  [22, '제복·군인 인물', 'Military Person', 'Militärperson', 'person', 'left', false, '공식 절차·규율·엄격성 부여', '중립', '공무원·군경·세무·규율 담당자 또는 철저한 자기 통제와 공식 원칙. 좌측([← GAZE]) 대상을 점검·감독함'],
  [23, '법원', 'Courthouse', 'Gericht', 'stop', 'stop', true, '공적 정지/판결 카드(Official Stop) — 공식 결단 필요', '중립·경계', '[정지 카드] 법원·관공서·공식 합의·분쟁 조정. 애매한 흐름을 멈추고 공적 판단과 책임을 묻는 경계점'],
  [24, '도둑·손실', 'Theft', 'Diebstahl', 'person', 'left', false, '주인공 초근접 시 금전·시간·기회 유실 주의 / 원거리 시 무해', '부정', '금전·아이디어·기회·시간의 도난과 손실. 좌측([← GAZE])으로 몰래 빠져나가므로 왼쪽 인접 카드를 앗아가는지 살필 것'],
  [25, '높은 영예', 'High Honor', 'Zu hohen Ehren kommen', 'event', 'front', false, '근접 시 승진·합격·사회적 위상 상승', '대길 긍정', '노력에 대한 공적 보상, 승진·학위·명성 획득과 권위 인정'],
  [26, '큰 행운', 'Great Fortune', 'Großes Glück', 'event', 'right', false, '주인공 인접 시 모든 흉조를 완화하는 최고 길성', '최상 대길', '킵퍼 최고의 행운 카드(포르투나). 우측([GAZE →])으로 축복의 뿔을 쏟아내며 인접 부정 카드의 흉의를 크게 감면함'],
  [27, '뜻밖의 횡재', 'Unexpected Money', 'Unverhofftes Geld', 'event', 'front', false, '단기·돌발 금전 유입 및 실리 성사', '긍정', '예상치 못한 수익·환급·수당·실질적 거래 이익의 깜짝 유입'],
  [28, '기대와 대기', 'Expectation', 'Erwartung', 'person', 'left', false, '최소 1~3개월 인내 관망 요구', '중립', '창가에서 좌측([← GAZE])을 내다보며 때가 무르익기를 기다리는 상태. 성급한 개입보다 차분한 관망이 필요함'],
  [29, '감옥·고립', 'Prison', 'Gefängnis', 'stop', 'stop', true, '구속 정지 카드(Blockade Stop) — 고립·답답한 정체', '부정·정지', '[정지 카드] 움직임이 봉쇄된 교착 상태, 대기업·병동·폐쇄 조직, 혹은 스스로 갇힌 심리적 고립'],
  [30, '법관·중재자', 'Judiciary Person', 'Gerichtsperson', 'person', 'right', false, '전문가 자문·협상·법무 개입', '중립', '변호사·상담가·중재자·행정 전문가. 우측([GAZE →]) 사안에 대해 시시비비를 가리고 객관적 합의를 도출함'],
  [31, '단기 병환', 'Short Illness', 'Kurze Krankheit', 'stop', 'stop', true, '일시 정지 카드(Pause Stop) — 단기 소진·휴식 경보', '부정·휴지', '[정지 카드] 과로·스트레스로 인한 단기 컨디션 난조, 또는 잠시 멈춰 쉬어가야만 회복되는 관계·업무의 일시 브레이크'],
  [32, '근심과 역경', 'Grief and Adversity', 'Kummer und Widerwärtigkeiten', 'person', 'right', false, '초근접 시 체감 압박 극심 / 등 뒤 배치 시 이미 극복 중', '부정', '무거운 걱정과 난관, 좌절감. 인물이 우측([GAZE →])을 향해 한숨 쉬므로 오른쪽 카드가 근심의 직접 원인임'],
  [33, '암울한 생각', 'Gloomy Thoughts', 'Trübe Gedanken', 'event', 'front', false, '근접 시 비관·의심·우울 경계', '부정', '비관적 시나리오, 불신과 머릿속 먹구름, 아직 일어나지 않은 일에 대한 자기 소모적 걱정'],
  [34, '일·직업', 'Work & Occupation', 'Arbeit, Beschäftigung', 'person', 'right', false, '근접 시 실무 투입·성실한 노력으로 해결', '긍정·실무', '직업·생업·취미·꾸준한 노력. 우측([GAZE →]) 대상에 땀과 정성을 쏟을 때 확실한 결실을 거둠'],
  [35, '먼 길', 'A Long Way', 'Ein langer Weg', 'place', 'right', false, '원거리·장기 시간 확장자(Far Modifier — 6개월~2년 이상)', '중립·원거리', '긴 시간적 호흡과 물리적 장거리. 인접한 일이 단번에 끝나지 않고 긴 여정을 거쳐 도달함을 명시함'],
  [36, '큰 희망·먼 바다', 'Hope, Great Water', 'Die Hoffnung, großes Wasser', 'place', 'front', false, '초원거리·해외·무의식 지평선 확장자(Far Horizon)', '긍정·원거리', '해외·바다 건너 먼 세계, 원대한 이상과 영적 직관, 장기적 희망의 수평선'],
];

export const KIPPER_MASTER_DB = KIPPER_RAW.map(
  ([
    cardNumber,
    nameKo,
    nameEn,
    german,
    kind,
    gaze,
    isStop,
    distanceRule,
    polarity,
    meaning,
  ]) => ({
    cardNumber,
    code: `KIP-${String(cardNumber).padStart(2, '0')}`,
    nameKo,
    nameEn,
    german,
    kind,
    gaze, // 'left' | 'right' | 'front' | 'stop'
    isStop,
    distanceRule,
    polarity,
    meaning,
    iconography: `19세기 바이에른 킵퍼 #${String(cardNumber).padStart(2, '0')} [${german}] · 시선 벡터 ${formatKipperGazeBadge(gaze)}`,
  })
);

export const KIPPER_BY_NUM = Object.fromEntries(
  KIPPER_MASTER_DB.map((c) => [c.cardNumber, c])
);

function kShort(c) {
  return `#${String(c.cardNumber).padStart(2, '0')} ${c.nameKo}(${formatKipperGazeBadge(c.gaze)})`;
}

/* ==========================================================================
   DIRECTIONAL GAZE, STOP-CARD RAYCAST & DISTANCE ANALYZERS
   ========================================================================== */

export function classifyAdjacentKipperGaze(leftCard, rightCard) {
  const gL = leftCard.gaze;
  const gR = rightCard.gaze;

  if (leftCard.isStop || rightCard.isStop) {
    const stopper = leftCard.isStop ? leftCard : rightCard;
    return {
      relation: '정지 카드 차단 (Stop Card Boundary)',
      explanation: `[${stopper.nameKo}] 정지 카드가 두 카드 사이의 연속 파급을 끊고 경계를 설정함`,
    };
  }
  if (gL === 'right' && gR === 'left') {
    return {
      relation: '시선 정면 대면 (Face-to-Face Mutual Gaze → ←)',
      explanation: `${leftCard.nameKo}와(과) ${rightCard.nameKo}가 서로를 마주 보며 직접 교류·대립·강력한 상호작용을 일으킴`,
    };
  }
  if (gL === 'left' && gR === 'right') {
    return {
      relation: '시선 외면·등짐 (Back-to-Back Divergence ← →)',
      explanation: `${leftCard.nameKo}와(과) ${rightCard.nameKo}가 서로 등을 돌려 소통 단절·무관심·각자 다른 방향을 지향함`,
    };
  }
  if (gL === 'right' && (gR === 'front' || gR === 'right')) {
    return {
      relation: '우측 대상 정면 응시 (Direct Forward Gaze →)',
      explanation: `${leftCard.nameKo}의 시선과 동선이 우측 [${rightCard.nameKo}] 사건/인물을 직접 향하며 에너지를 집중함`,
    };
  }
  if ((gL === 'front' || gL === 'left') && gR === 'left') {
    return {
      relation: '좌측 대상 정면 응시 (← Direct Gaze Into Left)',
      explanation: `${rightCard.nameKo}의 시선이 좌측 [${leftCard.nameKo}] 사건/인물을 직접 주시하며 개입함`,
    };
  }
  if (gL === 'left' && gR === 'front') {
    return {
      relation: '배후 사건 배치 (Event Behind Left Figure)',
      explanation: `${leftCard.nameKo}가 좌측을 보는 사이 등 뒤(우측)에 [${rightCard.nameKo}]가 놓여 미처 의식하지 못한 배경으로 작동함`,
    };
  }
  if (gL === 'front' && gR === 'right') {
    return {
      relation: '지나쳐 온 배후 사건 (Event Behind Right Figure)',
      explanation: `${rightCard.nameKo}가 우측으로 나아가며 등 뒤(좌측)의 [${leftCard.nameKo}]를 과거 배경으로 두고 있음`,
    };
  }
  return {
    relation: '정면 병렬 공존 (Frontal Parallel ● ●)',
    explanation: `두 사건·장소 카드([${leftCard.nameKo}] + [${rightCard.nameKo}])가 동일 공간/국면의 객관적 환경을 형성함`,
  };
}

function analyzeKipperGazeAndProximity(cards, spread, mainPersonNum) {
  const lines = [];
  const cols = spread.layout === '9x4' ? 9 : spread.layout === '3x3' ? 3 : cards.length;
  const rows = Math.ceil(cards.length / cols);

  // 1. Horizontal Adjacent Gaze Pairs across rows
  lines.push('[인접 카드 간 시선 대면·외면·응시 벡터 판별]');
  for (let r = 0; r < rows; r += 1) {
    const rowStart = r * cols;
    const rowEnd = Math.min(rowStart + cols, cards.length);
    for (let idx = rowStart; idx < rowEnd - 1; idx += 1) {
      const cA = cards[idx];
      const cB = cards[idx + 1];
      const gInfo = classifyAdjacentKipperGaze(cA, cB);
      // For 36-card GT, highlight all pairs involving persons/movements/stops (or all pairs if <=9 cards)
      if (
        cards.length <= 9 ||
        cA.cardNumber <= 2 ||
        cB.cardNumber <= 2 ||
        cA.gaze === 'left' ||
        cA.gaze === 'right' ||
        cB.gaze === 'left' ||
        cB.gaze === 'right' ||
        cA.isStop ||
        cB.isStop
      ) {
        lines.push(
          `- [${r + 1}행 #${idx + 1}↔#${idx + 2}] ${kShort(cA)} × ${kShort(cB)}: [${gInfo.relation}] — ${gInfo.explanation}`
        );
      }
    }
  }

  // 2. Main Character Line-of-Sight Raycast & Stop Card Check
  const mainIdx = cards.findIndex((c) => c.cardNumber === mainPersonNum);
  const counterpartNum = mainPersonNum === 1 ? 2 : 1;
  const counterpartIdx = cards.findIndex((c) => c.cardNumber === counterpartNum);

  lines.push('');
  lines.push('[주인물 시선 광선 추적(Line-of-Sight) · 정지 카드(Stop Cards) · 거리감(Near/Far) 판독]');

  if (mainIdx !== -1) {
    const mainCard = cards[mainIdx];
    const mRow = Math.floor(mainIdx / cols);
    const mCol = mainIdx % cols;
    const step = mainCard.gaze === 'right' ? 1 : -1;

    const sightRay = [];
    let stoppedBy = null;
    for (let c = mCol + step; c >= 0 && c < cols; c += step) {
      const target = cards[mRow * cols + c];
      sightRay.push(kShort(target));
      if (target.isStop) {
        stoppedBy = target;
        break;
      }
    }

    const behindRay = [];
    for (let c = mCol - step; c >= 0 && c < cols; c -= step) {
      behindRay.push(kShort(cards[mRow * cols + c]));
    }

    lines.push(
      `- 주인물 [${kShort(mainCard)}] 현재 좌표: ${mRow + 1}행 ${mCol + 1}열 (포지션 #${mainIdx + 1})`
    );
    lines.push(
      `- 주인물 정면 시선 광선(${mainCard.gaze === 'right' ? '우측 →' : '좌측 ←'}): ${
        sightRay.length > 0
          ? `${sightRay.join(' ➔ ')}${
              stoppedBy
                ? ` ⛔ [정지 카드 #${stoppedBy.cardNumber} ${stoppedBy.nameKo}에서 시선·동선 차단됨!]`
                : ' (막힘 없이 행 끝까지 시야 개방)'
            }`
          : '(배열 가장자리를 바라봄 — 기존 틀 밖 미지의 새 국면을 응시 중)'
      }`
    );
    lines.push(
      `- 주인물 등 뒤(배후·지나온 과거선): ${
        behindRay.length > 0 ? behindRay.join(' · ') : '(등 뒤에 카드 없음 — 과거 구속에서 자유로움)'
      }`
    );

    if (counterpartIdx !== -1) {
      const cpRow = Math.floor(counterpartIdx / cols);
      const cpCol = counterpartIdx % cols;
      const chebyshev = Math.max(Math.abs(mRow - cpRow), Math.abs(mCol - cpCol));
      let facingBetween = '서로 다른 행에 위치하여 간접 관계망으로 연결됨';
      if (mRow === cpRow) {
        const leftIsMain = mCol < cpCol;
        const leftGaze = leftIsMain ? mainCard.gaze : cards[counterpartIdx].gaze;
        const rightGaze = leftIsMain ? cards[counterpartIdx].gaze : mainCard.gaze;
        if (leftGaze === 'right' && rightGaze === 'left') {
          facingBetween = '동일 행에서 서로를 정면으로 마주 봄(강력한 대면·결속)!';
        } else if (leftGaze === 'left' && rightGaze === 'right') {
          facingBetween = '동일 행에서 서로 등을 돌리고 외면 중(소원함·갈등)!';
        } else {
          facingBetween = '동일 행에서 한쪽만 상대를 바라보는 일방적 시선 구조';
        }
      }
      lines.push(
        `- 상대 주인물 [${kShort(cards[counterpartIdx])}] 관계 거리: 격자 반경 ${chebyshev}칸 (${
          chebyshev === 1 ? '초근접 밀착' : chebyshev <= 3 ? '중거리 교류권' : '원거리 소원권'
        }) — ${facingBetween}`
      );
    }

    // Distance classification of key Stop / Distance / Fortune / Warning cards
    const nearCards = [];
    const midCards = [];
    const farCards = [];
    cards.forEach((c, i) => {
      if (i === mainIdx) return;
      const r = Math.floor(i / cols);
      const col = i % cols;
      const dist = Math.max(Math.abs(mRow - r), Math.abs(mCol - col));
      if (dist === 1) nearCards.push(kShort(c));
      else if (dist <= 3) midCards.push(kShort(c));
      else farCards.push(kShort(c));
    });

    lines.push(`- [근접권 Near (반경 1칸 — 당장 신변에 직접 작동)]: ${nearCards.join(', ') || '없음'}`);
    if (midCards.length > 0) {
      lines.push(`- [중거리권 Mid (반경 2~3칸 — 단·중기 주변 환경)]: ${midCards.join(', ')}`);
    }
    if (farCards.length > 0) {
      lines.push(`- [원거리권 Far (반경 4칸 이상 — 영향력 약화·장기 배경)]: ${farCards.join(', ')}`);
    }
  } else {
    lines.push(
      `- 현재 뽑힌 ${cards.length}장 내에 주인물(#0${mainPersonNum}) 카드가 직접 등장하지 않음 → 질문자 개인의 주관보다 객관적 사건·주변 인물의 역학이 주도하는 국면`
    );
  }

  // Stop Cards & Distance Modifiers present in spread
  const stopsInSpread = cards.filter((c) => c.isStop);
  const distModifiers = cards.filter((c) => [21, 35, 36].includes(c.cardNumber));
  lines.push(
    `- 배열 내 정지 카드(Stop Cards) 출현: ${
      stopsInSpread.length > 0
        ? stopsInSpread.map((s) => `${kShort(s)} [포지션 #${s.houseNumber}] — ${s.distanceRule}`).join(' | ')
        : '정지 카드 없음 (사건 동선이 제동 없이 연속 흐름을 탐)'
    }`
  );
  lines.push(
    `- 배열 내 시공간 거리 조절 카드(21 거실 / 35 먼 길 / 36 큰 희망): ${
      distModifiers.length > 0
        ? distModifiers.map((d) => `${kShort(d)} — ${d.distanceRule}`).join(' | ')
        : '특수 거리 증폭 카드 없음 (표준 중기 시간축 적용)'
    }`
  );

  if (spread.layout === '9x4' || spread.layout === '3x3') {
    const focal = mainIdx !== -1 ? mainIdx : Math.floor(cards.length / 2);
    const rel = computeTableauRelations(cards, spread.layout, focal);
    lines.push(
      `- 기준 인물(#${focal + 1} ${kShort(cards[focal])}) 나이트 행마 연결: ${
        rel.knightIndices.map((k) => `#${k + 1} ${kShort(cards[k])}`).join(' | ') || '없음'
      }`
    );
    lines.push(
      `- 기준 인물(#${focal + 1} ${kShort(cards[focal])}) 대칭 미러링 연결: ${
        rel.mirrorIndices.map((m) => `#${m + 1} ${kShort(cards[m])}`).join(' | ') || '없음'
      }`
    );
  }

  return lines;
}

/* ==========================================================================
   EVALUATION & WORKSPACE SLOT UI
   ========================================================================== */

export function evaluateKipper(context = {}, meta = {}) {
  const {
    seed = 'IF4E-KIPPER',
    gender = 'M',
    ritualTimestamp = { date: '', time: '' },
    question = '',
    config = {},
  } = context;

  const spreadId = config.spreadId || 'box-3x3';
  const spread = KIPPER_SPREADS.find((s) => s.id === spreadId) || KIPPER_SPREADS[1];
  const defaultMain = gender === 'F' ? 2 : 1;
  const mainPersonNum =
    Number(config.mainPersonNum) === 2
      ? 2
      : Number(config.mainPersonNum) === 1
      ? 1
      : defaultMain;

  const rng = createSeededRng(seed, `kipper-${spread.id}`);
  const tsFormatted = formatRitualTimestamp(ritualTimestamp);
  const selectedCards = rng.drawUnique(KIPPER_MASTER_DB, spread.count);

  const cards = selectedCards.map((c, idx) => {
    const slotNo = idx + 1;
    const posLabel =
      spread.count === 36
        ? `H${String(slotNo).padStart(2, '0')}`
        : spread.count === 9
        ? `MAT #${slotNo}`
        : `POS #${slotNo}`;
    return {
      ...c,
      houseNumber: slotNo,
      positionLabel: posLabel,
      title: `${String(c.cardNumber).padStart(2, '0')}. ${c.nameKo}`,
      subtitle: `${c.nameEn} · ${formatKipperGazeBadge(c.gaze)}`,
      keywords: c.meaning,
      polarity: c.polarity,
      timing: c.distanceRule,
      showOrientation: false,
    };
  });

  const gazeAndDistLines = analyzeKipperGazeAndProximity(cards, spread, mainPersonNum);

  const cardLines = cards.map((c) => {
    const gazeKo =
      c.gaze === 'left'
        ? '← 좌측 응시 [← GAZE]'
        : c.gaze === 'right'
        ? '→ 우측 응시 [GAZE →]'
        : c.gaze === 'stop'
        ? '■ 정지 차단 [■ STOP]'
        : '● 정면 배치 [● FRONT]';
    return `[포지션 #${String(c.houseNumber).padStart(2, '0')}]: #${String(c.cardNumber).padStart(2, '0')} ${c.nameKo} (${c.nameEn} / ${c.german}) | 시선·동선 벡터: ${gazeKo} | 극성: ${c.polarity} | 거리·정지 규정: ${c.distanceRule} | 정통 판독: ${c.meaning}`;
  });

  const serial = meta.serial || 'ORACLE-WESTERN-06';
  const titleKo = meta.titleKo || '킵퍼 카드';
  const titleEn = meta.titleEn || 'Kipper Cards';

  const rawLines = [
    `[IF4EVER ORACLE TELEMETRY // ${serial}. ${titleKo} (${titleEn})]`,
    `- 질문(Question): ${String(question ?? '').trim() || '(미지정 — 대인 관계망 및 사건 동선 리딩)'}`,
    `- 점사 시각(Ritual Timestamp): ${tsFormatted}`,
    `- 배열법(Spread): ${spread.nameKo} [${spread.nameEn}]`,
    `- 지정 주인물(Hauptperson): #0${mainPersonNum} ${KIPPER_BY_NUM[mainPersonNum].nameKo} (${formatKipperGazeBadge(KIPPER_BY_NUM[mainPersonNum].gaze)})`,
    `- 작동 모드 & 재현 시드(Seed): 디지털 CSPRNG 셔플 (Digital Sortilege) | Seed=${rng.seed} (PRNG Digest: 0x${rng.fingerprint})`,
    '',
    '[1. 킵퍼 시선 벡터(대면·외면·응시) · 정지 카드 · 거리감 자동 분석]',
    ...gazeAndDistLines,
    '',
    '[2. 포지션별 36장 독일 킵퍼 마스터 DB 전수 명세]',
    ...cardLines,
  ];

  return {
    engineId: 'kipper',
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
      deckType: 'kipper',
      supportsRws: false,
      layout: spread.layout,
      significatorNumber: mainPersonNum,
      cards,
    },
    rawText: rawLines.join('\n'),
  };
}

export function renderKipperSlot(slotEl, { state, config, setConfig, onRecompute }) {
  const spreadId = config.spreadId || 'box-3x3';
  const spread = KIPPER_SPREADS.find((s) => s.id === spreadId) || KIPPER_SPREADS[1];
  const defaultMain = state.gender === 'F' ? 2 : 1;
  const mainPersonNum =
    Number(config.mainPersonNum) === 2
      ? 2
      : Number(config.mainPersonNum) === 1
      ? 1
      : defaultMain;

  const spreadOpts = KIPPER_SPREADS.map(
    (s) => `<option value="${s.id}" ${s.id === spread.id ? 'selected' : ''}>${s.nameKo}</option>`
  ).join('');

  slotEl.innerHTML = `
    <div class="slot-panel">
      <div class="slot-controls-row">
        <label class="field-inline">
          <span class="field-tag">킵퍼 배열 선택:</span>
          <select id="select-kip-spread" class="input-mono">${spreadOpts}</select>
        </label>
        <div class="slot-control-block">
          <span class="field-tag">주인물(Hauptperson · ROW 01 성별 연동):</span>
          <div class="segmented-group" role="radiogroup" aria-label="킵퍼 주인물 지정">
            <button type="button" class="segmented-btn ${mainPersonNum === 1 ? 'is-active' : ''}" data-kip-main="1">01 남주인공 [GAZE →]</button>
            <button type="button" class="segmented-btn ${mainPersonNum === 2 ? 'is-active' : ''}" data-kip-main="2">02 여주인공 [← GAZE]</button>
          </div>
        </div>
      </div>
    </div>
  `;

  slotEl.querySelector('#select-kip-spread')?.addEventListener('change', (e) => {
    setConfig({ spreadId: e.target.value }, 'kip-spread');
    onRecompute(true);
  });

  slotEl.querySelectorAll('[data-kip-main]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setConfig({ mainPersonNum: Number(btn.dataset.kipMain) }, 'kip-main');
      onRecompute(true);
    });
  });
}

export const kipperEngine = {
  id: 'kipper',
  defaultOptions: {
    spreadId: 'box-3x3',
  },
  evaluate: evaluateKipper,
  renderSlot: renderKipperSlot,
};

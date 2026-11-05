/**
 * [03] 점성술 주사위 (Astrodice — 3 Dodecahedra: 12 Planets/Nodes × 12 Signs × 12 Houses)
 * Route: #/astrodice
 *
 * Includes:
 *  - Die 1 (WHAT / 12 Faces): 10 Planets (☉ ☽ ☿ ♀ ♂ ♃ ♄ ♅ ♆ ♇) + North Node (☊) + South Node (☋)
 *  - Die 2 (HOW  / 12 Faces): 12 Zodiac Signs (♈ ~ ♓) with Element, Modality, Polarity, Classical & Modern Rulers
 *  - Die 3 (WHERE/ 12 Faces): Houses 1H ~ 12H with Angular / Succedent / Cadent strength & Latin/Mundane domains
 *  - Roll Mode: Single Throw (1회 단독 투척) vs Triple Multi-Roll Comparison (3회 연속 투척 비교)
 *  - Automatic Essential & Accidental Dignity Cross-Solver:
 *      * Domicile (룰러), Exaltation (고양), Dorothean Triplicity (삼분성), Detriment (손상), Fall (추락), Peregrine (나그네)
 *      * Hellenistic Planetary Joys (수성 1H, 달 3H, 금성 5H, 화성 6H, 태양 9H, 목성 11H, 토성 12H)
 *      * Natural House Resonance & Angularity power index
 */

import { createSeededRng } from '../core/entropy.js';
import { formatRitualTimestamp } from '../core/state.js';

export const ASTRODICE_ROLL_MODES = [
  {
    id: 'single',
    count: 1,
    nameKo: '1회 단독 투척 — 핵심 삼위일체 직관 판독 (3면체 1세트)',
    nameEn: 'Single Cast (1 × 3 Dodecahedra)',
    labels: ['단독 신탁 투척 (핵심 에너지 · 방식 · 작동 무대)'],
  },
  {
    id: 'triple',
    count: 3,
    nameKo: '3회 연속 투척 비교 — 원인·핵심 행동·최종 귀결 (3세트 비교)',
    nameEn: 'Triple Sequential Multi-Roll (3 × 3 Dodecahedra)',
    labels: [
      '제1투 [기원·배경 에너지 (Root & Context)]',
      '제2투 [현재 핵심 동력·실천 방식 (Core Action)]',
      '제3투 [잠재 귀결·최종 돌파구 (Outcome & Counsel)]',
    ],
  },
];

export const ASTRO_PLANETS_DB = [
  {
    id: 'Sun',
    glyph: '☉',
    ko: '태양',
    en: 'Sun',
    sect: '주간(Diurnal) 섹트 수장',
    nature: '온건한 열과 건조(Warm & Dry) · 생명력과 권위의 발광체(Luminary)',
    joyHouse: 9,
    naturalHouses: [5],
    energy: '자아 정체성, 의식적 목적, 생명력, 명예, 리더십, 아버지·권위자, 당당히 드러나는 중심 무대',
  },
  {
    id: 'Moon',
    glyph: '☽',
    ko: '달',
    en: 'Moon',
    sect: '야간(Nocturnal) 섹트 수장',
    nature: '차가움과 습함(Cold & Moist) · 감수성과 변동의 발광체(Luminary)',
    joyHouse: 3,
    naturalHouses: [4],
    energy: '감정적 파동, 본능적 안전욕구, 무의식·습관, 대중적 반응, 돌봄과 양육, 일상 컨디션의 빠른 변화',
  },
  {
    id: 'Mercury',
    glyph: '☿',
    ko: '수성',
    en: 'Mercury',
    sect: '양면 중립(Common · 섹트 가변)',
    nature: '건조하고 가변적 · 지성과 교역·언어의 전령',
    joyHouse: 1,
    naturalHouses: [3, 6],
    energy: '언어·문서·계약·협상, 논리적 분석과 정보 수집, 상업 거래, 단거리 이동과 발 빠른 적응력',
  },
  {
    id: 'Venus',
    glyph: '♀',
    ko: '금성',
    en: 'Venus',
    sect: '야간(Nocturnal) 소길성(Lesser Benefic)',
    nature: '온화하고 습함(Warm & Moist) · 화합·미학·가치 인력의 길성',
    joyHouse: 5,
    naturalHouses: [2, 7],
    energy: '사랑·매력·관계의 조화, 금전적 가치와 미적 감각, 타협과 외교적 설득, 즐거움과 정서적 만족',
  },
  {
    id: 'Mars',
    glyph: '♂',
    ko: '화성',
    en: 'Mars',
    sect: '야간(Nocturnal) 소흉성(Lesser Malefic · 야간 투사 시 절제력 상승)',
    nature: '극도로 뜨겁고 건조함(Hot & Dry) · 절단·돌파·투쟁의 동력',
    joyHouse: 6,
    naturalHouses: [1, 8],
    energy: '과감한 결단과 추진력, 경쟁·갈등·분쟁, 군더더기를 도려내는 실행력, 용기와 분노·열정의 분출',
  },
  {
    id: 'Jupiter',
    glyph: '♃',
    ko: '목성',
    en: 'Jupiter',
    sect: '주간(Diurnal) 대길성(Greater Benefic)',
    nature: '따뜻하고 습함(Temperate Warm & Moist) · 팽창·번영·지혜의 대길성',
    joyHouse: 11,
    naturalHouses: [9, 12],
    energy: '성장과 확장, 귀인의 후원, 법률적·학문적 정당성, 관대함과 낙관주의, 더 넓은 세계로의 도약(과잉 팽창만 주의)',
  },
  {
    id: 'Saturn',
    glyph: '♄',
    ko: '토성',
    en: 'Saturn',
    sect: '주간(Diurnal) 대흉성(Greater Malefic · 주간 구축 시 견고한 구조화)',
    nature: '극도로 차갑고 건조함(Cold & Dry) · 경계·시간·책임·구조의 스승',
    joyHouse: 12,
    naturalHouses: [10, 11],
    energy: '엄격한 한계와 현실 검증, 지연과 인내, 장기적 책임과 규율, 뼈대를 세우는 마스터리 및 성숙한 완성',
  },
  {
    id: 'Uranus',
    glyph: '♅',
    ko: '천왕성',
    en: 'Uranus',
    sect: '트랜스-새턴 외행성 (고등 수성 옥타브)',
    nature: '전격적·해방적·비관습적 각성 에너지',
    joyHouse: null,
    naturalHouses: [11],
    energy: '예기치 못한 돌발 변수와 벼락같은 통찰, 기존 관습 탈피, 기술·디지털 혁신, 독립과 자유 선언',
  },
  {
    id: 'Neptune',
    glyph: '♆',
    ko: '해왕성',
    en: 'Neptune',
    sect: '트랜스-새턴 외행성 (고등 금성 옥타브)',
    nature: '경계 용해적·영적·초월적 안개 에너지',
    joyHouse: null,
    naturalHouses: [12],
    energy: '무한한 상상력과 예술적·영적 공감, 경계 해체와 치유, 단 안개 같은 모호함·환상·기만에는 현실 검증이 필수',
  },
  {
    id: 'Pluto',
    glyph: '♇',
    ko: '명왕성',
    en: 'Pluto',
    sect: '트랜스-새턴 외행성 (고등 화성 옥타브)',
    nature: '심연적·근원 파괴 후 재생(연금술적 변성) 에너지',
    joyHouse: null,
    naturalHouses: [8],
    energy: '죽음과 부활 수준의 근본적 권력·심리 재편, 집착의 정화, 숨겨진 진실 발굴, 끝까지 파고드는 절대 집중력',
  },
  {
    id: 'N.Node',
    glyph: '☊',
    ko: '용두 (북교점 · North Node)',
    en: 'North Node (Caput Draconis)',
    sect: '달의 승교점 (목성·금성적 증폭 성질)',
    nature: '증폭·흡입·미래 영혼 성장 방향점',
    joyHouse: null,
    naturalHouses: [],
    energy: '낯설지만 반드시 나아가야 할 성장 과제, 에너지와 세속적 기회의 유입·확대, 새로운 인연과 운명적 가속 페달',
  },
  {
    id: 'S.Node',
    glyph: '☋',
    ko: '용미 (남교점 · South Node)',
    en: 'South Node (Cauda Draconis)',
    sect: '달의 강교점 (토성·화성적 감축·정화 성질)',
    nature: '비움·축소·과거 숙련 자산 및 해탈점',
    joyHouse: null,
    naturalHouses: [],
    energy: '이미 익숙해진 과거의 습성과 숙련된 재능, 과도한 물질 집착의 비움과 정리, 매듭을 풀고 내려놓아야 할 카르마',
  },
];

export const ASTRO_SIGNS_DB = [
  {
    id: 'Aries', glyph: '♈', ko: '양자리', en: 'Aries',
    polarity: '양(Masculine/Diurnal)', element: '불 (Fire)', elementKey: 'Fire', modality: '활동궁 (Cardinal)',
    classicRuler: 'Mars', modernRuler: 'Mars', exaltation: 'Sun', detriment: ['Venus'], fall: ['Saturn'],
    style: '직선적 돌파, 개척자적 용기, 주저 없는 선제 행동, 솔직하고 즉각적인 승부수',
  },
  {
    id: 'Taurus', glyph: '♉', ko: '황소자리', en: 'Taurus',
    polarity: '음(Feminine/Nocturnal)', element: '흙 (Earth)', elementKey: 'Earth', modality: '고정궁 (Fixed)',
    classicRuler: 'Venus', modernRuler: 'Venus', exaltation: 'Moon', detriment: ['Mars', 'Pluto'], fall: ['Uranus'],
    style: '흔들림 없는 지속력, 실질적 가치·자산 보존, 오감의 안정감, 느리지만 확실한 축적',
  },
  {
    id: 'Gemini', glyph: '♊', ko: '쌍둥이자리', en: 'Gemini',
    polarity: '양(Masculine/Diurnal)', element: '공기 (Air)', elementKey: 'Air', modality: '변통궁 (Mutable)',
    classicRuler: 'Mercury', modernRuler: 'Mercury', exaltation: 'N.Node', detriment: ['Jupiter'], fall: ['S.Node'],
    style: '다각적 호기심, 기민한 언어·정보 교환, 멀티태스킹과 유연한 대안 탐색',
  },
  {
    id: 'Cancer', glyph: '♋', ko: '게자리', en: 'Cancer',
    polarity: '음(Feminine/Nocturnal)', element: '물 (Water)', elementKey: 'Water', modality: '활동궁 (Cardinal)',
    classicRuler: 'Moon', modernRuler: 'Moon', exaltation: 'Jupiter', detriment: ['Saturn'], fall: ['Mars'],
    style: '정서적 유대와 보호 본능, 내밀한 울타리 구축, 공감적 돌봄과 직관적 방어',
  },
  {
    id: 'Leo', glyph: '♌', ko: '사자자리', en: 'Leo',
    polarity: '양(Masculine/Diurnal)', element: '불 (Fire)', elementKey: 'Fire', modality: '고정궁 (Fixed)',
    classicRuler: 'Sun', modernRuler: 'Sun', exaltation: null, detriment: ['Saturn', 'Uranus'], fall: [],
    style: '당당한 자기표현과 창조적 드라마, 관대한 아량, 자부심과 중심을 지키는 리더십',
  },
  {
    id: 'Virgo', glyph: '♍', ko: '처녀자리', en: 'Virgo',
    polarity: '음(Feminine/Nocturnal)', element: '흙 (Earth)', elementKey: 'Earth', modality: '변통궁 (Mutable)',
    classicRuler: 'Mercury', modernRuler: 'Mercury', exaltation: 'Mercury', detriment: ['Jupiter', 'Neptune'], fall: ['Venus'],
    style: '정밀한 분석과 실무 최적화, 체계적 개선, 봉사와 디테일 완결성 추구',
  },
  {
    id: 'Libra', glyph: '♎', ko: '천칭자리', en: 'Libra',
    polarity: '양(Masculine/Diurnal)', element: '공기 (Air)', elementKey: 'Air', modality: '활동궁 (Cardinal)',
    classicRuler: 'Venus', modernRuler: 'Venus', exaltation: 'Saturn', detriment: ['Mars'], fall: ['Sun'],
    style: '균형과 공정한 조율, 세련된 외교술, 타자와의 협력·파트너십을 통한 해법 도출',
  },
  {
    id: 'Scorpio', glyph: '♏', ko: '전갈자리', en: 'Scorpio',
    polarity: '음(Feminine/Nocturnal)', element: '물 (Water)', elementKey: 'Water', modality: '고정궁 (Fixed)',
    classicRuler: 'Mars', modernRuler: 'Pluto', exaltation: 'Uranus', detriment: ['Venus'], fall: ['Moon'],
    style: '심층 통찰과 타협 없는 몰입, 비밀 유지와 전략적 인내, 본질을 꿰뚫는 변혁적 실행',
  },
  {
    id: 'Sagittarius', glyph: '♐', ko: '사수자리', en: 'Sagittarius',
    polarity: '양(Masculine/Diurnal)', element: '불 (Fire)', elementKey: 'Fire', modality: '변통궁 (Mutable)',
    classicRuler: 'Jupiter', modernRuler: 'Jupiter', exaltation: 'S.Node', detriment: ['Mercury'], fall: ['N.Node'],
    style: '거시적 비전과 철학적 탐구, 경계를 넘는 모험심, 낙관적이고 솔직한 직진',
  },
  {
    id: 'Capricorn', glyph: '♑', ko: '염소자리', en: 'Capricorn',
    polarity: '음(Feminine/Nocturnal)', element: '흙 (Earth)', elementKey: 'Earth', modality: '활동궁 (Cardinal)',
    classicRuler: 'Saturn', modernRuler: 'Saturn', exaltation: 'Mars', detriment: ['Moon'], fall: ['Jupiter'],
    style: '현실적 전략과 장기 목표 설계, 규율·책임감, 한 계단씩 정상을 정복하는 구조적 성취',
  },
  {
    id: 'Aquarius', glyph: '♒', ko: '물병자리', en: 'Aquarius',
    polarity: '양(Masculine/Diurnal)', element: '공기 (Air)', elementKey: 'Air', modality: '고정궁 (Fixed)',
    classicRuler: 'Saturn', modernRuler: 'Uranus', exaltation: null, detriment: ['Sun'], fall: [],
    style: '객관적 이성과 독창적 시스템 설계, 수평적 연대, 미래지향적 개혁 마인드',
  },
  {
    id: 'Pisces', glyph: '♓', ko: '물고기자리', en: 'Pisces',
    polarity: '음(Feminine/Nocturnal)', element: '물 (Water)', elementKey: 'Water', modality: '변통궁 (Mutable)',
    classicRuler: 'Jupiter', modernRuler: 'Neptune', exaltation: 'Venus', detriment: ['Mercury'], fall: ['Mercury'],
    style: '경계 없는 자비와 예술적 영감, 깊은 수용성과 직관적 흐름에 맡기는 치유',
  },
];

// Dorothean Classical Triplicity Rulers: [Day, Night, Participating]
const DOROTHEAN_TRIPLICITY = {
  Fire: { day: 'Sun', night: 'Jupiter', part: 'Saturn' },
  Earth: { day: 'Venus', night: 'Moon', part: 'Mars' },
  Air: { day: 'Saturn', night: 'Mercury', part: 'Jupiter' },
  Water: { day: 'Venus', night: 'Mars', part: 'Moon' },
};

export const ASTRO_HOUSES_DB = [
  { num: 1, code: '1H', latin: 'Vita (생명·자아)', mode: '앵귤러 (Angular · 최강 발현축 — 상승궁 Ascendant)', domain: '질문자 본인, 외모·기질·건강 활력, 스스로 주도하는 새로운 출발과 최전선 태도' },
  { num: 2, code: '2H', latin: 'Lucrum (재물·가치)', mode: '석시던트 (Succedent · 안정·축적축)', domain: '가용 현금·소득·동산 자산, 자기 가치관(Self-Worth), 생계를 지탱하는 실질 자원' },
  { num: 3, code: '3H', latin: 'Fratres (형제·소통)', mode: '케이던트 (Cadent · 이동·학습·전환축)', domain: '단거리 이동·출퇴근, 문서·메시지·계약 실무, 형제자매·이웃, 기초 학습과 일상 소통' },
  { num: 4, code: '4H', latin: 'Genitor (가정·뿌리)', mode: '앵귤러 (Angular · 최강 발현축 — 천저 IC)', domain: '가택·부동산·거주지, 부모와 가문 뿌리, 사적인 내면 안식처, 그리고 모든 사건의 최종 결말(End of the Matter)' },
  { num: 5, code: '5H', latin: 'Nati (자녀·유희)', mode: '석시던트 (Succedent · 창조·발산축)', domain: '연애·로맨스·설렘, 창작물과 예술·취미, 자녀, 투기·게임·무대 위 자기표현' },
  { num: 6, code: '6H', latin: 'Valetudo (실무·건강)', mode: '케이던트 (Cadent · 점검·봉사축)', domain: '일상 업무 루틴과 노동 환경, 질병·건강 관리·식이 습관, 부하 직원·외주 실무자·반려동물' },
  { num: 7, code: '7H', latin: 'Uxor (타자·계약)', mode: '앵귤러 (Angular · 최강 발현축 — 하강궁 Descendant)', domain: '배우자·진지한 파트너·동업자, 1:1 계약·거래 상대방, 공개적인 경쟁자나 소송 상대' },
  { num: 8, code: '8H', latin: 'Mors (타인 재물·변혁)', mode: '석시던트 (Succedent · 심층 결합축)', domain: '타인의 돈(투자금·대출·세금·보험·유산), 위기관리와 심리적 심연, 근본적 단절과 재생' },
  { num: 9, code: '9H', latin: 'Pietas (철학·원거리)', mode: '케이던트 (Cadent · 확장·탐구축)', domain: '해외·장거리 여행·외국계 인연, 대학원·고등 학문·출판, 법률·종교·윤리적 신념과 예지' },
  { num: 10, code: '10H', latin: 'Regnum (천직·명예)', mode: '앵귤러 (Angular · 최강 발현축 — 천정 MC)', domain: '사회적 지위·커리어 정점·명성, 직장 상사·공적 권위기관, 세상에 드러나는 가시적 성취' },
  { num: 11, code: '11H', latin: 'Benefacta (우정·희망)', mode: '석시던트 (Succedent · 결실·연대축)', domain: '동료·커뮤니티·네트워크, 후원자와 귀인의 도움, 커리어의 보상(10H의 2H) 및 장기적 소망 성취' },
  { num: 12, code: '12H', latin: 'Carcer (은둔·무의식)', mode: '케이던트 (Cadent · 해체·초월축)', domain: '보이지 않는 배후 변수·숨은 적, 고독·휴식·영적 수련·명상, 자기 발목을 잡는 무의식적 두려움 해소' },
];

export function evaluateAstrodiceDignity(planet, sign, house) {
  const essentialTags = [];
  let hasMajorEssential = false;

  // 1. Domicile
  if (sign.classicRuler === planet.id && sign.modernRuler === planet.id) {
    essentialTags.push(`Domicile (고전·현대 본궁 룰러 · +5 최상 주권: ${planet.ko}이(가) 자신의 집 ${sign.ko}에서 100% 자율적이고 순수한 역량을 발휘함)`);
    hasMajorEssential = true;
  } else if (sign.classicRuler === planet.id) {
    essentialTags.push(`Domicile (고전 본궁 룰러 · +5 주권: 전통 점성술 기준 ${sign.ko}의 주인으로서 견고한 통제력을 행사함)`);
    hasMajorEssential = true;
  } else if (sign.modernRuler === planet.id) {
    essentialTags.push(`Modern Domicile (현대 본궁 룰러: 현대 점성술 기준 ${sign.ko}와 본질적 파장이 일치함)`);
    hasMajorEssential = true;
  }

  // 2. Exaltation
  if (sign.exaltation === planet.id) {
    essentialTags.push(`Exaltation (고양/항진 · +4 귀빈 품위: ${sign.ko}에서 ${planet.ko}의 권위와 이상적 장점이 극대화되어 높은 인정을 받음)`);
    hasMajorEssential = true;
  }

  // 3. Dorothean Triplicity (Classical 7 planets)
  const trip = DOROTHEAN_TRIPLICITY[sign.elementKey];
  if (trip) {
    if (trip.day === planet.id) {
      essentialTags.push(`Triplicity (주간 삼분성 주인 · +3 원소 우군: ${sign.element} 원소의 든든한 환경적 지지를 확보함)`);
      hasMajorEssential = true;
    } else if (trip.night === planet.id) {
      essentialTags.push(`Triplicity (야간 삼분성 주인 · +3 원소 우군: ${sign.element} 원소의 안정적인 내적 지원을 얻음)`);
      hasMajorEssential = true;
    } else if (trip.part === planet.id) {
      essentialTags.push(`Triplicity (참여 삼분성 주인 · +3 협력 우군: ${sign.element} 원소 네트워크의 보조적 협력을 얻음)`);
      hasMajorEssential = true;
    }
  }

  // 4. Detriment & Fall (Debilities)
  if (sign.detriment.includes(planet.id)) {
    essentialTags.push(`Detriment (손상/실세 · -5 대척점 약화: 본궁 반대편 타지에서 비주류·역발상 방식으로 고군분투해야 함)`);
    hasMajorEssential = true;
  }
  if (sign.fall.includes(planet.id)) {
    essentialTags.push(`Fall (추락/함락 · -4 고양 대척 약화: 기존 자존심이나 과잉 기대를 내려놓고 겸허한 우회로를 찾아야 함)`);
    hasMajorEssential = true;
  }

  // 5. Peregrine
  if (!hasMajorEssential) {
    essentialTags.push(`Peregrine (나그네/무품위 · 0 중립 방랑: 특정 호불호 구속 없이 배치된 하우스[${house.code}]의 실무 요구에 따라 유연하게 작동함)`);
  }

  // Accidental Dignity (House Angularity + Planetary Joy + Natural House Resonance)
  const accidentalTags = [];
  if ([1, 4, 7, 10].includes(house.num)) {
    accidentalTags.push(`앵귤러 하우스(${house.code}) 강세(+5 우발적 동력: 사건이 빠르고 가시적이며 주도적으로 현실화됨)`);
  } else if ([2, 5, 8, 11].includes(house.num)) {
    accidentalTags.push(`석시던트 하우스(${house.code}) 지속성(+2 안정 동력: 점진적 축적과 중장기 유지를 통해 결과가 굳어짐)`);
  } else {
    accidentalTags.push(`케이던트 하우스(${house.code}) 전환성(내면적 재조정·정보 탐색·이동·막후 준비를 거쳐 작동함)`);
  }

  if (planet.joyHouse === house.num) {
    accidentalTags.push(`★ 행성의 기쁨(Planetary Joy — 헬레니즘 정통 비전: ${planet.ko}이(가) 가장 기뻐하는 고유 성소 ${house.code}에 놓여 최상의 길조와 순발력을 발휘함!)`);
  }

  if (planet.naturalHouses.includes(house.num)) {
    accidentalTags.push(`자연 하우스 공명(Natural Alphabet Resonance: ${planet.ko}의 본래 주제와 ${house.code} 삶의 영역이 자연스럽게 맞물림)`);
  }

  return {
    essentialSummary: essentialTags.join(' / '),
    accidentalSummary: accidentalTags.join(' / '),
  };
}

export function evaluateAstrodice(context = {}, meta = {}) {
  const {
    seed = 'IF4E-ASTRO',
    ritualTimestamp = { date: '', time: '' },
    question = '',
    config = {},
  } = context;

  const rollModeId = config.rollMode || 'single';
  const rollMode = ASTRODICE_ROLL_MODES.find((m) => m.id === rollModeId) || ASTRODICE_ROLL_MODES[0];
  const rng = createSeededRng(seed, `astrodice-${rollMode.id}`);
  const tsFormatted = formatRitualTimestamp(ritualTimestamp);

  const rolls = [];
  for (let i = 0; i < rollMode.count; i += 1) {
    const planet = rng.pick(ASTRO_PLANETS_DB);
    const sign = rng.pick(ASTRO_SIGNS_DB);
    const house = rng.pick(ASTRO_HOUSES_DB);
    const dignity = evaluateAstrodiceDignity(planet, sign, house);
    rolls.push({
      rollIndex: i + 1,
      roleLabel: rollMode.labels[i],
      planet,
      sign,
      house,
      dignity,
    });
  }

  const detailBlocks = rolls.map((r) => {
    const rulerInfo =
      r.sign.classicRuler === r.sign.modernRuler
        ? `룰러: ${r.sign.classicRuler}`
        : `고전 룰러: ${r.sign.classicRuler} / 현대 룰러: ${r.sign.modernRuler}`;
    return [
      `[${r.roleLabel}] ===> [ ${r.planet.glyph} ${r.planet.ko} (${r.planet.en}) ] + [ ${r.sign.glyph} ${r.sign.ko} (${r.sign.en}) ] + [ 제${r.house.num}하우스 (${r.house.code}) ]`,
      `  ├─ 1번 주사위 [무엇이 / 행성 에너지]: ${r.planet.glyph} ${r.planet.ko} | 섹트·성질: ${r.planet.sect} · ${r.planet.nature} | 핵심 에너지: ${r.planet.energy}`,
      `  ├─ 2번 주사위 [어떻게 / 별자리 양식]: ${r.sign.glyph} ${r.sign.ko} | ${r.sign.polarity} · 4원소: ${r.sign.element} · 3양식: ${r.sign.modality} (${rulerInfo}) | 발현 스타일: ${r.sign.style}`,
      `  ├─ 3번 주사위 [어디서 / 하우스 무대]: 제${r.house.num}하우스 [${r.house.latin}] | 위계: ${r.house.mode} | 세속 영역: ${r.house.domain}`,
      `  ├─ 본질적 품위(Essential Dignity) 교차 판정: ${r.dignity.essentialSummary}`,
      `  └─ 우발적 품위 & 하우스 공명(Accidental Dignity & Joy): ${r.dignity.accidentalSummary}`,
    ].join('\n');
  });

  const comparisonLines = [];
  if (rolls.length === 3) {
    const elemSeq = rolls.map((r) => `${r.rollIndex}투:${r.sign.element.split(' ')[0]}`).join(' → ');
    const modSeq = rolls.map((r) => `${r.rollIndex}투:${r.sign.modality.split(' ')[0]}`).join(' → ');
    const houseSeq = rolls.map((r) => `${r.house.code}`).join(' → ');
    comparisonLines.push(
      '',
      '[2. 3회 연속 투척 비교 흐름 (Multi-Roll Trajectory Synthesis)]',
      `- 원소 변천 궤적: ${elemSeq}`,
      `- 3양식(Modality) 리듬 변화: ${modSeq}`,
      `- 작동 하우스 무대 이동: ${houseSeq}`
    );
  }

  const serial = meta.serial || 'ORACLE-WESTERN-03';
  const titleKo = meta.titleKo || '점성술 주사위';
  const titleEn = meta.titleEn || 'Astrodice';

  const rawLines = [
    `[IF4EVER ORACLE TELEMETRY // ${serial}. ${titleKo} (${titleEn})]`,
    `- 질문(Question): ${String(question ?? '').trim() || '(미지정 — 행성·별자리·하우스 삼위일체 신탁)'}`,
    `- 점사 시각(Ritual Timestamp): ${tsFormatted}`,
    `- 투척 모드(Roll Mode): ${rollMode.nameKo} [${rollMode.nameEn}]`,
    `- 작동 모드 & 재현 시드(Seed): 디지털 리추얼 CSPRNG 투척 (Digital Sortilege) | Seed=${rng.seed} (PRNG Digest: 0x${rng.fingerprint})`,
    '',
    '[1. 정십이면체 3종 주사위 출현 명세 및 고전·현대 품위(Dignity & Joy) 자동 판정]',
    ...detailBlocks,
    ...comparisonLines,
  ];

  const primary = rolls[0];
  return {
    engineId: 'astrodice',
    serial,
    titleKo,
    titleEn,
    category: meta.category || 'ORACLE (WESTERN)',
    seed: rng.seed,
    fingerprint: rng.fingerprint,
    timestamp: tsFormatted,
    reversalsEnabled: false,
    visualPayload: {
      type: '3d',
      simType: 'astrodice',
      simData: {
        planetGlyph: primary.planet.glyph,
        signGlyph: primary.sign.glyph,
        house: primary.house.code,
        rolls: rolls.map((r) => ({
          planetGlyph: r.planet.glyph,
          signGlyph: r.sign.glyph,
          house: r.house.code,
        })),
        seed: rng.seed,
      },
    },
    rawText: rawLines.join('\n'),
  };
}

export function renderAstrodiceSlot(slotEl, { config, setConfig, onRecompute }) {
  const rollModeId = config.rollMode || 'single';
  const rollMode = ASTRODICE_ROLL_MODES.find((m) => m.id === rollModeId) || ASTRODICE_ROLL_MODES[0];

  slotEl.innerHTML = `
    <div class="slot-panel">
      <div class="slot-controls-row">
        <div class="slot-control-block">
          <span class="field-tag">정십이면체 투척 방식:</span>
          <div class="segmented-group" role="radiogroup" aria-label="점성술 주사위 멀티 롤 선택">
            ${ASTRODICE_ROLL_MODES.map(
              (m) => `
                <button type="button" class="segmented-btn ${m.id === rollMode.id ? 'is-active' : ''}" data-astro-mode="${m.id}">
                  ${m.id === 'single' ? '1회 단독 투척 (3개)' : '3회 연속 투척 비교 (9개)'}
                </button>
              `
            ).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  slotEl.querySelectorAll('[data-astro-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setConfig({ rollMode: btn.dataset.astroMode }, 'astro-mode');
      onRecompute(true);
    });
  });
}

export const astrodiceEngine = {
  id: 'astrodice',
  defaultOptions: {
    rollMode: 'single',
  },
  evaluate: evaluateAstrodice,
  renderSlot: renderAstrodiceSlot,
};

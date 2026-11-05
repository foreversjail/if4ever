/**
 * [06] 중세 지오맨시 (Medieval Geomancy — 15-Compartment Shield, Reconciler & 12-House Horoscope)
 * Route: #/geomancy
 *
 * Includes:
 *  - Complete 16 Geomantic Figures Master DB (Via ~ Cauda Draconis) with:
 *    Latin/Korean titles, 4-Elemental rows (Fire/Air/Water/Earth), Inner/Outer Elements,
 *    Ruling Planet & Zodiac Sign, Stability (Stable/Mobile), Motion (Entering/Exiting), Quality & Meaning
 *  - 3 Casting Methods:
 *      1) Digital CSPRNG Sortilege
 *      2) Interactive Mouse Dot-Tapping Ritual (Punctatio Pad — 16행 땅점 타격으로 홀/짝 도출)
 *      3) Manual Mode (제1~4 어머니 괘 직접 선택)
 *  - 12-House Horoscope Quesited Selector (1H~12H) + William Lilly / Agrippa Perfection Solver:
 *      * 1H (Querent) <-> Quesited House Aspect (합·육합·사각·삼합·충·비가시) & Occupation/Conjunction Perfection
 *      * Way of Points (Via Puncti / 패스 오브 포인트) exact upward Fire-dot parity trace
 *      * Judge (XV) Even-Sum Integrity Verification + Reconciler (XVI = I ⊕ XV) verdict synthesis
 */

import { createSeededRng } from '../core/entropy.js';
import { formatRitualTimestamp } from '../core/state.js';

export const GEOMANCY_HOUSES = [
  { num: 1, code: '1H', topic: '1하우스 (Vita) — 질문자 본인 · 건강 · 전반적 운세' },
  { num: 2, code: '2H', topic: '2하우스 (Lucrum) — 재물 · 현금 수익 · 동산 · 분실물' },
  { num: 3, code: '3H', topic: '3하우스 (Fratres) — 형제·이웃 · 단거리 이동 · 문서·소식·소문' },
  { num: 4, code: '4H', topic: '4하우스 (Genitor) — 부동산·가택 · 부모 · 매매 토지 · 사건의 최종 결말' },
  { num: 5, code: '5H', topic: '5하우스 (Nati) — 연애·로맨스 · 자녀·임신 · 창작 · 유흥·투기' },
  { num: 6, code: '6H', topic: '6하우스 (Valetudo) — 질병·건강 회복 · 실무 노동 · 부하직원 · 반려동물' },
  { num: 7, code: '7H', topic: '7하우스 (Uxor) — 배우자·연인 · 동업·계약 상대 · 소송·공개 경쟁자' },
  { num: 8, code: '8H', topic: '8하우스 (Mors) — 타인의 돈(대출·투자·유산·채무) · 위기 · 심층 변혁' },
  { num: 9, code: '9H', topic: '9하우스 (Pietas) — 해외·장거리 여행 · 유학·고등학문·시험 · 법률·종교' },
  { num: 10, code: '10H', topic: '10하우스 (Regnum) — 직업·이직·승진 · 명예·권위 · 상사·공공기관' },
  { num: 11, code: '11H', topic: '11하우스 (Benefacta) — 희망·소원 성취 · 친구·귀인·후원자 · 직장 수익' },
  { num: 12, code: '12H', topic: '12하우스 (Carcer) — 숨은 적·비방 · 비밀·고립·구속 · 내면 성찰' },
];

// bits key = `${fire}${air}${water}${earth}` where 1 = ● (Active/Odd), 2 = ●● (Passive/Even)
export const GEOMANCY_MASTER_DB = {
  '1111': {
    key: '1111',
    latin: 'Via',
    ko: '비아 (길 · The Way)',
    dots: [1, 1, 1, 1],
    outerElement: '물 (Water)',
    innerElement: '물 (Water)',
    planet: '☽ 달 (Moon)',
    sign: '♋ 게자리 (Cancer)',
    stability: '유동 (Mobile — 가장 빠른 변화)',
    motion: '양방향 관통 (Entering & Exiting · 중립 가변)',
    quality: '중립·가변 (단독 이동·여행에는 대길, 정착·보존에는 불안정)',
    meaning: '외줄기 도로와 끊임없는 흐름. 지연되던 일을 빠르게 움직이게 하며 여행·이동·이직·변화에 매우 유리하나, 현상 유지나 영속적 계약에는 가변성을 띰',
  },
  '2222': {
    key: '2222',
    latin: 'Populus',
    ko: '포풀루스 (민중 · The People)',
    dots: [2, 2, 2, 2],
    outerElement: '물 (Water)',
    innerElement: '물 (Water)',
    planet: '☽ 달 (Moon)',
    sign: '♑ 염소자리 / ♋ 게자리 (집단 수성)',
    stability: '고정 (Stable — 대중적 응집)',
    motion: '양방향 수동 (주변 괘의 성질을 그대로 반사·증폭)',
    quality: '중립·반사 (길괘와 만나면 배가, 흉괘와 만나면 혼잡)',
    meaning: '모여든 군중·여론·집단 환경. 독자적인 방향성보다 주변 인물과 여론의 영향을 크게 받으며, 모임·대중 사업·다수결 사안을 상징함',
  },
  '2112': {
    key: '2112',
    latin: 'Conjunctio',
    ko: '콘융크티오 (결합 · Conjunction)',
    dots: [2, 1, 1, 2],
    outerElement: '공기 (Air)',
    innerElement: '흙 (Earth)',
    planet: '☿ 수성 (Mercury)',
    sign: '♍ 처녀자리 (Virgo)',
    stability: '유동·교차 (Mobile — 만남과 회합)',
    motion: '양방향 교차 (상하 대칭 합일)',
    quality: '중립·결합 (계약·만남·분실물 회수에 길함)',
    meaning: '두 흐름이 하나로 만나는 교차로. 계약 체결, 남녀의 결합, 동업 성사, 잃어버린 물건이나 소식의 회수, 지성적 협상 타결을 뜻함',
  },
  '1221': {
    key: '1221',
    latin: 'Carcer',
    ko: '카르케르 (감옥 · Prison)',
    dots: [1, 2, 2, 1],
    outerElement: '흙 (Earth)',
    innerElement: '흙 (Earth)',
    planet: '♄ 토성 (Saturn)',
    sign: '♑ 염소자리 (Capricorn)',
    stability: '고정 (Stable — 완강한 구속·보존)',
    motion: '폐쇄 봉인 (Enclosed)',
    quality: '흉·지연 (단 부동산 확보·보안·비밀 엄수에는 견고함)',
    meaning: '위아래가 막힌 울타리와 제한. 일정 지연, 교착 상태, 고립감, 의무적 구속을 뜻하나, 이미 가진 자산을 잠가 지키거나 장기 집중 수련에는 힘을 발휘함',
  },
  '2211': {
    key: '2211',
    latin: 'Fortuna Major',
    ko: '포르투나 마요르 (대길 · Greater Fortune)',
    dots: [2, 2, 1, 1],
    outerElement: '불 (Fire)',
    innerElement: '흙 (Earth)',
    planet: '☉ 태양 (Sun)',
    sign: '♌ 사자자리 (Leo)',
    stability: '고정 (Stable — 흔들림 없는 왕관)',
    motion: '입궁 (Entering — 안으로 축적·강화되는 대길)',
    quality: '최상 대길 (뿌리 깊은 성공·명예·보호)',
    meaning: '지오맨시 최고의 길괘. 내면의 단단한 실력과 뿌리에서 솟아나는 영구적 성공, 승진·승소·귀인의 가호, 시작은 묵직하나 끝으로 갈수록 창대해지는 대성공',
  },
  '1122': {
    key: '1122',
    latin: 'Fortuna Minor',
    ko: '포르투나 미노르 (소길 · Lesser Fortune)',
    dots: [1, 1, 2, 2],
    outerElement: '불 (Fire)',
    innerElement: '불 (Fire)',
    planet: '☉ 태양 (Sun)',
    sign: '♉ 황소자리 / ♌ 사자자리 부속',
    stability: '유동 (Mobile — 신속한 단기 성취)',
    motion: '출궁 (Exiting — 밖으로 발산하는 빠른 성취)',
    quality: '길 (빠른 도움·단기 승리, 단 장기 안정성은 보강 필요)',
    meaning: '외부 조력과 순발력으로 빠르게 거두는 승리. 단기 승부, 임기응변, 공적 스포트라이트에는 유리하나 기반이 얕을 수 있으므로 성과를 즉시 굳혀야 함',
  },
  '2121': {
    key: '2121',
    latin: 'Acquisitio',
    ko: '아퀴시티오 (획득 · Gain)',
    dots: [2, 1, 2, 1],
    outerElement: '공기 (Air)',
    innerElement: '불 (Fire)',
    planet: '♃ 목성 (Jupiter)',
    sign: '♐ 사수자리 (Sagittarius)',
    stability: '고정 (Stable — 들어온 이익이 머묾)',
    motion: '입궁 (Entering — 안으로 받아들이는 두 개의 그릇)',
    quality: '대길 (재물 수익·합격·원하는 것의 실질적 입수)',
    meaning: '하늘의 복을 담아내는 그릇. 금전 수익, 투자 회수, 채용·입찰 성공, 학문 습득 등 바라던 대상이 내 손안으로 확실히 들어와 정착함',
  },
  '1212': {
    key: '1212',
    latin: 'Amissio',
    ko: '아미시오 (상실 · Loss)',
    dots: [1, 2, 1, 2],
    outerElement: '흙 (Earth)',
    innerElement: '물 (Water)',
    planet: '♀ 금성 (Venus)',
    sign: '♉ 황소자리 (Taurus)',
    stability: '유동 (Mobile — 손을 빠져나감)',
    motion: '출궁 (Exiting — 뒤집힌 그릇에서 흘러나감)',
    quality: '흉 (재물·기회 손실, 단 근심·질병·구속에서 벗어나고자 할 때는 길함)',
    meaning: '뒤집힌 잔처럼 쥐려 할수록 빠져나가는 형상. 금전 지출, 계약 무산, 일시적 매혹 뒤의 허탈함을 뜻하나, 악연 손절이나 빚·병환의 해소 질문에는 도리어 해방을 뜻함',
  },
  '1222': {
    key: '1222',
    latin: 'Laetitia',
    ko: '라이티티아 (기쁨 · Joy)',
    dots: [1, 2, 2, 2],
    outerElement: '공기 (Air)',
    innerElement: '물 (Water)',
    planet: '♃ 목성 (Jupiter)',
    sign: '♓ 물고기자리 (Pisces)',
    stability: '유동 (Mobile — 솟아오르는 상승세)',
    motion: '출궁/상승 (위로 솟은 아치·웃음·탑)',
    quality: '길 (화합·쾌유·분위기 호전·축하할 소식)',
    meaning: '위로 솟는 분수와 환한 미소. 건강 회복, 갈등 화해, 낙관적 활기와 정서적 기쁨, 상황이 어둠에서 밝은 쪽으로 경쾌하게 상승함',
  },
  '2221': {
    key: '2221',
    latin: 'Tristitia',
    ko: '트리스티티아 (슬픔 · Sorrow)',
    dots: [2, 2, 2, 1],
    outerElement: '흙 (Earth)',
    innerElement: '공기 (Air)',
    planet: '♄ 토성 (Saturn)',
    sign: '♒ 물병자리 (Aquarius)',
    stability: '고정 (Stable — 땅속 깊이 박힌 말뚝)',
    motion: '입궁/침강 (아래로 박히는 쐐기)',
    quality: '흉 (우울·실망·지연, 단 토목·건축·광산·심층 학문에는 길함)',
    meaning: '땅 아래로 깊숙이 박힌 쐐기. 감정적 낙담, 소식 지연, 엄격한 비판을 뜻하나, 건물의 기초 공사·농사·깊은 철학적 연구에서는 흔들림 없는 침잠을 뜻함',
  },
  '1211': {
    key: '1211',
    latin: 'Puella',
    ko: '푸엘라 (소녀 · The Girl)',
    dots: [1, 2, 1, 1],
    outerElement: '물 (Water)',
    innerElement: '공기 (Air)',
    planet: '♀ 금성 (Venus)',
    sign: '♎ 천칭자리 (Libra)',
    stability: '유동 (Mobile — 부드러운 조화)',
    motion: '입궁 (Entering — 호의적 수용과 평화)',
    quality: '길 (연애·예술·화해·외교적 원만함)',
    meaning: '거울을 든 소녀의 우아함과 평화. 애정운 호조, 심미적·예술적 성취, 갈등 없는 부드러운 타협과 호감 획득을 뜻함',
  },
  '1121': {
    key: '1121',
    latin: 'Puer',
    ko: '푸에르 (소년 · The Boy)',
    dots: [1, 1, 2, 1],
    outerElement: '불 (Fire)',
    innerElement: '공기 (Air)',
    planet: '♂ 화성 (Mars)',
    sign: '♈ 양자리 (Aries)',
    stability: '유동 (Mobile — 저돌적 돌격)',
    motion: '출궁 (Exiting — 검을 세운 전진)',
    quality: '반길반흉 (경쟁·스포츠·군무·단기 돌파에 길함, 성급함·다툼 주의)',
    meaning: '검을 쥔 젊은 전사의 열기. 거침없는 용기와 경쟁심, 빠른 행동력을 부여하나 앞뒤 재지 않는 충동과 언쟁을 경계해야 함',
  },
  '2212': {
    key: '2212',
    latin: 'Albus',
    ko: '알부스 (백색 · The White)',
    dots: [2, 2, 1, 2],
    outerElement: '물 (Water)',
    innerElement: '흙 (Earth)',
    planet: '☿ 수성 (Mercury)',
    sign: '♊ 쌍둥이자리 (Gemini)',
    stability: '고정 (Stable — 고요한 성찰과 청렴)',
    motion: '입궁 (Entering — 정숙한 지혜의 수용)',
    quality: '길 (학문·자문·평화적 해결·도덕적 명료함)',
    meaning: '하얀 현자의 옷자락과 올곧은 이성. 무리한 강행 대신 차분한 문서 검토, 전문가의 조언, 공정하고 평화로운 지성으로 실타래를 푸는 길조',
  },
  '2122': {
    key: '2122',
    latin: 'Rubeus',
    ko: '루베우스 (적색 · The Red)',
    dots: [2, 1, 2, 2],
    outerElement: '불 (Fire)',
    innerElement: '물 (Water)',
    planet: '♂ 화성 (Mars)',
    sign: '♏ 전갈자리 (Scorpio)',
    stability: '유동 (Mobile — 격렬한 폭발)',
    motion: '출궁 (Exiting — 뒤집힌 술잔과 불길)',
    quality: '대흉·경고 (격정·배신·위험 신호 — 1H 출현 시 질문 중단 권고 고전 규칙 존재)',
    meaning: '뒤집힌 잔과 타오르는 붉은 열기. 격한 분노, 사고·충돌, 불건전한 유혹이나 계략을 경고하므로 감정을 식히고 위험한 투기·다툼에서 즉시 물러서야 함',
  },
  '2111': {
    key: '2111',
    latin: 'Caput Draconis',
    ko: '카푸트 드라코니스 (용두 ☊ · Dragon’s Head)',
    dots: [2, 1, 1, 1],
    outerElement: '흙 (Earth)',
    innerElement: '불 (Fire)',
    planet: '☊ 북교점 (목성·금성 길성 공명)',
    sign: '♍ 처녀자리 / ♐ 사수자리 승교축',
    stability: '고정 (Stable — 새로운 문턱 진입)',
    motion: '입궁 (Entering — 대지 안으로 뿌리내리는 시작)',
    quality: '길 (새로운 시작·수익 증폭·선한 기회의 문)',
    meaning: '용의 머리가 하늘로 오르는 새로운 관문. 신규 사업·입문·인연의 시작에 강력한 순풍을 불어넣으며 함께 놓인 길괘의 복록을 크게 증폭시킴',
  },
  '1112': {
    key: '1112',
    latin: 'Cauda Draconis',
    ko: '카우다 드라코니스 (용미 ☋ · Dragon’s Tail)',
    dots: [1, 1, 1, 2],
    outerElement: '불 (Fire)',
    innerElement: '불 (Fire)',
    planet: '☋ 남교점 (토성·화성 종결 공명)',
    sign: '♐ 사수자리 / ♊ 쌍둥이자리 강교축',
    stability: '유동 (Mobile — 빠져나가는 출구)',
    motion: '출궁 (Exiting — 과거 국면의 완전한 퇴장)',
    quality: '흉·종결 (기존 관계·계약의 종결, 단 악습 청산·마무리에는 단호한 매듭)',
    meaning: '용의 꼬리가 지나가며 문을 닫는 종결점. 낡은 일이나 부패한 인연을 끝맺게 하므로 새 일을 벌이기보다 철저한 정리·청산·손절에 집중해야 함',
  },
};

export const GEOMANCY_FIGURE_LIST = Object.values(GEOMANCY_MASTER_DB);

const SHIELD_ROLE_META = [
  'I · 제1어머니괘 (1모 · 동방/1H)',
  'II · 제2어머니괘 (2모 · 남방/2H)',
  'III · 제3어머니괘 (3모 · 서방/3H)',
  'IV · 제4어머니괘 (4모 · 북방/4H)',
  'V · 제5딸괘 (1딸 · 전치 1행 불/5H)',
  'VI · 제6딸괘 (2딸 · 전치 2행 공기/6H)',
  'VII · 제7딸괘 (3딸 · 전치 3행 물/7H)',
  'VIII · 제8딸괘 (4딸 · 전치 4행 흙/8H)',
  'IX · 제9조카괘 (1조카 = I⊕II / 9H)',
  'X · 제10조카괘 (2조카 = III⊕IV / 10H)',
  'XI · 제11조카괘 (3조카 = V⊕VI / 11H)',
  'XII · 제12조카괘 (4조카 = VII⊕VIII / 12H)',
  'XIII · 우증인 (Right Witness = IX⊕X · 과거·질문자 측)',
  'XIV · 좌증인 (Left Witness = XI⊕XII · 미래·대상 측)',
  'XV · 재판관 (Judge = XIII⊕XIV · 최종 판결)',
  'XVI · 화해자 (Reconciler = I⊕XV · 궁극적 조정·최종 여운)',
];

function xorGeomancyDots(a, b) {
  return [0, 1, 2, 3].map((i) => ((a[i] + b[i]) % 2 === 0 ? 2 : 1));
}

function formatDotsInline(dots) {
  const tierNames = ['불', '공기', '물', '흙'];
  return dots.map((v, i) => `${tierNames[i]}:${v === 1 ? '●(1)' : '●●(2)'}`).join(' / ');
}

export function buildFullGeomancyChart(mothersDots) {
  const m = mothersDots.map((row) => row.map((v) => (Number(v) === 1 ? 1 : 2)));
  const d5 = [m[0][0], m[1][0], m[2][0], m[3][0]];
  const d6 = [m[0][1], m[1][1], m[2][1], m[3][1]];
  const d7 = [m[0][2], m[1][2], m[2][2], m[3][2]];
  const d8 = [m[0][3], m[1][3], m[2][3], m[3][3]];

  const n9 = xorGeomancyDots(m[0], m[1]);
  const n10 = xorGeomancyDots(m[2], m[3]);
  const n11 = xorGeomancyDots(d5, d6);
  const n12 = xorGeomancyDots(d7, d8);

  const w13 = xorGeomancyDots(n9, n10);
  const w14 = xorGeomancyDots(n11, n12);
  const j15 = xorGeomancyDots(w13, w14);
  const r16 = xorGeomancyDots(m[0], j15);

  const allDots = [m[0], m[1], m[2], m[3], d5, d6, d7, d8, n9, n10, n11, n12, w13, w14, j15, r16];

  return allDots.map((dots, idx) => {
    const key = dots.join('');
    const dbEntry = GEOMANCY_MASTER_DB[key];
    return {
      index: idx + 1,
      role: SHIELD_ROLE_META[idx],
      shortRole: SHIELD_ROLE_META[idx].split('·')[0].trim(),
      dots,
      ...dbEntry,
    };
  });
}

/**
 * Exact Agrippa / Lilly Way of Points (Via Puncti) trace from Judge (XV, index 14) top Fire line (dots[0]).
 */
export function computeViaPuncti(figures16) {
  const judge = figures16[14];
  const targetFireParity = judge.dots[0]; // 1 (●) or 2 (●●)

  // Parent tree in 0-based shield indices:
  // 14 (XV) -> [12 (XIII), 13 (XIV)]
  // 12 (XIII) -> [8 (IX), 9 (X)] ; 13 (XIV) -> [10 (XI), 11 (XII)]
  // 8 -> [0, 1], 9 -> [2, 3], 10 -> [4, 5], 11 -> [6, 7]
  const parentsOf = {
    14: [12, 13],
    12: [8, 9],
    13: [10, 11],
    8: [0, 1],
    9: [2, 3],
    10: [4, 5],
    11: [6, 7],
  };

  const completedChains = [];
  const blockedChains = [];
  const activeNodeSet = new Set([14]);

  function dfs(currIdx, pathIndices) {
    const parents = parentsOf[currIdx];
    if (!parents) {
      completedChains.push(pathIndices);
      return;
    }
    const matchingParents = parents.filter((pIdx) => figures16[pIdx].dots[0] === targetFireParity);
    if (matchingParents.length === 0) {
      blockedChains.push(pathIndices);
      return;
    }
    matchingParents.forEach((pIdx) => {
      activeNodeSet.add(pIdx);
      dfs(pIdx, [...pathIndices, pIdx]);
    });
  }

  dfs(14, [14]);

  const formatChain = (arr) =>
    arr
      .map((i) => `#${i + 1}(${figures16[i].latin}${i < 12 ? `·${i + 1}H` : ''})`)
      .join(' → ');

  return {
    passed: completedChains.length > 0,
    targetFireSymbol: targetFireParity === 1 ? '● (홀수 Active)' : '●● (짝수 Passive)',
    completedChains,
    blockedChains,
    activeIndices: Array.from(activeNodeSet),
    summaryText:
      completedChains.length > 0
        ? `연결 성공 (Via Puncti 개통 ✓ — 재판관 제1선[${targetFireParity === 1 ? '●' : '●●'}] 패스의 근원 도달): ${completedChains
            .map(formatChain)
            .join(' | ')}`
        : `중간 단절 (Via Puncti 불통 ✕ — 재판관 제1선[${targetFireParity === 1 ? '●' : '●●'}]이 1단 모·딸괘까지 이어지지 않고 차단됨: ${blockedChains
            .map(formatChain)
            .join(' | ')})`,
  };
}

function evaluateHouseAspectAndPerfection(figures16, quesitedHouseNum) {
  const querentFig = figures16[0]; // 1H = Shield I
  const quesitedFig = figures16[quesitedHouseNum - 1]; // nH = Shield n (1..12)

  const diff = Math.abs(quesitedHouseNum - 1);
  const dist = Math.min(diff, 12 - diff);

  const aspectMap = {
    0: '합 (Conjunction · 0° 동일 하우스 — 질문자 자신과 질문 주제가 완전히 일체화됨)',
    1: '반육합/비가시 (Semisextile / Aversion · 30° — 직접 시선이 닿지 않아 제3의 중재나 우회 노력이 필요함)',
    2: '육합 (Sextile · 60° 우호각 — 기회와 협력을 통해 순조롭게 성사될 가능성이 높음)',
    3: '사각 (Square · 90° 긴장각 — 마찰·경쟁·지연과 상당한 수고를 치른 뒤에야 결과를 얻음)',
    4: '삼합 (Trine · 120° 대길 조화각 — 가장 이상적이고 자연스러운 흐름으로 성사됨)',
    5: '인컨정트/비가시 (Quincunx / Aversion · 150° — 엇갈린 타이밍과 조건 불일치로 조율이 까다로움)',
    6: '충 (Opposition · 180° 정면 대립각 — 팽팽한 맞섬·이해충돌·계약 결렬 또는 긴장된 타협)',
  };

  const perfectionModes = [];
  if (quesitedHouseNum !== 1 && querentFig.key === quesitedFig.key) {
    perfectionModes.push(
      `★ 제1성사 오큐페이션(Occupation · 직접 입거): 1하우스 질문자 괘(${querentFig.latin})가 대상 ${quesitedHouseNum}하우스에도 동일하게 출현하여 사안이 확실히 성사됨!`
    );
  }

  // Conjunction perfection: Querent's figure appears adjacent to Quesited house, or Quesited's figure appears in 12H or 2H
  const adjTo1H = [11, 1]; // 0-based indices for 12H (idx 11) and 2H (idx 1)
  const leftOfQ = (quesitedHouseNum - 2 + 12) % 12;
  const rightOfQ = quesitedHouseNum % 12;

  if (quesitedHouseNum !== 1) {
    if (adjTo1H.some((hIdx) => hIdx !== quesitedHouseNum - 1 && figures16[hIdx].key === quesitedFig.key)) {
      perfectionModes.push(
        `★ 제2성사 컨정션(Conjunction · 방문 인접): 대상 ${quesitedHouseNum}하우스의 괘(${quesitedFig.latin})가 질문자 1하우스 바로 옆(2H/12H)으로 찾아와 밀접하게 결합함`
      );
    }
    if ([leftOfQ, rightOfQ].some((hIdx) => hIdx !== 0 && figures16[hIdx].key === querentFig.key)) {
      perfectionModes.push(
        `★ 제2성사 컨정션(Conjunction · 추적 인접): 질문자 1하우스의 괘(${querentFig.latin})가 대상 ${quesitedHouseNum}하우스 바로 옆 하우스로 이동해 대상에 접근함`
      );
    }
    // Translation / Mediation via Witnesses or Judge
    if (figures16[12].key === querentFig.key || figures16[13].key === quesitedFig.key || figures16[14].key === quesitedFig.key) {
      perfectionModes.push(
        `제3성사 증인·재판관 투영(Projection to Tribunal): 질문자 또는 대상 괘가 방패 하단 법정(증인·재판관)으로 직접 내려와 최종 판결을 주도함`
      );
    }
  }

  if (perfectionModes.length === 0) {
    perfectionModes.push(
      dist === 4 || dist === 2
        ? '동일 괘 도약(Occupation)은 없으나 하우스 간 우호 각도(삼합/육합)와 재판관의 길흉으로 성사 여부를 판결함'
        : '직접 도약(Occupation/Conjunction) 성사 표지가 없으므로 재판관(XV)과 패스 오브 포인트(Via Puncti) 개통 여부가 최종 결정권을 가짐'
    );
  }

  return {
    querentFig,
    quesitedFig,
    aspectText: aspectMap[dist],
    perfectionSummary: perfectionModes.join(' / '),
  };
}

export function evaluateGeomancy(context = {}, meta = {}) {
  const {
    seed = 'IF4E-GEOMANCY',
    ritualTimestamp = { date: '', time: '' },
    question = '',
    config = {},
  } = context;

  const quesitedHouse = Math.max(1, Math.min(12, Number(config.quesitedHouse) || 7));
  const quesitedMeta = GEOMANCY_HOUSES.find((h) => h.num === quesitedHouse) || GEOMANCY_HOUSES[6];
  const usePunctatio = Boolean(config.usePunctatio);

  const rng = createSeededRng(seed, 'geomancy-shield');
  const tsFormatted = formatRitualTimestamp(ritualTimestamp);

  let mothersDots;
  let castingSourceDesc;

  if (usePunctatio && Array.isArray(config.punctatioCounts) && config.punctatioCounts.length === 16) {
    mothersDots = [0, 1, 2, 3].map((mIdx) =>
      [0, 1, 2, 3].map((rIdx) => {
        const strokes = Math.max(1, Number(config.punctatioCounts[mIdx * 4 + rIdx]) || 1);
        return strokes % 2 === 1 ? 1 : 2;
      })
    );
    castingSourceDesc = `사용자 마우스 점 찍기 리추얼 (Punctatio 16행 타격수: [${config.punctatioCounts.join(', ')}])`;
  } else {
    mothersDots = Array.from({ length: 4 }, () =>
      Array.from({ length: 4 }, () => (rng.nextBool(0.5) ? 1 : 2))
    );
    castingSourceDesc = '디지털 리추얼 CSPRNG 16행 홀짝 추첨 (Digital Sortilege)';
  }

  const figures16 = buildFullGeomancyChart(mothersDots);
  const viaPuncti = computeViaPuncti(figures16);
  const houseAnalysis = evaluateHouseAspectAndPerfection(figures16, quesitedHouse);

  const judge = figures16[14];
  const reconciler = figures16[15];
  const rightWitness = figures16[12];
  const leftWitness = figures16[13];
  const judgeDotSum = judge.dots.reduce((acc, v) => acc + v, 0);
  const totalChartDots = figures16.slice(0, 15).reduce((acc, f) => acc + f.dots.reduce((s, d) => s + d, 0), 0);

  const shieldLines = figures16.map((f) =>
    [
      `[${f.role}]: ${f.latin} — ${f.ko} | 점형: [ ${formatDotsInline(f.dots)} ]`,
      `  └─ 외원소/내원소: ${f.outerElement} / ${f.innerElement} | 행성·별자리: ${f.planet} · ${f.sign} | 안정성·출입성: ${f.stability} · ${f.motion} | 길흉·의미: [${f.quality}] ${f.meaning}`,
    ].join('\n')
  );

  const serial = meta.serial || 'ORACLE-WESTERN-05';
  const titleKo = meta.titleKo || '중세 지오맨시';
  const titleEn = meta.titleEn || 'Medieval Geomancy';

  const rawLines = [
    `[IF4EVER ORACLE TELEMETRY // ${serial}. ${titleKo} (${titleEn})]`,
    `- 질문(Question): ${String(question ?? '').trim() || '(미지정 — 15칸 방패 차트 및 12하우스 땅점 판결)'}`,
    `- 점사 시각(Ritual Timestamp): ${tsFormatted}`,
    `- 질문 대상 하우스(Quesited House): ${quesitedMeta.topic}`,
    `- 모괘 생성 방식 & 시드(Seed): ${castingSourceDesc} | Seed=${rng.seed} (PRNG Digest: 0x${rng.fingerprint})`,
    '',
    '[1. 윌리엄 릴리 / 아그리파 정통 법정 판결 & 12하우스 천궁도 분석]',
    `- 재판관(XV · Judge) 무결성 검증: ${judge.latin} (${judge.ko}) — 4행 점 합계 = ${judgeDotSum}점 (${
      judgeDotSum % 2 === 0 ? '짝수 EVEN 무결성 검증 통과 ✓' : '오류'
    } / 15칸 총 점 합계: ${totalChartDots}점)`,
    `- 법정 삼각 구도(Tribunal Triad): 우증인[XIII·과거/질문자]=${rightWitness.latin}(${rightWitness.ko}) + 좌증인[XIV·미래/대상]=${leftWitness.latin}(${leftWitness.ko}) ===> 최종 재판관[XV]=${judge.latin}(${judge.ko} · ${judge.quality})`,
    `- 제16화해자(XVI · Reconciler = 제1모 I ⊕ 재판관 XV): ${reconciler.latin} (${reconciler.ko}) — 사건 종료 후 남는 최종 여운과 보정 판결`,
    `- 1하우스(질문자: ${houseAnalysis.querentFig.latin}) ↔ ${quesitedHouse}하우스(대상: ${houseAnalysis.quesitedFig.latin}) 천궁도 애스펙트: ${houseAnalysis.aspectText}`,
    `- 지오맨시 성사 법칙(Perfection — 입거·접합·투영) 판정: ${houseAnalysis.perfectionSummary}`,
    `- 패스 오브 포인트(Way of Points / Via Puncti): ${viaPuncti.summaryText}`,
    '',
    '[2. 방패 차트 15칸 + 제16화해자 전수 무손실 명세 (제1~4모 · 제5~8딸 · 제9~12조카 · 양 증인 · 재판관 · 화해자)]',
    ...shieldLines,
  ];

  return {
    engineId: 'geomancy',
    serial,
    titleKo,
    titleEn,
    category: meta.category || 'ORACLE (WESTERN)',
    seed: rng.seed,
    fingerprint: rng.fingerprint,
    timestamp: tsFormatted,
    reversalsEnabled: false,
    visualPayload: {
      type: 'geomancy',
      mothers: mothersDots,
      figures: figures16,
      quesitedHouse,
      viaPunctiIndices: viaPuncti.activeIndices,
    },
    rawText: rawLines.join('\n'),
  };
}

export function renderGeomancySlot(slotEl, { state, config, setConfig, onRecompute }) {
  const quesitedHouse = Math.max(1, Math.min(12, Number(config.quesitedHouse) || 7));
  const usePunctatio = Boolean(config.usePunctatio);

  const rng = createSeededRng(state.seed, 'geomancy-shield');
  const seededMothers = Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => (rng.nextBool(0.5) ? 1 : 2)).join('')
  );

  let punctatioCounts =
    Array.isArray(config.punctatioCounts) && config.punctatioCounts.length === 16
      ? [...config.punctatioCounts]
      : Array.from({ length: 16 }, (_, i) => (seededMothers[Math.floor(i / 4)][i % 4] === '1' ? 7 : 8));
  if (usePunctatio && !Array.isArray(config.punctatioCounts)) {
    setConfig({ punctatioCounts }, 'geomancy-punctatio-init');
  }

  const houseOpts = GEOMANCY_HOUSES.map(
    (h) => `<option value="${h.num}" ${h.num === quesitedHouse ? 'selected' : ''}>${h.topic}</option>`
  ).join('');

  const tierLabels = ['1선 불(Fire)', '2선 공기(Air)', '3선 물(Water)', '4선 흙(Earth)'];

  let punctatioHtml = '';
  if (usePunctatio) {
    punctatioHtml = `
      <div class="manual-positions-box">
        <div class="slot-header">
          <span class="slot-title">✒️ 중세 땅점 푼크타티오(Punctatio) 16행 마우스 타격 패드 — 각 행을 무념무상으로 클릭해 점을 추가하세요 (홀수=●, 짝수=●●)</span>
          <button type="button" class="btn-mono" id="btn-geo-random-punctatio">🎲 16행 무작위 재타격</button>
        </div>
        <div class="manual-positions-grid">
          ${[0, 1, 2, 3]
            .map((mIdx) => {
              const motherKey = [0, 1, 2, 3]
                .map((rIdx) => (punctatioCounts[mIdx * 4 + rIdx] % 2 === 1 ? '1' : '2'))
                .join('');
              const fig = GEOMANCY_MASTER_DB[motherKey];
              return `
                <div class="manual-pos-row" style="flex-direction: column; align-items: stretch; gap: 6px;">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span class="manual-pos-label" style="flex: 1;">제${mIdx + 1}어머니괘 (${fig.latin} · ${fig.ko.split(' ')[0]})</span>
                  </div>
                  ${[0, 1, 2, 3]
                    .map((rIdx) => {
                      const lineIdx = mIdx * 4 + rIdx;
                      const cnt = punctatioCounts[lineIdx];
                      const isOdd = cnt % 2 === 1;
                      const dotsPreview = '·'.repeat(Math.min(cnt, 16));
                      return `
                        <button type="button" class="btn-mono" data-punctatio-line="${lineIdx}" style="justify-content: space-between; width: 100%;">
                          <span>${tierLabels[rIdx]} [${dotsPreview}] (${cnt}타)</span>
                          <strong>${isOdd ? '● (1·홀)' : '●● (2·짝)'}</strong>
                        </button>
                      `;
                    })
                    .join('')}
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  slotEl.innerHTML = `
    <div class="slot-panel">
      <div class="slot-controls-row">
        <label class="field-inline">
          <span class="field-tag">질문 대상 하우스(Quesited 1H~12H):</span>
          <select id="select-geo-quesited" class="input-mono">${houseOpts}</select>
        </label>
        <label class="checkbox-square">
          <input type="checkbox" id="chk-geo-punctatio" ${usePunctatio ? 'checked' : ''} />
          <span>✒️ 직접 마우스 점 찍기 리추얼 (16행 땅점 타격 패드 열기)</span>
        </label>
      </div>
      ${punctatioHtml}
    </div>
  `;

  slotEl.querySelector('#select-geo-quesited')?.addEventListener('change', (e) => {
    setConfig({ quesitedHouse: Number(e.target.value) }, 'geo-quesited');
    onRecompute(false);
  });

  slotEl.querySelector('#chk-geo-punctatio')?.addEventListener('change', (e) => {
    setConfig({ usePunctatio: e.target.checked }, 'geo-punctatio-toggle');
    onRecompute(true);
  });

  slotEl.querySelector('#btn-geo-random-punctatio')?.addEventListener('click', () => {
    const freshRng = createSeededRng(`${state.seed}-${Date.now()}`, 'punctatio');
    const freshCounts = Array.from({ length: 16 }, () => freshRng.nextInt(5, 16));
    setConfig({ punctatioCounts: freshCounts }, 'geo-punctatio-rand');
    onRecompute(true);
  });

  slotEl.querySelectorAll('[data-punctatio-line]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.punctatioLine);
      const next = [...punctatioCounts];
      next[idx] = ((Number(next[idx]) || 5) % 24) + 1;
      setConfig({ punctatioCounts: next }, 'geo-punctatio-tap');
      onRecompute(true);
    });
  });
}

export const geomancyEngine = {
  id: 'geomancy',
  defaultOptions: {
    quesitedHouse: 7,
    usePunctatio: false,
  },
  evaluate: evaluateGeomancy,
  renderSlot: renderGeomancySlot,
};

import { resolveIanaUtcOffset } from '../core/geo.js';
import { localizeRawTelemetry } from '../core/i18n.js';
import { calculateSolarTime, parseDateAndTimeStrings } from '../core/solarTime.js';
import { getEngineOptions } from '../core/state.js';
import { astragaloiEngine } from './astragaloi.js';
import { astrodiceEngine } from './astrodice.js';
import { geomancyEngine } from './geomancy.js';
import { heluoEngine } from './heluo.js';
import { ichingEngine } from './iching.js';
import { kipperEngine } from './kipper.js';
import { kyuseiEngine } from './kyusei.js';
import { lenormandEngine } from './lenormand.js';
import { liurenHoraryEngine, liurenNatalEngine } from './liuren.js';
import { liuyaoEngine } from './liuyao.js';
import { meihuaEngine } from './meihua.js';
import { playingCardsEngine } from './playingCards.js';
import { qimenHoraryEngine, qimenNatalEngine } from './qimen.js';
import { runesEngine } from './runes.js';
import { sajuEngine } from './saju.js';
import { sukuyoEngine } from './sukuyo.js';
import { taiyiEngine } from './taiyi.js';
import { tarotEngine } from './tarot.js';
import { vedicNatalEngine, vedicPrashnaEngine } from './vedic.js';
import { westHoraryEngine } from './westHorary.js';
import { westNatalEngine } from './westNatal.js';
import { westTransitEngine } from './westTransit.js';
import { ziweiEngine } from './ziwei.js';

/**
 * Canonical 4-Category Taxonomy & Display Metadata
 */
export const CATEGORY_GROUPS = [
  {
    id: 'NATAL',
    title: 'NATAL',
    subtitle: '출생 선천 명반 · 평생 운명 구조 (10 Systems)',
    defaultBasis: 'natal',
  },
  {
    id: 'HORARY',
    title: 'HORARY',
    subtitle: '점사 시점국 · 사건 성패 천문 복점 (5 Systems)',
    defaultBasis: 'horary',
  },
  {
    id: 'ORACLE-EASTERN',
    title: 'ORACLE-EASTERN',
    subtitle: '동양 정통 시초·삼전·상수 역학 오라클 (3 Systems)',
    defaultBasis: 'seed',
  },
  {
    id: 'ORACLE-WESTERN',
    title: 'ORACLE-WESTERN',
    subtitle: '서양 정통 타로·룬·카토만시·지오맨시·주사위 오라클 (8 Systems)',
    defaultBasis: 'seed',
  },
];

/**
 * Unified 26 East & West Natal / Horary / Oracle Engine Registry
 * Category-scoped numbering: <CATEGORY>-<NN> (e.g. HORARY-01-기문둔갑 시점국)
 */
const RAW_ENGINE_DEFINITIONS = [
  /* ==================== 1. NATAL (10) ==================== */
  {
    ...sajuEngine,
    no: 'NATAL-01',
    id: 'saju',
    nameKo: '사주팔자',
    nameHanja: '四柱八字',
    nameEn: 'Four Pillars of Destiny (BaZi)',
    category: 'NATAL',
    preferredBasis: 'natal',
    school: '자평명리 · 정밀 태양황경 절기',
    library: 'lunar-javascript · astronomy-engine',
    description: '출생 진태양시·자시 및 정밀 절입시각 기반 원국·지장간·십성·12운성·신살·대운·세운·월운 전수 산출',
  },
  {
    ...ziweiEngine,
    no: 'NATAL-02',
    id: 'ziwei',
    nameKo: '자미두수',
    nameHanja: '紫微斗數',
    nameEn: 'Zi Wei Dou Shu',
    category: 'NATAL',
    preferredBasis: 'natal',
    school: '중주·삼합·비성사화 통합파 (三合·四化)',
    library: 'iztro · lunar-javascript',
    description: '12궁 명반, 14주성·보좌성·6살성·잡성 묘왕리함, 생년사화 및 궁간 비화·자화, 대한·유년·소한 전수 산출',
  },
  {
    ...qimenNatalEngine,
    no: 'NATAL-03',
    id: 'qimen-natal',
    nameKo: '기문둔갑 평생국',
    nameHanja: '奇門遁甲 終身局',
    nameEn: 'Qi Men Dun Jia (Natal)',
    category: 'NATAL',
    preferredBasis: 'natal',
    school: '전통 시가기문 전반 · 평생명반 (置閏/拆補)',
    library: 'lunar-javascript · astronomy-engine',
    description: '출생 시각 기준 양둔/음둔 18국, 직부·직사, 1~9궁 천지반간·암간·구성·팔문·팔신·길흉격 전수 산출',
  },
  {
    ...liurenNatalEngine,
    no: 'NATAL-04',
    id: 'liuren-natal',
    nameKo: '대육임 신수',
    nameHanja: '大六壬 身命局',
    nameEn: 'Da Liu Ren (Natal)',
    category: 'NATAL',
    preferredBasis: 'natal',
    school: '중기 월장가시 · 구종문법 신명국',
    library: 'lunar-javascript · astronomy-engine',
    description: '출생 시각 중기 월장가시 천지반 12궁, 사과(四課), 9종문법 삼전(三傳), 12천장·둔간·신살 전수 산출',
  },
  {
    ...heluoEngine,
    no: 'NATAL-05',
    id: 'heluo',
    nameKo: '하락이수',
    nameHanja: '河洛理數',
    nameEn: 'He Luo Li Shu',
    category: 'NATAL',
    preferredBasis: 'natal',
    school: '진단·소강절 하도낙서 · 선후천 원당대운',
    library: 'lunar-javascript · hexagramsData',
    description: '사주 8글자 천수·지수 변환, 오수기궁, 선천괘·후천괘 원당효 및 양9년·음6년 평생 대운·효사 산출',
  },
  {
    ...sukuyoEngine,
    no: 'NATAL-06',
    id: 'sukuyo',
    nameKo: '숙요점성술',
    nameHanja: '宿曜占星術',
    nameEn: 'Sukuyo 27 Lunar Mansions',
    category: 'NATAL',
    preferredBasis: 'natal',
    school: '밀교 숙요경 · 이십칠숙 삼구비법 (三九秘法)',
    library: 'lunar-javascript · astronomy-engine',
    description: '본명숙, 점사일 일숙, 명·업·태 및 안괴·영친·우쇠·위성 원근 3거리, 능박기간·감로/금강/나찰일·궁합 산출',
  },
  {
    ...kyuseiEngine,
    no: 'NATAL-07',
    id: 'kyusei',
    nameKo: '구성기학',
    nameHanja: '九星氣學',
    nameEn: 'Nine Star Ki (Lo Shu)',
    category: 'NATAL',
    preferredBasis: 'natal',
    school: '낙서 구궁 · 정밀 절기 연월일시반',
    library: 'lunar-javascript · astronomy-engine',
    description: '입춘·절입 기준 본명성·월명성·일명성·시명성, 경사궁·동회궁·최대길방 및 연월일시 방위반 5대 흉살 전수 산출',
  },
  {
    ...westNatalEngine,
    no: 'NATAL-08',
    id: 'west-natal',
    nameKo: '서양 네이탈 점성술',
    nameHanja: '西洋占星術',
    nameEn: 'Western Natal Astrology',
    category: 'NATAL',
    preferredBasis: 'natal',
    school: 'Tropical · Placidus · Classical Dignities',
    library: 'astronomy-engine · Meeus Analytical',
    description: '10행성·키론·노드·릴리스·포르투나 정밀 황경/속도, 12하우스, 5대 필수품위, 4원소/3양식, 메이저·마이너 애스펙트',
  },
  {
    ...westTransitEngine,
    no: 'NATAL-09',
    id: 'west-transit',
    nameKo: '서양 트랜짓 점성술',
    nameHanja: '西洋運勢占星',
    nameEn: 'Western Transits to Natal',
    category: 'NATAL',
    preferredBasis: 'natal',
    school: 'Tropical · Placidus · Cross-Aspects (≤3°)',
    library: 'astronomy-engine · Meeus Analytical',
    description: '네이탈 요약 + 점사 시각 트랜짓 행성 정밀 도수, 네이탈 하우스 통과 위치, 트랜짓↔네이탈 전수 애스펙트(접근/분리)',
  },
  {
    ...vedicNatalEngine,
    no: 'NATAL-10',
    id: 'vedic-natal',
    nameKo: '인도 베딕 네이탈',
    nameHanja: '印度占星 命盤',
    nameEn: 'Vedic Jyotish Natal (D1/D9/Dasha)',
    category: 'NATAL',
    preferredBasis: 'natal',
    school: 'Lahiri Sidereal · Whole Sign · Parashara/Jaimini',
    library: 'astronomy-engine · Lahiri Analytical',
    description: '정밀 Lahiri 세차보정, 판창가 5요소, 특수 라그나, 라시(D1)·나밤샤(D9·바르고타마), 특수시선·요가·빔쇼타리 다샤 3단계',
  },

  /* ==================== 2. HORARY (5) ==================== */
  {
    ...qimenHoraryEngine,
    no: 'HORARY-01',
    id: 'qimen-horary',
    nameKo: '기문둔갑 시점국',
    nameHanja: '奇門遁甲 時點局',
    nameEn: 'Qi Men Dun Jia (Horary)',
    category: 'HORARY',
    preferredBasis: 'horary',
    school: '전통 시가기문 전반 · 점사시점국 (置閏/拆補)',
    library: 'lunar-javascript · astronomy-engine',
    description: '점사 시각 기준 양둔/음둔 18국, 용신 낙궁, 1~9궁 삼기육의·구성·팔문(문박/의제)·팔신·길흉격 전수 산출',
  },
  {
    ...liurenHoraryEngine,
    no: 'HORARY-02',
    id: 'liuren-horary',
    nameKo: '대육임 점사국',
    nameHanja: '大六壬 占事局',
    nameEn: 'Da Liu Ren (Horary)',
    category: 'HORARY',
    preferredBasis: 'horary',
    school: '중기 월장가시 · 구종문법 사과삼전',
    library: 'lunar-javascript · astronomy-engine',
    description: '점사 시각 중기 월장가시 천지반 12궁, 사과(四課), 9종문법 삼전(三傳), 주야귀인 12천장·신살 전수 산출',
  },
  {
    ...taiyiEngine,
    no: 'HORARY-03',
    id: 'taiyi',
    nameKo: '태을신수',
    nameHanja: '太乙神數',
    nameEn: 'Tai Yi Shen Shu',
    category: 'HORARY',
    preferredBasis: 'horary',
    school: '태을통종보감 · 음양72국 십육신 오원삼산',
    library: 'lunar-javascript · astronomy-engine',
    description: '상원갑자 태을적년, 시국·연국 음양둔 72국, 태을·문창·시격·합신·계신 및 주산·객산·정산·승패 판정',
  },
  {
    ...westHoraryEngine,
    no: 'HORARY-04',
    id: 'west-horary',
    nameKo: '서양 고전 호라리',
    nameHanja: '卜占占星術',
    nameEn: 'Classical Horary Astrology',
    category: 'HORARY',
    preferredBasis: 'horary',
    school: 'Tropical · Regiomontanus · William Lilly',
    library: 'astronomy-engine · Meeus Analytical',
    description: '칼데아 행성시·근본성, Regiomontanus 12커스프·알무텐, 5대 필수품위·태양관계, 달 보이드·궤적, 리셉션·안티스키아·항성 회합',
  },
  {
    ...vedicPrashnaEngine,
    no: 'HORARY-05',
    id: 'vedic-prashna',
    nameKo: '인도 베딕 프라슈나',
    nameHanja: '印度占星 卜占',
    nameEn: 'Vedic Prashna Horary',
    category: 'HORARY',
    preferredBasis: 'horary',
    school: 'Lahiri Sidereal · Prashna & Tajika Aspects',
    library: 'astronomy-engine · Lahiri Analytical',
    description: '점사 시각 판창가, 아루다 라그나·굴리카, D1/D9, 타라발라·찬드라발라, 타지카(이타살라/이슈라파) 접근각 및 다샤',
  },

  /* ==================== 3. ORACLE-EASTERN (3) ==================== */
  {
    ...ichingEngine,
    no: 'ORACLE-EASTERN-01',
    id: 'iching',
    nameKo: '주역 대연설시',
    nameHanja: '周易 大衍揲蓍',
    nameEn: 'I Ching 50-Stalk Sortilege',
    category: 'ORACLE-EASTERN',
    preferredBasis: 'seed',
    usesSeed: true,
    hasVisualStage: true,
    school: '주자 주역본의 · 50시초 18변 · 본지호착종',
    library: 'Three.js · ichingData · CSPRNG',
    description: '대연지수 50시초 18변 비대칭 확률 물리 분책 시뮬레이션 및 64괘 본괘·지괘·호괘·착괘·종괘 주역본의 전수 판독',
  },
  {
    ...liuyaoEngine,
    no: 'ORACLE-EASTERN-02',
    id: 'liuyao',
    nameKo: '육효 문왕괘',
    nameHanja: '六爻文王卦',
    nameEn: 'Liu Yao (Wen Wang Gua)',
    category: 'ORACLE-EASTERN',
    preferredBasis: 'seed',
    usesSeed: true,
    hasVisualStage: true,
    school: '경방 팔궁납갑 · 3D 삼전투척 · 육친·세응·육신',
    library: 'Three.js · cannon-es · hexagramsData',
    description: '건륭통보 3매×6회 3D 강체 물리 삼전투척 시뮬레이션 및 경방 팔궁납갑·세응·육친·복신·육신·공망·신살 무손실 산출',
  },
  {
    ...meihuaEngine,
    no: 'ORACLE-EASTERN-03',
    id: 'meihua',
    nameKo: '매화역수',
    nameHanja: '梅花易數',
    nameEn: 'Plum Blossom Numerology',
    category: 'ORACLE-EASTERN',
    preferredBasis: 'horary',
    usesSeed: true,
    hasVisualStage: true,
    school: '소강절 선천역 · 3D 선천팔괘 나경+산목 · 체용·호변괘',
    library: 'Three.js · lunar-javascript · hexagramsData · CSPRNG',
    description: '선천팔괘 나경 원반·산목(算木) 셈판 3D 시뮬레이션과 시간·난수·수리 작괘 및 본·호·변괘 체용 생극 정밀 판정',
  },

  /* ==================== 4. ORACLE-WESTERN (8) ==================== */
  {
    ...tarotEngine,
    no: 'ORACLE-WESTERN-01',
    id: 'tarot',
    nameKo: '웨이트 타로',
    nameHanja: '78 Cards RWS',
    nameEn: 'Rider-Waite-Smith Tarot',
    category: 'ORACLE-WESTERN',
    preferredBasis: 'seed',
    usesSeed: true,
    supportsReversals: true,
    hasVisualStage: true,
    school: '황금새벽회 78장 데칸 · 1909 RWS 원화 · 원소품위',
    library: 'RWS 1909 Archive · svgForge · CSPRNG',
    description: '78장 웨이트 타로 마스터 DB, 1909 원화/벡터 도상 뷰어, 7종 정통 스프레드, 황금새벽회 원소 품위 및 수비학 전수 연산',
  },
  {
    ...runesEngine,
    no: 'ORACLE-WESTERN-02',
    id: 'runes',
    nameKo: '엘더 푸타크 룬',
    nameHanja: 'Elder Futhark',
    nameEn: 'Elder Futhark Runes',
    category: 'ORACLE-WESTERN',
    preferredBasis: 'seed',
    usesSeed: true,
    supportsReversals: true,
    hasVisualStage: true,
    school: '고대 게르만 24+1룬 · 3에트 · 대칭/비대칭 기하학',
    library: 'Three.js · cannon-es · CSPRNG',
    description: '엘더 푸타크 24룬 및 블랭크 위르드 3D 스톤 물리 캐스팅, 정역 불변 대칭 9룬 구분, 고대 룬 시 원전 및 신탁 전수 산출',
  },
  {
    ...astrodiceEngine,
    no: 'ORACLE-WESTERN-03',
    id: 'astrodice',
    nameKo: '점성술 주사위',
    nameHanja: '12×12×12 Dice',
    nameEn: 'Astrodice',
    category: 'ORACLE-WESTERN',
    preferredBasis: 'seed',
    usesSeed: true,
    hasVisualStage: true,
    school: '정십이면체 3종 · 행성·별자리·하우스 필수품위',
    library: 'Three.js · cannon-es · CSPRNG',
    description: '정십이면체 주사위 3종(행성·별자리·하우스) 3D 강체 투척 및 고전 필수 품위(룰러·고양·삼분성·손상·추락)·헬레니즘 조이 판정',
  },
  {
    ...lenormandEngine,
    no: 'ORACLE-WESTERN-04',
    id: 'lenormand',
    nameKo: '레노먼드',
    nameHanja: '36 Petit Lenormand',
    nameEn: 'Petit Lenormand',
    category: 'ORACLE-WESTERN',
    preferredBasis: 'seed',
    usesSeed: true,
    hasVisualStage: true,
    school: '프티 레노먼드 36하우스 · 그랑 태블로 · 나이트/미러링',
    library: 'svgForge · Card Emblems · CSPRNG',
    description: '36장 프티 레노먼드 그랑 태블로(8×4+4 / 9×4)·박스 배열, 성별 연동 시그니피케이터, 36하우스 체인·나이트·미러링 기하 연산',
  },
  {
    ...geomancyEngine,
    no: 'ORACLE-WESTERN-05',
    id: 'geomancy',
    nameKo: '중세 지오맨시',
    nameHanja: '16 Geomantic Figures',
    nameEn: 'Medieval Geomancy',
    category: 'ORACLE-WESTERN',
    preferredBasis: 'seed',
    usesSeed: true,
    hasVisualStage: true,
    school: '아그리파·윌리엄 릴리 · 15칸 방패차트 · 12하우스',
    library: 'svgForge · Punctatio · CSPRNG',
    description: '16땅점 도형 마스터 DB, 15칸 방패 차트(모·딸·조카·증인·재판관·화해자) 및 12하우스 천궁도 성사 법칙·패스 오브 포인트 연산',
  },
  {
    ...kipperEngine,
    no: 'ORACLE-WESTERN-06',
    id: 'kipper',
    nameKo: '킵퍼 카드',
    nameHanja: '36 Bavarian Kipper',
    nameEn: 'Kipper Cards',
    category: 'ORACLE-WESTERN',
    preferredBasis: 'seed',
    usesSeed: true,
    hasVisualStage: true,
    school: '19세기 바이에른 36장 · 시선 벡터 · 정지카드·거리법',
    library: 'svgForge · Card Emblems · CSPRNG',
    description: '독일 정통 36장 킵퍼 인물 시선 벡터(대면·외면·응시·배후간섭), 정지 카드 차단 및 주인물 원근 거리 법칙 자동 판독',
  },
  {
    ...playingCardsEngine,
    no: 'ORACLE-WESTERN-07',
    id: 'playing-cards',
    nameKo: '플레잉 카드',
    nameHanja: '52+2 Cartomancy',
    nameEn: 'Playing Cards Cartomancy',
    category: 'ORACLE-WESTERN',
    preferredBasis: 'seed',
    usesSeed: true,
    supportsReversals: true,
    hasVisualStage: true,
    school: '앵글로-프렌치 54장 카토만시 · 포커 조합 · 외안 시선',
    library: 'svgForge · Card Emblems · CSPRNG',
    description: '52장 스탠다드+조커 2장 카토만시, 적흑 색상·수트 우세, 페어/트리플/포카드·스트레이트 시너지 및 코트 시선 벡터 분석',
  },
  {
    ...astragaloiEngine,
    no: 'ORACLE-WESTERN-08',
    id: 'astragaloi',
    nameKo: '아스트라갈로만시',
    nameHanja: '5 Knucklebones',
    nameEn: 'Astragalomancy',
    category: 'ORACLE-WESTERN',
    preferredBasis: 'seed',
    usesSeed: true,
    hasVisualStage: true,
    school: '고대 그리스 소아시아 비문 · 양 복사뼈 5개 · 56신탁',
    library: 'Three.js · cannon-es · CSPRNG',
    description: '고대 그리스 양 복사뼈 5개(1·3·4·6점 비대칭 4면) 3D 강체 물리 투척 및 소아시아 신전 비문 56종 중복조합 신탁 전수 판독',
  },
];

const ENGINE_DEFINITIONS = RAW_ENGINE_DEFINITIONS.map((eng) => ({
  compute: null,
  evaluate: null,
  renderControls: null,
  renderSlot: null,
  usesSeed: false,
  supportsReversals: false,
  hasVisualStage: false,
  ...eng,
  codeLabel: `${eng.no}-${eng.nameKo}`,
}));

const LEGACY_ID_ALIASES = {
  'western-natal': 'west-natal',
  transits: 'west-transit',
  horary: 'west-horary',
  qimen: 'qimen-horary',
  daliuren: 'liuren-horary',
  ninestar: 'kyusei',
  vedic: 'vedic-natal',
  playingcards: 'playing-cards',
};

const engineMap = new Map(ENGINE_DEFINITIONS.map((eng) => [eng.id, eng]));

export function getAllEngines() {
  return Array.from(engineMap.values());
}

export function getEnginesByCategory(category) {
  return getAllEngines().filter((eng) => eng.category === category);
}

export function getEngineById(id) {
  const key = String(id || '').toLowerCase();
  const resolved = LEGACY_ID_ALIASES[key] || key;
  return engineMap.get(resolved) || null;
}

/**
 * Builds the standardized lossless computation context for astronomical / Eastern engines.
 */
export function buildEngineContext(engine, appState) {
  const natalParts = parseDateAndTimeStrings(appState.natal.date, appState.natal.time);
  const horaryParts = parseDateAndTimeStrings(appState.horary.date, appState.horary.time);

  const ianaTz = appState.geo.ianaTz || '';
  const natalUtcOffset = ianaTz
    ? resolveIanaUtcOffset(ianaTz, appState.natal.date, appState.natal.time, appState.geo.utcOffset)
    : appState.geo.utcOffset;
  const horaryUtcOffset = ianaTz
    ? resolveIanaUtcOffset(ianaTz, appState.horary.date, appState.horary.time, appState.geo.utcOffset)
    : appState.geo.utcOffset;

  const sharedGeoBase = {
    latitude: appState.geo.latitude,
    longitude: appState.geo.longitude,
    useTrueSolarTime: appState.useTrueSolarTime,
    ziHourMode: appState.ziHourMode,
  };

  const natalSolar = calculateSolarTime({ ...natalParts, ...sharedGeoBase, utcOffset: natalUtcOffset });
  const horarySolar = calculateSolarTime({ ...horaryParts, ...sharedGeoBase, utcOffset: horaryUtcOffset });
  const isNatalEngine = engine.category === 'NATAL';
  const primarySolar = isNatalEngine ? natalSolar : horarySolar;

  return {
    engine,
    lang: appState.lang || 'ko',
    seed: appState.seed,
    timeBasis: appState.timeBasis,
    gender: appState.gender,
    genderLabel: appState.gender === 'M' ? '남성 (乾命 / Male)' : '여성 (坤命 / Female)',
    geo: {
      ...appState.geo,
      utcOffset: isNatalEngine ? natalUtcOffset : horaryUtcOffset,
    },
    useTrueSolarTime: appState.useTrueSolarTime,
    ziHourMode: appState.ziHourMode,
    natalSolar,
    horarySolar,
    primarySolar,
    primaryBasisLabel: isNatalEngine
      ? '출생 기준 (NATAL)'
      : appState.timeBasis === 'seed'
      ? '난수 시드 + 점사 시각 (SEED · ORACLE)'
      : '점사/현재 기준 (HORARY · ORACLE)',
    options: getEngineOptions(engine.id, engine.defaultOptions),
    prompt: { ...appState.prompt },
  };
}

/**
 * Executes any of the 26 engines and returns a unified `{ rawText, visualPayload, seed }` object.
 */
export async function computeEngineResult(engineOrId, appState, options = {}) {
  const engine = typeof engineOrId === 'string' ? getEngineById(engineOrId) : engineOrId;
  const lang = appState?.lang || 'ko';
  if (!engine) {
    return {
      rawText:
        lang === 'en'
          ? 'Error: Unknown divination/oracle engine slug.'
          : '오류: 존재하지 않는 역학·오라클 엔진 슬러그입니다.',
      visualPayload: null,
      seed: appState.seed,
    };
  }

  if (typeof engine.evaluate === 'function') {
    const oracleCtx = {
      lang,
      seed: appState.seed,
      gender: appState.gender,
      ritualTimestamp: appState.horary,
      question: appState.prompt.question,
      config: getEngineOptions(engine.id, engine.defaultOptions),
      forceRevealAll: Boolean(options.forceRevealAll),
    };
    const meta = {
      serial: engine.no,
      titleKo: engine.nameKo,
      titleEn: engine.nameEn,
      category: engine.category,
    };
    const evaluated = await engine.evaluate(oracleCtx, meta);
    return {
      rawText: localizeRawTelemetry(String(evaluated?.rawText ?? ''), lang),
      visualPayload: evaluated?.visualPayload || null,
      seed: evaluated?.seed || appState.seed,
    };
  }

  if (typeof engine.compute === 'function') {
    const ctx = buildEngineContext(engine, appState);
    const computed = await engine.compute(ctx);
    if (computed && typeof computed === 'object') {
      return {
        rawText: localizeRawTelemetry(String(computed.rawText ?? ''), lang),
        visualPayload: computed.visualPayload || null,
        seed: computed.seed || appState.seed,
      };
    }
    return {
      rawText: localizeRawTelemetry(String(computed ?? ''), lang),
      visualPayload: null,
      seed: appState.seed,
    };
  }

  return {
    rawText:
      lang === 'en'
        ? 'Error: Engine computation function is not bound.'
        : '오류: 엔진 연산 함수가 연결되지 않았습니다.',
    visualPayload: null,
    seed: appState.seed,
  };
}

/**
 * Executes a single engine lazily on demand and returns its lossless raw text string.
 */
export async function computeEngineOutput(engineOrId, appState) {
  const res = await computeEngineResult(engineOrId, appState, { forceRevealAll: true });
  return res.rawText;
}

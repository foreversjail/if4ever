import { calculateSolarTime, parseDateAndTimeStrings } from '../core/solarTime.js';
import { getEngineOptions } from '../core/state.js';
import { heluoEngine } from './heluo.js';
import { kyuseiEngine } from './kyusei.js';
import { liurenHoraryEngine, liurenNatalEngine } from './liuren.js';
import { liuyaoEngine } from './liuyao.js';
import { meihuaEngine } from './meihua.js';
import { qimenHoraryEngine, qimenNatalEngine } from './qimen.js';
import { sajuEngine } from './saju.js';
import { sukuyoEngine } from './sukuyo.js';
import { taiyiEngine } from './taiyi.js';
import { vedicNatalEngine, vedicPrashnaEngine } from './vedic.js';
import { westHoraryEngine } from './westHorary.js';
import { westNatalEngine } from './westNatal.js';
import { westTransitEngine } from './westTransit.js';
import { ziweiEngine } from './ziwei.js';

/**
 * Canonical 17 East & West Astronomical / Horary / Divination Engine Registry (100% Connected).
 * [01] saju, [02] ziwei, [03] qimen-natal, [04] qimen-horary, [05] liuren-natal, [06] liuren-horary,
 * [07] taiyi, [08] liuyao, [09] meihua, [10] heluo, [11] sukuyo, [12] kyusei,
 * [13] west-natal, [14] west-transit, [15] west-horary, [16] vedic-natal, [17] vedic-prashna
 */
const ENGINE_DEFINITIONS = [
  {
    no: '01',
    id: 'saju',
    nameKo: '사주팔자',
    nameHanja: '四柱八字',
    nameEn: 'Four Pillars of Destiny (BaZi)',
    category: 'NATAL',
    school: '자평명리 · 정밀 태양황경 절기',
    library: 'lunar-javascript · astronomy-engine',
    description: '출생 진태양시·자시 및 정밀 절입시각 기반 원국·지장간·십성·12운성·신살·대운·세운·월운 전수 산출',
    ...sajuEngine,
  },
  {
    no: '02',
    id: 'ziwei',
    nameKo: '자미두수',
    nameHanja: '紫微斗數',
    nameEn: 'Zi Wei Dou Shu',
    category: 'NATAL',
    school: '중주·삼합·비성사화 통합파 (三合·四化)',
    library: 'iztro · lunar-javascript',
    description: '12궁 명반, 14주성·보좌성·6살성·잡성 묘왕리함, 생년사화 및 궁간 비화·자화, 대한·유년·소한 전수 산출',
    ...ziweiEngine,
  },
  {
    no: '03',
    id: 'qimen-natal',
    nameKo: '기문둔갑 평생국',
    nameHanja: '奇門遁甲 終身局',
    nameEn: 'Qi Men Dun Jia (Natal)',
    category: 'NATAL',
    school: '전통 시가기문 전반 · 평생명반 (拆補/超接)',
    library: 'lunar-javascript · astronomy-engine',
    description: '출생 시각 기준 양둔/음둔 18국, 직부·직사, 1~9궁 천지반간·암간·구성·팔문·팔신·길흉격 전수 산출',
    ...qimenNatalEngine,
  },
  {
    no: '04',
    id: 'qimen-horary',
    nameKo: '기문둔갑 시점국',
    nameHanja: '奇門遁甲 時點局',
    nameEn: 'Qi Men Dun Jia (Horary)',
    category: 'HORARY',
    school: '전통 시가기문 전반 · 점사시점국 (拆補/超接)',
    library: 'lunar-javascript · astronomy-engine',
    description: '점사 시각 기준 양둔/음둔 18국, 용신 낙궁, 1~9궁 삼기육의·구성·팔문(문박/의제)·팔신·길흉격 전수 산출',
    ...qimenHoraryEngine,
  },
  {
    no: '05',
    id: 'liuren-natal',
    nameKo: '대육임 신수',
    nameHanja: '大六壬 身命局',
    nameEn: 'Da Liu Ren (Natal)',
    category: 'NATAL',
    school: '중기 월장가시 · 구종문법 신명국',
    library: 'lunar-javascript · astronomy-engine',
    description: '출생 시각 중기 월장가시 천지반 12궁, 사과(四課), 9종문법 삼전(三傳), 12천장·둔간·신살 전수 산출',
    ...liurenNatalEngine,
  },
  {
    no: '06',
    id: 'liuren-horary',
    nameKo: '대육임 점사국',
    nameHanja: '大六壬 占事局',
    nameEn: 'Da Liu Ren (Horary)',
    category: 'HORARY',
    school: '중기 월장가시 · 구종문법 사과삼전',
    library: 'lunar-javascript · astronomy-engine',
    description: '점사 시각 중기 월장가시 천지반 12궁, 사과(四課), 9종문법 삼전(三傳), 주야귀인 12천장·신살 전수 산출',
    ...liurenHoraryEngine,
  },
  {
    no: '07',
    id: 'taiyi',
    nameKo: '태을신수',
    nameHanja: '太乙神數',
    nameEn: 'Tai Yi Shen Shu',
    category: 'HORARY',
    school: '태을통종보감 · 음양72국 십육신 오원삼산',
    library: 'lunar-javascript · astronomy-engine',
    description: '상원갑자 태을적년, 시국·연국 음양둔 72국, 태을·문창·시격·합신·계신 및 주산·객산·정산·승패 판정',
    ...taiyiEngine,
  },
  {
    no: '08',
    id: 'liuyao',
    nameKo: '육효 문왕괘',
    nameHanja: '六爻文王卦',
    nameEn: 'Liu Yao (Wen Wang Gua)',
    category: 'DIVINATION',
    school: '경방 팔궁납갑 · 육친·세응·육신',
    library: 'lunar-javascript · hexagramsData',
    description: '삼전기괘(진성 난수/수동 동전), 본괘·변괘 납갑, 세응, 육친, 복신, 육신, 공망·신살 무손실 산출',
    ...liuyaoEngine,
  },
  {
    no: '09',
    id: 'meihua',
    nameKo: '매화역수',
    nameHanja: '梅花易數',
    nameEn: 'Plum Blossom Numerology',
    category: 'DIVINATION',
    school: '소강절 선천역 · 체용·호괘·변괘',
    library: 'lunar-javascript · hexagramsData',
    description: '선천 시간작괘 및 후천 수리작괘, 본괘·호괘·변괘, 체용 생극 관계 및 월령 왕상휴수사 정밀 판정',
    ...meihuaEngine,
  },
  {
    no: '10',
    id: 'heluo',
    nameKo: '하락이수',
    nameHanja: '河洛理數',
    nameEn: 'He Luo Li Shu',
    category: 'NATAL',
    school: '진단·소강절 하도낙서 · 선후천 원당대운',
    library: 'lunar-javascript · hexagramsData',
    description: '사주 8글자 천수·지수 변환, 오수기궁, 선천괘·후천괘 원당효 및 양9년·음6년 평생 대운·효사 산출',
    ...heluoEngine,
  },
  {
    no: '11',
    id: 'sukuyo',
    nameKo: '숙요점성술',
    nameHanja: '宿曜占星術',
    nameEn: 'Sukuyo 27 Lunar Mansions',
    category: 'NATAL',
    school: '밀교 숙요경 · 이십칠숙 삼구비법 (三九秘法)',
    library: 'lunar-javascript · astronomy-engine',
    description: '본명숙, 점사일 일숙, 명·업·태 및 안괴·영친·우쇠·위성 원근 3거리, 능박기간·감로/금강/나찰일·궁합 산출',
    ...sukuyoEngine,
  },
  {
    no: '12',
    id: 'kyusei',
    nameKo: '구성기학',
    nameHanja: '九星氣學',
    nameEn: 'Nine Star Ki (Lo Shu)',
    category: 'NATAL',
    school: '낙서 구궁 · 정밀 절기 연월일시반',
    library: 'lunar-javascript · astronomy-engine',
    description: '입춘·절입 기준 본명성·월명성·일명성·시명성, 경사궁·동회궁·최대길방 및 연월일시 방위반 5대 흉살 전수 산출',
    ...kyuseiEngine,
  },
  {
    no: '13',
    id: 'west-natal',
    nameKo: '서양 네이탈 점성술',
    nameHanja: '西洋占星術',
    nameEn: 'Western Natal Astrology',
    category: 'NATAL',
    school: 'Tropical · Placidus · Classical Dignities',
    library: 'swisseph-wasm · astronomy-engine',
    description: '10행성·키론·노드·릴리스·포르투나 정밀 황경/속도, 12하우스, 5대 필수품위, 4원소/3양식, 메이저·마이너 애스펙트',
    ...westNatalEngine,
  },
  {
    no: '14',
    id: 'west-transit',
    nameKo: '서양 트랜짓 점성술',
    nameHanja: '西洋運勢占星',
    nameEn: 'Western Transits to Natal',
    category: 'NATAL',
    school: 'Tropical · Placidus · Cross-Aspects (≤3°)',
    library: 'swisseph-wasm · astronomy-engine',
    description: '네이탈 요약 + 점사 시각 트랜짓 행성 정밀 도수, 네이탈 하우스 통과 위치, 트랜짓↔네이탈 전수 애스펙트(접근/분리)',
    ...westTransitEngine,
  },
  {
    no: '15',
    id: 'west-horary',
    nameKo: '서양 고전 호라리',
    nameHanja: '卜占占星術',
    nameEn: 'Classical Horary Astrology',
    category: 'HORARY',
    school: 'Tropical · Regiomontanus · William Lilly',
    library: 'swisseph-wasm · astronomy-engine',
    description: '칼데아 행성시·근본성, Regiomontanus 12커스프·알무텐, 5대 필수품위·태양관계, 달 보이드·궤적, 리셉션·안티스키아·항성 회합',
    ...westHoraryEngine,
  },
  {
    no: '16',
    id: 'vedic-natal',
    nameKo: '인도 베딕 네이탈',
    nameHanja: '印度占星 命盤',
    nameEn: 'Vedic Jyotish Natal (D1/D9/Dasha)',
    category: 'NATAL',
    school: 'Lahiri Sidereal · Whole Sign · Parashara/Jaimini',
    library: 'swisseph-wasm · astronomy-engine',
    description: '정밀 Lahiri 세차보정, 판창가 5요소, 특수 라그나, 라시(D1)·나밤샤(D9·바르고타마), 특수시선·요가·빔쇼타리 다샤 3단계',
    ...vedicNatalEngine,
  },
  {
    no: '17',
    id: 'vedic-prashna',
    nameKo: '인도 베딕 프라슈나',
    nameHanja: '印度占星 卜占',
    nameEn: 'Vedic Prashna Horary',
    category: 'HORARY',
    school: 'Lahiri Sidereal · Prashna & Tajika Aspects',
    library: 'swisseph-wasm · astronomy-engine',
    description: '점사 시각 판창가, 아루다 라그나·굴리카, D1/D9, 타라발라·찬드라발라, 타지카(이타살라/이슈라파) 접근각 및 다샤',
    ...vedicPrashnaEngine,
  },
];

const LEGACY_ID_ALIASES = {
  'western-natal': 'west-natal',
  transits: 'west-transit',
  horary: 'west-horary',
  qimen: 'qimen-horary',
  daliuren: 'liuren-horary',
  ninestar: 'kyusei',
  vedic: 'vedic-natal',
};

const engineMap = new Map(
  ENGINE_DEFINITIONS.map((eng) => [
    eng.id,
    {
      compute: null,
      renderControls: null,
      ...eng,
    },
  ])
);

export function getAllEngines() {
  return Array.from(engineMap.values());
}

export function getEngineById(id) {
  const key = String(id || '').toLowerCase();
  const resolved = LEGACY_ID_ALIASES[key] || key;
  return engineMap.get(resolved) || null;
}

export function registerEngineImplementation(id, impl = {}) {
  const existing = getEngineById(id);
  if (!existing) {
    throw new Error(`Unknown engine ID: ${id}`);
  }
  engineMap.set(existing.id, {
    ...existing,
    ...impl,
    defaultOptions: {
      ...(existing.defaultOptions || {}),
      ...(impl.defaultOptions || {}),
    },
  });
}

/**
 * Builds the standardized lossless computation context for any engine.
 */
export function buildEngineContext(engine, appState) {
  const natalParts = parseDateAndTimeStrings(appState.natal.date, appState.natal.time);
  const horaryParts = parseDateAndTimeStrings(appState.horary.date, appState.horary.time);

  const sharedGeo = {
    latitude: appState.geo.latitude,
    longitude: appState.geo.longitude,
    utcOffset: appState.geo.utcOffset,
    useTrueSolarTime: appState.useTrueSolarTime,
    ziHourMode: appState.ziHourMode,
  };

  const natalSolar = calculateSolarTime({ ...natalParts, ...sharedGeo });
  const horarySolar = calculateSolarTime({ ...horaryParts, ...sharedGeo });
  const isNatalEngine = engine.category === 'NATAL';
  const primarySolar = isNatalEngine ? natalSolar : horarySolar;

  return {
    engine,
    gender: appState.gender,
    genderLabel: appState.gender === 'M' ? '남성 (乾命 / Male)' : '여성 (坤命 / Female)',
    geo: { ...appState.geo },
    useTrueSolarTime: appState.useTrueSolarTime,
    ziHourMode: appState.ziHourMode,
    natalSolar,
    horarySolar,
    primarySolar,
    primaryBasisLabel: isNatalEngine
      ? '출생 기준 (NATAL)'
      : '점사/현재 기준 (HORARY · DIVINATION)',
    options: getEngineOptions(engine.id, engine.defaultOptions),
    prompt: { ...appState.prompt },
  };
}

/**
 * Executes a single engine lazily on demand and returns its lossless raw text output.
 */
export async function computeEngineOutput(engineOrId, appState) {
  const engine = typeof engineOrId === 'string' ? getEngineById(engineOrId) : engineOrId;
  if (!engine || typeof engine.compute !== 'function') {
    return '[오류: 존재하지 않는 역학 엔진 슬러그입니다.]';
  }

  const ctx = buildEngineContext(engine, appState);
  const result = await engine.compute(ctx);
  return String(result ?? '');
}

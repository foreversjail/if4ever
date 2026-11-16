/**
 * Bilingual i18n Engine (Korean 'ko' / English 'en') for IF4EVER
 */

export const SUPPORTED_LANGS = ['ko', 'en'];
export const LANG_STORAGE_KEY = 'if4ever.lang';

/**
 * Detects default UI language from browser preferences:
 * - Korean ('ko', 'ko-KR', etc.) -> 'ko'
 * - All other browser languages -> 'en'
 */
export function detectBrowserDefaultLang() {
  if (typeof navigator === 'undefined') return 'ko';
  const langs =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || navigator.userLanguage || ''];
  const primary = String(langs[0] || '').trim().toLowerCase();
  if (!primary) return 'en';
  return primary === 'ko' || primary.startsWith('ko-') || primary.startsWith('ko_') ? 'ko' : 'en';
}

export function normalizeLang(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'ko' || val.startsWith('ko-') || val.startsWith('ko_')) return 'ko';
  if (val === 'en' || val.startsWith('en-') || val.startsWith('en_')) return 'en';
  return detectBrowserDefaultLang();
}

export const CITY_NAMES_EN = {
  'kr-seoul': 'Seoul (Jung-gu · Jongno)',
  'kr-seoul-gangnam': 'Seoul (Gangnam-gu)',
  'kr-busan': 'Busan, KR',
  'kr-daegu': 'Daegu, KR',
  'kr-incheon': 'Incheon, KR',
  'kr-gwangju': 'Gwangju, KR',
  'kr-daejeon': 'Daejeon, KR',
  'kr-ulsan': 'Ulsan, KR',
  'kr-sejong': 'Sejong, KR',
  'kr-suwon': 'Suwon, Gyeonggi, KR',
  'kr-seongnam': 'Seongnam, Gyeonggi, KR',
  'kr-goyang': 'Goyang, Gyeonggi, KR',
  'kr-yongin': 'Yongin, Gyeonggi, KR',
  'kr-bucheon': 'Bucheon, Gyeonggi, KR',
  'kr-ansan': 'Ansan, Gyeonggi, KR',
  'kr-anyang': 'Anyang, Gyeonggi, KR',
  'kr-namyangju': 'Namyangju, Gyeonggi, KR',
  'kr-hwaseong': 'Hwaseong, Gyeonggi, KR',
  'kr-pyeongtaek': 'Pyeongtaek, Gyeonggi, KR',
  'kr-chuncheon': 'Chuncheon, Gangwon, KR',
  'kr-gangneung': 'Gangneung, Gangwon, KR',
  'kr-wonju': 'Wonju, Gangwon, KR',
  'kr-cheongju': 'Cheongju, Chungbuk, KR',
  'kr-cheonan': 'Cheonan, Chungnam, KR',
  'kr-jeonju': 'Jeonju, Jeonbuk, KR',
  'kr-mokpo': 'Mokpo, Jeonnam, KR',
  'kr-yeosu': 'Yeosu, Jeonnam, KR',
  'kr-pohang': 'Pohang, Gyeongbuk, KR',
  'kr-changwon': 'Changwon, Gyeongnam, KR',
  'kr-jeju': 'Jeju City, Jeju, KR',
  'wd-tokyo': 'Tokyo, JP',
  'wd-osaka': 'Osaka, JP',
  'wd-beijing': 'Beijing, CN',
  'wd-shanghai': 'Shanghai, CN',
  'wd-hongkong': 'Hong Kong, HK',
  'wd-taipei': 'Taipei, TW',
  'wd-singapore': 'Singapore, SG',
  'wd-bangkok': 'Bangkok, TH',
  'wd-delhi': 'New Delhi, IN',
  'wd-dubai': 'Dubai, AE',
  'wd-moscow': 'Moscow, RU',
  'wd-london': 'London, UK',
  'wd-paris': 'Paris, FR',
  'wd-berlin': 'Berlin, DE',
  'wd-rome': 'Rome, IT',
  'wd-newyork': 'New York, US',
  'wd-chicago': 'Chicago, US',
  'wd-losangeles': 'Los Angeles, US',
  'wd-toronto': 'Toronto, CA',
  'wd-sydney': 'Sydney, AU',
};

export function formatGeoLabel(geo = {}, lang = 'ko') {
  const rawLabel = String(geo.label || '');
  if (lang !== 'en') return rawLabel;

  if (geo.presetCityId && CITY_NAMES_EN[geo.presetCityId]) {
    return CITY_NAMES_EN[geo.presetCityId];
  }
  for (const [id, enName] of Object.entries(CITY_NAMES_EN)) {
    if (geo.presetCityId === id) return enName;
  }
  if (rawLabel === '서울특별시 (중구·종로)') return CITY_NAMES_EN['kr-seoul'];
  if (rawLabel.startsWith('수동 좌표')) {
    return rawLabel.replace('수동 좌표', 'Manual Coords');
  }
  if (rawLabel.startsWith('GPS 현재 위치')) {
    return rawLabel.replace('GPS 현재 위치', 'GPS Current Location');
  }
  return rawLabel;
}

export const ENGINE_I18N_META = {
  saju: {
    schoolEn: 'Ziping BaZi · Exact Solar Longitude Terms',
    descriptionEn:
      'True Solar Time & exact solar-term BaZi chart: Four Pillars, hidden stems, Ten Gods, 12 life stages, Shensha, and major/annual/monthly luck cycles',
  },
  ziwei: {
    schoolEn: 'Zhongzhou · Sanhe · Flying Star Four Transformations',
    descriptionEn:
      '12-Palace Zi Wei Dou Shu chart with 14 major & auxiliary stars, brightness, Natal/Decadal/Annual Flying Transformations, and luck periods',
  },
  'qimen-natal': {
    schoolEn: 'Classical Rotating Hourly Qi Men · Natal Chart (Zhiyun/Chaibu)',
    descriptionEn:
      'Natal Qi Men Dun Jia 18 Yin/Yang Ju, Duty Chief & Envoy, 9 Palaces stems, hidden stems, 9 Stars, 8 Doors, 8 Deities, and formations',
  },
  'liuren-natal': {
    schoolEn: 'Mid-Term Monthly General · Nine-Method Natal Liu Ren',
    descriptionEn:
      'Natal Da Liu Ren 12 Heaven/Earth plates, Four Lessons, Nine-Method Three Transmissions, 12 Heavenly Generals, and Shensha',
  },
  heluo: {
    schoolEn: 'Chen Tuan & Shao Yong He Luo · Pre/Post-Heaven Yuantang',
    descriptionEn:
      'BaZi-derived Heaven/Earth numbers, Pre/Post-Heaven hexagrams, Yuantang line, and lifelong 9-yang/6-yin major & annual fortunes',
  },
  sukuyo: {
    schoolEn: 'Esoteric Sukuyo-kyo · 27 Lunar Mansions & San-Ku Secret',
    descriptionEn:
      'Natal & daily 27 Lunar Mansions, Mei/Go/Tai triads, 6 relational distances, auspicious/inauspicious days, and compatibility matrix',
  },
  kyusei: {
    schoolEn: 'Lo Shu Nine Palaces · Solar-Term Year/Month/Day/Hour Boards',
    descriptionEn:
      'Year/Month/Day/Hour Nine Star Ki numbers, inclined & conversing palaces, auspicious directions, and Five Major Afflictions',
  },
  'west-natal': {
    schoolEn: 'Tropical · Placidus · Classical Dignities',
    descriptionEn:
      'High-precision apparent geocentric positions & speeds for 10 planets, Chiron, Nodes, Lilith & Part of Fortune, 12 houses, essential dignities, and major/minor aspects',
  },
  'west-transit': {
    schoolEn: 'Tropical · Placidus · Cross-Aspects (≤3°)',
    descriptionEn:
      'Natal baseline + exact transit longitudes, natal house transits, and applying/separating transit-to-natal aspects',
  },
  'vedic-natal': {
    schoolEn: 'Lahiri Sidereal · Whole Sign · Parashara/Jaimini',
    descriptionEn:
      'Precision Lahiri sidereal Panchanga, special Lagnas, Rashi (D1) & Navamsha (D9/Vargottama), special Drishtis, Yogas & 3-level Vimshottari Dasha',
  },
  'qimen-horary': {
    schoolEn: 'Classical Rotating Hourly Qi Men · Horary Chart (Zhiyun/Chaibu)',
    descriptionEn:
      'Cast-moment Qi Men Dun Jia 18 Yin/Yang Ju, significator palaces, Three Wonders & Six Instruments, 9 Stars, 8 Doors, 8 Deities & formations',
  },
  'liuren-horary': {
    schoolEn: 'Mid-Term Monthly General · Nine-Method Four Lessons & Three Transmissions',
    descriptionEn:
      'Cast-moment Da Liu Ren 12 Heaven/Earth plates, Four Lessons, Nine-Method Three Transmissions, Day/Night Nobleman 12 Generals & Shensha',
  },
  taiyi: {
    schoolEn: 'Taiyi Tongzong · 72 Yin/Yang Ju · 16 Deities · Three Counts',
    descriptionEn:
      'Accumulated Taiyi epoch years, Hourly/Annual 72 Yin/Yang Ju, 16 Deities, Host/Guest/Fixed Counts, and strategic outcome judgment',
  },
  'west-horary': {
    schoolEn: 'Tropical · Regiomontanus · William Lilly',
    descriptionEn:
      'Chaldean planetary hour, Regiomontanus 12 cusps & Almutens, 5 essential dignities, solar conditions, Moon VoC, receptions, antiscia & fixed stars',
  },
  'vedic-prashna': {
    schoolEn: 'Lahiri Sidereal · Prashna & Tajika Aspects',
    descriptionEn:
      'Cast-moment Panchanga, Arudha Lagna & Gulika, D1/D9, Tarabala/Chandrabala, Tajika (Ithasala/Easarpha) aspects & Vimshottari Dasha',
  },
  iching: {
    schoolEn: 'Zhu Xi Zhouyi Benyi · 50 Yarrow Stalks (18 Changes)',
    descriptionEn:
      'Authentic 50-stalk Daeyeon 18-change asymmetric yarrow sortilege 3D simulation with Primary, Relating, Nuclear, Inverse & Opposite hexagrams',
  },
  liuyao: {
    schoolEn: 'Jing Fang Eight-Palace Najia · 3D Three-Coin Toss · Six Kin',
    descriptionEn:
      '3D rigid-body 3-coin × 6-line Qianlong brass toss simulation with Jing Fang Najia, World/Response, Six Kin, Hidden Spirits, Six Beasts & Void',
  },
  meihua: {
    schoolEn: 'Shao Yong Pre-Heaven Luopan & Counting Rods 3D · Ti-Yong Five Elements',
    descriptionEn:
      '3D Pre-Heaven Bagua Luopan dial & counting-rod abacus ritual synced 1:1 with temporal, CSPRNG seed & numerological Primary/Nuclear/Relating casting',
  },
  tarot: {
    schoolEn: 'Golden Dawn 78 Decans · 1909 RWS Plates · Elemental Dignities',
    descriptionEn:
      '78-card Rider-Waite-Smith master archive, 1909 original plates, 7 classical spreads, Golden Dawn Elemental Dignities & numerology',
  },
  runes: {
    schoolEn: 'Ancient Germanic 24+1 Runes · 3 Aettir · Stave Geometry',
    descriptionEn:
      'Elder Futhark 24 runes (+ optional Blank Wyrd) 3D river-stone casting, reversible vs irreversible stave geometry, and ancient Rune Poems',
  },
  astrodice: {
    schoolEn: 'Three Dodecahedra (3×d12) · Planet · Sign · House Dignities',
    descriptionEn:
      '3D rigid-body throw of 3 dodecahedral dice (Planet, Zodiac Sign, House) with classical essential dignities & Hellenistic Planetary Joys',
  },
  lenormand: {
    schoolEn: '36 Petit Lenormand Houses · Grand Tableau · Knighting/Mirroring',
    descriptionEn:
      '36-card Petit Lenormand Grand Tableau (8×4+4 / 9×4) & 3×3 Box, gender-synced Significator, 36-house chains, Knighting & Mirroring geometry',
  },
  geomancy: {
    schoolEn: 'Agrippa & William Lilly · 15-Cell Shield · 12-House Chart',
    descriptionEn:
      '16 Geomantic Figures master DB, 15-cell Shield Chart (+ 16th Reconciler), 12-House perfection rules, and Via Puncti trace',
  },
  kipper: {
    schoolEn: '19th-Century Bavarian 36 Cards · Gaze Vectors · Stop Cards',
    descriptionEn:
      'Traditional 36 Bavarian Kipper cards with directional Gaze Vectors, Stop-Card blockages, and Main Person proximity rules',
  },
  'playing-cards': {
    schoolEn: 'Anglo-French 52+2 Cartomancy · Poker Combos · Court Gaze',
    descriptionEn:
      '52 standard + 2 Joker cartomancy deck with Red/Black polarity, suit dominance, pair/triple/four-of-a-kind/straight synergies & court gaze',
  },
  astragaloi: {
    schoolEn: 'Ancient Greek Asia Minor Inscriptions · 5 Knucklebones · 56 Lots',
    descriptionEn:
      '3D rigid-body throw of 5 asymmetric sheep knucklebones (faces 1·3·4·6) matched against all 56 canonical Asia Minor temple oracle inscriptions',
  },
};

export const CATEGORY_SUBTITLES = {
  NATAL: {
    ko: '출생 선천 명반 · 평생 운명 구조',
    en: 'Birth Charts & Lifelong Destiny Architecture',
  },
  HORARY: {
    ko: '점사 시점국 · 사건 성패 천문 복점',
    en: 'Horary Charts & Event Outcome Divination',
  },
  'ORACLE-EASTERN': {
    ko: '동양 정통 시초·삼전·상수 역학 오라클',
    en: 'Classical Eastern Yarrow, Coin & Numerological Oracles',
  },
  'ORACLE-WESTERN': {
    ko: '서양 정통 타로·룬·카토만시·지오맨시·주사위 오라클',
    en: 'Classical Western Tarot, Runes, Cartomancy, Geomancy & Lot Oracles',
  },
};

export function getEngineSchool(engine, lang = 'ko') {
  if (!engine) return '';
  if (lang === 'en') {
    return ENGINE_I18N_META[engine.id]?.schoolEn || engine.school || '';
  }
  return engine.school || '';
}

export function getEngineDescription(engine, lang = 'ko') {
  if (!engine) return '';
  if (lang === 'en') {
    return ENGINE_I18N_META[engine.id]?.descriptionEn || engine.description || '';
  }
  return engine.description || '';
}

export function getEngineCodeLabel(engine, lang = 'ko') {
  if (!engine) return '';
  return `${engine.no}-${lang === 'en' ? engine.nameEn : engine.nameKo}`;
}

/* ==========================================================================
   ENGINE WORKSPACE SLOT DOM TRANSLATOR (#workspace-slot)
   ========================================================================== */

const EXACT_SLOT_TEXT_EN = new Map([
  // Tarot
  ['타로 스프레드 배열법:', 'Tarot Spread Layout:'],
  ['역방향(Reversed) 허용', 'Allow Reversals'],
  ['쓰리카드 — 과거·현재·미래 (3장)', 'Three Card — Past / Present / Future (3)'],
  ['쓰리카드 — 상황·행동·결과 (3장)', 'Three Card — Situation / Action / Outcome (3)'],
  ['원카드 — 단일 핵심 신탁 (1장)', 'Single Card — Core Essence (1)'],
  ['켈틱 크로스 — 정통 10장 배열 (10장)', 'Traditional Celtic Cross (10)'],
  ['호스슈 — 말발굽 7장 전개 (7장)', 'Horseshoe Spread (7)'],
  ['관계 투시 스프레드 (5장)', 'Relationship Mirror Spread (5)'],
  ['양자택일 A vs B 스프레드 (5장)', 'Either/Or A vs B Decision Spread (5)'],
  ['자유 스프레드 — 카드 수·자리 직접 입력 (1~12장)', 'Free Spread — Custom Count & Roles (1–12)'],
  ['뽑을 카드 개수 (1~12장):', 'Card Count (1–12):'],
  ['🃏 전체 카드 오픈', '🃏 Reveal All Cards'],
  ['🂠 전체 뒷면으로 덮기', '🂠 Cover All Backs'],
  ['✕ 자리 입력 비우기', '✕ Clear Role Labels'],
  [
    '※ 아래 화면에 뜬 각 카드 뒷면 하단 입력칸에 자리 의미를 자유롭게 입력하세요 (예: 전체 - 보조1 - 보조2 / 상대방 생각 - 내 생각 - 결론). 카드를 클릭하면 앞면이 공개됩니다.',
    '※ Enter custom position roles in the input below each face-down card (e.g. Overall - Sub 1 - Sub 2 / Their Mind - My Mind - Outcome). Click any card to flip it open.',
  ],
  ['1장', '1 Card'],
  ['2장', '2 Cards'],
  ['3장', '3 Cards'],
  ['4장', '4 Cards'],
  ['5장', '5 Cards'],
  ['6장', '6 Cards'],
  ['7장', '7 Cards'],
  ['8장', '8 Cards'],
  ['9장', '9 Cards'],
  ['10장', '10 Cards'],
  ['11장', '11 Cards'],
  ['12장', '12 Cards'],

  // Runes
  ['룬 캐스팅 배열법:', 'Rune Casting Layout:'],
  ['역방향(Merkstave) 허용', 'Allow Merkstave (Reversed)'],
  ['□ 오딘의 블랭크 룬(Wyrd · 25번째 공백 룬) 포함', '□ Include Blank Wyrd Rune (25th Stone)'],
  ['노른의 3룬 — 울드·베르단디·스쿨드 (3룬)', "Three Norns' Cast — Urd · Verdandi · Skuld (3)"],
  ['오딘의 1룬 — 단일 핵심 신탁 (1룬)', "Odin's Single Rune (1)"],
  ['룬 크로스 — 5방위 십자 배열 (5룬)', 'Five-Rune Nordic Cross (5)'],
  ['헤임달의 9룬 — 위그드라실 9세계 캐스팅 (9룬)', "Heimdall's Nine Worlds Cast (9)"],

  // Playing Cards
  ['플레잉 카드 스프레드:', 'Cartomancy Spread:'],
  ['조커 2장(Red/Black Joker) 포함 (54장 체제)', 'Include 2 Jokers (Red/Black · 54-Card Deck)'],
  ['5장 파이브카드 라인 — 원인·경과·핵심·전개·결과 (5장)', '5-Card Line — Root · Cause · Focus · Trend · Outcome (5)'],
  ['3장 쓰리카드 배열 — 과거·현재·미래 (3장)', '3-Card Trio — Past · Present · Future (3)'],
  ['7장 호스슈 배열 — 운명 흐름 7단계 (7장)', '7-Card Horseshoe Spread (7)'],
  ['집시 3×3 박스 배열 — 9장 전방위 관계망 (9장)', 'Gypsy 3×3 Box Tableau (9)'],
  ['켈틱 10장 배열 — 정통 심층 해독 (10장)', '10-Card Cartomancy Celtic Cross (10)'],

  // Astrodice
  ['정십이면체 투척 방식:', 'Dodecahedral Roll Mode:'],
  ['1회 단독 투척 (3개)', 'Single Roll (3 Dice)'],
  ['3회 연속 투척 비교 (9개)', 'Triple Comparative Roll (9 Dice)'],

  // Lenormand
  ['레노먼드 배열 선택:', 'Lenormand Layout:'],
  ['질문자 시그니피케이터 (ROW 01 성별 연동):', 'Querent Significator (Synced w/ ROW 01 Gender):'],
  ['28 신사 (A♥)', '28 Gentleman (A♥)'],
  ['29 숙녀 (A♠)', '29 Lady (A♠)'],
  ['그랑 태블로 8×4+4 — 정통 피케 & 운명의 십자가 (36장)', 'Grand Tableau 8×4+4 — Piquet & Cross of Fate (36)'],
  ['그랑 태블로 9×4 — 정통 직사각형 전체 배열 (36장)', 'Grand Tableau 9×4 — Full Rectangle (36)'],
  ['박스 스프레드 3×3 — 9장 초상화 배열 (9장)', 'Box Portrait 3×3 (9)'],
  ['라인 오브 파이브 — 5장 중심축 & 대칭 배열 (5장)', 'Line of Five (5)'],
  ['트리오 — 3장 문장 직독 배열 (3장)', 'Lenormand Trio (3)'],
  ['페어 — 2장 주어+수식어 조합 (2장)', 'Lenormand Pair (2)'],

  // Kipper
  ['킵퍼 배열 선택:', 'Kipper Layout:'],
  ['주인물(Hauptperson · ROW 01 성별 연동):', 'Main Person (Hauptperson · Synced w/ ROW 01 Gender):'],
  ['01 남주인공 [GAZE →]', '01 Main Male [GAZE →]'],
  ['02 여주인공 [← GAZE]', '02 Main Female [← GAZE]'],
  ['그랑 태블로 9×4 — 바이에른 정통 36장 전체 배열 (36장)', 'Bavarian Grand Tableau 9×4 (36)'],
  ['9장 배열 3×3 — 인물 시선 & 사회적 관계망 (9장)', 'Kipper 3×3 Gaze & Social Matrix (9)'],
  ['5장 배열 — 좌우 시선 동선 라인 (5장)', 'Kipper 5-Card Gaze Line (5)'],
  ['3장 배열 — 근접 원인·사건·전개 (3장)', 'Kipper 3-Card Line (3)'],

  // Geomancy
  ['질문 대상 하우스(Quesited 1H~12H):', 'Quesited House (1H~12H):'],
  ['✒️ 직접 마우스 점 찍기 리추얼 (16행 땅점 타격 패드 열기)', '✒️ Manual Punctatio Ritual (Open 16-Row Dot-Tapping Pad)'],
  [
    '✒️ 중세 땅점 푼크타티오(Punctatio) 16행 마우스 타격 패드 — 각 행을 무념무상으로 클릭해 점을 추가하세요 (홀수=●, 짝수=●●)',
    '✒️ Medieval Punctatio 16-Row Tapping Pad — Click each row freely to add strokes (Odd = ●, Even = ●●)',
  ],
  ['🎲 16행 무작위 재타격', '🎲 Randomize 16 Rows'],
  ['● (1·홀)', '● (1·Odd)'],
  ['●● (2·짝)', '●● (2·Even)'],
  ['1하우스 (Vita) — 질문자 본인 · 건강 · 전반적 운세', '1st House (Vita) — Querent · Health · General Outlook'],
  ['2하우스 (Lucrum) — 재물 · 현금 수익 · 동산 · 분실물', '2nd House (Lucrum) — Wealth · Cashflow · Movable Goods · Lost Items'],
  ['3하우스 (Fratres) — 형제·이웃 · 단거리 이동 · 문서·소식·소문', '3rd House (Fratres) — Siblings · Short Trips · Contracts · News'],
  ['4하우스 (Genitor) — 부동산·가택 · 부모 · 매매 토지 · 사건의 최종 결말', '4th House (Genitor) — Real Estate · Home · Parents · Final Outcome'],
  ['5하우스 (Nati) — 연애·로맨스 · 자녀·임신 · 창작 · 유흥·투기', '5th House (Nati) — Romance · Children · Creativity · Speculation'],
  ['6하우스 (Valetudo) — 질병·건강 회복 · 실무 노동 · 부하직원 · 반려동물', '6th House (Valetudo) — Illness · Daily Work · Staff · Pets'],
  ['7하우스 (Uxor) — 배우자·연인 · 동업·계약 상대 · 소송·공개 경쟁자', '7th House (Uxor) — Partner · Spouse · Contracts · Open Rivals'],
  ['8하우스 (Mors) — 타인의 돈(대출·투자·유산·채무) · 위기 · 심층 변혁', '8th House (Mors) — Shared Finances · Debt · Inheritance · Crisis'],
  ['9하우스 (Pietas) — 해외·장거리 여행 · 유학·고등학문·시험 · 법률·종교', '9th House (Pietas) — Foreign Travel · Higher Study · Exams · Law'],
  ['10하우스 (Regnum) — 직업·이직·승진 · 명예·권위 · 상사·공공기관', '10th House (Regnum) — Career · Promotion · Reputation · Authority'],
  ['11하우스 (Benefacta) — 희망·소원 성취 · 친구·귀인·후원자 · 직장 수익', '11th House (Benefacta) — Wishes · Friends · Benefactors · Career Gains'],
  ['12하우스 (Carcer) — 숨은 적·비방 · 비밀·고립·구속 · 내면 성찰', '12th House (Carcer) — Secret Enemies · Isolation · Hidden Matters'],

  // Qi Men Dun Jia
  ['전통 시가기문(時家奇門) 회전식 전반 포국 설정 — 출생 평생국', 'Classical Hourly Qi Men Rotating Chart Settings — Natal Chart'],
  ['전통 시가기문(時家奇門) 회전식 전반 포국 설정 — 점사 시점국', 'Classical Hourly Qi Men Rotating Chart Settings — Horary Chart'],
  ['점사 시각 Now 즉시 갱신', 'Set Horary Time to Now'],
  ['정국(定局) 방식:', 'Ju Determination Method:'],
  ['치윤법 (置閏法 — 정통 초접치윤 기본)', 'Zhiyun (置閏法 — Classical Intercalation)'],
  ['절보법 (拆補法 — 절입시각 직결)', 'Chaibu (拆補法 — Exact Solar-Term Split)'],
  ['시주(時柱) 시간 보정:', 'Hour Pillar Time Correction:'],
  ['전역 설정 연동', 'Follow Global Setting'],
  ['한국 동경시 (-30분 고정)', 'Korea 127.5°E (-30m Fixed)'],
  ['표준시 (무보정)', 'Civil Standard Time (No Offset)'],

  // Da Liu Ren
  ['대육임(大六壬) 구종문법·십이천장 포국 설정 — 평생 신수국', 'Da Liu Ren Nine-Method & 12 Generals Settings — Natal Chart'],
  ['대육임(大六壬) 구종문법·십이천장 포국 설정 — 점사국', 'Da Liu Ren Nine-Method & 12 Generals Settings — Horary Chart'],
  ['귀인결(貴人訣):', 'Nobleman Formula (貴人訣):'],
  ['갑무경우양 (육임대전 통용 정통)', 'Jia-Wu-Geng Ox/Goat (Standard Orthodox)'],
  ['갑양무경우 (대육임지남 선천결)', 'Jia Goat / Wu-Geng Ox (Zhinan Variant)'],
  ['주야(晝夜) 구분:', 'Day / Night Boundary:'],
  ['시지 기준 (묘~신 주귀 / 유~인 야귀)', 'Earthly Branch (Mao–Shen Day / You–Yin Night)'],
  ['태양시 06~18시 기준', 'Solar Clock 06:00–18:00'],

  // Tai Yi Shen Shu
  ['태을신수(太乙神數) 오원육기 · 72국 · 십육신 포국 설정', 'Tai Yi Shen Shu 72-Ju & 16-Deities Settings'],
  ['기준 시각:', 'Time Basis:'],
  ['점사 시각 (시점 운세·국운·사건)', 'Horary Moment (Event & Forecast)'],
  ['출생 시각 (태을 명법 평생국)', 'Natal Birth Time (Lifelong Chart)'],
  ['포국 단위:', 'Chart Scope:'],
  ['시국+연국 병기 (기본)', 'Hour + Year Charts (Default)'],
  ['연·월·일·시 4국 전수 출력', 'Full Year · Month · Day · Hour (4 Charts)'],

  // Sukuyo
  ['밀교 숙요경(宿曜經) 27숙 설정 — 기본: 본명숙 ↔ 점사일 일숙 + 선택: 상대방 궁합 비교', 'Sukuyo 27 Lunar Mansions — Natal vs Cast Day + Optional Partner Synastry'],
  ['궁합 비교 대상 양력 생년월일 (선택):', 'Partner Gregorian Birth Date (Optional Synastry):'],
  ['비교 초기화', 'Clear Partner'],

  // Meihua
  ['매화역수 작괘(作卦) 방식', 'Mei Hua Yi Shu Casting Method'],
  ['ROW 01 연동 (시각 기준=시간작괘 / 난수 시드=수리작괘)', 'Sync w/ ROW 01 (Time = Temporal / Seed = Numerological)'],
  ['선천 시간 작괘 고정 (연지+월+일+시)', 'Pre-Heaven Time Formula (Year+Month+Day+Hour)'],
  ['난수 시드 수리 작괘', 'CSPRNG Seed Numerological Cast'],
  ['후천 보수기괘 (숫자 3개 지정)', 'Post-Heaven 3-Number Cast'],
  ['상괘용 숫자 (÷8 선천팔괘)', 'Upper Trigram Number (÷8)'],
  ['하괘용 숫자 (÷8 선천팔괘)', 'Lower Trigram Number (÷8)'],
  ['동효용 숫자 (÷6 동효 위치)', 'Moving Line Number (÷6)'],

  // Western & Vedic Astrology
  ['서양 네이탈(Western Natal) 차트 설정 — 기본값: Placidus · Tropical 황도', 'Western Natal Chart Settings — Default: Placidus · Tropical Zodiac'],
  ['서양 고전 호라리(Classical Horary) 설정 — 기본값: Regiomontanus · 고전 7행성 룰러십', 'Classical Western Horary Settings — Default: Regiomontanus · Traditional 7 Planets'],
  ['서양 트랜짓(Western Transit) 교차 설정 — 출생(Natal) 대비 점사/트랜짓 시각(Horary) 비교', 'Western Transits to Natal — Birth Chart vs Transit (Horary) Moment'],
  ['트랜짓 시각 Now 즉시 갱신', 'Set Transit Time to Now'],
  ['트랜짓 일자/시각:', 'Transit Date/Time:'],
  ['네이탈 하우스:', 'Natal House System:'],
  ['하우스 시스템:', 'House System:'],
  ['교차 오브 한계(°):', 'Max Cross-Aspect Orb (°):'],
  ['마이너 각(30°·45°·135°·150°) 포함', 'Include Minor Aspects (30°·45°·135°·150°)'],
  ['마이너 애스펙트 (30°·45°·135°·150°) 전수 출력 포함', 'Include All Minor Aspects (30°·45°·135°·150°)'],
  ['외행성(천왕·해왕·명왕) 보조 좌표 및 밀접 접촉(3° 이내) 병기', 'Include Outer Planets (Uranus/Neptune/Pluto ≤3° Contacts)'],
  ['Placidus (플라시두스 — 시간 비례 3등분)', 'Placidus (Time-Proportional Trisection)'],
  ['Regiomontanus (레기오몬타누스 — 고전 호라리 표준)', 'Regiomontanus (Classical Horary Standard)'],
  ['Whole Sign (홀사인 — 고전 헬레니즘 표준)', 'Whole Sign (Classical Hellenistic Standard)'],
  ['Equal (이퀄 하우스 — 상승점 30° 등분)', 'Equal (30° from Ascendant)'],
  ['Alcabitius (알카비티우스 — 중세 반호 투영)', 'Alcabitius (Medieval Semi-Arc)'],
  ['인도 베딕 점성술(Jyotish) — Lahiri 항성황도 · Whole Sign · D1/D9 · Vimshottari 설정', 'Vedic Jyotish Settings — Lahiri Sidereal · Whole Sign · D1/D9 · Vimshottari'],
  ['프라슈나 점사 시각 Now 즉시 갱신', 'Set Prashna Time to Now'],
  ['라후·케투(Rahu/Ketu) 교점 기준:', 'Rahu / Ketu Lunar Node Mode:'],
  ['True Node (진교점 — 기본 정밀)', 'True Node (Exact Oscillating — Default)'],
  ['Mean Node (평균교점 — 고전 파라샤라 병용)', 'Mean Node (Classical Parashara Mean)'],
  ['세차 기준: Lahiri (Chitrapaksha) 고정 | 하우스: Whole Sign', 'Ayanamsha: Lahiri (Chitrapaksha) | Houses: Whole Sign'],
]);

function translateSlotTextItem(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return raw;
  if (EXACT_SLOT_TEXT_EN.has(trimmed)) {
    return raw.replace(trimmed, EXACT_SLOT_TEXT_EN.get(trimmed));
  }

  // Dynamic Geomancy Punctatio labels
  const motherMatch = /^제(\d)어머니괘 \(([^·]+)\s*·\s*[^)]+\)$/.exec(trimmed);
  if (motherMatch) {
    return `Mother ${motherMatch[1]} (${motherMatch[2].trim()})`;
  }

  const tierMatch = /^(\d)선\s*[^\s(]+\((Fire|Air|Water|Earth)\)\s*(\[[^\]]*\])\s*\((\d+)타\)$/.exec(trimmed);
  if (tierMatch) {
    return `Row ${tierMatch[1]} ${tierMatch[2]} ${tierMatch[3]} (${tierMatch[4]} taps)`;
  }

  return raw;
}

export function localizeSlotDOM(container, lang = 'ko') {
  if (!container || lang !== 'en') return;

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  let current = walker.nextNode();
  while (current) {
    textNodes.push(current);
    current = walker.nextNode();
  }
  for (const node of textNodes) {
    const updated = translateSlotTextItem(node.nodeValue || '');
    if (updated !== node.nodeValue) {
      node.nodeValue = updated;
    }
  }
}

/* ==========================================================================
   RAW TELEMETRY STRUCTURAL TRANSLATOR (Lossless English Readability)
   ========================================================================== */

const TELEMETRY_LINE_REPLACEMENTS_EN = [
  [/^- 질문\(Question\):/gm, '- Question:'],
  [/^- 점사 시각\(Ritual Timestamp\):/gm, '- Cast Timestamp:'],
  [/^- 시드 & 무결성:/gm, '- Seed & Integrity:'],
  [/^- 정·역방향 운용:/gm, '- Reversal Mode:'],
  [/역방향\(Reversed\) 활성/g, 'Reversals Enabled'],
  [/정방향 전용\(Upright Only\)/g, 'Upright Only'],
  [/역방향\(Merkstave\) 활성/g, 'Merkstave (Reversals) Enabled'],
  [/\(미지정 — /g, '(Unspecified — '],
  [/출생 기준 \(NATAL\)/g, 'Birth Basis (NATAL)'],
  [/점사\/현재 기준 \(HORARY · ORACLE\)/g, 'Cast/Current Basis (HORARY · ORACLE)'],
  [/난수 시드 \+ 점사 시각 \(SEED · ORACLE\)/g, 'Crypto Seed + Cast Moment (SEED · ORACLE)'],
  [/남성 \(乾命 \/ Male\)/g, 'Male (乾命)'],
  [/여성 \(坤命 \/ Female\)/g, 'Female (坤命)'],
  [/^- 적용 시각:/gm, '- Effective Solar Time:'],
  [/^- 출생 일시:/gm, '- Birth Date/Time:'],
  [/^- 점사 시각:/gm, '- Cast Date/Time:'],
  [/^- 성별 및 관측 지점:/gm, '- Gender & Location:'],
  [/^- 관측 지점:/gm, '- Location:'],
  [/표준시 /g, 'Civil '],
  [/진태양시 보정:/g, 'True Solar Offset:'],
  [/관측지:/g, 'Location:'],
  [/미적용/g, 'OFF'],
  [/서울특별시 \(중구·종로\)/g, 'Seoul (Jung-gu · Jongno)'],
];

export function localizeRawTelemetry(rawText, lang = 'ko') {
  const str = String(rawText ?? '');
  if (lang !== 'en' || !str) return str;
  let out = str;
  for (const [pattern, replacement] of TELEMETRY_LINE_REPLACEMENTS_EN) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

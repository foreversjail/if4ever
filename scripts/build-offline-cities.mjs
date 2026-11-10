/**
 * Builds the ultra-compact offline multilingual city & IANA timezone dataset (`src/data/offlineCities.json`).
 *
 * Data Sources & Commercial License Compliance:
 * - GeoNames Gazetteer (`cities15000.zip` & `KR.zip`, https://www.geonames.org/)
 * - Licensed under Creative Commons Attribution 4.0 International (CC-BY 4.0).
 * - Attribution documented in `THIRD_PARTY_LICENSES.md`.
 *
 * Output Tuple Schema:
 * {
 *   "tz": ["Asia/Seoul", ...],
 *   "cities": [
 *     // [0: enName, 1: koName, 2: countryISO2, 3: lat4, 4: lon4, 5: tzIndex, 6: popRank]
 *     ["Seoul", "서울특별시", "KR", 37.5665, 126.978, 0, 1],
 *     ...
 *   ]
 * }
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const DEFAULT_GEONAMES_DIR = process.env.GEONAMES_DIR || path.join(ROOT, '.cache/geonames');
const OUT_JSON_PATH = path.join(ROOT, 'src/data/offlineCities.json');

const KR_ADM1_META = {
  '11': { koShort: '서울', koFull: '서울특별시', en: 'Seoul', lat: 37.5665, lon: 126.978, pop: 9668465 },
  '10': { koShort: '부산', koFull: '부산광역시', en: 'Busan', lat: 35.1796, lon: 129.0756, pop: 3349016 },
  '15': { koShort: '대구', koFull: '대구광역시', en: 'Daegu', lat: 35.8714, lon: 128.6014, pop: 2385412 },
  '12': { koShort: '인천', koFull: '인천광역시', en: 'Incheon', lat: 37.4563, lon: 126.7052, pop: 2997410 },
  '18': { koShort: '광주', koFull: '광주광역시', en: 'Gwangju', lat: 35.1595, lon: 126.8526, pop: 1431050 },
  '19': { koShort: '대전', koFull: '대전광역시', en: 'Daejeon', lat: 36.3504, lon: 127.3845, pop: 1446072 },
  '21': { koShort: '울산', koFull: '울산광역시', en: 'Ulsan', lat: 35.5384, lon: 129.3114, pop: 1103661 },
  '22': { koShort: '세종', koFull: '세종특별자치시', en: 'Sejong', lat: 36.48, lon: 127.289, pop: 386525 },
  '13': { koShort: '경기', koFull: '경기도', en: 'Gyeonggi', lat: 37.275, lon: 127.0094, pop: 13630821 },
  '06': { koShort: '강원', koFull: '강원특별자치도', en: 'Gangwon', lat: 37.8854, lon: 127.7298, pop: 1527807 },
  '05': { koShort: '충북', koFull: '충청북도', en: 'Chungbuk', lat: 36.6357, lon: 127.4914, pop: 1593469 },
  '17': { koShort: '충남', koFull: '충청남도', en: 'Chungnam', lat: 36.6588, lon: 126.6728, pop: 2130119 },
  '03': { koShort: '전북', koFull: '전북특별자치도', en: 'Jeonbuk', lat: 35.8203, lon: 127.1088, pop: 1754757 },
  '16': { koShort: '전남', koFull: '전라남도', en: 'Jeonnam', lat: 34.8161, lon: 126.4629, pop: 1804217 },
  '14': { koShort: '경북', koFull: '경상북도', en: 'Gyeongbuk', lat: 36.576, lon: 128.5056, pop: 2554324 },
  '20': { koShort: '경남', koFull: '경상남도', en: 'Gyeongnam', lat: 35.2383, lon: 128.6922, pop: 3251158 },
  '01': { koShort: '제주', koFull: '제주특별자치도', en: 'Jeju', lat: 33.489, lon: 126.4983, pop: 675252 },
};

const SUPPLEMENTAL_KR_PLACES = [
  // Suwon-si 4 Gu
  { en: 'Jangan-gu, Suwon', ko: '경기 수원시 장안구', lat: 37.3039, lon: 127.0104, pop: 271000 },
  { en: 'Gwonseon-gu, Suwon', ko: '경기 수원시 권선구', lat: 37.2576, lon: 126.9719, pop: 367000 },
  { en: 'Paldal-gu, Suwon', ko: '경기 수원시 팔달구', lat: 37.2825, lon: 127.0199, pop: 192000 },
  { en: 'Yeongtong-gu, Suwon', ko: '경기 수원시 영통구', lat: 37.2596, lon: 127.0465, pop: 365000 },
  // Seongnam-si 3 Gu + Pangyo
  { en: 'Sujeong-gu, Seongnam', ko: '경기 성남시 수정구', lat: 37.4504, lon: 127.1456, pop: 232000 },
  { en: 'Jungwon-gu, Seongnam', ko: '경기 성남시 중원구', lat: 37.4305, lon: 127.1372, pop: 215000 },
  { en: 'Bundang-gu, Seongnam', ko: '경기 성남시 분당구', lat: 37.3827, lon: 127.1189, pop: 482000 },
  { en: 'Pangyo, Seongnam', ko: '경기 성남시 판교', lat: 37.3948, lon: 127.1112, pop: 165000 },
  // Goyang-si 3 Gu
  { en: 'Deogyang-gu, Goyang', ko: '경기 고양시 덕양구', lat: 37.6375, lon: 126.832, pop: 495000 },
  { en: 'Ilsandong-gu, Goyang', ko: '경기 고양시 일산동구', lat: 37.6584, lon: 126.7745, pop: 296000 },
  { en: 'Ilsanseo-gu, Goyang', ko: '경기 고양시 일산서구', lat: 37.6752, lon: 126.7458, pop: 286000 },
  // Yongin-si 3 Gu
  { en: 'Cheoin-gu, Yongin', ko: '경기 용인시 처인구', lat: 37.2343, lon: 127.2014, pop: 268000 },
  { en: 'Giheung-gu, Yongin', ko: '경기 용인시 기흥구', lat: 37.2804, lon: 127.1147, pop: 438000 },
  { en: 'Suji-gu, Yongin', ko: '경기 용인시 수지구', lat: 37.3222, lon: 127.0977, pop: 377000 },
  // Bucheon-si 3 Gu
  { en: 'Wonmi-gu, Bucheon', ko: '경기 부천시 원미구', lat: 37.5034, lon: 126.766, pop: 370000 },
  { en: 'Sosa-gu, Bucheon', ko: '경기 부천시 소사구', lat: 37.4784, lon: 126.7958, pop: 225000 },
  { en: 'Ojeong-gu, Bucheon', ko: '경기 부천시 오정구', lat: 37.528, lon: 126.7954, pop: 185000 },
  // Ansan-si 2 Gu
  { en: 'Sangnok-gu, Ansan', ko: '경기 안산시 상록구', lat: 37.301, lon: 126.8465, pop: 336000 },
  { en: 'Danwon-gu, Ansan', ko: '경기 안산시 단원구', lat: 37.3188, lon: 126.8147, pop: 298000 },
  // Anyang-si 2 Gu
  { en: 'Manan-gu, Anyang', ko: '경기 안양시 만안구', lat: 37.3867, lon: 126.9325, pop: 234000 },
  { en: 'Dongan-gu, Anyang', ko: '경기 안양시 동안구', lat: 37.3925, lon: 126.9514, pop: 312000 },
  // Cheongju-si 4 Gu
  { en: 'Sangdang-gu, Cheongju', ko: '충북 청주시 상당구', lat: 36.65, lon: 127.505, pop: 196000 },
  { en: 'Seowon-gu, Cheongju', ko: '충북 청주시 서원구', lat: 36.5473, lon: 127.4384, pop: 190000 },
  { en: 'Heungdeok-gu, Cheongju', ko: '충북 청주시 흥덕구', lat: 36.629, lon: 127.432, pop: 274000 },
  { en: 'Cheongwon-gu, Cheongju', ko: '충북 청주시 청원구', lat: 36.7206, lon: 127.4913, pop: 192000 },
  // Cheonan-si 2 Gu
  { en: 'Dongnam-gu, Cheonan', ko: '충남 천안시 동남구', lat: 36.8068, lon: 127.1522, pop: 258000 },
  { en: 'Seobuk-gu, Cheonan', ko: '충남 천안시 서북구', lat: 36.8781, lon: 127.1363, pop: 401000 },
  // Jeonju-si 2 Gu
  { en: 'Wansan-gu, Jeonju', ko: '전북 전주시 완산구', lat: 35.8124, lon: 127.1197, pop: 330000 },
  { en: 'Deokjin-gu, Jeonju', ko: '전북 전주시 덕진구', lat: 35.8439, lon: 127.1319, pop: 315000 },
  // Pohang-si 2 Gu
  { en: 'Nam-gu, Pohang', ko: '경북 포항시 남구', lat: 36.0089, lon: 129.3586, pop: 231000 },
  { en: 'Buk-gu, Pohang', ko: '경북 포항시 북구', lat: 36.0437, lon: 129.3688, pop: 262000 },
  // Changwon-si 5 Gu
  { en: 'Uichang-gu, Changwon', ko: '경남 창원시 의창구', lat: 35.2541, lon: 128.6396, pop: 215000 },
  { en: 'Seongsan-gu, Changwon', ko: '경남 창원시 성산구', lat: 35.1985, lon: 128.703, pop: 249000 },
  { en: 'Masanhappo-gu, Changwon', ko: '경남 창원시 마산합포구', lat: 35.1812, lon: 128.56, pop: 178000 },
  { en: 'Masanhoewon-gu, Changwon', ko: '경남 창원시 마산회원구', lat: 35.2216, lon: 128.5794, pop: 182000 },
  { en: 'Jinhae-gu, Changwon', ko: '경남 창원시 진해구', lat: 35.1333, lon: 128.7031, pop: 191000 },
  // Jeju 2 Cities
  { en: 'Jeju-si, Jeju', ko: '제주 제주시', lat: 33.4996, lon: 126.5312, pop: 492000 },
  { en: 'Seogwipo-si, Jeju', ko: '제주 서귀포시', lat: 33.2541, lon: 126.5601, pop: 183000 },
  // Major Urban Hubs & Landmarks
  { en: 'Songdo, Incheon', ko: '인천 연수구 송도', lat: 37.3863, lon: 126.6433, pop: 210000 },
  { en: 'Cheongna, Incheon', ko: '인천 서구 청라', lat: 37.534, lon: 126.653, pop: 115000 },
  { en: 'Dongtan, Hwaseong', ko: '경기 화성시 동탄', lat: 37.2006, lon: 127.0987, pop: 390000 },
  { en: 'Gwanggyo, Suwon', ko: '경기 수원시 광교', lat: 37.2889, lon: 127.0545, pop: 120000 },
  { en: 'Wirye, Seongnam', ko: '경기 성남시 위례', lat: 37.4727, lon: 127.1432, pop: 110000 },
  { en: 'Yeouido, Seoul', ko: '서울 영등포구 여의도', lat: 37.5216, lon: 126.9242, pop: 90000 },
  { en: 'Jamsil, Seoul', ko: '서울 송파구 잠실', lat: 37.5133, lon: 127.1001, pop: 180000 },
  { en: 'Gwanghwamun, Seoul', ko: '서울 종로구 광화문', lat: 37.5716, lon: 126.9769, pop: 80000 },
  { en: 'Hongdae, Seoul', ko: '서울 마포구 홍대', lat: 37.5563, lon: 126.9236, pop: 85000 },
  { en: 'Seongsu, Seoul', ko: '서울 성동구 성수동', lat: 37.5446, lon: 127.056, pop: 75000 },
  { en: 'Magok, Seoul', ko: '서울 강서구 마곡', lat: 37.5602, lon: 126.8274, pop: 95000 },
  { en: 'Seomyeon, Busan', ko: '부산 부산진구 서면', lat: 35.1578, lon: 129.06, pop: 110000 },
  { en: 'Centum City, Busan', ko: '부산 해운대구 센텀시티', lat: 35.1689, lon: 129.1317, pop: 85000 },
  { en: 'Ulleung-gun, Gyeongbuk', ko: '경북 울릉군 (울릉도)', lat: 37.4844, lon: 130.9057, pop: 9100 },
  { en: 'Dokdo, Ulleung-gun', ko: '경북 울릉군 독도', lat: 37.242, lon: 131.8643, pop: 500 },
];

const GLOBAL_KO_OVERRIDES = new Map([
  ['New York City|US', '뉴욕'],
  ['New York|US', '뉴욕'],
  ['Los Angeles|US', '로스앤젤레스'],
  ['Chicago|US', '시카고'],
  ['Houston|US', '휴스턴'],
  ['Phoenix|US', '피닉스'],
  ['Philadelphia|US', '필라델피아'],
  ['San Antonio|US', '샌안토니오'],
  ['San Diego|US', '샌디에이고'],
  ['Dallas|US', '댈러스'],
  ['San Jose|US', '산호세'],
  ['San Francisco|US', '샌프란시스코'],
  ['Seattle|US', '시애틀'],
  ['Boston|US', '보스턴'],
  ['Washington|US', '워싱턴 D.C.'],
  ['Atlanta|US', '애틀랜타'],
  ['Miami|US', '마이애미'],
  ['Las Vegas|US', '라스베이거스'],
  ['Honolulu|US', '호놀룰루'],
  ['Denver|US', '덴버'],
  ['Detroit|US', '디트로이트'],
  ['Minneapolis|US', '미니애폴리스'],
  ['Portland|US', '포틀랜드'],
  ['Austin|US', '오스틴'],
  ['Toronto|CA', '토론토'],
  ['Vancouver|CA', '밴쿠버'],
  ['Montreal|CA', '몬트리올'],
  ['Montréal|CA', '몬트리올'],
  ['Ottawa|CA', '오타와'],
  ['Calgary|CA', '캘거리'],
  ['São Paulo|BR', '상파울루'],
  ['Rio de Janeiro|BR', '리우데자네이루'],
  ['Brasília|BR', '브라질리아'],
  ['Buenos Aires|AR', '부에노스아이레스'],
  ['Mexico City|MX', '멕시코시티'],
  ['Cancún|MX', '칸쿤'],
  ['Santiago|CL', '산티아고'],
  ['Lima|PE', '리마'],
  ['Bogotá|CO', '보고타'],
  ['London|GB', '런던'],
  ['Manchester|GB', '맨체스터'],
  ['Birmingham|GB', '버밍엄'],
  ['Edinburgh|GB', '에든버러'],
  ['Glasgow|GB', '글래스고'],
  ['Liverpool|GB', '리버풀'],
  ['Dublin|IE', '더블린'],
  ['Paris|FR', '파리'],
  ['Marseille|FR', '마르세유'],
  ['Lyon|FR', '리옹'],
  ['Nice|FR', '니스'],
  ['Berlin|DE', '베를린'],
  ['Munich|DE', '뮌헨'],
  ['Frankfurt am Main|DE', '프랑크푸르트'],
  ['Hamburg|DE', '함부르크'],
  ['Cologne|DE', '쾰른'],
  ['Düsseldorf|DE', '뒤셀도르프'],
  ['Stuttgart|DE', '슈투트가르트'],
  ['Rome|IT', '로마'],
  ['Milan|IT', '밀라노'],
  ['Naples|IT', '나폴리'],
  ['Florence|IT', '피렌체'],
  ['Venice|IT', '베네치아'],
  ['Madrid|ES', '마드리드'],
  ['Barcelona|ES', '바르셀로나'],
  ['Seville|ES', '세비야'],
  ['Valencia|ES', '발렌시아'],
  ['Lisbon|PT', '리스본'],
  ['Porto|PT', '포르투'],
  ['Amsterdam|NL', '암스테르담'],
  ['Rotterdam|NL', '로테르담'],
  ['Brussels|BE', '브뤼셀'],
  ['Zürich|CH', '취리히'],
  ['Geneva|CH', '제네바'],
  ['Bern|CH', '베른'],
  ['Vienna|AT', '빈'],
  ['Salzburg|AT', '잘츠부르크'],
  ['Prague|CZ', '프라하'],
  ['Budapest|HU', '부다페스트'],
  ['Warsaw|PL', '바르샤바'],
  ['Stockholm|SE', '스톡홀름'],
  ['Oslo|NO', '오슬로'],
  ['Tromsø|NO', '트롬쇠'],
  ['Bergen|NO', '베르겐'],
  ['Copenhagen|DK', '코펜하겐'],
  ['Helsinki|FI', '헬싱키'],
  ['Reykjavik|IS', '레이캬비크'],
  ['Reykjavík|IS', '레이캬비크'],
  ['Athens|GR', '아테네'],
  ['Istanbul|TR', '이스탄불'],
  ['Ankara|TR', '앙카라'],
  ['Moscow|RU', '모스크바'],
  ['Saint Petersburg|RU', '상트페테르부르크'],
  ['Vladivostok|RU', '블라디보스토크'],
  ['Kyiv|UA', '키이우'],
  ['Cairo|EG', '카이로'],
  ['Casablanca|MA', '카사블랑카'],
  ['Nairobi|KE', '나이로비'],
  ['Johannesburg|ZA', '요하네스버그'],
  ['Cape Town|ZA', '케이프타운'],
  ['Dubai|AE', '두바이'],
  ['Abu Dhabi|AE', '아부다비'],
  ['Doha|QA', '도하'],
  ['Riyadh|SA', '리야드'],
  ['Tel Aviv|IL', '텔아비브'],
  ['Jerusalem|IL', '예루살렘'],
  ['Tehran|IR', '테헤란'],
  ['Tokyo|JP', '도쿄'],
  ['Yokohama|JP', '요코하마'],
  ['Osaka|JP', '오사카'],
  ['Nagoya|JP', '나고야'],
  ['Sapporo|JP', '삿포로'],
  ['Fukuoka|JP', '후쿠오카'],
  ['Kobe|JP', '고베'],
  ['Kyoto|JP', '교토'],
  ['Hiroshima|JP', '히로시마'],
  ['Sendai|JP', '센다이'],
  ['Naha|JP', '나하 (오키나와)'],
  ['Beijing|CN', '베이징'],
  ['Shanghai|CN', '상하이'],
  ['Guangzhou|CN', '광저우'],
  ['Shenzhen|CN', '선전'],
  ['Chengdu|CN', '청두'],
  ['Chongqing|CN', '충칭'],
  ['Tianjin|CN', '텐진'],
  ['Wuhan|CN', '우한'],
  ['Hangzhou|CN', '항저우'],
  ['Nanjing|CN', '난징'],
  ['Qingdao|CN', '칭다오'],
  ['Shenyang|CN', '선양'],
  ['Harbin|CN', '하얼빈'],
  ['Xi’an|CN', '시안'],
  ['Xian|CN', '시안'],
  ['Yanji|CN', '연길 (옌지)'],
  ['Hong Kong|HK', '홍콩'],
  ['Macau|MO', '마카오'],
  ['Macao|MO', '마카오'],
  ['Taipei|TW', '타이베이'],
  ['Kaohsiung|TW', '가오슝'],
  ['Taichung|TW', '타이중'],
  ['Ulaanbaatar|MN', '울란바토르'],
  ['Hanoi|VN', '하노이'],
  ['Ho Chi Minh City|VN', '호치민'],
  ['Da Nang|VN', '다낭'],
  ['Bangkok|TH', '방콕'],
  ['Chiang Mai|TH', '치앙마이'],
  ['Phuket|TH', '푸껫'],
  ['Singapore|SG', '싱가포르'],
  ['Kuala Lumpur|MY', '쿠알라룸푸르'],
  ['Jakarta|ID', '자카르타'],
  ['Denpasar|ID', '덴파사르 (발리)'],
  ['Manila|PH', '마닐라'],
  ['Cebu City|PH', '세부'],
  ['New Delhi|IN', '뉴델리'],
  ['Delhi|IN', '델리'],
  ['Mumbai|IN', '뭄바이'],
  ['Bengaluru|IN', '벵갈루루'],
  ['Chennai|IN', '첸나이'],
  ['Kolkata|IN', '콜카타'],
  ['Kathmandu|NP', '카트만두'],
  ['Colombo|LK', '콜롬보'],
  ['Tashkent|UZ', '타슈켄트'],
  ['Almaty|KZ', '알마티'],
  ['Sydney|AU', '시드니'],
  ['Melbourne|AU', '멜버른'],
  ['Brisbane|AU', '브리즈번'],
  ['Perth|AU', '퍼스'],
  ['Adelaide|AU', '애들레이드'],
  ['Auckland|NZ', '오클랜드'],
  ['Wellington|NZ', '웰링턴'],
  ['Pyongyang|KP', '평양'],
  ['Kaesong|KP', '개성'],
  ['Hamhung|KP', '함흥'],
  ['Chongjin|KP', '청진'],
  ['Wonsan|KP', '원산'],
  ['Sinuiju|KP', '신의주'],
  ['Haeju|KP', '해주'],
]);

function round4(n) {
  return Number(Number(n).toFixed(4));
}

function pickCleanHangulName(altField, preferSuffixes = []) {
  if (!altField) return '';
  const candidates = altField
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 16 && /^[가-힣\s·.-]+$/.test(s) && /[가-힣]/.test(s));
  if (candidates.length === 0) return '';

  for (const suf of preferSuffixes) {
    const matched = candidates.filter((c) => c.endsWith(suf));
    if (matched.length > 0) {
      matched.sort((a, b) => a.length - b.length);
      return matched[0];
    }
  }
  candidates.sort((a, b) => a.length - b.length);
  return candidates[0];
}

function normalizeAsciiName(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ŭ/gi, 'u')
    .replace(/ŏ/gi, 'o')
    .trim();
}

function buildDataset(geonamesDir) {
  const cities15Path = path.join(geonamesDir, 'cities15000/cities15000.txt');
  const krPath = path.join(geonamesDir, 'KR/KR.txt');

  if (!fs.existsSync(cities15Path) || !fs.existsSync(krPath)) {
    throw new Error(
      `GeoNames source files not found in ${geonamesDir}. Expected cities15000/cities15000.txt and KR/KR.txt.`
    );
  }

  const tzMap = new Map();
  const tzList = [];
  const getTzIndex = (tz) => {
    const clean = String(tz || 'UTC').trim() || 'UTC';
    if (!tzMap.has(clean)) {
      tzMap.set(clean, tzList.length);
      tzList.push(clean);
    }
    return tzMap.get(clean);
  };

  // Ensure Asia/Seoul is index 0
  const seoulTzIdx = getTzIndex('Asia/Seoul');

  const records = [];
  const krSeenKo = new Set();

  const addKrRecord = ({ en, ko, lat, lon, pop }) => {
    const koKey = ko.replace(/\s+/g, '');
    if (krSeenKo.has(koKey)) return;
    krSeenKo.add(koKey);
    records.push({
      en: normalizeAsciiName(en),
      ko,
      cc: 'KR',
      lat: round4(lat),
      lon: round4(lon),
      tzIdx: seoulTzIdx,
      pop: Number(pop) || 50000,
      isKrAdmin: true,
    });
  };

  // 1. Add all 17 South Korean ADM1 Metropolitan Cities & Provinces
  for (const adm1 of Object.values(KR_ADM1_META)) {
    addKrRecord({
      en: adm1.en,
      ko: adm1.koFull,
      lat: adm1.lat,
      lon: adm1.lon,
      pop: adm1.pop,
    });
  }

  // 2. Parse KR.txt for all ADM2 (시·군·구) and ADM3 (-eup 읍)
  const krLines = fs.readFileSync(krPath, 'utf8').trim().split('\n');
  const adm2ByCode = new Map();

  for (const line of krLines) {
    const cols = line.split('\t');
    const fclass = cols[6];
    const fcode = cols[7];
    if (fclass !== 'A' || fcode !== 'ADM2') continue;

    const adm1Code = cols[10];
    const adm2Code = cols[11];
    const adm1 = KR_ADM1_META[adm1Code];
    if (!adm1 || adm1Code === '22') continue;

    const koLocal = pickCleanHangulName(cols[3], ['시', '군', '구']);
    if (!koLocal) continue;

    let lat = Number(cols[4]);
    let lon = Number(cols[5]);
    if (koLocal === '영천시' && lat === 36 && lon === 129) {
      lat = 35.9733;
      lon = 128.9386;
    }

    const koFull = `${adm1.koShort} ${koLocal}`;
    const enClean = `${normalizeAsciiName(cols[1])}, ${adm1.en}`;
    const pop = Math.max(Number(cols[14]) || 0, 60000);

    adm2ByCode.set(`${adm1Code}:${adm2Code}`, { koLocal, enLocal: normalizeAsciiName(cols[1]) });

    addKrRecord({
      en: enClean,
      ko: koFull,
      lat,
      lon,
      pop,
    });
  }

  // 3. Add Supplemental General Districts (일반구), Jeju Cities, & Key Korean Hubs
  for (const item of SUPPLEMENTAL_KR_PLACES) {
    addKrRecord(item);
  }

  // 4. Add Korean ADM3 Towns (`-eup` 읍)
  for (const line of krLines) {
    const cols = line.split('\t');
    if (cols[6] !== 'A' || cols[7] !== 'ADM3') continue;
    const adm1Code = cols[10];
    const adm2Code = cols[11];
    const adm1 = KR_ADM1_META[adm1Code];
    if (!adm1) continue;

    const koEup = pickCleanHangulName(cols[3], ['읍']);
    if (!koEup || !koEup.endsWith('읍')) continue;

    const parent2 = adm2ByCode.get(`${adm1Code}:${adm2Code}`);
    const koFull = parent2 ? `${adm1.koShort} ${parent2.koLocal} ${koEup}` : `${adm1.koShort} ${koEup}`;
    const enClean = parent2
      ? `${normalizeAsciiName(cols[1])}, ${parent2.enLocal}`
      : `${normalizeAsciiName(cols[1])}, ${adm1.en}`;

    addKrRecord({
      en: enClean,
      ko: koFull,
      lat: Number(cols[4]),
      lon: Number(cols[5]),
      pop: Math.max(Number(cols[14]) || 0, 20000),
    });
  }

  const krCount = records.length;

  // 5. Parse Global Cities from `cities15000.txt`
  const c15Lines = fs.readFileSync(cities15Path, 'utf8').trim().split('\n');
  for (const line of c15Lines) {
    const cols = line.split('\t');
    const cc = cols[8];
    if (!cc || cc === 'KR') continue;

    const fcode = cols[7];
    const pop = Number(cols[14]) || 0;
    if (fcode === 'PPLX' && pop < 250000) continue;

    const enRaw = cols[1];
    const overrideKey = `${enRaw}|${cc}`;
    const ko = GLOBAL_KO_OVERRIDES.get(overrideKey) || pickCleanHangulName(cols[3]);

    const isMajorAdmin = fcode === 'PPLC' || fcode === 'PPLA';
    if (!isMajorAdmin && !ko && pop < 31000) continue;

    const tzIdx = getTzIndex(cols[17] || 'UTC');
    records.push({
      en: enRaw,
      ko,
      cc,
      lat: round4(cols[4]),
      lon: round4(cols[5]),
      tzIdx,
      pop,
      isKrAdmin: false,
    });
  }

  // 6. Compute Population Weight Rank (1 = highest priority)
  records.sort((a, b) => b.pop - a.pop);
  records.forEach((rec, idx) => {
    rec.rank = idx < 400 ? idx + 1 : Math.min(999, 400 + Math.floor((idx - 400) / 35));
  });

  // 7. Sort by (tzIdx, cc, en) to maximize LZ77/Gzip sliding-window compression
  records.sort(
    (a, b) => a.tzIdx - b.tzIdx || a.cc.localeCompare(b.cc) || a.en.localeCompare(b.en)
  );

  const cities = records.map((r) => [r.en, r.ko, r.cc, r.lat, r.lon, r.tzIdx, r.rank]);
  const payload = { tz: tzList, cities };
  const jsonText = JSON.stringify(payload);
  const gzipped6 = zlib.gzipSync(Buffer.from(jsonText, 'utf8'));
  const gzipped9 = zlib.gzipSync(Buffer.from(jsonText, 'utf8'), { level: 9 });

  fs.mkdirSync(path.dirname(OUT_JSON_PATH), { recursive: true });
  fs.writeFileSync(OUT_JSON_PATH, jsonText, 'utf8');

  const withKo = records.filter((r) => r.ko.length > 0).length;
  console.log(`[OfflineCities] Generated ${OUT_JSON_PATH}`);
  console.log(`  - Total cities/regions : ${cities.length.toLocaleString()} (KR admin/hubs: ${krCount}, Global: ${cities.length - krCount})`);
  console.log(`  - Korean Hangul labels : ${withKo.toLocaleString()}`);
  console.log(`  - IANA timezones       : ${tzList.length}`);
  console.log(`  - Raw JSON size        : ${(jsonText.length / 1024).toFixed(2)} KB`);
  console.log(`  - Gzip (level 6 / 9)   : ${(gzipped6.length / 1024).toFixed(2)} KB / ${(gzipped9.length / 1024).toFixed(2)} KB (target <= 400 KB)`);
}

buildDataset(DEFAULT_GEONAMES_DIR);

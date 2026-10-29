import { Solar } from 'lunar-javascript';
import { computeTimezoneAwareLunar } from './hexagramsData.js';

/**
 * 27 Mansions of Esoteric Sukuyo-kyo (밀교 숙요경 27숙 마스터 — 牛宿 제외 27숙 체계)
 * Order index 0..26 starting from 角宿 (각숙)
 */
export const SUKUYO_27 = [
  { idx: 0, hanja: '角', ko: '각숙', palace: '처녀궁·천칭궁 걸침(秤宮)', nakshatra: 'Chitra (치트라)', element: '木', animal: '교룡(蛟)', keyword: '품격·사교·분석·조화·심미안' },
  { idx: 1, hanja: '亢', ko: '항숙', palace: '천칭궁(秤宮)', nakshatra: 'Swati (스와티)', element: '金', animal: '용(龍)', keyword: '정의감·자존심·소신·독립·강직' },
  { idx: 2, hanja: '氐', ko: '저숙', palace: '천칭궁·전갈궁 걸침(秤·蝎宮)', nakshatra: 'Vishakha (비샤카)', element: '土', animal: '담비(貉)', keyword: '추진력·현실감각·결단·매력·권세' },
  { idx: 3, hanja: '房', ko: '방숙', palace: '전갈궁(蝎宮)', nakshatra: 'Anuradha (아누라다)', element: '日', animal: '토끼(兔)', keyword: '재복·귀인·화합·통찰·비밀유지' },
  { idx: 4, hanja: '心', ko: '심숙', palace: '전갈궁(蝎宮)', nakshatra: 'Jyeshtha (제슈타)', element: '月', animal: '여우(狐)', keyword: '카리스마·직관·용의주도·양면성·집중' },
  { idx: 5, hanja: '尾', ko: '미숙', palace: '사수궁(弓宮)', nakshatra: 'Mula (물라)', element: '火', animal: '호랑이(虎)', keyword: '일념·승부욕·탐구·전문성·우직함' },
  { idx: 6, hanja: '箕', ko: '기숙', palace: '사수궁(弓宮)', nakshatra: 'Purva Ashadha (푸르바 아샤다)', element: '水', animal: '표범(豹)', keyword: '자유분방·호탕·개척·솔직·행동력' },
  { idx: 7, hanja: '斗', ko: '두숙', palace: '사수궁·마갈궁 걸침(弓·磨宮)', nakshatra: 'Uttara Ashadha (우타라 아샤다)', element: '木', animal: '해태(獬)', keyword: '명예·영성·인내·지도력·대기만성' },
  // Note: 牛宿 (우수 / Abhijit) is omitted in the 27-Mansion Sukuyo wheel
  { idx: 8, hanja: '女', ko: '여숙', palace: '마갈궁(磨宮)', nakshatra: 'Shravana (슈라바나)', element: '土', animal: '박쥐(蝠)', keyword: '치밀·실무·성실·질서·자기관리' },
  { idx: 9, hanja: '虛', ko: '허숙', palace: '마갈궁·보병궁 걸침(磨·瓶宮)', nakshatra: 'Dhanishta (다니슈타)', element: '日', animal: '쥐(鼠)', keyword: '이상주의·감수성·통찰·복잡미묘·자존' },
  { idx: 10, hanja: '危', ko: '위숙', palace: '보병궁(瓶宮)', nakshatra: 'Shatabhisha (샤타비샤)', element: '月', animal: '제비(燕)', keyword: '독창성·호기심·변화·트렌드·직관' },
  { idx: 11, hanja: '室', ko: '실숙', palace: '보병궁·쌍어궁 걸침(瓶·魚宮)', nakshatra: 'Purva Bhadrapada (푸르바 바드라파다)', element: '火', animal: '돼지(猪)', keyword: '대담·스케일·실리·기획·추진' },
  { idx: 12, hanja: '壁', ko: '벽숙', palace: '쌍어궁(魚宮)', nakshatra: 'Uttara Bhadrapada (우타라 바드라파다)', element: '水', animal: '기린/물돼지(貐)', keyword: '학문·내실·참모·신뢰·포용력' },
  { idx: 13, hanja: '奎', ko: '규숙', palace: '쌍어궁·백양궁 걸침(魚·羊宮)', nakshatra: 'Revati (레바티)', element: '木', animal: '이리(狼)', keyword: '품위·이상·예술·순수·정신성' },
  { idx: 14, hanja: '婁', ko: '루숙', palace: '백양궁(羊宮)', nakshatra: 'Ashwini (아슈위니)', element: '金', animal: '개(狗)', keyword: '민첩·재치·봉사·의리·수완' },
  { idx: 15, hanja: '胃', ko: '위숙(胃)', palace: '백양궁(羊宮)', nakshatra: 'Bharani (바라니)', element: '土', animal: '꿩(雉)', keyword: '자립·야심·생명력·독자노선·강인함' },
  { idx: 16, hanja: '昴', ko: '묘숙', palace: '백양궁·금우궁 걸침(羊·牛宮)', nakshatra: 'Krittika (크리티카)', element: '日', animal: '닭(雞)', keyword: '지성·명예·언변·우아·비평안' },
  { idx: 17, hanja: '畢', ko: '필숙', palace: '금우궁(牛宮)', nakshatra: 'Rohini (로히니)', element: '月', animal: '까마귀(烏)', keyword: '안정·축적·묵직함·완고·풍요' },
  { idx: 18, hanja: '觜', ko: '자숙', palace: '금우궁·쌍자궁 걸침(牛·夫妻宮)', nakshatra: 'Mrigashira (므리가시라)', element: '火', animal: '원숭이(猴)', keyword: '지략·언변·신중·탐구·예리함' },
  { idx: 19, hanja: '參', ko: '삼숙', palace: '쌍자궁(夫妻宮)', nakshatra: 'Ardra (아르드라)', element: '水', animal: '유인원(猿)', keyword: '개혁·에너지·모험·파격·다재다능' },
  { idx: 20, hanja: '井', ko: '정숙', palace: '쌍자궁·거해궁 걸침(夫妻·蟹宮)', nakshatra: 'Punarvasu (푸나르바수)', element: '木', animal: '들개(犴)', keyword: '이성·체계·실무·논리·회복탄력성' },
  { idx: 21, hanja: '鬼', ko: '귀숙', palace: '거해궁(蟹宮)', nakshatra: 'Pushya (푸슈야)', element: '金', animal: '양(羊)', keyword: '포용·영감·자유혼·인덕·자비' },
  { idx: 22, hanja: '柳', ko: '류숙', palace: '거해궁(蟹宮)', nakshatra: 'Ashlesha (아슐레샤)', element: '土', animal: '노루(獐)', keyword: '집념·통찰·설득력·치밀·수호본능' },
  { idx: 23, hanja: '星', ko: '성숙', palace: '사자궁(獅子宮)', nakshatra: 'Magha (마가)', element: '日', animal: '말(馬)', keyword: '독창적리더십·자긍심·전통·품격·불굴' },
  { idx: 24, hanja: '張', ko: '장숙', palace: '사자궁(獅子宮)', nakshatra: 'Purva Phalguni (푸르바 팔구니)', element: '月', animal: '사슴(鹿)', keyword: '화려함·매력·주도권·연출력·관대함' },
  { idx: 25, hanja: '翼', ko: '익숙', palace: '사자궁·처녀궁 걸침(獅子·女宮)', nakshatra: 'Uttara Phalguni (우타라 팔구니)', element: '火', animal: '뱀(蛇)', keyword: '이상·완벽주의·국제감각·책임·정직' },
  { idx: 26, hanja: '軫', ko: '진숙', palace: '처녀궁(女宮)', nakshatra: 'Hasta (하스타)', element: '水', animal: '지렁이(蚓)', keyword: '섬세·정교·헌신·내면적강인함·기예' },
];

/**
 * Sukuyo-kyo Lunar Month Day-1 Starting Mansion Index (正室 二奎 三胃 四畢 五參 六鬼 七張 八角 九氐 十心 十一斗 十二虛)
 */
const LUNAR_MONTH_DAY1_SUKUYO_IDX = {
  1: 11, // 室
  2: 13, // 奎
  3: 15, // 胃
  4: 17, // 畢
  5: 19, // 參
  6: 21, // 鬼
  7: 24, // 張
  8: 0,  // 角
  9: 2,  // 氐
  10: 4, // 心
  11: 7, // 斗
  12: 9, // 虛
};

const SEVEN_LUMINARIES = [
  { day: 0, ko: '일요일', uyo: '일요(日曜 · 密/태양 ☉)' },
  { day: 1, ko: '월요일', uyo: '월요(月曜 · 莫/달 ☽)' },
  { day: 2, ko: '화요일', uyo: '화요(火曜 · 雲漢/화성 ♂)' },
  { day: 3, ko: '수요일', uyo: '수요(水曜 · 咥/수성 ☿)' },
  { day: 4, ko: '목요일', uyo: '목요(木曜 · 溫沒斯/목성 ♃)' },
  { day: 5, ko: '금요일', uyo: '금요(金曜 · 那頡/금성 ♀)' },
  { day: 6, ko: '토요일', uyo: '토요(土曜 · 雞緩/토성 ♄)' },
];

// 칠요-숙 길흉 특수일 (감로일·금강봉일·나찰일)
const KANRO_DAYS = { 0: '軫', 1: '畢', 2: '尾', 3: '柳', 4: '鬼', 5: '房', 6: '星' };
const KONGO_DAYS = { 0: '尾', 1: '女', 2: '壁', 3: '昴', 4: '井', 5: '張', 6: '亢' };
const RASETSU_DAYS = { 0: '胃', 1: '鬼', 2: '翼', 3: '參', 4: '氐', 5: '奎', 6: '柳' };

/**
 * Computes Sukuyo Mansion from a Gregorian Y/M/D date using timezone-accurate Lunar Month & Day
 * (preventing Beijing UTC+8 midnight New Moon shifts on KST UTC+9 dates).
 */
export function getSukuyoFromSolarYmd(year, month, day, utcOffset = 9) {
  const lunarTz = computeTimezoneAwareLunar(year, month, day, utcOffset);
  const { year: lunarYear, month: lunarMonth, day: lunarDay, isLeap } = lunarTz;

  const startIdx = LUNAR_MONTH_DAY1_SUKUYO_IDX[lunarMonth] ?? 11;
  const mansionIdx = (startIdx + (lunarDay - 1)) % 27;
  const mansion = SUKUYO_27[mansionIdx];

  const solar = Solar.fromYmd(year, month, day);
  const weekday = solar.getWeek(); // 0=Sun .. 6=Sat
  const luminary = SEVEN_LUMINARIES[weekday];
  const xiu28 = solar.getLunar().getXiu(); // 28수 일진수 참고 병기 전용 (27숙 본명숙 산출에는 미사용)

  const specialTags = [];
  if (KANRO_DAYS[weekday] === mansion.hanja) specialTags.push('감로일(甘露日 — 대길·성취·화합)');
  if (KONGO_DAYS[weekday] === mansion.hanja) specialTags.push('금강봉일(金剛峯日 — 강건·결단·제압길일)');
  if (RASETSU_DAYS[weekday] === mansion.hanja) specialTags.push('나찰일(羅刹日 — 흉일·신규착수 주의)');

  // 칠요능범(凌逼期間) 판정: 당해 음력월 초하루의 요일 기준 전통 숙요반 능범 구간 검사
  const day1Weekday = ((weekday - (lunarDay - 1)) % 7 + 70) % 7;
  const ryohitsuTriggerMap = {
    1: { triggerWeekdays: [1], range: [1, 16] },
    2: { triggerWeekdays: [6], range: [1, 14] },
    3: { triggerWeekdays: [4], range: [1, 12] },
    4: { triggerWeekdays: [2], range: [1, 10] },
    5: { triggerWeekdays: [0], range: [1, 8] },
    6: { triggerWeekdays: [5], range: [1, 6] },
    7: { triggerWeekdays: [2], range: [1, 17] },
    8: { triggerWeekdays: [0], range: [1, 15] },
    9: { triggerWeekdays: [5], range: [1, 13] },
    10: { triggerWeekdays: [3], range: [1, 11] },
    11: { triggerWeekdays: [0], range: [1, 9] },
    12: { triggerWeekdays: [5], range: [1, 7] },
  };
  const rCfg = ryohitsuTriggerMap[lunarMonth];
  const isRyohitsu =
    Boolean(rCfg) &&
    rCfg.triggerWeekdays.includes(day1Weekday) &&
    lunarDay >= rCfg.range[0] &&
    lunarDay <= rCfg.range[1];

  return {
    solarYmd: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    lunarYear,
    lunarMonth,
    lunarDay,
    isLeap,
    lunarLabel: `음력 ${lunarYear}년 ${isLeap ? '윤' : ''}${lunarMonth}월 ${lunarDay}일`,
    weekday,
    luminary,
    mansion,
    xiu28,
    specialTags,
    isRyohitsu,
  };
}

/**
 * Evaluates San-Ku-Hi-Ho (삼구비법 三九秘法) & Distance (근/중/원거리) & Roku-Gai (육해숙)
 */
export function evaluateSankuRelation(natalIdx, targetIdx) {
  const k = (targetIdx - natalIdx + 27) % 27;
  const circDist = Math.min(k, 27 - k); // 0..13
  const stepMod9 = k % 9;
  const roleNames = [
    { code: '명(命)', hanja: '命宿', pairGroup: '명·업·태(命業胎)', meaning: '동류·자아거울·숙명적 동질감 (일운: 본명일·신중·전환점)' },
    { code: '영(榮)', hanja: '榮宿', pairGroup: '영·친(榮親)', meaning: '번영·발전·상승·상호부조 대길 (일운: 발전·경사·확장 길일)' },
    { code: '쇠(衰)', hanja: '衰宿', pairGroup: '우·쇠(友衰)', meaning: '정서교감·취미공유·기력소모 주의 (일운: 휴식·내실·무리금물)' },
    { code: '안(安)', hanja: '安宿', pairGroup: '안·괴(安壞)', meaning: '내가 주도·안정권을 쥐나 마찰 잠재 (일운: 이동·정비·안정 유리, 자만 주의)' },
    { code: '위(危)', hanja: '危宿', pairGroup: '위·성(危成)', meaning: '긴장·자극·비즈니스적 실리와 변동 (일운: 돌발변수·안전·언행 주의)' },
    { code: '성(成)', hanja: '成宿', pairGroup: '위·성(危成)', meaning: '성취·결실·학업·계약 달성 (일운: 성사·합의·실익 길일)' },
    { code: '괴(壞)', hanja: '壞宿', pairGroup: '안·괴(安壞)', meaning: '강렬한 인력·파괴와 재건·압박 주의 (일운: 충돌·손재·무리한 결단 경계)' },
    { code: '우(友)', hanja: '友宿', pairGroup: '우·쇠(友衰)', meaning: '우호·교류·대인운 활성화 (일운: 사교·모임·협력 길일)' },
    { code: '친(親)', hanja: '親宿', pairGroup: '영·친(榮親)', meaning: '친애·배려·정신적 유대 대길 (일운: 화합·조력·평온 길일)' },
  ];

  let role = roleNames[stepMod9];
  if (k === 9) {
    role = {
      code: '업(業)',
      hanja: '業宿',
      pairGroup: '명·업·태(命業胎)',
      meaning: '전생·과거로부터 이어진 깊은 카르마 인연 (일운: 숙원 정리·책임 완수)',
    };
  } else if (k === 18) {
    role = {
      code: '태(胎)',
      hanja: '胎宿',
      pairGroup: '명·업·태(命業胎)',
      meaning: '미래지향·새 출발·잉태의 인연 (일운: 장기 구상·기획·준비)',
    };
  }

  let distanceLabel = '동숙/삼합축 (명·업·태 고유축)';
  if (k !== 0 && k !== 9 && k !== 18) {
    if (circDist >= 1 && circDist <= 4) {
      distanceLabel = `근거리(近距離 — 숙간 최단간격 ${circDist}숙: 일상 밀착·빠르고 직접적인 작용)`;
    } else if (circDist >= 5 && circDist <= 8) {
      distanceLabel = `중거리(中距離 — 숙간 최단간격 ${circDist}숙: 균형감·적당한 거리와 지속성)`;
    } else {
      distanceLabel = `원거리(遠距離 — 숙간 최단간격 ${circDist}숙: 시공을 초월한 간접·장기적 인연)`;
    }
  } else if (k === 0) {
    distanceLabel = '동일숙(0숙 간격 — 본명 동숙)';
  } else {
    distanceLabel = `삼구 정삼각축(9숙 간격 — 제${Math.floor(k / 9) + 1}구 기점숙)`;
  }

  const sankuTier = Math.floor(k / 9) + 1; // 제1구(본원), 제2구(업원), 제3구(태원)

  return {
    offsetForward: k,
    circDist,
    sankuTier,
    ...role,
    distanceLabel,
  };
}

export const sukuyoEngine = {
  defaultOptions: {
    partnerDate: '',
  },

  renderControls(container, options, updateOptions) {
    const partnerDate = options.partnerDate || '';
    const wrapper = document.createElement('div');
    wrapper.className = 'slot-panel';
    wrapper.innerHTML = `
      <div class="slot-header">
        <span class="slot-title">밀교 숙요경(宿曜經) 27숙 설정 — 기본: 본명숙 ↔ 점사일 일숙 + 선택: 상대방 궁합 비교</span>
      </div>
      <div class="slot-row slot-controls-row">
        <label class="field-inline">
          <span class="field-tag">궁합 비교 대상 양력 생년월일 (선택):</span>
          <input type="date" class="input-mono" data-field="partnerDate" value="${partnerDate}" />
        </label>
        <button type="button" class="btn-mono" data-action="clear-partner">비교 초기화</button>
      </div>
    `;

    wrapper.querySelector('[data-field="partnerDate"]').addEventListener('change', (e) => {
      updateOptions({ partnerDate: e.target.value || '' });
    });

    wrapper.querySelector('[data-action="clear-partner"]').addEventListener('click', () => {
      updateOptions({ partnerDate: '' });
    });

    container.appendChild(wrapper);
  },

  compute(ctx) {
    const nDp = ctx.natalSolar.ziResolution.dayPillarParts;
    const hDp = ctx.horarySolar.ziResolution.dayPillarParts;
    const nTz = ctx.natalSolar.nominalUtcOffset ?? ctx.natalSolar.utcOffset ?? 9;
    const hTz = ctx.horarySolar.nominalUtcOffset ?? ctx.horarySolar.utcOffset ?? 9;

    const natalSukuyo = getSukuyoFromSolarYmd(nDp.year, nDp.month, nDp.day, nTz);
    const targetDaySukuyo = getSukuyoFromSolarYmd(hDp.year, hDp.month, hDp.day, hTz);
    const dayRel = evaluateSankuRelation(natalSukuyo.mansion.idx, targetDaySukuyo.mansion.idx);
    const reverseDayRel = evaluateSankuRelation(targetDaySukuyo.mansion.idx, natalSukuyo.mansion.idx);

    // 육해숙(六害宿) 일운 점검 (칠요 + 삼구 위치 조합)
    const rokugaiChecks = [];
    if (dayRel.code === '명(命)' && targetDaySukuyo.weekday === 0) rokugaiChecks.push('명해숙(命害宿: 명일+일요일)');
    if (dayRel.code === '업(業)' && targetDaySukuyo.weekday === 1) rokugaiChecks.push('업해숙(業害宿: 업일+월요일)');
    if (dayRel.code === '위(危)' && targetDaySukuyo.weekday === 2) rokugaiChecks.push('의해숙(意害宿: 위일+화요일)');
    if (dayRel.code === '쇠(衰)' && targetDaySukuyo.weekday === 3) rokugaiChecks.push('사해숙(事害宿: 쇠일+수요일)');
    if (dayRel.code === '괴(壞)' && targetDaySukuyo.weekday === 4) rokugaiChecks.push('극해숙(克害宿: 괴일+목요일)');
    if (dayRel.code === '안(安)' && targetDaySukuyo.weekday === 6) rokugaiChecks.push('장해숙(障害宿: 안일+토요일)');

    const lines = [
      `숙요점성술 (宿曜占星術 / Esoteric Sukuyo 27 Lunar Mansions)`,
      `- 성별: ${ctx.genderLabel}`,
      ``,
      `[본명숙(本命宿) 산출 내역 — 출생 기준]`,
      `- 출생 양력 / 음력일: 양력 ${natalSukuyo.solarYmd} (자시 보정 반영) → ${natalSukuyo.lunarLabel}`,
      `- 출생 칠요 (요일 행성): ${natalSukuyo.luminary.ko} — ${natalSukuyo.luminary.uyo}`,
      `- 본명숙 (27숙 체계): [${natalSukuyo.mansion.hanja}宿 (${natalSukuyo.mansion.ko})] (27숙 순번 ${natalSukuyo.mansion.idx + 1}/27 | 참고 28수 일수: ${natalSukuyo.xiu28}宿)`,
      `- 소속 12궁 및 인도 나크샤트라 대응: ${natalSukuyo.mansion.palace} | Nakshatra: ${natalSukuyo.mansion.nakshatra}`,
      `- 숙 속성 및 성향 키워드: 칠요오행 [${natalSukuyo.mansion.element}] · 상징수 [${natalSukuyo.mansion.animal}] | 핵심 성향: ${natalSukuyo.mansion.keyword}`,
      ``,
      `[점사/타겟 일자 일숙(日宿) 및 삼구비법(三九秘法) 판정]`,
      `- 타겟 양력 / 음력일: 양력 ${targetDaySukuyo.solarYmd} → ${targetDaySukuyo.lunarLabel} (${targetDaySukuyo.luminary.ko} · ${targetDaySukuyo.luminary.uyo})`,
      `- 당일 일숙 (日宿): [${targetDaySukuyo.mansion.hanja}宿 (${targetDaySukuyo.mansion.ko})] (참고 28수 일수: ${targetDaySukuyo.xiu28}宿 | 당일 나크샤트라 대응: ${targetDaySukuyo.mansion.nakshatra})`,
      `- 삼구비법 관계 (본명숙[${natalSukuyo.mansion.ko}] = 命 기준): 당일 일숙은 [${dayRel.code} / ${dayRel.hanja}] (계열: ${dayRel.pairGroup}, 제${dayRel.sankuTier}구 +${dayRel.offsetForward}숙, 역방향 ${reverseDayRel.code})`,
      `- 원근 3거리 판정: ${dayRel.distanceLabel}`,
      `- 관계/일운 핵심 의미: ${dayRel.meaning}`,
      `- 능박(凌逼/칠요능범) 기간 여부: ${targetDaySukuyo.isRyohitsu ? '해당 [능박기간(凌逼期間) 내 일자 — 길흉 역전·경거망동 주의]' : '비해당 (정상 작용 구간)'}`,
      `- 당일 특수 길흉일 및 육해숙(六害): 특수일 [${targetDaySukuyo.specialTags.join(', ') || '평일(일반)'}] | 육해숙 [${rokugaiChecks.join(', ') || '해당 없음'}]`,
    ];

    // Optional Partner Compatibility Analysis if partnerDate is set
    const partnerDateStr = String(ctx.options?.partnerDate || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(partnerDateStr)) {
      const [py, pm, pd] = partnerDateStr.split('-').map(Number);
      const partnerSukuyo = getSukuyoFromSolarYmd(py, pm, pd, nTz);
      const meToPartner = evaluateSankuRelation(natalSukuyo.mansion.idx, partnerSukuyo.mansion.idx);
      const partnerToMe = evaluateSankuRelation(partnerSukuyo.mansion.idx, natalSukuyo.mansion.idx);

      lines.push(``);
      lines.push(`[상대방 궁합 비교 — 삼구비법 상호 관계]`);
      lines.push(
        `- 상대방 생년월일 및 본명숙: 양력 ${partnerSukuyo.solarYmd} (${partnerSukuyo.lunarLabel}, ${partnerSukuyo.luminary.ko}) → 본명숙 [${partnerSukuyo.mansion.hanja}宿 (${partnerSukuyo.mansion.ko})] (${partnerSukuyo.mansion.palace} / ${partnerSukuyo.mansion.nakshatra})`
      );
      lines.push(
        `- 삼구비법 궁합: [${meToPartner.pairGroup}] — 본인(${natalSukuyo.mansion.ko}) 기준 상대는 [${meToPartner.code}] / 상대(${partnerSukuyo.mansion.ko}) 기준 본인은 [${partnerToMe.code}]`
      );
      lines.push(`- 궁합 거리: ${meToPartner.distanceLabel}`);
      lines.push(`- 궁합 통변 요지: ${meToPartner.meaning}`);
    }

    // Also output the user's full 27-mansion San-Ku personal map so the AI has 100% lossless lookup!
    lines.push(``);
    lines.push(`[본명숙(${natalSukuyo.mansion.ko}) 기준 27숙 전체 삼구비법 배치표]`);
    const groupedMap = SUKUYO_27.map((_, step) => {
      const idx = (natalSukuyo.mansion.idx + step) % 27;
      const m = SUKUYO_27[idx];
      const r = evaluateSankuRelation(natalSukuyo.mansion.idx, idx);
      const distShort =
        step === 0 ? '본명' : step === 9 ? '업축' : step === 18 ? '태축' : r.circDist <= 4 ? '근' : r.circDist <= 8 ? '중' : '원';
      return `${r.code.slice(0, 1)}[${distShort}]:${m.ko}(${m.hanja})`;
    });
    lines.push(`- 제1구(본원 0~8): ${groupedMap.slice(0, 9).join(', ')}`);
    lines.push(`- 제2구(업원 9~17): ${groupedMap.slice(9, 18).join(', ')}`);
    lines.push(`- 제3구(태원 18~26): ${groupedMap.slice(18, 27).join(', ')}`);

    return lines.join('\n');
  },
};

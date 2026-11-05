/**
 * [02] 엘더 푸타크 룬 (Elder Futhark Runes — 24 Proto-Germanic Runes + Odin's Blank Wyrd)
 * Route: #/runes
 *
 * Includes:
 *  - Complete 24 Elder Futhark Master DB (ᚠ Fehu ~ ᛟ Othala) + #25 Blank Rune (□ Wyrd)
 *  - Exact Geometric Symmetry Law:
 *      * 15 Asymmetric Runes (Reversible: Brightstave 정방향 vs Merkstave 역방향)
 *      * 9 Symmetric Runes (Irreversible: Gebo, Hagalaz, Nauthiz, Isa, Jera, Eihwaz, Sowilo, Inguz, Dagaz)
 *      * +1 Blank Rune (Wyrd — Irreversible Void/Destiny)
 *  - 4 Canonical Rune Spreads:
 *      1) 오딘의 1룬 (Odin's Rune, 1)
 *      2) 노른의 3룬 (Three Norns: Urd / Verdandi / Skuld, 3)
 *      3) 룬 크로스 (Rune Cross, 5)
 *      4) 헤임달의 9룬 캐스팅 (Heimdall's Nine Worlds Cast, 9)
 *  - Blank Rune inclusion toggle & Per-position Manual Input UI
 */

import { createSeededRng } from '../core/entropy.js';
import { formatRitualTimestamp } from '../core/state.js';

export const RUNE_SPREADS = [
  {
    id: 'norns-3',
    nameKo: '노른의 3룬 — 울드·베르단디·스쿨드 (3룬)',
    nameEn: "Three Norns' Cast (Urd · Verdandi · Skuld)",
    positions: [
      { idx: 1, role: '울드 (Urðr — 과거·기원·이미 짜인 운명의 실)' },
      { idx: 2, role: '베르단디 (Verðandi — 현재·생성·지금 마주한 전환점)' },
      { idx: 3, role: '스쿨드 (Skuld — 미래·당위·치러야 할 업과 귀결)' },
    ],
  },
  {
    id: 'odin-1',
    nameKo: '오딘의 1룬 — 단일 핵심 신탁 (1룬)',
    nameEn: "Odin's Single Rune",
    positions: [
      { idx: 1, role: '오딘의 눈 (상황 전체를 관통하는 단일 비전과 즉답)' },
    ],
  },
  {
    id: 'cross-5',
    nameKo: '룬 크로스 — 5방위 십자 배열 (5룬)',
    nameEn: 'Five-Rune Nordic Cross',
    positions: [
      { idx: 1, role: '중앙 (질문자의 현재 위치와 핵심 과제)' },
      { idx: 2, role: '좌측·서방 (과거의 배경과 떠나보내는 흐름)' },
      { idx: 3, role: '우측·동방 (다가오는 조력 혹은 당면할 시험)' },
      { idx: 4, role: '하단·뿌리 (바꿀 수 없는 토대·무의식적 기반)' },
      { idx: 5, role: '상단·왕관 (최선의 돌파구 및 최종 성취 결과)' },
    ],
  },
  {
    id: 'heimdall-9',
    nameKo: '헤임달의 9룬 — 위그드라실 9세계 캐스팅 (9룬)',
    nameEn: "Heimdall's Nine Worlds Cast",
    positions: [
      { idx: 1, role: '1세계 미드가르드 (Midgard — 현실 세계와 외적 상황)' },
      { idx: 2, role: '2세계 아스가르드 (Asgard — 높은 이상·영적 질서·명분)' },
      { idx: 3, role: '3세계 바나하임 (Vanaheim — 풍요·감정·인간관계의 조화)' },
      { idx: 4, role: '4세계 요툰하임 (Jotunheim — 외부 저항·혼돈·거대한 시련)' },
      { idx: 5, role: '5세계 알프하임 (Alfheim — 지성·영감·명료한 통찰)' },
      { idx: 6, role: '6세계 스바르트알프하임 (Svartalfheim — 장인정신·숨은 기술·실리)' },
      { idx: 7, role: '7세계 무스펠하임 (Muspelheim — 열정·추진 동력·창조적 불꽃)' },
      { idx: 8, role: '8세계 니플하임 (Niflheim — 정체·무의식·얼어붙은 그림자)' },
      { idx: 9, role: '9세계 헬하임/위그드라실 축 (Helheim — 필연적 종결과 재생의 결론)' },
    ],
  },
];

// [number, glyph, nameEn, nameKo, protoGermanic, phoneme, reversible, aett, element, deity, runePoem, brightMeaning, merkMeaning]
const RUNE_RAW = [
  [
    1, 'ᚠ', 'Fehu', '페후', '*Fehu (가축·이동성 부)', 'F', true,
    "제1에트 프레이야의 에트 (1st Freyja's Aett · #1/8)", '불 (Fire) · 대지 (Earth)', '프레이야 (Freyja) · 프레이르 (Freyr)',
    '고대 노르웨이/앵글로색슨 룬 시: "재물(Feoh)은 모든 이에게 위안이나, 주님 앞에서 명예를 얻고자 한다면 마땅히 베풀고 순환시켜야 한다."',
    '유동적 재물·수익 창출, 에너지의 순환, 노력에 대한 정당한 물질적 보상, 새로운 사업·생계의 풍요로운 출발',
    '금전 손실·자원 고갈, 지나친 탐욕이나 인색함으로 인한 고립, 에너지를 잘못된 곳에 소진함, 물질적 집착 경계',
  ],
  [
    2, 'ᚢ', 'Uruz', '우루즈', '*Ūruz (야생 오록스 들소)', 'U', true,
    "제1에트 프레이야의 에트 (1st Freyja's Aett · #2/8)", '대지 (Earth) · 원초적 얼음과 불', '토르 (Thor) · 아우둠라 (Auðumbla)',
    '앵글로색슨 룬 시: "들소(Ur)는 거침없고 거대한 뿔을 지닌 사나운 짐승이니, 황무지를 누비며 불굴의 용기를 드러낸다."',
    '강인한 생명력과 체력 회복, 길들여지지 않은 원초적 추진력, 난관을 정면 돌파하는 용기, 잠재력의 육체적·현실적 구현',
    '기력 저하와 번아웃, 통제되지 않는 맹목적 고집·폭주, 좋은 기회를 눈앞에서 놓치는 유약함, 건강·의지력 점검 필요',
  ],
  [
    3, 'ᚦ', 'Thurisaz', '투리사즈', '*Þurisaz (서리 거인·가시)', 'TH (þ)', true,
    "제1에트 프레이야의 에트 (1st Freyja's Aett · #3/8)", '불 (Fire) · 뇌전', '토르 (Thor · 묠니르) · 로키',
    '앵글로색슨 룬 시: "가시(Þorn)는 날카로워 만지는 자마다 혹독히 찌르나, 그 울타리 안에 머무는 자에게는 강력한 방벽이 된다."',
    '묠니르의 돌파력과 경계 수호, 위협을 차단하는 방어적 결단, 정체된 장애물을 부수는 정화적 충격, 문턱 앞에서의 신중한 점검',
    '성급하고 충동적인 공격으로 인한 자해, 악의적 간섭·배신 노출, 방어기제 과잉으로 고립됨, 강압적 태도가 부르는 역풍',
  ],
  [
    4, 'ᚨ', 'Ansuz', '안수즈', '*Ansuz (아스 신족·오딘의 숨결)', 'A', true,
    "제1에트 프레이야의 에트 (1st Freyja's Aett · #4/8)", '공기 (Air)', '오딘 (Odin) · 브라기 (Bragi)',
    '앵글로색슨 룬 시: "입과 말씀(Os)은 모든 언어의 원천이자 지혜의 기둥이며, 현자들에게 위안과 축복을 내린다."',
    '영감 어린 언어·설득·계약·시험 합격, 스승이나 멘토의 귀한 조언, 신성한 직관과 신호(Omen) 수신, 지적인 각성',
    '오해와 의사소통 단절, 감언이설·속임수·정보 왜곡(로키의 그림자), 조언을 무시한 독단, 말실수나 계약 문구 누락 주의',
  ],
  [
    5, 'ᚱ', 'Raidho', '라이도', '*Raidō (수레·승마·여정)', 'R', true,
    "제1에트 프레이야의 에트 (1st Freyja's Aett · #5/8)", '공기 (Air) · 불 (Fire)', '토르 · 포르세티 (Forseti)',
    '앵글로색슨 룬 시: "수레 타기(Rad)는 전당 안에 앉은 이에게는 쉬워 보이나, 거친 길을 달리는 기수에게는 강인한 호흡의 여정이다."',
    '올바른 궤도로의 전진, 여행·이동·이직의 순조로운 진행, 우주적 리듬과 타이밍의 일치, 정당한 절차와 합리적 협상 타결',
    '일정 지연·교통 및 이동 차질, 방향 감각 상실, 잘못된 타이밍에 무리하게 밀어붙임, 경직된 고집으로 흐름과 엇박자가 남',
  ],
  [
    6, 'ᚲ', 'Kenaz', '케나즈', '*Kaunan / *Kenaz (소나무 횃불)', 'K / C', true,
    "제1에트 프레이야의 에트 (1st Freyja's Aett · #6/8)", '불 (Fire)', '헤임달 (Heimdall) · 프레이야 · 벨란드',
    '앵글로색슨 룬 시: "횃불(Cen)은 살아 있는 모든 이에게 밝고 찬란한 불꽃으로 알려져 있으니, 왕족들이 쉬는 밤의 홀을 환히 비춘다."',
    '어둠을 밝히는 명쾌한 통찰과 진실 규명, 예술적·기술적 장인정신의 개화, 열정의 점화, 문제의 핵심 해법 발견',
    '꺼져가는 열정과 창조적 고갈, 숨겨진 진실을 외면하는 맹목, 오만함이나 헛된 환상이 걷히며 겪는 냉혹한 각성',
  ],
  [
    7, 'ᚷ', 'Gebo', '게보', '*Gebō (선물·등가 교환)', 'G', false,
    "제1에트 프레이야의 에트 (1st Freyja's Aett · #7/8)", '공기 (Air)', '오딘 · 게피온 (Gefjon)',
    '앵글로색슨 룬 시: "선물(Gyfu)은 관대한 이에게는 영예와 품격이 되며, 의지할 곳 없는 이에게는 생계와 연대의 기둥이 된다."',
    '[정역 불변 — 빛의 발현] 상호 존중에 기초한 동등한 파트너십·결혼·동업·계약 성사, 주고받음의 완벽한 균형, 귀한 호의와 선물 | [그림자 경계] 부채감을 남기는 과도한 희생이나 대가성 거래, 독립성을 잃은 의존 경계',
    '',
  ],
  [
    8, 'ᚹ', 'Wunjo', '운조', '*Wunjō (기쁨·조화·깃발)', 'W / V', true,
    "제1에트 프레이야의 에트 (1st Freyja's Aett · #8/8)", '대지 (Earth) · 공기 (Air)', '오딘 · 프레이르',
    '앵글로색슨 룬 시: "기쁨(Wynn)은 고통과 슬픔을 이겨내고 공동체의 번영과 안식을 일궈낸 자가 누리는 영광이다."',
    '소원 성취와 깊은 정서적 만족, 팀·가족·연인 간의 화목한 결속, 긴 노력 끝에 찾아오는 평화와 축하할 결실',
    '불화와 소외감, 기쁨이 지연되는 실망감, 현실 도피적 낙관주의나 허영, 공동체 내부의 갈등 봉합 필요',
  ],
  [
    9, 'ᚺ', 'Hagalaz', '하갈라즈', '*Hagalaz (우박·원초적 결정체)', 'H', false,
    "제2에트 하갈의 에트 (2nd Hagal's Aett · #1/8)", '얼음 (Ice) · 물 (Water)', '헬 (Hel) · 이미르 (Ymir) · 울르드',
    '앵글로색슨 룬 시: "우박(Hægl)은 하늘 높이 소용돌이치며 쏟아지는 가장 흰 곡식 알갱이니, 바람에 휘몰아친 뒤 마침내 생명수로 녹아내린다."',
    '[정역 불변 — 빛의 발현] 낡고 부패한 틀을 단숨에 깨뜨리는 불가항력적 자연재해·외부 충격, 위기 뒤의 근원적 정화와 해방(우박이 녹아 봄물이 됨) | [그림자 경계] 통제 불가능한 돌발 변수·파탄·계획 백지화에 대한 저항 금지 및 유연한 대피 권고',
    '',
  ],
  [
    10, 'ᚾ', 'Nauthiz', '나우티즈', '*Nauðiz (결핍·필연의 마찰불)', 'N', false,
    "제2에트 하갈의 에트 (2nd Hagal's Aett · #2/8)", '불 (Need-Fire 마찰불)', '노른 삼여신 (Norns: Urd·Verdandi·Skuld)',
    '앵글로색슨 룬 시: "결핍과 역경(Nyd)은 가슴을 무겁게 죄어오나, 미리 깨닫고 대비하는 자에게는 도리어 구원과 자립의 불씨가 된다."',
    '[정역 불변 — 빛의 발현] 결핍이 발명을 낳는 내적 단련, 생존 본능과 인내심으로 핵심만 남기는 절제, 필연적 시련을 통한 성숙 | [그림자 경계] 조급증, 궁핍감에 사로잡힌 자책과 강박, 무리한 욕심으로 스스로 올가미를 죄는 행위 주의',
    '',
  ],
  [
    11, 'ᛁ', 'Isa', '이사', '*Īsaz (얼음·정지·응축)', 'I', false,
    "제2에트 하갈의 에트 (2nd Hagal's Aett · #3/8)", '얼음 (Ice) · 물 (Water)', '스카디 (Skaði) · 베르겔미르',
    '앵글로색슨 룬 시: "얼음(Is)은 지극히 차갑고 미끄러우며 유리처럼 투명하게 빛나니, 물로 빚어진 가장 맑은 보석 바닥이다."',
    '[정역 불변 — 빛의 발현] 의도적인 멈춤과 휴지기, 감정적 동요를 가라앉히는 냉철한 자아 확립, 봄이 올 때까지 에너지를 보존하는 집중 | [그림자 경계] 냉담함과 정서적 단절, 장기 교착·동결 상태, 얇은 살얼음판을 무모하게 건너는 위험',
    '',
  ],
  [
    12, 'ᛃ', 'Jera', '예라', '*Jēran (풍년·사계절의 수확)', 'J / Y', false,
    "제2에트 하갈의 에트 (2nd Hagal's Aett · #4/8)", '대지 (Earth)', '프레이르 (Freyr) · 시프 (Sif)',
    '앵글로색슨 룬 시: "풍년(Ger)은 인류의 희망이니, 대지가 거룩한 섭리에 따라 익은 곡식과 풍성한 열매를 내어주는 계절의 순환이다."',
    '[정역 불변 — 빛의 발현] 뿌린 대로 거두는 인과응보의 풍성한 수확, 자연스러운 시간 주기의 도래(통상 1년 주기), 성실한 노력의 합당한 결실 | [그림자 경계] 계절을 앞당기려는 조급함 금물, 파종 없이 수확만 바라는 요행수 경계',
    '',
  ],
  [
    13, 'ᛇ', 'Eihwaz', '에이와즈', '*Īhwaz / *Eihwaz (주목·세계수 축)', 'EI / Æ', false,
    "제2에트 하갈의 에트 (2nd Hagal's Aett · #5/8)", '사원소 통합 (Yggdrasil Axis)', '울르 (Ullr) · 오딘 · 헬',
    '앵글로색슨 룬 시: "주목(Eoh)은 겉껍질은 거칠되 대지 깊숙이 뿌리내린 불멸의 나무이니, 불길을 견디는 화톳불의 수호자다."',
    '[정역 불변 — 빛의 발현] 삶과 죽음·하늘과 지하를 잇는 세계수 위그드라실의 척추, 흔들리지 않는 지구력과 영적 보호, 죽고 다시 태어나는 입문적 전환 | [그림자 경계] 끝내야 할 과거에 매달리는 미련, 깊은 실존적 불안이나 방향 유예',
    '',
  ],
  [
    14, 'ᛈ', 'Perthro', '페르트로', '*Perþō (주사위 컵·운명의 우물)', 'P', true,
    "제2에트 하갈의 에트 (2nd Hagal's Aett · #6/8)", '물 (Water)', '프리가 (Frigg) · 노른 삼여신 (미미르의 우물)',
    '앵글로색슨 룬 시: "주사위 잔(Peorð)은 전사들이 연회장에 함께 모여 기꺼이 운명을 시험하며 웃음을 나누는 신비의 놀이이다."',
    '숨겨진 비밀의 발각, 미지의 행운과 공시성(Synchronicity), 잠재의식·오컬트 직관의 개화, 운명의 주사위를 현명하게 받아들임',
    '불쾌한 비밀 폭로, 사행성 도박·요행수에 의한 손실, 예측 불가능한 변수에 대한 집착과 실망, 숨은 함정 경계',
  ],
  [
    15, 'ᛉ', 'Algiz', '알기즈', '*Algiz (엘크 사슴뿔·수호의 사초)', 'Z / -R', true,
    "제2에트 하갈의 에트 (2nd Hagal's Aett · #7/8)", '공기 (Air) · 불 (Fire)', '헤임달 (Heimdall) · 발키리 (Valkyries)',
    '앵글로색슨 룬 시: "엘크 사초(Eolh-secg)는 늪지에 자라며 다가오는 적의 피를 흘리게 하나니, 손을 뻗어 수호령과 연결된 자를 지킨다."',
    '강력한 영적·현실적 수호 결계, 위험을 미리 감지하는 헤임달의 경계심, 안전한 피난처와 신뢰할 수 있는 우군 확보',
    '방어망의 균열과 무방비 노출, 타인에게 이용당하거나 경계선을 침범당함, 거짓 안전감이나 건강·보안 취약점 점검',
  ],
  [
    16, 'ᛊ', 'Sowilo', '소윌로', '*Sōwilō (태양·승리의 번개)', 'S', false,
    "제2에트 하갈의 에트 (2nd Hagal's Aett · #8/8)", '불 (Fire)', '솔 (Sól) · 발드르 (Baldr)',
    '앵글로색슨 룬 시: "태양(Sigel)은 바다를 건너는 항해자들의 변함없는 등불이니, 어두운 파도를 헤치고 뭍으로 인도하는 소망이다."',
    '[정역 불변 — 빛의 발현] 압도적 승리와 성공, 생명력·명예·자존감의 최고조 발현, 안개를 걷어내는 명료한 진실과 치유 광명 | [그림자 경계] 과열과 탈진(번아웃), 모든 것을 태워버리는 오만함과 독선적 과시 주의',
    '',
  ],
  [
    17, 'ᛏ', 'Tiwaz', '티와즈', '*Tīwaz (티르 신·북극성·정의의 창)', 'T', true,
    "제3에트 티르의 에트 (3rd Tyr's Aett · #1/8)", '공기 (Air)', '티르 (Týr — 펜리르를 묶기 위해 오른팔을 바친 법과 명예의 신)',
    '앵글로색슨 룬 시: "티르(Tir)는 밤하늘에서 결코 길을 잃지 않는 북극성의 표지이니, 군주들에게 신의를 지키는 불멸의 영광이다."',
    '정의로운 승리와 법적·공식적 승소, 대의를 위한 숭고한 결단과 자기 규율, 흔들리지 않는 북극성 같은 목표 의식과 리더십',
    '불공정한 판결이나 명분 상실, 비겁한 타협과 열정 고갈, 의미 없는 소모적 투쟁이나 헛된 자기희생 경계',
  ],
  [
    18, 'ᛒ', 'Berkano', '베르카노', '*Berkanan (자작나무 여신·탄생)', 'B', true,
    "제3에트 티르의 에트 (3rd Tyr's Aett · #2/8)", '대지 (Earth) · 물 (Water)', '프리가 (Frigg) · 베르흐타 (Berchta) · 대지모신 네르투스',
    '앵글로색슨 룬 시: "자작나무(Beorc)는 열매 없이도 새순을 틔워 울창한 가지로 자라나니, 봄의 숲에서 가장 아름답게 하늘에 닿는다."',
    '새로운 생명·프로젝트의 잉태와 탄생, 모성적 돌봄과 치유, 가정의 평안과 점진적이고 유기적인 성장',
    '성장의 정체나 초기 계획의 유산, 가족·가정 내 갈등과 과잉보호, 불안감으로 인해 새싹을 틔우지 못함',
  ],
  [
    19, 'ᛖ', 'Ehwaz', '에와즈', '*Ehwaz (쌍둥이 준마·신뢰의 동행)', 'E', true,
    "제3에트 티르의 에트 (3rd Tyr's Aett · #3/8)", '대지 (Earth) · 공기 (Air)', '오딘의 팔족마 슬레이프니르 · 프레이르',
    '앵글로색슨 룬 시: "준마(Eh)는 전사들 앞에서 귀족들의 기쁨이니, 말굽을 맞추어 달리며 불안한 이들에게 든든한 위안을 준다."',
    '기수와 명마처럼 호흡이 맞는 충실한 파트너십·팀워크, 순조로운 이사·이직·전환, 상호 신뢰를 통한 빠른 진전',
    '파트너와의 불협화음과 불신, 어쩔 수 없이 멈춰 선 이동(정당하지 않은 조급함은 아님 — 잠시 고삐를 늦출 때), 잘못된 동업 경계',
  ],
  [
    20, 'ᛗ', 'Mannaz', '만나즈', '*Mannaz (인간·자아·인류 공동체)', 'M', true,
    "제3에트 티르의 에트 (3rd Tyr's Aett · #4/8)", '공기 (Air)', '헤임달 (인류 계급의 시조 Ríg) · 오딘(후긴과 무닌)',
    '앵글로색슨 룬 시: "인간(Man)은 사랑하는 벗들 속에서 기쁨을 누리나, 필멸의 육신은 언젠가 대지로 돌아감을 기억해야 한다."',
    '이성적 성찰과 객관적 자기 인식, 사회적 협력 네트워크와 지성적 연대, 편견 없는 공정한 판단과 인도주의적 태도',
    '자기기만과 아집, 타인에게 책임을 전가하거나 사회적 고립을 자초함, 내부의 적이 곧 자기 자신임을 직시해야 함',
  ],
  [
    21, 'ᛚ', 'Laguz', '라구즈', '*Laguz (물·바다·무의식의 조류)', 'L', true,
    "제3에트 티르의 에트 (3rd Tyr's Aett · #5/8)", '물 (Water)', '뇨르드 (Njörðr) · 네르투스 (Nerthus)',
    '앵글로색슨 룬 시: "바다(Lagu)는 뭍사람들에게 끝없어 보이나니, 거친 파도가 뱃전을 때리고 고삐 풀린 바다마가 요동친다."',
    '유연한 수용성과 깊은 직관력, 감정의 정화와 예술적 상상력, 억지로 거스르지 않고 물결을 타며 얻는 자연스러운 통과',
    '감정의 범람과 혼란, 환각·중독·우유부단함으로 방향 상실, 자신의 역량을 넘어서는 깊은 수렁에 빠짐을 경계',
  ],
  [
    22, 'ᛜ', 'Inguz', '잉구즈', '*Ingwaz (잉 신의 씨앗·응축된 잠재력)', 'NG', false,
    "제3에트 티르의 에트 (3rd Tyr's Aett · #6/8)", '대지 (Earth) · 물 (Water)', '잉-프레이르 (Yngvi-Freyr)',
    '앵글로색슨 룬 시: "잉(Ing)은 동방 데인족 사이에서 처음 모습을 드러낸 뒤 바다 너머로 수레를 몰고 떠났으나, 영웅들은 그의 이름을 간직했다."',
    '[정역 불변 — 빛의 발현] 땅속 씨앗처럼 조용히 무르익는 내부 숙성과 완결, 한 단계를 완전히 마무리 짓고 다음 도약을 준비하는 해방과 다산성 | [그림자 경계] 아직 숙성이 덜 된 상태에서 껍질을 억지로 깨뜨리는 조기 노출 주의, 에너지 분산 방지',
    '',
  ],
  [
    23, 'ᛞ', 'Dagaz', '다가즈', '*Dagaz (여명·낮·극적 돌파)', 'D', false,
    "제3에트 티르의 에트 (3rd Tyr's Aett · #7/8)", '불 (Fire) · 공기 (Air)', '헤임달 (새벽의 파수꾼) · 다그르 (Dagr)',
    '앵글로색슨 룬 시: "낮(Dæg)은 창조주의 영광스러운 사자이자 주님의 빛이니, 빈부귀천을 막론하고 모든 이에게 희망과 기쁨의 새벽을 연다."',
    '[정역 불변 — 빛의 발현] 기나긴 어둠을 단숨에 반전시키는 여명의 돌파구(Quantum Leap), 양극단의 합일과 의식의 완전한 각성, 180도 국면 전환 | [그림자 경계] 눈부신 빛에 취해 현실적 세부 마무리를 놓치는 부주의 경계',
    '',
  ],
  [
    24, 'ᛟ', 'Othala', '오탈라', '*Ōþalan (조상의 유산·본향·세습 토지)', 'O', true,
    "제3에트 티르의 에트 (3rd Tyr's Aett · #8/8)", '대지 (Earth)', '오딘 · 조상 수호령 (Ancestral Disir)',
    '앵글로색슨 룬 시: "본향과 세습지(Eðel)는 모든 사람에게 지극히 소중하나니, 그 땅에서 정의와 도리를 지킬 때 비로소 평안과 번영을 누린다."',
    '부동산·가업·장기 자산 등 견고한 기반 확립, 가문·전통·축적된 전문성으로부터 물려받는 유무형의 유산, 진정한 안식처 귀환',
    '낡은 관습과 혈연·기득권에 발목 잡힘, 유산·재산권 분쟁, 뿌리 없는 부유감이나 배타적 폐쇄성 탈피 필요',
  ],
  [
    25, '□', 'Wyrd', '위르드 (오딘의 블랭크 룬)', 'Wyrd / Ørlog (근원 운명·공백)', '∅ (무음)', false,
    '에트 초월 ( 현대 블룸 전통 추가 25번째 공백 룬 · 선택적 운용 )', '공 (Void · 무한 가능성)', '오딘 & 노른 삼여신 (위르드의 거미줄)',
    '근현대 룬 전승: "아직 문자조차 새겨지지 않은 백지 상태의 돌이니, 인간의 예측을 넘어선 절대적 미지와 카르마의 백지수표다."',
    '[정역 불변 — 미지의 운명] 알 수 없는 영역에 대한 겸허한 신뢰(Leap of Faith), 과거 업보(Ørlog)의 총결산이자 스스로 새로 써 내려가야 할 백지장 운명, 통제 집착을 내려놓을 때 열리는 기적',
    '',
  ],
];

export const RUNE_MASTER_DB = RUNE_RAW.map(
  ([
    number,
    glyph,
    nameEn,
    nameKo,
    protoGermanic,
    phoneme,
    reversible,
    aett,
    element,
    deity,
    runePoem,
    brightMeaning,
    merkMeaning,
  ]) => ({
    number,
    code: number === 25 ? 'RUNE-25-WYRD' : `RUNE-${String(number).padStart(2, '0')}`,
    glyph,
    nameEn,
    nameKo,
    protoGermanic,
    phoneme,
    reversible,
    aett,
    aettShort: number === 25 ? 'Wyrd' : number <= 8 ? '1st Freyja' : number <= 16 ? '2nd Hagal' : '3rd Tyr',
    element,
    deity,
    runePoem,
    brightMeaning,
    merkMeaning,
  })
);

function analyzeRuneCastDistribution(castRunes) {
  const aettCounts = { '1st Freyja': 0, '2nd Hagal': 0, '3rd Tyr': 0, Wyrd: 0 };
  let brightCount = 0;
  let merkCount = 0;
  let irrevCount = 0;

  castRunes.forEach((r) => {
    aettCounts[r.aettShort] = (aettCounts[r.aettShort] || 0) + 1;
    if (!r.reversible) irrevCount += 1;
    else if (r.isReversed) merkCount += 1;
    else brightCount += 1;
  });

  const dominantAett = Object.entries(aettCounts)
    .filter(([k]) => k !== 'Wyrd')
    .sort((a, b) => b[1] - a[1])[0];

  const aettMeaningMap = {
    '1st Freyja': '물질적 기반·생존력·일상 관계망 구축 (1st Aett 우세)',
    '2nd Hagal': '운명적 시련·내면 변용·불가항력적 재편 (2nd Aett 우세)',
    '3rd Tyr': '사회적 대의·공동체 성취·영적 유산 완성 (3rd Aett 우세)',
  };

  return [
    `- 3에트(Aettir) 분포: 제1 프레이야 에트 ${aettCounts['1st Freyja']}개 | 제2 하갈 에트 ${aettCounts['2nd Hagal']}개 | 제3 티르 에트 ${aettCounts['3rd Tyr']}개${
      aettCounts.Wyrd > 0 ? ` | 블랭크 위르드(Wyrd) ${aettCounts.Wyrd}개` : ''
    } → 중심 기류: ${aettMeaningMap[dominantAett[0]]}`,
    `- 정·역·대칭 구조: 정방향(Brightstave) ${brightCount}개 | 역방향(Merkstave) ${merkCount}개 | 정역 불변 대칭룬(Irreversible) ${irrevCount}개`,
  ];
}

export function evaluateRunes(context = {}, meta = {}) {
  const {
    seed = 'IF4E-RUNE',
    ritualTimestamp = { date: '', time: '' },
    question = '',
    config = {},
  } = context;

  const reversalsEnabled = Boolean(config.reversalsEnabled);
  const spreadId = config.spreadId || 'norns-3';
  const spread = RUNE_SPREADS.find((s) => s.id === spreadId) || RUNE_SPREADS[0];
  const includeBlank = Boolean(config.includeBlank);
  const activePool = includeBlank ? RUNE_MASTER_DB : RUNE_MASTER_DB.slice(0, 24);
  const count = spread.positions.length;

  const rng = createSeededRng(seed, `runes-${spread.id}-${includeBlank ? '25' : '24'}`);
  const tsFormatted = formatRitualTimestamp(ritualTimestamp);

  const rawSelection = rng.drawUnique(activePool, count).map((rune) => ({
    rune,
    isReversed: reversalsEnabled && rune.reversible ? rng.nextBool(0.5) : false,
  }));

  const castRunes = rawSelection.map(({ rune, isReversed }, idx) => {
    const pos = spread.positions[idx];
    const staveState = !rune.reversible
      ? '정역 불변 (Irreversible — 점대칭 문양 / 주변 룬 맥락으로 양면 판독)'
      : isReversed
      ? '머크스타브 (Merkstave · 역방향 ↓ — 비대칭 15룬 그림자/차단 발현)'
      : '브라이트스타브 (Brightstave · 정방향 ↑ — 비대칭 15룬 순기능 발현)';

    const activeMeaning = !rune.reversible
      ? rune.brightMeaning
      : isReversed
      ? rune.merkMeaning
      : rune.brightMeaning;

    return {
      ...rune,
      isReversed,
      positionIndex: pos.idx,
      positionRole: pos.role,
      staveState,
      activeMeaning,
      label: `${rune.nameEn.toUpperCase()}${isReversed ? ' ↓' : !rune.reversible ? ' ◇' : ''}`,
    };
  });

  const summaryLines = analyzeRuneCastDistribution(castRunes);

  const detailLines = castRunes.map((r) => {
    const dualRef = r.reversible
      ? `정방향(Bright): ${r.brightMeaning} / 역방향(Merk): ${r.merkMeaning}`
      : r.brightMeaning;
    return [
      `[#${r.positionIndex} · ${r.positionRole}]: ${r.glyph} ${r.nameKo} (${r.nameEn} · 고대 게르만어 ${r.protoGermanic}) | 음가: [${r.phoneme}]`,
      `  ├─ 정·역 위상: ${r.staveState}`,
      `  ├─ 소속 에트 / 원소 / 신격: ${r.aett} | 원소: ${r.element} | 신격: ${r.deity}`,
      `  ├─ 고대 룬 시(Rune Poem) 원전 상징: ${r.runePoem}`,
      `  └─ 핵심 점술 의미: ${r.activeMeaning} (전체 스펙트럼 참조 — ${dualRef})`,
    ].join('\n');
  });

  const serial = meta.serial || 'ORACLE-WESTERN-02';
  const titleKo = meta.titleKo || '엘더 푸타크 룬';
  const titleEn = meta.titleEn || 'Elder Futhark Runes';

  const rawLines = [
    `[IF4EVER ORACLE TELEMETRY // ${serial}. ${titleKo} (${titleEn})]`,
    `- 질문(Question): ${String(question ?? '').trim() || '(미지정 — 운명의 거미줄 위르드 전반 통찰)'}`,
    `- 점사 시각(Ritual Timestamp): ${tsFormatted}`,
    `- 캐스팅 배열법(Spread): ${spread.nameKo} [${spread.nameEn}] | 룬 주머니 구성: ${
      includeBlank ? '25룬 체제 (정통 24 엘더 푸타크 + 오딘의 블랭크 룬 Wyrd)' : '정통 24 엘더 푸타크 체제 (고대 게르만 원전 규격)'
    }`,
    `- 작동 모드 & 재현 시드(Seed): 디지털 리추얼 CSPRNG 캐스팅 (Digital Sortilege) | Seed=${rng.seed} (PRNG Digest: 0x${rng.fingerprint})`,
    `- 역방향(Merkstave) 옵션: ${reversalsEnabled ? 'ON (비대칭 15룬 역방향 활성)' : 'OFF (정방향 전용 — 기본값)'}`,
    '',
    '[1. 에트(Aettir) 세력 및 정·역·대칭 기하학 요약]',
    ...summaryLines,
    '',
    '[2. 포지션별 엘더 푸타크 룬 마스터 DB 무손실 명세 (유니코드 · 음가 · 대칭성 · 룬 시 · 신탁)]',
    ...detailLines,
  ];

  return {
    engineId: 'runes',
    serial,
    titleKo,
    titleEn,
    category: meta.category || 'ORACLE (WESTERN)',
    seed: rng.seed,
    fingerprint: rng.fingerprint,
    timestamp: tsFormatted,
    reversalsEnabled,
    visualPayload: {
      type: '3d',
      simType: 'runes',
      simData: {
        runes: castRunes.map((r) => ({
          glyph: r.glyph,
          label: r.label,
          name: `${r.nameKo} (${r.nameEn})`,
          isReversed: r.isReversed,
        })),
        seed: rng.seed,
      },
    },
    rawText: rawLines.join('\n'),
  };
}

export function renderRunesSlot(slotEl, { config, setConfig, onRecompute }) {
  const spreadId = config.spreadId || 'norns-3';
  const spread = RUNE_SPREADS.find((s) => s.id === spreadId) || RUNE_SPREADS[0];
  const includeBlank = Boolean(config.includeBlank);
  const reversalsEnabled = Boolean(config.reversalsEnabled);

  const spreadOpts = RUNE_SPREADS.map(
    (s) => `<option value="${s.id}" ${s.id === spread.id ? 'selected' : ''}>${s.nameKo}</option>`
  ).join('');

  slotEl.innerHTML = `
    <div class="slot-panel">
      <div class="slot-controls-row">
        <label class="field-inline">
          <span class="field-tag">룬 캐스팅 배열법:</span>
          <select id="select-rune-spread" class="input-mono">${spreadOpts}</select>
        </label>
        <label class="checkbox-square">
          <input type="checkbox" id="chk-rune-reversals" ${reversalsEnabled ? 'checked' : ''} />
          <span>역방향(Merkstave) 허용</span>
        </label>
        <label class="checkbox-square">
          <input type="checkbox" id="chk-rune-blank" ${includeBlank ? 'checked' : ''} />
          <span>□ 오딘의 블랭크 룬(Wyrd · 25번째 공백 룬) 포함</span>
        </label>
      </div>
    </div>
  `;

  slotEl.querySelector('#select-rune-spread')?.addEventListener('change', (e) => {
    setConfig({ spreadId: e.target.value }, 'runes-spread');
    onRecompute(true);
  });

  slotEl.querySelector('#chk-rune-reversals')?.addEventListener('change', (e) => {
    setConfig({ reversalsEnabled: e.target.checked }, 'runes-reversals');
    onRecompute(true);
  });

  slotEl.querySelector('#chk-rune-blank')?.addEventListener('change', (e) => {
    setConfig({ includeBlank: e.target.checked }, 'runes-blank');
    onRecompute(true);
  });
}

export const runesEngine = {
  id: 'runes',
  defaultOptions: {
    spreadId: 'norns-3',
    reversalsEnabled: false,
    includeBlank: false,
  },
  evaluate: evaluateRunes,
  renderSlot: renderRunesSlot,
};

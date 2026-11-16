import { initEntropyCollector } from './core/entropy.js';
import {
  detectGpsLocation,
  findPresetCityById,
  KOREA_CITIES,
  preloadOfflineCityDb,
  resolveIanaUtcOffset,
  searchOfflineCities,
  WORLD_CITIES,
} from './core/geo.js';
import {
  CATEGORY_SUBTITLES,
  CITY_NAMES_EN,
  formatGeoLabel,
  getEngineCodeLabel,
  getEngineSchool,
  localizeSlotDOM,
} from './core/i18n.js';
import {
  buildMultiSystemBundlePayload,
  buildPromptPayload,
  copyToClipboard,
  PROMPT_PRESETS,
} from './core/promptBuilder.js';
import {
  getCurrentRoute,
  initRouter,
  navigate,
  updateDocumentSeoMeta,
} from './core/router.js';
import { installProductionInspectionGuard } from './core/securityGuard.js';
import {
  calculateSolarTime,
  formatOffsetSeconds,
  formatUtcOffset,
  parseDateAndTimeStrings,
} from './core/solarTime.js';
import {
  clearCart,
  deleteProfileById,
  getEngineOptions,
  getState,
  isInCart,
  loadProfileById,
  moveCartItem,
  refreshHoraryNow,
  removeFromCart,
  rollNewSeed,
  saveCurrentProfile,
  setCartDrawerOpen,
  setControlsCollapsed,
  setDirectoryFilter,
  setGeoInputMode,
  setSeedValue,
  setVisualStageCollapsed,
  subscribe,
  toggleCartItem,
  toggleLanguage,
  updateEngineOptions,
  updateGeoConfig,
  updatePromptConfig,
  updateTimeConfig,
} from './core/state.js';
import {
  computeEngineOutput,
  computeEngineResult,
  getAllEngines,
  getEngineById,
} from './engines/index.js';
import {
  clampFreeCardCount,
  getTarotFreeRevealedIndices,
  normalizeFreeLabels,
  setAllTarotFreeCardsRevealed,
  setTarotFreeCardRevealed,
} from './engines/tarot.js';
import {
  castTokens,
  reset3DCamera,
  rollAstragaloi,
  rollAstrodice,
  rollLiuyaoCoins,
  spinMeihuaLuopan,
  splitYarrowStalks,
} from './visual/procedural3D.js';
import {
  closeCardZoomModal,
  renderCardStage,
  renderGeomancyShieldSVG,
} from './visual/svgForge.js';
import {
  resetBoardEditorMode,
  setBoardToastHandler,
  syncBoardRouteView,
} from './board/boardView.js';

let toastTimer = null;
function showToast(message) {
  const el = document.getElementById('toast-bar');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('is-visible');
  }, 2200);
}

/**
 * Computes active Row-1 solar readout for live display in the control bar.
 */
function getActiveBasisSolarSnapshot(state) {
  const activeTime = state.timeBasis === 'natal' ? state.natal : state.horary;
  const parts = parseDateAndTimeStrings(activeTime.date, activeTime.time);
  const effectiveUtcOffset = state.geo.ianaTz
    ? resolveIanaUtcOffset(state.geo.ianaTz, activeTime.date, activeTime.time, state.geo.utcOffset)
    : state.geo.utcOffset;
  return calculateSolarTime({
    ...parts,
    latitude: state.geo.latitude,
    longitude: state.geo.longitude,
    utcOffset: effectiveUtcOffset,
    useTrueSolarTime: state.useTrueSolarTime,
    ziHourMode: state.ziHourMode,
  });
}

function isPlainLeftClick(e) {
  return (
    e.button === 0 &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.shiftKey &&
    !e.altKey
  );
}

/**
 * Synchronizes all static DOM labels, options, placeholders, and directory card text
 * whenever `state.lang` ('ko' | 'en') changes.
 */
let lastAppliedLang = null;

function syncStaticI18nDOM(state) {
  const lang = state.lang === 'en' ? 'en' : 'ko';
  if (lastAppliedLang === lang) return;
  lastAppliedLang = lang;

  const isEn = lang === 'en';
  document.documentElement.lang = lang;

  // Topbar
  const brandLogo = document.getElementById('brand-logo');
  if (brandLogo) {
    brandLogo.title = isEn ? 'Return to Directory' : '디렉토리 메뉴판으로 이동';
  }

  const manualTopBtn = document.getElementById('btn-manual-top');
  if (manualTopBtn) {
    manualTopBtn.textContent = isEn ? '📖 Manual' : '📖 매뉴얼';
    manualTopBtn.title = isEn
      ? 'Open IF4EVER User Guide & 26 Divination Systems Archive Manual'
      : 'IF4EVER 전체 사용법 및 26대 점술 체계 판독 매뉴얼 보기';
  }

  const noticeTopBtn = document.getElementById('btn-notice-top');
  if (noticeTopBtn) {
    noticeTopBtn.textContent = isEn ? '📢 Notice' : '📢 공지사항';
    noticeTopBtn.title = isEn
      ? 'Official announcements and release notes'
      : 'IF4EVER 업데이트 내역 및 공지사항';
  }

  const communityTopBtn = document.getElementById('btn-community-top');
  if (communityTopBtn) {
    communityTopBtn.textContent = isEn ? '💬 Community' : '💬 커뮤니티';
    communityTopBtn.title = isEn
      ? 'Anonymous divination & metaphysics community board'
      : 'IF4EVER 익명 커뮤니티 게시판';
  }

  const cpTitle = document.getElementById('control-panel-title');
  if (cpTitle) {
    cpTitle.textContent = isEn ? 'Divination Input Setup' : '점술 데이터 입력';
  }

  const cpHint = document.getElementById('control-panel-hint');
  if (cpHint) {
    cpHint.textContent = isEn
      ? 'Select and fill only the fields needed for your reading'
      : '보려는 점술에 필요한 항목만 선택해 입력하세요';
  }

  const wsManualBtn = document.getElementById('btn-workspace-manual');
  if (wsManualBtn) {
    wsManualBtn.textContent = isEn ? '📖 Manual' : '📖 매뉴얼 보기';
    wsManualBtn.title = isEn
      ? 'Jump to this divination system’s detailed section in the Archive Manual'
      : '이 점술 체계의 상세 해설 및 판독 매뉴얼 보기';
  }

  const langBtn = document.getElementById('btn-lang-toggle');
  if (langBtn) {
    langBtn.textContent = isEn ? '🌐 KO' : '🌐 EN';
    langBtn.title = isEn
      ? '한국어로 전환 / Switch to Korean'
      : 'Switch to English / 영어로 전환';
  }

  const collapsedBar = document.getElementById('collapsed-summary-bar');
  if (collapsedBar) {
    collapsedBar.title = isEn
      ? 'Click to expand time, seed, geography, and prompt controls'
      : '클릭하여 시공간·시드·지리·질문 컨트롤 패널 펼치기';
    const hint = collapsedBar.querySelector('.collapsed-summary-hint');
    if (hint) hint.textContent = isEn ? '▼ Tap to Edit' : '▼ 탭하여 수정';
  }

  // Global Control Row Titles (ROW 01 ~ ROW 04)
  const rowTitles = document.querySelectorAll('#global-controls .control-row .row-title');
  const rowTitleList = isEn
    ? ['Time & Seed', 'Location', 'Question & Preset', 'Saved Profiles']
    : ['시간 · 시드 기준', '출생 · 관측 장소', '질문 & 템플릿', '프로필 관리'];
  rowTitles.forEach((el, idx) => {
    if (rowTitleList[idx]) el.textContent = rowTitleList[idx];
  });

  // ROW 01: Basis & Gender
  const basisLabels = {
    natal: isEn ? 'Birth Data (Natal)' : '출생 정보 (사주·별자리)',
    horary: isEn ? 'Cast Moment (Horary)' : '점사 시각 (호라리·시점)',
    seed: isEn ? 'Random Seed (Oracle)' : '난수 시드 (타로·역학점)',
  };
  document.querySelectorAll('[data-basis-btn]').forEach((btn) => {
    const key = btn.getAttribute('data-basis-btn');
    if (basisLabels[key]) btn.textContent = basisLabels[key];
  });

  const genderFieldTag = document.querySelector('.field-gender .field-tag');
  if (genderFieldTag) genderFieldTag.textContent = isEn ? 'Gender:' : '성별:';

  document.querySelectorAll('[data-gender-btn]').forEach((btn) => {
    const g = btn.getAttribute('data-gender-btn');
    btn.textContent = g === 'F' ? (isEn ? 'Female (坤)' : '여 (坤)') : isEn ? 'Male (乾)' : '남 (乾)';
  });

  const natalTag = document.querySelector('#natal-form-group .time-form-tag');
  if (natalTag) natalTag.textContent = isEn ? 'Birth Date & Time' : '출생 생년월일시';

  const horaryTag = document.querySelector('#horary-form-group .time-form-tag');
  if (horaryTag) horaryTag.textContent = isEn ? 'Cast / Current Time' : '점사 / 현재 시각';

  const nowBtn = document.getElementById('btn-horary-now');
  if (nowBtn) nowBtn.textContent = isEn ? 'Set Now' : 'Now 현시각 갱신';

  // Entropy Status Bar
  const entropyReadoutSpans = document.querySelectorAll('#entropy-status-bar .entropy-status-readout > span');
  if (entropyReadoutSpans.length >= 4) {
    // [0]=dot, [1]=label, [2]=divider, [3]=sample wrapper
    entropyReadoutSpans[1].textContent = isEn
      ? 'Web Crypto CSPRNG + Physical Entropy:'
      : 'Web Crypto CSPRNG + 물리 엔트로피:';
    const countStrong = document.getElementById('entropy-sample-count');
    const curSamples = countStrong ? countStrong.textContent : '0';
    entropyReadoutSpans[3].innerHTML = isEn
      ? `Samples: <strong id="entropy-sample-count">${curSamples}</strong>`
      : `수집 샘플 <strong id="entropy-sample-count">${curSamples}</strong>회`;
  }

  const seedFieldTag = document.querySelector('.seed-field .field-tag');
  if (seedFieldTag) seedFieldTag.textContent = isEn ? 'SEED:' : 'SEED 난수 시드:';

  const rerollBtn = document.getElementById('btn-reroll-seed');
  if (rerollBtn) rerollBtn.textContent = isEn ? '🎲 Reroll Seed' : '🎲 새 난수 시드';

  // Solar Status Bar & Zi-Hour Select
  const solarChkSpan = document.querySelector('#chk-true-solar + span');
  if (solarChkSpan) {
    solarChkSpan.textContent = isEn
      ? 'Auto True Solar Time (Lon + EoT)'
      : '진태양시 자동 보정 (경도+균시차)';
  }

  const solarReadout = document.getElementById('solar-live-readout');
  if (solarReadout) {
    const firstNode = solarReadout.firstChild;
    if (firstNode && firstNode.nodeType === Node.TEXT_NODE) {
      firstNode.nodeValue = isEn ? 'Corr. ' : '보정 ';
    }
    const detailSpan = document.getElementById('solar-detail-offsets');
    if (detailSpan && detailSpan.nextSibling && detailSpan.nextSibling.nodeType === Node.TEXT_NODE) {
      detailSpan.nextSibling.nodeValue = isEn ? ') → True Solar ' : ') → 진태양시 ';
    }
  }

  const ziFieldTag = document.querySelector('.field-zi-mode .field-tag');
  if (ziFieldTag) ziFieldTag.textContent = isEn ? 'Zi-Hour Rule:' : '자시 구분:';

  const ziSelect = document.getElementById('select-zi-mode');
  if (ziSelect) {
    const ziLabels = {
      yajasi: isEn
        ? 'Split Zi / Yajasi (23:00 Same Day · Next Hour Stem)'
        : '야자시 적용 (23:00 당일일주 · 익일시주)',
      jojasi: isEn
        ? 'Midnight Zi (00:00 Day & Hour Switch)'
        : '조자시 기준 (00:00 일주·시주 동시전환)',
      normal: isEn
        ? 'Unified Zi (23:00 Next Day & Hour Switch)'
        : '일반자시 (23:00 일주·시주 익일전환)',
    };
    Array.from(ziSelect.options).forEach((opt) => {
      if (ziLabels[opt.value]) opt.textContent = ziLabels[opt.value];
    });
  }

  // ROW 02: Exclusive Location Mode Tabs + Preset Select + Offline Multilingual City Search
  const geoTabLabels = {
    preset: isEn ? 'Major Cities' : '주요 도시 선택',
    search: isEn ? 'Search City' : '전체 도시 검색',
    manual: isEn ? 'Manual Coords' : '수동 좌표 입력',
  };
  document.querySelectorAll('[data-geo-tab]').forEach((btn) => {
    const key = btn.getAttribute('data-geo-tab');
    if (geoTabLabels[key]) btn.textContent = geoTabLabels[key];
  });

  const geoPresetHint = document.getElementById('geo-preset-hint');
  if (geoPresetHint) {
    geoPresetHint.textContent = isEn
      ? 'Select one from 30 South Korean districts or 20 world major cities.'
      : '한국 주요 시·군·구 30곳 및 세계 주요 도시 20곳 중 하나를 선택하세요.';
  }

  const citySelect = document.getElementById('select-preset-city');
  if (citySelect) {
    const customOpt = citySelect.querySelector('option[value="custom"]');
    if (customOpt) {
      customOpt.textContent = isEn
        ? '-- Manual Coordinates / Searched City --'
        : '-- 수동 좌표 / 도시 검색 위치 --';
    }
    const optgroups = citySelect.querySelectorAll('optgroup');
    if (optgroups[0]) {
      optgroups[0].label = isEn ? 'South Korea Major Cities (30)' : '한국 주요 시군구 (30)';
    }
    if (optgroups[1]) {
      optgroups[1].label = isEn ? 'World Major Cities (20)' : '세계 주요 도시 (20)';
    }
    const allCities = [...KOREA_CITIES, ...WORLD_CITIES];
    const cityMap = new Map(allCities.map((c) => [c.id, c]));
    Array.from(citySelect.options).forEach((opt) => {
      const c = cityMap.get(opt.value);
      if (!c) return;
      const dispName = isEn ? CITY_NAMES_EN[c.id] || c.name : c.name;
      if (c.region === 'KR') {
        opt.textContent = `${dispName} (${c.lat.toFixed(2)}, ${c.lon.toFixed(2)})`;
      } else {
        const sign = c.utcOffset >= 0 ? '+' : '';
        opt.textContent = `${dispName} (UTC${sign}${c.utcOffset})`;
      }
    });
  }

  const gpsBtn = document.getElementById('btn-gps-detect');
  if (gpsBtn && !gpsBtn.disabled) {
    gpsBtn.textContent = isEn ? '📍 Detect GPS' : '📍 현위치 GPS';
  }

  const citySearchInput = document.getElementById('input-city-query');
  if (citySearchInput) {
    citySearchInput.placeholder = isEn
      ? 'Search world cities or Korean districts (e.g. Gangnam, Suwon, Zurich, São Paulo)'
      : '전국 시·군·구 및 세계 도시 검색 (예: 광주, 고성, 해운대, Zurich)';
  }

  const citySearchBtn = document.getElementById('btn-city-search');
  if (citySearchBtn && !citySearchBtn.disabled) {
    citySearchBtn.textContent = isEn ? 'Search' : '검색';
  }

  // ROW 03: Question & Prompt Presets
  const qInput = document.getElementById('input-question');
  if (qInput) {
    qInput.placeholder = isEn
      ? 'Enter your divination question or topic... (Auto-cleared on revisit)'
      : '점사 질문이나 분석 주제를 입력하세요... (재접속 시 자동 초기화)';
  }

  const clearQBtn = document.getElementById('btn-clear-question');
  if (clearQBtn) {
    const clearLabel = isEn ? 'Clear question' : '질문 지우기';
    clearQBtn.title = clearLabel;
    clearQBtn.setAttribute('aria-label', clearLabel);
  }

  document.querySelectorAll('input[name="prompt-preset"]').forEach((radio) => {
    const preset = PROMPT_PRESETS.find((p) => p.id === radio.value);
    const labelSpan = radio.nextElementSibling;
    if (preset && labelSpan) {
      labelSpan.textContent = isEn ? preset.labelEn : preset.label;
    }
  });

  // ROW 04: Saved Profiles
  const profTag = document.querySelector('#form-profile-save .field-tag');
  if (profTag) profTag.textContent = isEn ? 'Save Profile' : '프로필 저장';

  const profInput = document.getElementById('input-profile-name');
  if (profInput) {
    profInput.placeholder = isEn ? 'Label (e.g. Self, Partner)' : '이름/호칭 (예: 본인, 가족)';
  }

  const profSaveBtn = document.querySelector('#form-profile-save .btn-profile-save');
  if (profSaveBtn) {
    profSaveBtn.textContent = isEn ? 'Save Birth & Geo' : '현재 출생·위치 저장';
  }

  // Force profile chips re-render in active language
  renderedProfilesRef = null;

  // Cart Drawer Static Buttons
  const cartCopyRawBtn = document.getElementById('btn-cart-copy-raw');
  if (cartCopyRawBtn) cartCopyRawBtn.textContent = isEn ? 'Copy Raw Only' : '순수 데이터만 복사';

  const cartClearBtn = document.getElementById('btn-cart-clear');
  if (cartClearBtn) cartClearBtn.textContent = isEn ? 'Clear' : '비우기';

  const cartCloseBtn = document.getElementById('btn-cart-close');
  if (cartCloseBtn) cartCloseBtn.textContent = isEn ? '✕ Close' : '✕ 닫기';

  const cartEmptyEl = document.getElementById('cart-empty-msg');
  if (cartEmptyEl) {
    cartEmptyEl.textContent = isEn
      ? 'Your Prompt Bundle is empty. Click "+ Bundle" on any directory card or workspace to combine multiple systems.'
      : '장바구니가 비어 있습니다. 디렉토리 카드나 개별 워크스페이스에서 + 프롬프트 번들에 담기를 선택하세요.';
  }

  // Directory Category Subtitles & 26 Cards
  document.querySelectorAll('[data-category-section]').forEach((sec) => {
    const catId = sec.getAttribute('data-category-section');
    const subEl = sec.querySelector('.directory-category-sub');
    if (subEl && CATEGORY_SUBTITLES[catId]) {
      subEl.textContent = isEn ? CATEGORY_SUBTITLES[catId].en : CATEGORY_SUBTITLES[catId].ko;
    }
  });

  const allEnginesMap = new Map(getAllEngines().map((e) => [e.id, e]));
  document.querySelectorAll('.channel-card[data-engine-card]').forEach((card) => {
    const id = card.getAttribute('data-engine-card');
    const eng = allEnginesMap.get(id);
    if (!eng) return;

    const koEl = card.querySelector('.card-title-ko');
    const enEl = card.querySelector('.card-title-en');
    const schoolEl = card.querySelector('.card-school');
    const cartBtn = card.querySelector('[data-quick-cart]');

    if (koEl) koEl.textContent = isEn ? eng.nameEn : eng.nameKo;
    if (enEl) enEl.textContent = isEn ? eng.nameKo : eng.nameEn;
    if (schoolEl) {
      const sch = getEngineSchool(eng, lang);
      schoolEl.textContent = sch;
      schoolEl.title = sch;
    }
    if (cartBtn) {
      cartBtn.title = isEn ? 'Add/Remove from Prompt Bundle' : '프롬프트 번들에 담기/제거';
    }
  });

  // Workspace Static Controls
  const wsCastBtn = document.getElementById('btn-workspace-cast');
  if (wsCastBtn) {
    wsCastBtn.textContent = isEn ? '🎲 Cast New CSPRNG Ritual' : '🎲 새 진성 난수로 리추얼 추첨';
  }

  const wsReplayBtn = document.getElementById('btn-workspace-replay');
  if (wsReplayBtn) {
    wsReplayBtn.textContent = isEn ? '🔁 Replay Physics Stage' : '🔁 현재 시드 물리 연출 재생';
  }

  const resetCamBtn = document.getElementById('btn-stage-reset-cam');
  if (resetCamBtn) {
    resetCamBtn.textContent = isEn ? '🎥 Reset Camera' : '🎥 카메라 초기화';
  }

  const wsCopyRawBtn = document.getElementById('btn-copy-raw');
  if (wsCopyRawBtn) {
    wsCopyRawBtn.textContent = isEn ? 'Copy Raw Data Only' : '현재 데이터만 복사';
  }

  const wsCopyWrapBtn = document.getElementById('btn-copy-wrapped');
  if (wsCopyWrapBtn) {
    wsCopyWrapBtn.textContent = isEn ? 'Copy Question + Raw Data' : '질문 래퍼 + 현재 데이터 복사';
  }

  const wsCartSpan = document.querySelector('#chk-workspace-cart + span');
  if (wsCartSpan) {
    wsCartSpan.textContent = isEn ? '+ Add to Prompt Bundle' : '+ 프롬프트 번들에 담기';
  }

  // Modal Close Button & Footer
  const zoomCloseBtn = document.querySelector('#card-zoom-modal .card-zoom-actions button');
  if (zoomCloseBtn) zoomCloseBtn.textContent = isEn ? '✕ Close' : '✕ 닫기';

  const footerNotice = document.querySelector('.archive-footer strong');
  if (footerNotice) {
    footerNotice.textContent = isEn
      ? 'All astronomical, metaphysical, and oracle computations and saved profiles run 100% locally in your browser with zero server transmission.'
      : '모든 천문·역학·오라클 연산 및 프로필 데이터는 외부 서버 전송 없이 브라우저 내부에서만 처리됩니다.';
  }

  const footerAttr = document.getElementById('footer-data-attribution');
  if (footerAttr) {
    footerAttr.textContent = isEn
      ? ' · City & Timezone Data: GeoNames (CC-BY 4.0) · Ephemeris: astronomy-engine (MIT)'
      : ' · 도시·타임존 데이터 출처: GeoNames (CC-BY 4.0) · 천문 엔진: astronomy-engine (MIT)';
  }

  const footerPrivacy = document.getElementById('footer-link-privacy');
  if (footerPrivacy) {
    footerPrivacy.textContent = isEn ? 'Privacy Policy' : '개인정보처리방침';
    footerPrivacy.href = `/privacy?lang=${lang}`;
  }

  const footerTerms = document.getElementById('footer-link-terms');
  if (footerTerms) {
    footerTerms.textContent = isEn ? 'Terms of Service' : '이용약관';
    footerTerms.href = `/terms?lang=${lang}`;
  }
}

/**
 * Binds event listeners once to the static Global Header controls in index.html.
 */
function bindGlobalHeaderEvents() {
  document.getElementById('brand-logo')?.addEventListener('click', (e) => {
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    navigate('/');
  });

  document.querySelectorAll('[data-gnb-route]').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (!isPlainLeftClick(e)) return;
      e.preventDefault();
      const target = link.getAttribute('data-gnb-route');
      if (target) {
        resetBoardEditorMode();
        navigate(target);
      }
    });
  });

  document.getElementById('btn-board-back-dir')?.addEventListener('click', () => {
    resetBoardEditorMode();
    navigate('/');
  });

  document.getElementById('btn-collapse-controls')?.addEventListener('click', () => {
    const s = getState();
    setControlsCollapsed(!s.controlsCollapsed);
  });

  document.getElementById('collapsed-summary-bar')?.addEventListener('click', () => {
    setControlsCollapsed(false);
  });

  document.getElementById('btn-cart-drawer')?.addEventListener('click', () => {
    const s = getState();
    setCartDrawerOpen(!s.cartDrawerOpen);
  });

  document.getElementById('btn-lang-toggle')?.addEventListener('click', () => {
    const nextLang = toggleLanguage();
    showToast(nextLang === 'en' ? 'Switched language to English.' : '한국어로 전환되었습니다.');
  });

  // Row 1: Basis (natal | horary | seed) & Gender (M | F -> auto-syncs Lenormand/Kipper significator)
  document.querySelectorAll('[data-basis-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateTimeConfig({ timeBasis: btn.getAttribute('data-basis-btn') });
    });
  });

  document.querySelectorAll('[data-gender-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextGender = btn.getAttribute('data-gender-btn');
      const isEn = getState().lang === 'en';
      updateTimeConfig({ gender: nextGender });
      showToast(
        isEn
          ? nextGender === 'F'
            ? 'Gender: Female (坤) — Auto-synced Lenormand (#29 Lady) & Kipper (#02 Main Female)'
            : 'Gender: Male (乾) — Auto-synced Lenormand (#28 Gentleman) & Kipper (#01 Main Male)'
          : nextGender === 'F'
          ? '성별: 여(坤) — 레노먼드(29 숙녀) · 킵퍼(02 여주인공) 시그니피케이터 자동 연동'
          : '성별: 남(乾) — 레노먼드(28 신사) · 킵퍼(01 남주인공) 시그니피케이터 자동 연동'
      );
    });
  });

  // Natal & Horary date/time inputs
  const normalizeTimeVal = (val) => {
    if (!val) return '00:00:00';
    return val.length === 5 ? `${val}:00` : val;
  };

  document.getElementById('input-natal-date')?.addEventListener('change', (e) => {
    if (e.target.value) updateTimeConfig({ natal: { date: e.target.value } });
  });
  document.getElementById('input-natal-time')?.addEventListener('change', (e) => {
    if (e.target.value) updateTimeConfig({ natal: { time: normalizeTimeVal(e.target.value) } });
  });

  document.getElementById('input-horary-date')?.addEventListener('change', (e) => {
    if (e.target.value) updateTimeConfig({ horary: { date: e.target.value } });
  });
  document.getElementById('input-horary-time')?.addEventListener('change', (e) => {
    if (e.target.value) updateTimeConfig({ horary: { time: normalizeTimeVal(e.target.value) } });
  });

  document.getElementById('btn-horary-now')?.addEventListener('click', () => {
    const now = refreshHoraryNow();
    const isEn = getState().lang === 'en';
    showToast(
      isEn
        ? `Updated Horary timestamp: ${now.date} ${now.time}`
        : `점사 시각 갱신 완료: ${now.date} ${now.time}`
    );
  });

  // Row 1: CSPRNG Seed Input & Reroll
  document.getElementById('input-seed-value')?.addEventListener('change', (e) => {
    const applied = setSeedValue(e.target.value);
    const isEn = getState().lang === 'en';
    showToast(isEn ? `Applied seed: ${applied}` : `재현 시드 적용 완료: ${applied}`);
  });

  document.getElementById('btn-reroll-seed')?.addEventListener('click', () => {
    const s = getState();
    if (s.timeBasis !== 'seed') {
      updateTimeConfig({ timeBasis: 'seed' });
    }
    const fresh = rollNewSeed();
    showToast(
      s.lang === 'en' ? `Generated new CSPRNG seed: ${fresh}` : `새 진성 난수 시드 생성: ${fresh}`
    );
  });

  document.getElementById('chk-true-solar')?.addEventListener('change', (e) => {
    updateTimeConfig({ useTrueSolarTime: e.target.checked });
  });

  document.getElementById('select-zi-mode')?.addEventListener('change', (e) => {
    updateTimeConfig({ ziHourMode: e.target.value });
  });

  // Row 2: Method A Preset City + GPS
  const cityResultsEl = document.getElementById('city-search-results');

  document.querySelectorAll('[data-geo-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.getAttribute('data-geo-tab');
      if (!nextMode) return;
      setGeoInputMode(nextMode);
      if (nextMode === 'search') {
        preloadOfflineCityDb().catch(() => {});
        requestAnimationFrame(() => {
          document.getElementById('input-city-query')?.focus();
        });
      } else if (nextMode === 'manual') {
        requestAnimationFrame(() => {
          document.getElementById('input-geo-lat')?.focus();
        });
      }
    });
  });

  document.getElementById('select-preset-city')?.addEventListener('change', (e) => {
    const city = findPresetCityById(e.target.value);
    if (!city) return;
    const s = getState();
    const activeTime = s.timeBasis === 'natal' ? s.natal : s.horary;
    const resolvedOffset = city.ianaTz
      ? resolveIanaUtcOffset(city.ianaTz, activeTime.date, activeTime.time, city.utcOffset)
      : city.utcOffset;
    cityResultsEl?.replaceChildren();
    updateGeoConfig({
      presetCityId: city.id,
      label: city.name,
      latitude: city.lat,
      longitude: city.lon,
      utcOffset: resolvedOffset,
      ianaTz: city.ianaTz || '',
    });
    const disp = s.lang === 'en' ? CITY_NAMES_EN[city.id] || city.name : city.name;
    showToast(s.lang === 'en' ? `Location set: ${disp}` : `관측 도시 설정: ${disp}`);
  });

  const gpsBtn = document.getElementById('btn-gps-detect');
  if (gpsBtn) {
    gpsBtn.addEventListener('click', async () => {
      const s = getState();
      const isEn = s.lang === 'en';
      gpsBtn.disabled = true;
      gpsBtn.textContent = isEn ? 'Locating...' : '수신 중...';
      try {
        const loc = await detectGpsLocation(undefined, s.lang);
        cityResultsEl?.replaceChildren();
        updateGeoConfig({
          presetCityId: 'custom',
          label: loc.name,
          latitude: loc.lat,
          longitude: loc.lon,
          utcOffset: loc.utcOffset,
          ianaTz: loc.ianaTz || '',
        });
        showToast(
          isEn
            ? `GPS coordinates applied (±${loc.accuracyMeters}m)`
            : `GPS 위치 반영 완료 (±${loc.accuracyMeters}m)`
        );
      } catch (err) {
        showToast(
          err.message || (isEn ? 'Failed to detect GPS location.' : 'GPS 위치를 가져오지 못했습니다.')
        );
      } finally {
        gpsBtn.disabled = false;
        gpsBtn.textContent = getState().lang === 'en' ? '📍 Detect GPS' : '📍 현위치 GPS';
      }
    });
  }

  // Row 2: Method B Lazy-Loaded Offline Multilingual City & IANA Timezone DB Search
  const cityForm = document.getElementById('form-city-search');
  const cityInput = document.getElementById('input-city-query');
  const cityBtn = document.getElementById('btn-city-search');

  if (cityForm && cityInput && cityBtn) {
    let searchSeq = 0;

    // Lazy-load offlineCities.json only when user focuses or hovers over the search input
    const triggerPreload = () => {
      preloadOfflineCityDb().catch(() => {});
    };
    cityInput.addEventListener('focus', triggerPreload, { once: true });
    cityInput.addEventListener('pointerenter', triggerPreload, { once: true });
    cityInput.addEventListener('click', triggerPreload, { once: true });

    const applySelectedCityItem = (item, isAutoPrimary = false) => {
      const curr = getState();
      const isEn = curr.lang === 'en';
      const sign = item.utcOffset >= 0 ? '+' : '';
      updateGeoConfig({
        presetCityId: 'custom',
        label: item.shortName,
        latitude: item.lat,
        longitude: item.lon,
        utcOffset: item.utcOffset,
        ianaTz: item.ianaTz || '',
      });
      showToast(
        isEn
          ? `${isAutoPrimary ? 'Location set' : 'Selected'}: ${item.shortName} (${item.ianaTz} · UTC${sign}${item.utcOffset})`
          : `${isAutoPrimary ? '자동 세팅 완료' : '위치 선택 완료'}: ${item.shortName} (${item.ianaTz} · UTC${sign}${item.utcOffset})`
      );
    };

    const renderCityCandidates = (results, highlightFirst = false) => {
      if (!cityResultsEl) return;
      if (!results || results.length === 0) {
        cityResultsEl.replaceChildren();
        return;
      }
      const items = results.map((item, idx) => {
        const itemBtn = document.createElement('button');
        itemBtn.type = 'button';
        itemBtn.className = 'city-search-item';
        itemBtn.dataset.lat = String(item.lat);
        itemBtn.dataset.lon = String(item.lon);
        itemBtn.dataset.ianaTz = String(item.ianaTz || '');
        itemBtn.dataset.shortName = String(item.shortName || '');

        const nameSpan = document.createElement('span');
        nameSpan.textContent = `${highlightFirst && idx === 0 ? '✓ ' : ''}${item.displayName}`;

        const coordsSpan = document.createElement('span');
        coordsSpan.className = 'city-search-coords';
        const sign = item.utcOffset >= 0 ? '+' : '';
        coordsSpan.textContent = `${item.lat.toFixed(4)}, ${item.lon.toFixed(4)} | ${item.ianaTz} (UTC${sign}${item.utcOffset})`;

        itemBtn.append(nameSpan, coordsSpan);
        itemBtn.addEventListener('click', () => {
          applySelectedCityItem(item, false);
          cityResultsEl.replaceChildren();
        });
        return itemBtn;
      });
      cityResultsEl.replaceChildren(...items);
    };

    // Instant sub-5ms offline typeahead as the user types
    cityInput.addEventListener('input', async () => {
      const q = cityInput.value.trim();
      const seq = ++searchSeq;
      if (!q) {
        cityResultsEl?.replaceChildren();
        return;
      }
      try {
        const s = getState();
        const activeTime = s.timeBasis === 'natal' ? s.natal : s.horary;
        const results = await searchOfflineCities(q, {
          lang: s.lang,
          limit: 12,
          refDate: activeTime.date,
          refTime: activeTime.time,
        });
        if (seq !== searchSeq) return;
        renderCityCandidates(results, false);
      } catch {
        // Ignore transient input errors
      }
    });

    cityInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        cityResultsEl?.replaceChildren();
      }
    });

    cityForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const s = getState();
      const isEn = s.lang === 'en';
      const q = cityInput.value.trim();
      if (!q) {
        showToast(
          isEn ? 'Please enter a city or district name to search.' : '검색할 도시명이나 시·군·구를 입력해 주세요.'
        );
        return;
      }
      const seq = ++searchSeq;
      cityBtn.disabled = true;
      try {
        const activeTime = s.timeBasis === 'natal' ? s.natal : s.horary;
        const results = await searchOfflineCities(q, {
          lang: s.lang,
          limit: 12,
          refDate: activeTime.date,
          refTime: activeTime.time,
        });
        if (seq !== searchSeq) return;
        if (results.length === 0) {
          cityResultsEl?.replaceChildren();
          showToast(isEn ? `No offline match found for "${q}"` : `오프라인 도시 DB 검색 결과가 없습니다: "${q}"`);
          return;
        }

        applySelectedCityItem(results[0], true);
        if (results.length > 1) {
          renderCityCandidates(results, true);
        } else {
          cityResultsEl?.replaceChildren();
        }
      } catch (err) {
        showToast(
          err.message ||
            (isEn ? 'Failed to load offline city database.' : '오프라인 도시 DB 검색 중 오류가 발생했습니다.')
        );
      } finally {
        cityBtn.disabled = false;
      }
    });
  }

  // Row 2: Manual Latitude / Longitude / Timezone fields
  const bindNumericGeoField = (id, key, min, max) => {
    const el = document.getElementById(id);
    if (!el) return;
    const applyVal = () => {
      const parsed = Number(el.value);
      if (!Number.isFinite(parsed)) return;
      const clamped = Math.max(min, Math.min(max, parsed));
      const curr = getState();
      const latVal = key === 'latitude' ? clamped : curr.geo.latitude;
      const lonVal = key === 'longitude' ? clamped : curr.geo.longitude;
      cityResultsEl?.replaceChildren();
      updateGeoConfig({
        presetCityId: 'custom',
        label:
          curr.lang === 'en'
            ? `Manual Coords (${latVal}, ${lonVal})`
            : `수동 좌표 (${latVal}, ${lonVal})`,
        ianaTz: '',
        [key]: clamped,
      });
    };
    el.addEventListener('change', applyVal);
  };

  bindNumericGeoField('input-geo-lat', 'latitude', -90, 90);
  bindNumericGeoField('input-geo-lon', 'longitude', -180, 180);
  bindNumericGeoField('input-geo-tz', 'utcOffset', -12, 14);

  // Row 3: Question & Presets
  document.getElementById('input-question')?.addEventListener('input', (e) => {
    updatePromptConfig({ question: e.target.value });
  });

  document.getElementById('btn-clear-question')?.addEventListener('click', () => {
    const qInput = document.getElementById('input-question');
    if (qInput) {
      qInput.value = '';
      qInput.focus();
    }
    updatePromptConfig({ question: '' });
  });

  document.querySelectorAll('input[name="prompt-preset"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      updatePromptConfig({ preset: e.target.value });
    });
  });

  // Row 4: Profile Save Form
  const profileForm = document.getElementById('form-profile-save');
  const profileNameInput = document.getElementById('input-profile-name');
  if (profileForm && profileNameInput) {
    profileForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const isEn = getState().lang === 'en';
      const name = profileNameInput.value.trim();
      if (!name) {
        showToast(isEn ? 'Please enter a profile label.' : '저장할 프로필 이름을 입력해 주세요.');
        profileNameInput.focus();
        return;
      }
      const saved = saveCurrentProfile(name);
      if (saved) {
        profileNameInput.value = '';
        showToast(
          isEn
            ? `Profile saved: ${saved.name} (${saved.natal.date} ${saved.natal.time})`
            : `프로필 저장 완료: ${saved.name} (${saved.natal.date} ${saved.natal.time})`
        );
      }
    });
  }
}

let renderedProfilesRef = null;

/**
 * Updates global header DOM controls in place without disturbing active keyboard focus.
 */
function syncGlobalHeaderDOM(state) {
  const isEn = state.lang === 'en';
  const activeRoute = getCurrentRoute();
  const isBoardRoute = activeRoute.type === 'notice' || activeRoute.type === 'community';
  const activeEngine = activeRoute.type === 'engine' ? getEngineById(activeRoute.engineId) : null;

  document.querySelectorAll('[data-gnb-route]').forEach((btn) => {
    btn.classList.toggle(
      'is-active',
      btn.getAttribute('data-gnb-route') === (activeRoute.basePath || activeRoute.path)
    );
  });

  const frame = document.getElementById('global-frame');
  if (frame) {
    frame.hidden = isBoardRoute;
  }
  frame?.classList.toggle('is-collapsed', state.controlsCollapsed);

  const manualTopBtn = document.getElementById('btn-manual-top');
  if (manualTopBtn) {
    const mBase = `/manual?lang=${state.lang}`;
    manualTopBtn.setAttribute('href', activeEngine ? `${mBase}#${activeEngine.id}` : mBase);
  }

  const collapseBtn = document.getElementById('btn-collapse-controls');
  if (collapseBtn) {
    collapseBtn.textContent = state.controlsCollapsed
      ? isEn
        ? '▼ Expand Controls'
        : '▼ 입력 펼치기'
      : isEn
      ? '▲ Fold Controls'
      : '▲ 입력 접기';
  }

  const cartBtn = document.getElementById('btn-cart-drawer');
  if (cartBtn) {
    cartBtn.textContent = isEn ? `📦 Bundle (${state.cart.length})` : `📦 번들 (${state.cart.length})`;
    cartBtn.title = isEn
      ? `Prompt Bundle Cart (${state.cart.length} systems)`
      : `프롬프트 번들 장바구니 (${state.cart.length}개 시스템 담김)`;
    cartBtn.classList.toggle('is-active', state.cartDrawerOpen || state.cart.length > 0);
  }

  if (isBoardRoute) return;

  const isNatal = state.timeBasis === 'natal';
  const isHorary = state.timeBasis === 'horary';
  const isSeed = state.timeBasis === 'seed';
  const solarSnap = getActiveBasisSolarSnapshot(state);
  const geoDisplayLabel = formatGeoLabel(state.geo, state.lang);

  const collapsedSummaryTag = document.getElementById('collapsed-summary-tag');
  const collapsedSummaryBody = document.getElementById('collapsed-summary-body');
  if (collapsedSummaryTag && collapsedSummaryBody) {
    const activeTag = isSeed ? 'SEED' : isHorary ? 'HORARY' : 'NATAL';
    const activePrimary = isSeed
      ? `${state.seed} · ${state.horary.date} ${state.horary.time}`
      : isHorary
      ? `${state.horary.date} ${state.horary.time}`
      : `${state.natal.date} ${state.natal.time}`;
    const genderShort = state.gender === 'F' ? (isEn ? 'Female(坤)' : '여(坤)') : isEn ? 'Male(乾)' : '남(乾)';
    const tsTag = state.useTrueSolarTime
      ? isEn
        ? 'True Solar ON'
        : '진태양시 ON'
      : isEn
      ? 'True Solar OFF'
      : '진태양시 OFF';
    collapsedSummaryTag.textContent = activeTag;
    collapsedSummaryBody.textContent = ` ${activePrimary} · ${genderShort} · ${geoDisplayLabel} · ${tsTag}`;
  }

  // Row 1 toggles
  document.querySelectorAll('[data-basis-btn]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-basis-btn') === state.timeBasis);
  });
  document.querySelectorAll('[data-gender-btn]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-gender-btn') === state.gender);
  });

  document.getElementById('natal-form-group')?.classList.toggle('is-inactive', !isNatal);
  document.getElementById('horary-form-group')?.classList.toggle('is-inactive', !isHorary);
  document.getElementById('entropy-status-bar')?.classList.toggle('is-inactive', !isSeed);
  document.getElementById('solar-status-bar')?.classList.toggle('is-inactive', isSeed);

  const basisBanner = document.getElementById('basis-guide-banner');
  if (basisBanner) {
    let guideText = '';
    if (isNatal) {
      guideText = isEn
        ? '💡 Used for Birth/Natal systems (BaZi, Zi Wei, Natal Astrology). Skip this if you only use Tarot or Oracle casts.'
        : '💡 사주팔자·자미두수·네이탈 점성술 등 선천 명반(10종) 연산에 사용됩니다. 타로·동전점만 보실 때는 입력하지 않으셔도 됩니다.';
    } else if (isHorary) {
      guideText = isEn
        ? '💡 Used for Horary/Moment divination (Qi Men, Da Liu Ren, Horary Astrology) and current transits. Auto-set to current time on load.'
        : '💡 기문둔갑·대육임·서양 호라리 등 점사 시점국(5종) 및 운세 비교 기준 시각입니다. 접속 시 현재 시각으로 자동 세팅됩니다.';
    } else {
      guideText = isEn
        ? '💡 Used for Oracle casts (Tarot, I Ching, Liu Yao, Runes). Auto-generated via CSPRNG + physical entropy—no manual input needed.'
        : '💡 타로·주역·육효·룬 등 오라클 추첨(11종)에 사용됩니다. 물리 엔트로피로 자동 생성되므로 직접 건드리지 않으셔도 됩니다.';
    }
    if (activeEngine) {
      const engTitle = isEn ? activeEngine.nameEn : activeEngine.nameKo;
      if (activeEngine.id === 'west-transit' || activeEngine.id === 'sukuyo' || activeEngine.id === 'kyusei') {
        guideText = isEn
          ? `✓ [${engTitle}] cross-analyzes Birth Data (Natal) with Cast Moment (Horary/Target Date).`
          : `✓ 현재 열람 중인 [${engTitle}]은 '출생 정보'와 '점사 시각(비교 기준일)'을 함께 참조합니다.`;
      } else if (activeEngine.preferredBasis === 'natal') {
        guideText = isEn
          ? `✓ [${engTitle}] computes from your Birth Data (Natal) below.`
          : `✓ 현재 열람 중인 [${engTitle}]은 아래 '출생 정보'만 입력하시면 됩니다.`;
      } else if (activeEngine.preferredBasis === 'horary') {
        guideText = isEn
          ? `✓ [${engTitle}] casts from the Cast Moment (Horary) below.`
          : `✓ 현재 열람 중인 [${engTitle}]은 아래 '점사 시각'을 기준으로 산출됩니다.`;
      } else if (activeEngine.preferredBasis === 'seed') {
        guideText = isEn
          ? `✓ [${engTitle}] draws from the Random Seed below (or click the Cast button in the workspace).`
          : `✓ 현재 열람 중인 [${engTitle}]은 난수 시드로 추첨됩니다. (출생일시 입력 불필요)`;
      }
    }
    basisBanner.textContent = guideText;
  }

  const setInputSafely = (id, val) => {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el && String(el.value) !== String(val)) {
      el.value = val;
    }
  };

  const setTextSafely = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setInputSafely('input-natal-date', state.natal.date);
  setInputSafely('input-natal-time', state.natal.time);
  setInputSafely('input-horary-date', state.horary.date);
  setInputSafely('input-horary-time', state.horary.time);
  setInputSafely('input-seed-value', state.seed);

  const chkSolar = document.getElementById('chk-true-solar');
  if (chkSolar) chkSolar.checked = state.useTrueSolarTime;
  setInputSafely('select-zi-mode', state.ziHourMode);

  setTextSafely('solar-status-tag', state.useTrueSolarTime ? 'ON' : 'OFF');
  if (isEn) {
    setTextSafely('solar-total-offset', solarSnap.formatted.rawTotalOffsetMono);
    setTextSafely(
      'solar-detail-offsets',
      `Lon ${formatOffsetSeconds(solarSnap.longitudeOffsetSeconds, 'mono')} / EoT ${formatOffsetSeconds(
        solarSnap.equationOfTimeSeconds,
        'mono'
      )}`
    );
  } else {
    setTextSafely('solar-total-offset', solarSnap.formatted.rawTotalOffsetKo);
    setTextSafely(
      'solar-detail-offsets',
      `경도 ${solarSnap.formatted.longitudeOffsetKo} / 균시차 ${solarSnap.formatted.equationOfTimeKo}`
    );
  }
  setTextSafely('solar-true-time', solarSnap.formatted.trueSolar);

  // Row 2 Geo
  const activeGeoMode = state.geoInputMode || 'preset';
  document.querySelectorAll('[data-geo-tab]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-geo-tab') === activeGeoMode);
  });
  document.querySelectorAll('[data-geo-panel]').forEach((panel) => {
    panel.classList.toggle('is-inactive', panel.getAttribute('data-geo-panel') !== activeGeoMode);
  });

  const citySelect = document.getElementById('select-preset-city');
  if (citySelect) {
    const cityOptionExists = Array.from(citySelect.options).some((o) => o.value === state.geo.presetCityId);
    setInputSafely('select-preset-city', cityOptionExists ? state.geo.presetCityId : 'custom');
  }
  setInputSafely('input-geo-lat', state.geo.latitude);
  setInputSafely('input-geo-lon', state.geo.longitude);
  setInputSafely('input-geo-tz', state.geo.utcOffset);

  const tzDisplay = isEn ? formatUtcOffset(solarSnap.utcOffset) : solarSnap.formatted.utcOffsetLabel;
  const tzBadge = state.geo.ianaTz ? `${state.geo.ianaTz} · ${tzDisplay}` : tzDisplay;
  document.documentElement.dataset.geoLat = String(state.geo.latitude);
  document.documentElement.dataset.geoLon = String(state.geo.longitude);
  document.documentElement.dataset.geoIanaTz = String(state.geo.ianaTz || '');
  document.documentElement.dataset.geoUtcOffset = String(state.geo.utcOffset);
  const coordsSummary = `${ Number(state.geo.latitude).toFixed(2) }°, ${ Number(state.geo.longitude).toFixed(2) }°`;
  setTextSafely(
    'geo-active-label',
    isEn
      ? `Active: ${geoDisplayLabel} · ${coordsSummary} (${tzBadge})`
      : `적용 지점: ${geoDisplayLabel} · ${coordsSummary} (${tzBadge})`
  );

  // Row 3 Question & Presets
  setInputSafely('input-question', state.prompt.question);
  const clearQBtn = document.getElementById('btn-clear-question');
  if (clearQBtn) {
    clearQBtn.hidden = !state.prompt.question || state.prompt.question.length === 0;
  }
  document.querySelectorAll('input[name="prompt-preset"]').forEach((radio) => {
    radio.checked = radio.value === state.prompt.preset;
  });

  // Row 4 Saved Profiles Chips
  const profMount = document.getElementById('profile-chips-mount');
  if (profMount && renderedProfilesRef !== state.profiles) {
    renderedProfilesRef = state.profiles;
    if (state.profiles.length === 0) {
      const emptyHint = document.createElement('span');
      emptyHint.className = 'field-tag profile-empty-hint';
      emptyHint.textContent = isEn
        ? 'No saved profiles — Save frequent birth data (date/time, coordinates, gender) locally in your browser for one-click loading.'
        : '저장된 프로필 없음 — 자주 보는 출생 정보(생년월일시·위경도·성별)를 브라우저에 저장해 원클릭으로 불러올 수 있습니다.';
      profMount.replaceChildren(emptyHint);
    } else {
      const chips = state.profiles.map((p) => {
        const chip = document.createElement('span');
        chip.className = 'profile-chip';

        const loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.className = 'profile-chip-load';
        loadBtn.title = formatGeoLabel(p.geo || {}, state.lang);
        const gText = p.gender === 'F' ? (isEn ? 'F' : '여') : isEn ? 'M' : '남';
        loadBtn.textContent = `${p.name} (${gText} · ${p.natal.date} ${p.natal.time.slice(0, 5)})`;
        loadBtn.addEventListener('click', () => {
          const loaded = loadProfileById(p.id);
          if (loaded) {
            const currState = getState();
            const curRoute = getCurrentRoute();
            if (curRoute.type === 'directory' && currState.timeBasis !== 'natal') {
              updateTimeConfig({ timeBasis: 'natal' });
            }
            showToast(
              currState.lang === 'en'
                ? `Loaded profile: ${loaded.name} (${loaded.natal.date} ${loaded.natal.time})`
                : `프로필 불러오기 완료: ${loaded.name} (${loaded.natal.date} ${loaded.natal.time})`
            );
          }
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'profile-chip-del';
        delBtn.title = isEn ? 'Delete profile' : '프로필 삭제';
        delBtn.textContent = '✕';
        delBtn.addEventListener('click', () => {
          deleteProfileById(p.id);
          showToast(
            getState().lang === 'en' ? 'Deleted saved profile.' : '저장된 프로필을 삭제했습니다.'
          );
        });

        chip.append(loadBtn, delBtn);
        return chip;
      });
      profMount.replaceChildren(...chips);
    }
  }
}

/**
 * Computes bundle items for engines currently in the Prompt Bundle Cart.
 */
async function computeCartBundleItems(state) {
  const enginesInCart = state.cart.map((id) => getEngineById(id)).filter(Boolean);
  const chartBlocks = await Promise.all(
    enginesInCart.map((eng) => computeEngineOutput(eng, state))
  );
  return enginesInCart.map((eng, idx) => ({
    id: eng.id,
    no: eng.no,
    nameKo: eng.nameKo,
    nameEn: eng.nameEn,
    rawText: chartBlocks[idx],
  }));
}

/**
 * Binds event listeners once to the static Cart Drawer actions in index.html.
 */
function bindCartDrawerEvents() {
  document.getElementById('btn-cart-close')?.addEventListener('click', () => {
    setCartDrawerOpen(false);
  });

  document.getElementById('btn-cart-clear')?.addEventListener('click', () => {
    clearCart();
    showToast(getState().lang === 'en' ? 'Cleared Prompt Bundle.' : '프롬프트 장바구니를 비웠습니다.');
  });

  document.getElementById('btn-cart-copy-raw')?.addEventListener('click', async () => {
    const curr = getState();
    const bundleItems = await computeCartBundleItems(curr);
    if (bundleItems.length === 0) return;
    const rawPayload = buildMultiSystemBundlePayload({
      bundleItems,
      includeWrapper: false,
      lang: curr.lang,
    });
    await copyToClipboard(rawPayload);
    showToast(
      curr.lang === 'en'
        ? `Copied raw bundle data (${bundleItems.length} systems).`
        : `번들 순수 데이터 복사 완료 (${bundleItems.length}개 시스템)`
    );
  });

  document.getElementById('btn-cart-copy-wrapped')?.addEventListener('click', async () => {
    const curr = getState();
    const bundleItems = await computeCartBundleItems(curr);
    if (bundleItems.length === 0) return;
    const wrappedPayload = buildMultiSystemBundlePayload({
      bundleItems,
      includeWrapper: true,
      question: curr.prompt.question,
      presetId: curr.prompt.preset,
      lang: curr.lang,
    });
    await copyToClipboard(wrappedPayload);
    showToast(
      curr.lang === 'en'
        ? `Copied combined lossless bundle (${bundleItems.length} systems)!`
        : `담긴 ${bundleItems.length}개 시스템 무손실 데이터 통합 복사 완료!`
    );
  });
}

let cartRenderSeq = 0;

/**
 * Syncs the static Multi-System Prompt Bundle Cart Drawer when open.
 */
async function syncCartDrawer(state) {
  const mount = document.getElementById('cart-drawer-mount');
  if (!mount) return;
  const activeRoute = getCurrentRoute();
  if (!state.cartDrawerOpen || activeRoute.type === 'notice' || activeRoute.type === 'community') {
    mount.hidden = true;
    return;
  }

  const isEn = state.lang === 'en';
  mount.hidden = false;
  const seq = ++cartRenderSeq;
  const enginesInCart = state.cart.map((id) => getEngineById(id)).filter(Boolean);

  const titleEl = document.getElementById('cart-drawer-title');
  const copyWrappedBtn = document.getElementById('btn-cart-copy-wrapped');
  const copyRawBtn = document.getElementById('btn-cart-copy-raw');
  const clearBtn = document.getElementById('btn-cart-clear');
  const emptyMsgEl = document.getElementById('cart-empty-msg');
  const itemsListEl = document.getElementById('cart-items-list');
  const previewPreEl = document.getElementById('cart-preview-pre');
  const previewCodeEl = document.getElementById('cart-preview-code');

  if (enginesInCart.length === 0) {
    if (titleEl) {
      titleEl.textContent = isEn
        ? 'Prompt Bundle Cart — 0 Systems Selected'
        : '프롬프트 번들 장바구니 — 담긴 시스템 0개';
    }
    if (copyWrappedBtn) copyWrappedBtn.hidden = true;
    if (copyRawBtn) copyRawBtn.hidden = true;
    if (clearBtn) clearBtn.hidden = true;
    if (emptyMsgEl) emptyMsgEl.hidden = false;
    if (itemsListEl) {
      itemsListEl.hidden = true;
      itemsListEl.replaceChildren();
    }
    if (previewPreEl) previewPreEl.hidden = true;
    if (previewCodeEl) previewCodeEl.textContent = '';
    return;
  }

  if (titleEl) {
    titleEl.textContent = isEn
      ? `Prompt Bundle Cart — ${enginesInCart.length} Cross-System Bundle`
      : `프롬프트 번들 장바구니 — 총 ${enginesInCart.length}개 역학·오라클 시스템 교차 검증 번들`;
  }
  if (copyWrappedBtn) {
    copyWrappedBtn.textContent = isEn
      ? `Copy Combined Bundle (${enginesInCart.length} Systems)`
      : `담긴 ${enginesInCart.length}개 시스템 무손실 데이터 통합 복사`;
    copyWrappedBtn.hidden = false;
  }
  if (copyRawBtn) copyRawBtn.hidden = false;
  if (clearBtn) clearBtn.hidden = false;
  if (emptyMsgEl) emptyMsgEl.hidden = true;
  if (itemsListEl) itemsListEl.hidden = false;
  if (previewPreEl) previewPreEl.hidden = false;

  const chipNodes = enginesInCart.map((eng, idx) => {
    const chip = document.createElement('span');
    chip.className = 'cart-chip';

    const link = document.createElement('a');
    link.href = `/${eng.id}`;
    link.textContent = `${idx + 1}. ${getEngineCodeLabel(eng, state.lang)}`;
    link.addEventListener('click', (e) => {
      if (!isPlainLeftClick(e)) return;
      e.preventDefault();
      navigate(`/${eng.id}`);
    });

    const moveUpBtn = document.createElement('button');
    moveUpBtn.type = 'button';
    moveUpBtn.className = 'cart-chip-remove';
    moveUpBtn.title = isEn ? 'Move left' : '앞으로 이동';
    moveUpBtn.disabled = idx === 0;
    moveUpBtn.textContent = '◀';
    moveUpBtn.addEventListener('click', () => moveCartItem(eng.id, -1));

    const moveDownBtn = document.createElement('button');
    moveDownBtn.type = 'button';
    moveDownBtn.className = 'cart-chip-remove';
    moveDownBtn.title = isEn ? 'Move right' : '뒤로 이동';
    moveDownBtn.disabled = idx === enginesInCart.length - 1;
    moveDownBtn.textContent = '▶';
    moveDownBtn.addEventListener('click', () => moveCartItem(eng.id, 1));

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'cart-chip-remove';
    removeBtn.title = isEn ? 'Remove from bundle' : '장바구니에서 제거';
    removeBtn.textContent = '✕';
    removeBtn.addEventListener('click', () => removeFromCart(eng.id));

    chip.append(link, moveUpBtn, moveDownBtn, removeBtn);
    return chip;
  });
  itemsListEl?.replaceChildren(...chipNodes);

  const bundleItems = await computeCartBundleItems(state);
  if (seq !== cartRenderSeq) return;

  const previewWithWrapper = buildMultiSystemBundlePayload({
    bundleItems,
    includeWrapper: true,
    question: state.prompt.question,
    presetId: state.prompt.preset,
    lang: state.lang,
  });
  if (previewCodeEl) previewCodeEl.textContent = previewWithWrapper;
}

/**
 * Binds event listeners once to the 26 static Directory cards and filter buttons in index.html.
 */
function bindDirectoryEvents() {
  const dirSection = document.getElementById('view-directory');
  if (!dirSection) return;

  dirSection.querySelectorAll('[data-dir-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setDirectoryFilter(btn.getAttribute('data-dir-filter'));
    });
  });

  dirSection.querySelectorAll('[data-quick-cart]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = btn.getAttribute('data-quick-cart');
      const eng = getEngineById(id);
      const curr = getState();
      toggleCartItem(id);
      if (eng) {
        const label = getEngineCodeLabel(eng, curr.lang);
        showToast(
          curr.lang === 'en'
            ? isInCart(id)
              ? `Added to Bundle: ${label}`
              : `Removed from Bundle: ${label}`
            : isInCart(id)
            ? `프롬프트 번들 추가: ${label}`
            : `프롬프트 번들 제거: ${label}`
        );
      }
    });
  });

  dirSection.querySelectorAll('[data-engine-link]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      if (!isPlainLeftClick(e)) return;
      e.preventDefault();
      e.stopPropagation();
      navigate(`/${anchor.getAttribute('data-engine-link')}`);
    });
  });

  dirSection.querySelectorAll('[data-engine-card]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-quick-cart]')) return;
      if (e.target.closest('a') && !isPlainLeftClick(e)) return;
      e.preventDefault();
      navigate(`/${card.getAttribute('data-engine-card')}`);
    });
  });
}

/**
 * Main View 1: Updates static Category-Grouped Directory Menu (/) via hidden attribute & state classes.
 */
function syncDirectoryView(state) {
  const dirSection = document.getElementById('view-directory');
  const wsSection = document.getElementById('view-workspace');
  const boardSection = document.getElementById('view-board');
  if (!dirSection) return;
  dirSection.hidden = false;
  if (wsSection) wsSection.hidden = true;
  if (boardSection) boardSection.hidden = true;
  closeCardZoomModal();

  const isEn = state.lang === 'en';
  const activeFilter = state.directoryFilter || 'ALL';

  dirSection.querySelectorAll('[data-dir-filter]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-dir-filter') === activeFilter);
  });

  let visibleCount = 0;
  dirSection.querySelectorAll('[data-category-section]').forEach((sec) => {
    const secCat = sec.getAttribute('data-category-section');
    const secHidden = activeFilter !== 'ALL' && secCat !== activeFilter;
    sec.hidden = secHidden;

    sec.querySelectorAll('.channel-card').forEach((card) => {
      const engineId = card.getAttribute('data-engine-card');
      card.hidden = secHidden;
      if (!secHidden) visibleCount += 1;

      const inCart = isInCart(engineId);
      card.classList.toggle('in-cart', inCart);

      const cartBtn = card.querySelector('[data-quick-cart]');
      if (cartBtn) {
        cartBtn.classList.toggle('is-active', inCart);
        cartBtn.textContent = inCart
          ? isEn
            ? '✓ Bundled'
            : '✓ 번들 담김'
          : isEn
          ? '+ Bundle'
          : '+ 번들 담기';
      }
    });
  });

  const headingEl = document.getElementById('directory-heading');
  if (headingEl) {
    headingEl.textContent = `DIRECTORY // ${visibleCount} SYSTEMS INDEXED`;
  }
}

/**
 * Dispatches 3D physical simulation (Three.js + cannon-es) or SVG Card/Geomancy stage.
 * Always executes physical simulation (never instant).
 */
let lastVisualSignature = '';

function renderVisualStage(engine, visualPayload, state, { forceReplay = false } = {}) {
  const stageWrapper = document.getElementById('visual-stage-wrapper');
  const stageIndexEl = document.getElementById('visual-stage-index');
  const stageCaptionEl = document.getElementById('visual-stage-caption');
  const resetCamBtn = document.getElementById('btn-stage-reset-cam');
  const foldBtn = document.getElementById('btn-stage-fold');
  const webglMount = document.getElementById('webgl-stage-mount');
  const svgMount = document.getElementById('svg-stage-mount');

  if (!stageWrapper || !webglMount || !svgMount) return;

  if (!visualPayload) {
    stageWrapper.hidden = true;
    lastVisualSignature = '';
    return;
  }

  const isEn = state.lang === 'en';
  stageWrapper.hidden = false;
  stageWrapper.classList.toggle('is-collapsed', state.visualStageCollapsed);
  if (foldBtn) {
    foldBtn.textContent = state.visualStageCollapsed
      ? isEn
        ? '▼ Expand Stage'
        : '▼ 연출 펼치기'
      : isEn
      ? '▲ Fold Stage'
      : '▲ 연출 접기';
  }

  const is3D = visualPayload.type === '3d';
  if (resetCamBtn) resetCamBtn.hidden = !is3D;

  if (is3D) {
    webglMount.hidden = false;
    svgMount.hidden = true;
    svgMount.innerHTML = '';

    if (stageIndexEl) stageIndexEl.textContent = 'STAGE // THREE.JS + CANNON-ES 3D PHYSICS';
    const captionMap = isEn
      ? {
          liuyao: '3 Qianlong Brass Coins × 6 Sequential Rigid-Body Throws (三錢起卦) — 1:1 Synced with Prompt',
          iching: '50 Yarrow Stalks Rapid 18-Change Sortilege (大衍五十 · 十八變) — 1:1 Synced with Prompt',
          meihua: 'Pre-Heaven Bagua Rotating Luopan Dial + Song Counting-Rod Abacus (先天八卦 羅經 + 算木) — 1:1 Synced',
          runes: 'Elder Futhark River-Stone Physical Casting',
          astrodice: '3 Dodecahedral Astrological Dice Rigid-Body Roll',
          astragaloi: '5 Ancient Greek Sheep Knucklebones Asymmetric Roll',
        }
      : {
          liuyao: '건륭통보 3매 × 6회 연속 실제 물리 투척 (三錢起卦 · 프롬프트 동전값 1:1 연동)',
          iching: '주역 대연지수 50시초 18변 빠른 분책·괘일·설사·귀기 연출 (프롬프트 18변 1:1 연동)',
          meihua: '회전식 선천팔괘 나경(羅經) 원반 + 송대 산목(算木) 수리 셈판 (프롬프트 수리·본호변괘 1:1 연동)',
          runes: '엘더 푸타크 강자갈 룬 스톤 물리 캐스팅',
          astrodice: '정십이면체 점성술 주사위 3종 강체 투척',
          astragaloi: '고대 그리스 양 복사뼈 5개 비대칭 강체 투척',
        };
    if (stageCaptionEl) {
      stageCaptionEl.textContent =
        captionMap[visualPayload.simType] || getEngineSchool(engine, state.lang);
    }

    if (state.visualStageCollapsed) return;

    const sig = JSON.stringify({
      engineId: engine.id,
      simType: visualPayload.simType,
      simData: visualPayload.simData,
      lang:
        visualPayload.simType === 'liuyao' ||
        visualPayload.simType === 'iching' ||
        visualPayload.simType === 'meihua'
          ? state.lang
          : undefined,
    });
    if (!forceReplay && sig === lastVisualSignature) return;
    lastVisualSignature = sig;

    const simData = visualPayload.simData || {};
    if (visualPayload.simType === 'liuyao') {
      rollLiuyaoCoins(webglMount, { ...simData, lang: state.lang });
    } else if (visualPayload.simType === 'iching') {
      splitYarrowStalks(webglMount, { ...simData, lang: state.lang });
    } else if (visualPayload.simType === 'meihua') {
      spinMeihuaLuopan(webglMount, { ...simData, lang: state.lang });
    } else if (visualPayload.simType === 'runes') {
      castTokens(webglMount, { type: 'runes', ...simData });
    } else if (visualPayload.simType === 'astrodice') {
      rollAstrodice(webglMount, simData);
    } else if (visualPayload.simType === 'astragaloi') {
      rollAstragaloi(webglMount, simData);
    }
    return;
  }

  // Card / Tableau / Geomancy SVG Stage
  webglMount.hidden = true;
  svgMount.hidden = false;
  lastVisualSignature = '';

  if (visualPayload.type === 'card') {
    if (stageIndexEl) {
      stageIndexEl.textContent = visualPayload.supportsRws
        ? 'STAGE // 1909 RWS ARCHIVE PLATES'
        : 'STAGE // CLASSICAL CARTOMANCY TABLEAU';
    }
    if (stageCaptionEl) {
      stageCaptionEl.textContent = isEn
        ? `${engine.nameEn} — Click any card to inspect the enlarged plate and detailed attributes`
        : `${engine.nameKo} — 카드를 클릭하면 확대 도상 및 상세 해설이 열립니다`;
    }
    if (!state.visualStageCollapsed) {
      const freeSpreadHandlers = visualPayload.freeSpread?.enabled
        ? {
            onToggleCard: (idx, revealed) => {
              const curr = getState();
              const opts = getEngineOptions('tarot', engine.defaultOptions);
              const cnt = clampFreeCardCount(opts.freeCardCount ?? 3);
              setTarotFreeCardRevealed(curr.seed, cnt, idx, revealed);
              updateEngineOptions('tarot', {}, 'tarot-free-flip');
            },
            onRevealAll: () => {
              const curr = getState();
              const opts = getEngineOptions('tarot', engine.defaultOptions);
              const cnt = clampFreeCardCount(opts.freeCardCount ?? 3);
              setAllTarotFreeCardsRevealed(curr.seed, cnt, true);
              updateEngineOptions('tarot', {}, 'tarot-free-flip');
            },
            onCoverAll: () => {
              const curr = getState();
              const opts = getEngineOptions('tarot', engine.defaultOptions);
              const cnt = clampFreeCardCount(opts.freeCardCount ?? 3);
              setAllTarotFreeCardsRevealed(curr.seed, cnt, false);
              updateEngineOptions('tarot', {}, 'tarot-free-flip');
            },
            onLabelChange: (idx, value) => {
              const opts = getEngineOptions('tarot', engine.defaultOptions);
              const nextLabels = normalizeFreeLabels(opts.freeLabels);
              nextLabels[idx] = value;
              updateEngineOptions('tarot', { freeLabels: nextLabels }, 'tarot-free-label');
            },
          }
        : null;

      renderCardStage(svgMount, { ...visualPayload, lang: state.lang, freeSpreadHandlers });
    }
  } else if (visualPayload.type === 'geomancy') {
    if (stageIndexEl) stageIndexEl.textContent = 'STAGE // GEOMANTIC SHIELD & 12-HOUSE CHART';
    if (stageCaptionEl) {
      stageCaptionEl.textContent = isEn
        ? '15-Compartment Shield Tribunal · 16th Reconciler · 12-House Perfection Axes'
        : '전통 15칸 방패 차트 · 제16화해자 · 12하우스 천궁도 성사선';
    }
    if (!state.visualStageCollapsed) {
      renderGeomancyShieldSVG(svgMount, visualPayload, state.lang);
    }
  }
}

/**
 * Binds event listeners once to the static Workspace controls in index.html.
 */
let latestVisualPayload = null;

function bindWorkspaceEvents() {
  document.getElementById('btn-back-dir')?.addEventListener('click', () => {
    navigate('/');
  });

  document.getElementById('btn-workspace-cast')?.addEventListener('click', () => {
    const s = getState();
    if (s.timeBasis !== 'seed') {
      updateTimeConfig({ timeBasis: 'seed' });
    }
    const fresh = rollNewSeed();
    showToast(
      s.lang === 'en'
        ? `Ritual cast complete — New CSPRNG seed: ${fresh}`
        : `리추얼 추첨 완료 — 새 진성 난수 시드: ${fresh}`
    );
  });

  document.getElementById('btn-workspace-replay')?.addEventListener('click', () => {
    const engine = getEngineById(getCurrentRoute().engineId);
    const curr = getState();
    if (!engine) return;
    if (curr.visualStageCollapsed) {
      setVisualStageCollapsed(false);
    }
    renderVisualStage(engine, latestVisualPayload, getState(), { forceReplay: true });
    showToast(
      curr.lang === 'en'
        ? 'Replaying physical simulation for current seed.'
        : '현재 시드 물리 시뮬레이션을 다시 재생합니다.'
    );
  });

  document.getElementById('btn-stage-reset-cam')?.addEventListener('click', () => {
    reset3DCamera();
  });

  document.getElementById('btn-stage-fold')?.addEventListener('click', () => {
    const curr = getState();
    setVisualStageCollapsed(!curr.visualStageCollapsed);
  });

  document.getElementById('btn-copy-raw')?.addEventListener('click', async () => {
    const engine = getEngineById(getCurrentRoute().engineId);
    if (!engine) return;
    const curr = getState();
    if (engine.id === 'tarot') {
      const opts = getEngineOptions('tarot', engine.defaultOptions);
      const cnt = clampFreeCardCount(opts.freeCardCount ?? 3);
      if (opts.spreadId === 'free-spread' && getTarotFreeRevealedIndices(curr.seed, cnt).length < cnt) {
        setAllTarotFreeCardsRevealed(curr.seed, cnt, true);
        updateEngineOptions('tarot', {}, 'tarot-free-flip');
      }
    }
    const latestRaw = await computeEngineOutput(engine, curr);
    const payload = buildPromptPayload({
      chartBlocks: [latestRaw],
      includeWrapper: false,
      lang: curr.lang,
    });
    await copyToClipboard(payload);
    const label = getEngineCodeLabel(engine, curr.lang);
    showToast(
      curr.lang === 'en' ? `Copied raw data: ${label}` : `현재 순수 데이터 복사 완료: ${label}`
    );
  });

  document.getElementById('btn-copy-wrapped')?.addEventListener('click', async () => {
    const engine = getEngineById(getCurrentRoute().engineId);
    if (!engine) return;
    const curr = getState();
    if (engine.id === 'tarot') {
      const opts = getEngineOptions('tarot', engine.defaultOptions);
      const cnt = clampFreeCardCount(opts.freeCardCount ?? 3);
      if (opts.spreadId === 'free-spread' && getTarotFreeRevealedIndices(curr.seed, cnt).length < cnt) {
        setAllTarotFreeCardsRevealed(curr.seed, cnt, true);
        updateEngineOptions('tarot', {}, 'tarot-free-flip');
      }
    }
    const latestRaw = await computeEngineOutput(engine, curr);
    const payload = buildPromptPayload({
      chartBlocks: [latestRaw],
      includeWrapper: true,
      question: curr.prompt.question,
      presetId: curr.prompt.preset,
      lang: curr.lang,
    });
    await copyToClipboard(payload);
    const label = getEngineCodeLabel(engine, curr.lang);
    showToast(
      curr.lang === 'en'
        ? `Copied question + raw data: ${label}`
        : `질문 래퍼 + 데이터 복사 완료: ${label}`
    );
  });

  document.getElementById('chk-workspace-cart')?.addEventListener('change', (e) => {
    const engine = getEngineById(getCurrentRoute().engineId);
    if (!engine) return;
    const curr = getState();
    const label = getEngineCodeLabel(engine, curr.lang);
    toggleCartItem(engine.id, e.target.checked);
    showToast(
      curr.lang === 'en'
        ? e.target.checked
          ? `Added to Prompt Bundle: ${label}`
          : `Removed from Prompt Bundle: ${label}`
        : e.target.checked
        ? `프롬프트 번들에 담았습니다: ${label}`
        : `프롬프트 번들에서 제거했습니다: ${label}`
    );
  });
}

/**
 * Main View 2: Updates static Individual System Workspace (/saju, /tarot, /liuyao, etc.)
 */
let mountedWorkspaceEngineId = null;
let workspaceComputeSeq = 0;

async function syncWorkspaceView(
  engineId,
  state,
  { forceSlotRebuild = false, forceReplay = false, skipStageRender = false } = {}
) {
  const dirSection = document.getElementById('view-directory');
  const wsSection = document.getElementById('view-workspace');
  const boardSection = document.getElementById('view-board');
  if (dirSection) dirSection.hidden = true;
  if (boardSection) boardSection.hidden = true;
  if (!wsSection) return;
  wsSection.hidden = false;

  const isEn = state.lang === 'en';
  const serialEl = document.getElementById('workspace-serial');
  const nameEl = document.getElementById('workspace-name');
  const subEl = document.getElementById('workspace-sub');
  const badgesEl = document.getElementById('workspace-badges');
  const badgeCatEl = document.getElementById('workspace-badge-category');
  const badgeSchoolEl = document.getElementById('workspace-badge-school');
  const wsManualBtnEl = document.getElementById('btn-workspace-manual');
  const ritualBarEl = document.getElementById('workspace-ritual-bar');
  const replayBtnEl = document.getElementById('btn-workspace-replay');
  const seedPillEl = document.getElementById('workspace-seed-pill');
  const slotContainer = document.getElementById('workspace-slot');
  const stageWrapperEl = document.getElementById('visual-stage-wrapper');
  const actionsEl = document.getElementById('workspace-actions');
  const cartChk = document.getElementById('chk-workspace-cart');
  const codeEl = document.getElementById('workspace-raw-code');

  const engine = getEngineById(engineId);
  if (!engine) {
    mountedWorkspaceEngineId = null;
    latestVisualPayload = null;
    if (serialEl) {
      serialEl.hidden = true;
      serialEl.textContent = '';
    }
    if (nameEl) {
      nameEl.textContent = isEn
        ? `404 // Unknown System Route (/${engineId})`
        : `404 // 존재하지 않는 시스템 경로 (/${engineId})`;
    }
    if (subEl) {
      subEl.hidden = true;
      subEl.textContent = '';
    }
    if (badgesEl) badgesEl.hidden = true;
    if (ritualBarEl) ritualBarEl.hidden = true;
    if (stageWrapperEl) stageWrapperEl.hidden = true;
    slotContainer?.replaceChildren();
    if (actionsEl) actionsEl.hidden = true;
    if (codeEl) {
      codeEl.textContent = isEn
        ? `- Error: No divination or oracle engine is registered at (/${engineId}).\n- Click ← DIRECTORY above to return to the 26-system archive.`
        : `- 오류: 요청하신 경로(/${engineId})에 등록된 역학·오라클 엔진이 없습니다.\n- 상단 ← DIRECTORY 버튼을 눌러 26개 역학·오라클 디렉토리 메뉴판으로 복귀하세요.`;
    }
    return;
  }

  const isEngineSwitch = mountedWorkspaceEngineId !== engine.id;
  if (isEngineSwitch) {
    mountedWorkspaceEngineId = engine.id;
    closeCardZoomModal();
    if (actionsEl) actionsEl.hidden = false;
    if (codeEl) codeEl.textContent = isEn ? 'Computing...' : '연산 중...';
  }

  if (serialEl) {
    serialEl.hidden = false;
    serialEl.textContent = `${engine.no}-`;
  }
  if (nameEl) {
    nameEl.textContent = isEn
      ? engine.nameEn
      : engine.nameHanja
      ? `${engine.nameKo} (${engine.nameHanja})`
      : engine.nameKo;
  }
  if (subEl) {
    subEl.hidden = false;
    subEl.textContent = isEn
      ? engine.nameHanja && engine.nameHanja !== engine.nameEn
        ? `${engine.nameKo} · ${engine.nameHanja}`
        : engine.nameKo
      : engine.nameEn;
  }
  if (badgesEl) badgesEl.hidden = false;
  if (badgeCatEl) badgeCatEl.textContent = engine.category;
  if (badgeSchoolEl) badgeSchoolEl.textContent = getEngineSchool(engine, state.lang);
  if (wsManualBtnEl) {
    wsManualBtnEl.setAttribute('href', `/manual?lang=${state.lang}#${engine.id}`);
    wsManualBtnEl.title = isEn
      ? `Read ${engine.nameEn} (#${engine.id}) in Archive Manual`
      : `${engine.nameKo} (#${engine.id}) 상세 해설 및 판독 매뉴얼 보기`;
  }

  if (ritualBarEl) {
    ritualBarEl.hidden = !engine.usesSeed;
  }
  if (replayBtnEl) {
    replayBtnEl.hidden = !engine.hasVisualStage;
  }
  if (seedPillEl) {
    seedPillEl.textContent = `SEED: ${state.seed}`;
  }

  // Render or refresh Engine-specific Special Input Slot
  if (slotContainer && (isEngineSwitch || forceSlotRebuild)) {
    slotContainer.replaceChildren();
    const opts = getEngineOptions(engine.id, engine.defaultOptions);

    if (typeof engine.renderSlot === 'function') {
      engine.renderSlot(slotContainer, {
        state,
        config: opts,
        setConfig: (patch, reasonTag) => {
          updateEngineOptions(engine.id, patch, reasonTag || 'engineOptions');
        },
        onRecompute: () => {
          // Handled reactively via state subscription
        },
      });
    } else if (typeof engine.renderControls === 'function') {
      engine.renderControls(slotContainer, opts, (patch) => {
        updateEngineOptions(engine.id, patch);
      });
    }
    localizeSlotDOM(slotContainer, state.lang);
  }

  // Sync Cart Checkbox
  if (cartChk) {
    cartChk.checked = isInCart(engine.id);
  }

  // Compute Lossless Raw Data + Visual Payload
  const seq = ++workspaceComputeSeq;
  try {
    const result = await computeEngineResult(engine, state);
    if (seq !== workspaceComputeSeq) return;
    latestVisualPayload = result.visualPayload;
    if (codeEl) codeEl.textContent = result.rawText;
    if (!skipStageRender || isEngineSwitch) {
      renderVisualStage(engine, result.visualPayload, state, {
        forceReplay: forceReplay || isEngineSwitch,
      });
    }
  } catch (err) {
    if (seq !== workspaceComputeSeq) return;
    if (codeEl) {
      codeEl.textContent = isEn
        ? `Engine Computation Error\n- System: ${getEngineCodeLabel(engine, 'en')}\n- Details: ${err.message || String(err)}`
        : `엔진 연산 오류\n- 시스템: ${engine.codeLabel}\n- 상세 메시지: ${err.message || String(err)}`;
    }
  }
}

/**
 * Main Route + State Orchestrator
 */
function bootstrap() {
  setBoardToastHandler(showToast);

  if (import.meta.env.PROD) {
    installProductionInspectionGuard();
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((reg) => reg.update()).catch(() => {});
    }
  }

  // Start live CSPRNG + pointer/key physical entropy collector
  let pulseTimer = null;
  initEntropyCollector((snap) => {
    const hashEl = document.getElementById('entropy-pool-hash');
    const countEl = document.getElementById('entropy-sample-count');
    const dotEl = document.getElementById('entropy-pulse-dot');
    if (hashEl) hashEl.textContent = snap.poolHashHex;
    if (countEl) countEl.textContent = String(snap.sampleCount);
    if (dotEl) {
      dotEl.classList.add('is-pulsing');
      if (pulseTimer) clearTimeout(pulseTimer);
      pulseTimer = setTimeout(() => dotEl.classList.remove('is-pulsing'), 110);
    }
  });

  bindGlobalHeaderEvents();
  bindCartDrawerEvents();
  bindDirectoryEvents();
  bindWorkspaceEvents();

  const renderActiveRoute = (route, state, meta = {}) => {
    const activeEngine = route.type === 'engine' ? getEngineById(route.engineId) : null;
    syncStaticI18nDOM(state);
    updateDocumentSeoMeta(route, activeEngine, state.lang);
    syncGlobalHeaderDOM(state);
    syncCartDrawer(state);

    if (meta.reason === 'geoMode') {
      return;
    }

    if (route.type === 'notice' || route.type === 'community') {
      mountedWorkspaceEngineId = null;
      latestVisualPayload = null;
      closeCardZoomModal();
      syncBoardRouteView(route, state);
      return;
    }

    if (meta.reason === 'prompt' && (!activeEngine || !activeEngine.evaluate)) {
      return;
    }

    if (route.type === 'directory') {
      mountedWorkspaceEngineId = null;
      latestVisualPayload = null;
      syncDirectoryView(state);
    } else {
      const shouldRebuildSlot =
        meta.reason === 'lang' ||
        meta.reason === 'gender' ||
        meta.reason === 'profileLoaded' ||
        (route.engineId === 'tarot' && (meta.reason === 'seedRoll' || meta.reason === 'seedEdit')) ||
        (meta.engineId && meta.engineId === route.engineId && meta.reason !== 'tarot-free-label');

      const shouldReplay3D =
        meta.reason === 'seedRoll' ||
        meta.reason === 'seedEdit' ||
        meta.reason === 'visualStageCollapsed';

      syncWorkspaceView(route.engineId, state, {
        forceSlotRebuild: Boolean(shouldRebuildSlot),
        forceReplay: Boolean(shouldReplay3D),
        skipStageRender: meta.reason === 'tarot-free-label',
      });
    }
  };

  subscribe((nextState, meta) => {
    const route = getCurrentRoute();
    renderActiveRoute(route, nextState, meta);
  });

  initRouter((route) => {
    const curr = getState();
    if (route.type === 'engine') {
      const eng = getEngineById(route.engineId);
      if (eng) {
        let preferredBasis = eng.preferredBasis || 'horary';
        // Meihua supports both horary time and seed; keep user's choice if already horary or seed
        if (eng.id === 'meihua' && (curr.timeBasis === 'horary' || curr.timeBasis === 'seed')) {
          preferredBasis = curr.timeBasis;
        }
        if (curr.timeBasis !== preferredBasis) {
          updateTimeConfig({ timeBasis: preferredBasis });
          return;
        }
      }
    }
    renderActiveRoute(route, curr, { reason: 'route' });
  });
}

bootstrap();

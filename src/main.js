import {
  KOREA_CITIES,
  WORLD_CITIES,
  detectGpsLocation,
  findPresetCityById,
  searchNominatim,
} from './core/geo.js';
import {
  PROMPT_PRESETS,
  buildMultiSystemBundlePayload,
  buildPromptPayload,
  copyToClipboard,
} from './core/promptBuilder.js';
import { getCurrentRoute, initRouter, navigate } from './core/router.js';
import {
  ZI_HOUR_MODES,
  calculateSolarTime,
  parseDateAndTimeStrings,
} from './core/solarTime.js';
import {
  buildShareableUrl,
  clearCart,
  deleteProfileById,
  getEngineOptions,
  getState,
  isInCart,
  loadProfileById,
  moveCartItem,
  refreshHoraryNow,
  removeFromCart,
  saveCurrentProfile,
  setCartDrawerOpen,
  setControlsCollapsed,
  setDirectoryFilter,
  subscribe,
  toggleCartItem,
  toggleTheme,
  updateEngineOptions,
  updateGeoConfig,
  updatePromptConfig,
  updateTimeConfig,
} from './core/state.js';
import {
  computeEngineOutput,
  getAllEngines,
  getEngineById,
} from './engines/index.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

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
  const activeTime = state.timeBasis === 'horary' ? state.horary : state.natal;
  const parts = parseDateAndTimeStrings(activeTime.date, activeTime.time);
  return calculateSolarTime({
    ...parts,
    latitude: state.geo.latitude,
    longitude: state.geo.longitude,
    utcOffset: state.geo.utcOffset,
    useTrueSolarTime: state.useTrueSolarTime,
    ziHourMode: state.ziHourMode,
  });
}

/**
 * Mounts the persistent app shell (Global Header + Cart Drawer Mount + Route View Mount + Footer + Toast).
 */
function mountAppShell(root) {
  const s = getState();
  document.documentElement.setAttribute('data-theme', s.theme);

  root.innerHTML = `
    <div class="app-shell">
      <header id="global-frame" class="global-frame${s.controlsCollapsed ? ' is-collapsed' : ''}">
        <div class="global-topbar">
          <a href="#/" id="brand-logo" class="brand-link" title="디렉토리 메뉴판으로 이동">
            <span class="brand-title">[IF4DESTINY // ARCHIVE]</span>
            <span class="brand-sub">EAST-WEST EPHEMERIS &amp; DIVINATION RAW ENGINE v1.0</span>
          </a>
          <div class="topbar-actions topbar-main-actions">
            <button type="button" id="btn-share-url-top" class="btn-mono" title="현재 시공간·위치·질문 설정을 URL 파라미터로 복사">[🔗 URL 공유]</button>
            <button type="button" id="btn-collapse-controls" class="btn-mono"></button>
            <button type="button" id="btn-cart-drawer" class="btn-mono"></button>
            <button type="button" id="btn-theme-toggle" class="btn-mono"></button>
          </div>
        </div>

        <button
          type="button"
          id="collapsed-summary-bar"
          class="collapsed-summary-bar"
          title="클릭하여 시공간·지리·질문 컨트롤 패널 펼치기"
        ></button>

        <div class="global-controls" id="global-controls">
          <!-- 입력 행 1: 시공간 데이터 -->
          <div class="control-row">
            <div class="row-head">
              <span class="row-index">ROW 01 // TIME</span>
              <span class="row-title">시공간 데이터</span>
            </div>
            <div class="row-body">
              <div class="control-cluster control-cluster-basis">
                <div class="segmented-group segmented-basis" role="tablist" aria-label="시각 기준 전환">
                  <button type="button" class="segmented-btn" data-basis-btn="natal">출생 기준 (Natal)</button>
                  <button type="button" class="segmented-btn" data-basis-btn="horary">점사/현재 기준 (Horary/Divination)</button>
                </div>

                <div class="field-inline field-gender">
                  <span class="field-tag">성별:</span>
                  <div class="segmented-group" role="radiogroup" aria-label="성별 선택">
                    <button type="button" class="segmented-btn" data-gender-btn="M">남 (乾)</button>
                    <button type="button" class="segmented-btn" data-gender-btn="F">여 (坤)</button>
                  </div>
                </div>
              </div>

              <div class="time-forms-bar">
                <!-- 출생 기준 입력폼 -->
                <div id="natal-form-group" class="time-form-group">
                  <span class="field-tag time-form-tag">[NATAL 생년월일시]</span>
                  <div class="time-inputs-pair">
                    <input type="date" id="input-natal-date" class="input-mono" step="1" />
                    <input type="time" id="input-natal-time" class="input-mono" step="1" />
                  </div>
                </div>

                <!-- 점사/현재 기준 입력폼 -->
                <div id="horary-form-group" class="time-form-group">
                  <span class="field-tag time-form-tag">[HORARY 점사/현재시각]</span>
                  <div class="time-inputs-pair">
                    <input type="date" id="input-horary-date" class="input-mono" step="1" />
                    <input type="time" id="input-horary-time" class="input-mono" step="1" />
                  </div>
                  <button type="button" id="btn-horary-now" class="btn-mono btn-now-refresh">[⏱️ Now 갱신]</button>
                </div>

                <span id="other-basis-summary" class="other-basis-summary"></span>
              </div>

              <div class="solar-status-bar">
                <label class="checkbox-square">
                  <input type="checkbox" id="chk-true-solar" />
                  <span>진태양시 자동 보정 (경도+균시차)</span>
                </label>

                <span id="solar-live-readout" class="solar-readout"></span>

                <div class="field-inline field-zi-mode">
                  <span class="field-tag">자시 구분:</span>
                  <select id="select-zi-mode" class="input-mono">
                    ${ZI_HOUR_MODES.map((m) => `<option value="${m.id}">${escapeHtml(m.label)}</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <!-- 입력 행 2: 듀얼 지리정보 (방식 A + B) -->
          <div class="control-row">
            <div class="row-head">
              <span class="row-index">ROW 02 // GEO A+B</span>
              <span class="row-title">듀얼 지리정보</span>
            </div>
            <div class="row-body">
              <div class="geo-grid">
                <!-- 방식 A: 내장 50개 도시 + GPS -->
                <div class="geo-method-box geo-method-preset">
                  <span class="field-tag">[A 내장]</span>
                  <select id="select-preset-city" class="input-mono input-grow">
                    <option value="custom">-- 수동 좌표 / 외부 검색 위치 --</option>
                    <optgroup label="한국 주요 시군구 (30)">
                      ${KOREA_CITIES.map(
                        (c) => `<option value="${c.id}">${escapeHtml(c.name)} (${c.lat.toFixed(2)}, ${c.lon.toFixed(2)})</option>`
                      ).join('')}
                    </optgroup>
                    <optgroup label="세계 주요 도시 (20)">
                      ${WORLD_CITIES.map(
                        (c) => `<option value="${c.id}">${escapeHtml(c.name)} (UTC${c.utcOffset >= 0 ? '+' : ''}${c.utcOffset})</option>`
                      ).join('')}
                    </optgroup>
                  </select>
                  <button type="button" id="btn-gps-detect" class="btn-mono btn-gps">[📍 현재 위치 GPS]</button>
                </div>

                <!-- 방식 B: Nominatim API 검색 -->
                <form id="form-nominatim" class="geo-method-box geo-method-search" autocomplete="off">
                  <span class="field-tag">[B 검색]</span>
                  <input
                    type="text"
                    id="input-nominatim-query"
                    class="input-mono input-grow"
                    placeholder="도시·주소 입력 후 Enter (OpenStreetMap Nominatim)"
                  />
                  <button type="submit" id="btn-nominatim-search" class="btn-mono">[검색]</button>
                </form>
              </div>

              <div id="nominatim-results" class="nominatim-results"></div>

              <div class="geo-coords-bar">
                <label class="field-inline coord-field">
                  <span class="field-tag">Latitude:</span>
                  <input type="number" id="input-geo-lat" class="input-mono coord-input" step="0.0001" min="-90" max="90" />
                </label>
                <label class="field-inline coord-field">
                  <span class="field-tag">Longitude:</span>
                  <input type="number" id="input-geo-lon" class="input-mono coord-input" step="0.0001" min="-180" max="180" />
                </label>
                <label class="field-inline coord-field">
                  <span class="field-tag">Timezone(UTC):</span>
                  <input type="number" id="input-geo-tz" class="input-mono tz-input" step="0.25" min="-12" max="14" />
                </label>
                <span id="geo-active-label" class="geo-active-label"></span>
              </div>
            </div>
          </div>

          <!-- 입력 행 3: 질문 & 프롬프트 템플릿 빌더 -->
          <div class="control-row">
            <div class="row-head">
              <span class="row-index">ROW 03 // PROMPT</span>
              <span class="row-title">질문 &amp; 템플릿</span>
            </div>
            <div class="row-body">
              <input
                type="text"
                id="input-question"
                class="input-mono question-input"
                placeholder="점사 질문이나 분석 주제를 입력하세요..."
              />
              <div class="preset-radios" role="radiogroup" aria-label="프롬프트 템플릿 프리셋">
                ${PROMPT_PRESETS.map(
                  (p) => `
                  <label class="radio-chip">
                    <input type="radio" name="prompt-preset" value="${p.id}" />
                    <span>[${escapeHtml(p.label)}]</span>
                  </label>
                `
                ).join('')}
              </div>
            </div>
          </div>

          <!-- 입력 행 4: 프로필 관리 (LocalStorage) & URL 공유 -->
          <div class="control-row">
            <div class="row-head">
              <span class="row-index">ROW 04 // PROFILE</span>
              <span class="row-title">프로필 관리</span>
            </div>
            <div class="row-body">
              <div class="profile-toolbar">
                <form id="form-profile-save" class="profile-save-form" autocomplete="off">
                  <span class="field-tag">[프로필 저장]</span>
                  <input
                    type="text"
                    id="input-profile-name"
                    class="input-mono profile-name-input"
                    placeholder="이름/호칭 (예: 본인, 가족)"
                  />
                  <button type="submit" class="btn-mono btn-profile-save">[💾 현재 출생·위치 저장]</button>
                </form>

                <button type="button" id="btn-share-url-row" class="btn-mono btn-share-row">
                  [🔗 현재 입력 상태 URL 파라미터 공유 링크 복사]
                </button>
              </div>
              <div id="profile-chips-mount" class="profile-chips-list"></div>
            </div>
          </div>
        </div>
      </header>

      <section id="cart-drawer-mount"></section>
      <main id="view-mount"></main>

      <footer class="archive-footer">
        <span><strong>🔒 100% Client-Side Serverless Calculation</strong> — 모든 천문·역학 연산 및 프로필 데이터는 외부 서버 전송 없이 브라우저 내부에서만 처리됩니다.</span>
        <span>IF4DESTINY // 17 CANONICAL SYSTEMS LOSSLESS ARCHIVE</span>
      </footer>
    </div>
    <div id="toast-bar" class="toast-bar" role="status" aria-live="polite"></div>
  `;

  bindGlobalHeaderEvents();
}

function bindGlobalHeaderEvents() {
  document.getElementById('brand-logo').addEventListener('click', (e) => {
    e.preventDefault();
    navigate('/');
  });

  const handleShareUrlCopy = async () => {
    const shareUrl = buildShareableUrl();
    await copyToClipboard(shareUrl);
    showToast('현재 설정이 담긴 공유 URL이 클립보드에 복사되었습니다.');
  };

  document.getElementById('btn-share-url-top').addEventListener('click', handleShareUrlCopy);
  document.getElementById('btn-share-url-row').addEventListener('click', handleShareUrlCopy);

  document.getElementById('btn-collapse-controls').addEventListener('click', () => {
    const s = getState();
    setControlsCollapsed(!s.controlsCollapsed);
  });

  document.getElementById('collapsed-summary-bar').addEventListener('click', () => {
    setControlsCollapsed(false);
  });

  document.getElementById('btn-cart-drawer').addEventListener('click', () => {
    const s = getState();
    setCartDrawerOpen(!s.cartDrawerOpen);
  });

  document.getElementById('btn-theme-toggle').addEventListener('click', () => {
    toggleTheme();
  });

  // Row 1: Basis & Gender
  document.querySelectorAll('[data-basis-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateTimeConfig({ timeBasis: btn.getAttribute('data-basis-btn') });
    });
  });

  document.querySelectorAll('[data-gender-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateTimeConfig({ gender: btn.getAttribute('data-gender-btn') });
    });
  });

  // Natal & Horary date/time inputs
  const normalizeTimeVal = (val) => {
    if (!val) return '00:00:00';
    return val.length === 5 ? `${val}:00` : val;
  };

  document.getElementById('input-natal-date').addEventListener('change', (e) => {
    if (e.target.value) updateTimeConfig({ natal: { date: e.target.value } });
  });
  document.getElementById('input-natal-time').addEventListener('change', (e) => {
    if (e.target.value) updateTimeConfig({ natal: { time: normalizeTimeVal(e.target.value) } });
  });

  document.getElementById('input-horary-date').addEventListener('change', (e) => {
    if (e.target.value) updateTimeConfig({ horary: { date: e.target.value } });
  });
  document.getElementById('input-horary-time').addEventListener('change', (e) => {
    if (e.target.value) updateTimeConfig({ horary: { time: normalizeTimeVal(e.target.value) } });
  });

  document.getElementById('btn-horary-now').addEventListener('click', () => {
    const now = refreshHoraryNow();
    showToast(`점사 시각 갱신 완료: ${now.date} ${now.time}`);
  });

  document.getElementById('chk-true-solar').addEventListener('change', (e) => {
    updateTimeConfig({ useTrueSolarTime: e.target.checked });
  });

  document.getElementById('select-zi-mode').addEventListener('change', (e) => {
    updateTimeConfig({ ziHourMode: e.target.value });
  });

  // Row 2: Method A Preset City + GPS
  document.getElementById('select-preset-city').addEventListener('change', (e) => {
    const city = findPresetCityById(e.target.value);
    if (!city) return;
    document.getElementById('nominatim-results').innerHTML = '';
    updateGeoConfig({
      presetCityId: city.id,
      label: city.name,
      latitude: city.lat,
      longitude: city.lon,
      utcOffset: city.utcOffset,
    });
    showToast(`관측 도시 설정: ${city.name}`);
  });

  const gpsBtn = document.getElementById('btn-gps-detect');
  gpsBtn.addEventListener('click', async () => {
    gpsBtn.disabled = true;
    const origText = gpsBtn.textContent;
    gpsBtn.textContent = '[📍 수신 중...]';
    try {
      const loc = await detectGpsLocation();
      document.getElementById('nominatim-results').innerHTML = '';
      updateGeoConfig({
        presetCityId: 'custom',
        label: loc.name,
        latitude: loc.lat,
        longitude: loc.lon,
        utcOffset: loc.utcOffset,
      });
      showToast(`GPS 위치 반영 완료 (±${loc.accuracyMeters}m)`);
    } catch (err) {
      showToast(err.message || 'GPS 위치를 가져오지 못했습니다.');
    } finally {
      gpsBtn.disabled = false;
      gpsBtn.textContent = origText;
    }
  });

  // Row 2: Method B Nominatim Search
  const nomForm = document.getElementById('form-nominatim');
  const nomInput = document.getElementById('input-nominatim-query');
  const nomBtn = document.getElementById('btn-nominatim-search');
  const nomResultsEl = document.getElementById('nominatim-results');

  nomForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = nomInput.value.trim();
    if (!q) {
      showToast('검색할 도시명이나 주소를 입력해 주세요.');
      return;
    }
    nomBtn.disabled = true;
    nomBtn.textContent = '[검색 중...]';
    try {
      const results = await searchNominatim(q);
      if (results.length === 0) {
        nomResultsEl.innerHTML = '';
        showToast(`검색 결과가 없습니다: "${q}"`);
        return;
      }

      const primary = results[0];
      updateGeoConfig({
        presetCityId: 'custom',
        label: primary.shortName,
        latitude: primary.lat,
        longitude: primary.lon,
        utcOffset: primary.utcOffset,
      });
      showToast(`자동 세팅 완료: ${primary.shortName} (UTC${primary.utcOffset >= 0 ? '+' : ''}${primary.utcOffset})`);

      if (results.length > 1) {
        nomResultsEl.innerHTML = results
          .map(
            (item, idx) => `
            <button type="button" class="nominatim-item" data-nom-idx="${idx}">
              <span>${idx === 0 ? '✓ ' : ''}${escapeHtml(item.displayName)}</span>
              <span class="nominatim-coords">${item.lat.toFixed(4)}, ${item.lon.toFixed(4)} | UTC${item.utcOffset >= 0 ? '+' : ''}${item.utcOffset}</span>
            </button>
          `
          )
          .join('');

        nomResultsEl.querySelectorAll('[data-nom-idx]').forEach((itemBtn) => {
          itemBtn.addEventListener('click', () => {
            const picked = results[Number(itemBtn.getAttribute('data-nom-idx'))];
            updateGeoConfig({
              presetCityId: 'custom',
              label: picked.shortName,
              latitude: picked.lat,
              longitude: picked.lon,
              utcOffset: picked.utcOffset,
            });
            nomResultsEl.innerHTML = '';
            showToast(`위치 선택 완료: ${picked.shortName}`);
          });
        });
      } else {
        nomResultsEl.innerHTML = '';
      }
    } catch (err) {
      showToast(err.message || 'Nominatim 지리 검색 중 오류가 발생했습니다.');
    } finally {
      nomBtn.disabled = false;
      nomBtn.textContent = '[검색]';
    }
  });

  // Row 2: Manual Latitude / Longitude / Timezone fields
  const bindNumericGeoField = (id, key, min, max) => {
    const el = document.getElementById(id);
    const applyVal = () => {
      const parsed = Number(el.value);
      if (!Number.isFinite(parsed)) return;
      const clamped = Math.max(min, Math.min(max, parsed));
      updateGeoConfig({
        presetCityId: 'custom',
        label: `수동 좌표 (${key === 'latitude' ? clamped : getState().geo.latitude}, ${key === 'longitude' ? clamped : getState().geo.longitude})`,
        [key]: clamped,
      });
    };
    el.addEventListener('change', applyVal);
  };

  bindNumericGeoField('input-geo-lat', 'latitude', -90, 90);
  bindNumericGeoField('input-geo-lon', 'longitude', -180, 180);
  bindNumericGeoField('input-geo-tz', 'utcOffset', -12, 14);

  // Row 3: Question & Presets
  document.getElementById('input-question').addEventListener('input', (e) => {
    updatePromptConfig({ question: e.target.value });
  });

  document.querySelectorAll('input[name="prompt-preset"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      updatePromptConfig({ preset: e.target.value });
    });
  });

  // Row 4: Profile Save Form
  const profileForm = document.getElementById('form-profile-save');
  const profileNameInput = document.getElementById('input-profile-name');
  profileForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = profileNameInput.value.trim();
    if (!name) {
      showToast('저장할 프로필 이름을 입력해 주세요.');
      profileNameInput.focus();
      return;
    }
    const saved = saveCurrentProfile(name);
    if (saved) {
      profileNameInput.value = '';
      showToast(`프로필 저장 완료: [${saved.name}] (${saved.natal.date} ${saved.natal.time})`);
    }
  });
}

/**
 * Updates global header DOM controls without disturbing active keyboard focus.
 */
function syncGlobalHeaderDOM(state) {
  const frame = document.getElementById('global-frame');
  frame.classList.toggle('is-collapsed', state.controlsCollapsed);

  const collapseBtn = document.getElementById('btn-collapse-controls');
  collapseBtn.textContent = state.controlsCollapsed ? '[▼ 입력 펼치기]' : '[▲ 입력 접기]';

  const cartBtn = document.getElementById('btn-cart-drawer');
  cartBtn.textContent = `[🛒 번들 (${state.cart.length})]`;
  cartBtn.title = `프롬프트 번들 장바구니 (${state.cart.length}개 시스템 담김)`;
  cartBtn.classList.toggle('is-active', state.cartDrawerOpen || state.cart.length > 0);

  const themeBtn = document.getElementById('btn-theme-toggle');
  themeBtn.textContent = `[THEME: ${state.theme.toUpperCase()}]`;

  const isHorary = state.timeBasis === 'horary';
  const solarSnap = getActiveBasisSolarSnapshot(state);

  const collapsedSummaryEl = document.getElementById('collapsed-summary-bar');
  if (collapsedSummaryEl) {
    const activeTag = isHorary ? 'HORARY' : 'NATAL';
    const activeDt = isHorary
      ? `${state.horary.date} ${state.horary.time}`
      : `${state.natal.date} ${state.natal.time}`;
    const genderShort = state.gender === 'F' ? '여(坤)' : '남(乾)';
    const tsTag = state.useTrueSolarTime ? '진태양시 ON' : '진태양시 OFF';
    collapsedSummaryEl.innerHTML =
      `<span><strong>[${activeTag}]</strong> ${escapeHtml(activeDt)} · ${genderShort} · ${escapeHtml(state.geo.label)} · ${tsTag}</span>` +
      `<span class="collapsed-summary-hint">[▼ 탭하여 수정]</span>`;
  }

  // Row 1 toggles
  document.querySelectorAll('[data-basis-btn]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-basis-btn') === state.timeBasis);
  });
  document.querySelectorAll('[data-gender-btn]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-gender-btn') === state.gender);
  });

  document.getElementById('natal-form-group').classList.toggle('is-inactive', isHorary);
  document.getElementById('horary-form-group').classList.toggle('is-inactive', !isHorary);

  const setInputSafely = (id, val) => {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el && String(el.value) !== String(val)) {
      el.value = val;
    }
  };

  setInputSafely('input-natal-date', state.natal.date);
  setInputSafely('input-natal-time', state.natal.time);
  setInputSafely('input-horary-date', state.horary.date);
  setInputSafely('input-horary-time', state.horary.time);

  const otherSummaryEl = document.getElementById('other-basis-summary');
  otherSummaryEl.textContent = isHorary
    ? `출생(Natal): ${state.natal.date} ${state.natal.time}`
    : `점사(Horary): ${state.horary.date} ${state.horary.time}`;

  const chkSolar = document.getElementById('chk-true-solar');
  chkSolar.checked = state.useTrueSolarTime;
  setInputSafely('select-zi-mode', state.ziHourMode);

  const readoutEl = document.getElementById('solar-live-readout');
  const statusTag = state.useTrueSolarTime ? 'ON' : 'OFF';
  readoutEl.innerHTML =
    `보정 [${statusTag}]: <strong>${escapeHtml(solarSnap.formatted.rawTotalOffsetKo)}</strong> ` +
    `(경도 ${escapeHtml(solarSnap.formatted.longitudeOffsetKo)} / 균시차 ${escapeHtml(solarSnap.formatted.equationOfTimeKo)}) ` +
    `→ 진태양시 <strong>${escapeHtml(solarSnap.formatted.trueSolar)}</strong>`;

  // Row 2 Geo
  const citySelect = document.getElementById('select-preset-city');
  const cityOptionExists = Array.from(citySelect.options).some((o) => o.value === state.geo.presetCityId);
  setInputSafely('select-preset-city', cityOptionExists ? state.geo.presetCityId : 'custom');
  setInputSafely('input-geo-lat', state.geo.latitude);
  setInputSafely('input-geo-lon', state.geo.longitude);
  setInputSafely('input-geo-tz', state.geo.utcOffset);

  const geoLabelEl = document.getElementById('geo-active-label');
  geoLabelEl.textContent = `적용 지점: ${state.geo.label} (${solarSnap.formatted.utcOffsetLabel})`;

  // Row 3 Question & Presets
  setInputSafely('input-question', state.prompt.question);
  document.querySelectorAll('input[name="prompt-preset"]').forEach((radio) => {
    radio.checked = radio.value === state.prompt.preset;
  });

  // Row 4 Saved Profiles Chips
  const profMount = document.getElementById('profile-chips-mount');
  if (profMount) {
    if (state.profiles.length === 0) {
      profMount.innerHTML = '<span class="field-tag profile-empty-hint">저장된 프로필 없음 — 자주 보는 출생 정보(생년월일시·위경도·성별)를 브라우저에 저장해 원클릭으로 불러올 수 있습니다.</span>';
    } else {
      profMount.innerHTML = state.profiles
        .map(
          (p) => `
          <span class="profile-chip">
            <button type="button" class="profile-chip-load" data-load-profile="${escapeHtml(p.id)}" title="${escapeHtml(p.geo?.label || '')}">
              👤 ${escapeHtml(p.name)} (${p.gender === 'F' ? '여' : '남'} · ${escapeHtml(p.natal.date)} ${escapeHtml(p.natal.time.slice(0, 5))})
            </button>
            <button type="button" class="profile-chip-del" data-del-profile="${escapeHtml(p.id)}" title="프로필 삭제">✕</button>
          </span>
        `
        )
        .join('');

      profMount.querySelectorAll('[data-load-profile]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const loaded = loadProfileById(btn.getAttribute('data-load-profile'));
          if (loaded) {
            showToast(`프로필 불러오기 완료: [${loaded.name}] (${loaded.natal.date} ${loaded.natal.time})`);
          }
        });
      });

      profMount.querySelectorAll('[data-del-profile]').forEach((btn) => {
        btn.addEventListener('click', () => {
          deleteProfileById(btn.getAttribute('data-del-profile'));
          showToast('저장된 프로필을 삭제했습니다.');
        });
      });
    }
  }
}

/**
 * Renders the Multi-System Prompt Bundle Cart Drawer when open (Phase 7 §2 format).
 */
let cartRenderSeq = 0;
async function renderCartDrawer(state) {
  const mount = document.getElementById('cart-drawer-mount');
  if (!state.cartDrawerOpen) {
    mount.innerHTML = '';
    return;
  }

  const seq = ++cartRenderSeq;
  const enginesInCart = state.cart.map((id) => getEngineById(id)).filter(Boolean);

  if (enginesInCart.length === 0) {
    mount.innerHTML = `
      <div class="cart-drawer">
        <div class="cart-drawer-header">
          <span class="cart-drawer-title">[🛒 프롬프트 번들 장바구니 — 담긴 시스템 0개]</span>
          <button type="button" class="btn-mono" data-cart-action="close">[✕ 닫기]</button>
        </div>
        <div class="cart-drawer-body">
          <div class="cart-empty">장바구니가 비어 있습니다. 디렉토리 카드나 개별 워크스페이스에서 [+ 프롬프트 번들에 담기]를 선택하세요.</div>
        </div>
      </div>
    `;
    mount.querySelector('[data-cart-action="close"]').addEventListener('click', () => setCartDrawerOpen(false));
    return;
  }

  const chartBlocks = await Promise.all(
    enginesInCart.map((eng) => computeEngineOutput(eng, state))
  );
  if (seq !== cartRenderSeq) return;

  const bundleItems = enginesInCart.map((eng, idx) => ({
    id: eng.id,
    no: eng.no,
    nameKo: eng.nameKo,
    rawText: chartBlocks[idx],
  }));

  const previewWithWrapper = buildMultiSystemBundlePayload({
    bundleItems,
    includeWrapper: true,
    question: state.prompt.question,
    presetId: state.prompt.preset,
  });

  mount.innerHTML = `
    <div class="cart-drawer">
      <div class="cart-drawer-header">
        <span class="cart-drawer-title">[🛒 프롬프트 번들 장바구니 — 총 ${enginesInCart.length}개 역학 시스템 교차 검증 번들]</span>
        <div class="topbar-actions cart-drawer-actions">
          <button type="button" class="btn-mono btn-solid cart-btn-primary" data-cart-action="copy-wrapped">[🚀 담긴 ${enginesInCart.length}개 시스템 무손실 데이터 통합 복사]</button>
          <button type="button" class="btn-mono" data-cart-action="copy-raw">[📋 순수 데이터만 복사]</button>
          <button type="button" class="btn-mono" data-cart-action="clear">[비우기]</button>
          <button type="button" class="btn-mono" data-cart-action="close">[✕ 닫기]</button>
        </div>
      </div>
      <div class="cart-drawer-body">
        <div class="cart-items-list">
          ${enginesInCart
            .map(
              (eng, idx) => `
              <span class="cart-chip">
                <a href="#/${eng.id}">[${idx + 1}. ${escapeHtml(eng.nameKo)}]</a>
                <button type="button" class="cart-chip-remove" data-move-up="${eng.id}" title="앞으로 이동" ${idx === 0 ? 'disabled' : ''}>◀</button>
                <button type="button" class="cart-chip-remove" data-move-down="${eng.id}" title="뒤로 이동" ${idx === enginesInCart.length - 1 ? 'disabled' : ''}>▶</button>
                <button type="button" class="cart-chip-remove" data-remove-id="${eng.id}" title="장바구니에서 제거">✕</button>
              </span>
            `
            )
            .join('')}
        </div>
        <pre class="raw-data-pre"><code>${escapeHtml(previewWithWrapper)}</code></pre>
      </div>
    </div>
  `;

  mount.querySelector('[data-cart-action="close"]').addEventListener('click', () => setCartDrawerOpen(false));
  mount.querySelector('[data-cart-action="clear"]').addEventListener('click', () => {
    clearCart();
    showToast('프롬프트 장바구니를 비웠습니다.');
  });

  mount.querySelector('[data-cart-action="copy-raw"]').addEventListener('click', async () => {
    const rawPayload = buildMultiSystemBundlePayload({ bundleItems, includeWrapper: false });
    await copyToClipboard(rawPayload);
    showToast(`번들 순수 데이터 복사 완료 (${enginesInCart.length}개 시스템)`);
  });

  mount.querySelector('[data-cart-action="copy-wrapped"]').addEventListener('click', async () => {
    await copyToClipboard(previewWithWrapper);
    showToast(`담긴 ${enginesInCart.length}개 시스템 무손실 데이터 통합 복사 완료!`);
  });

  mount.querySelectorAll('[data-remove-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      removeFromCart(btn.getAttribute('data-remove-id'));
    });
  });

  mount.querySelectorAll('[data-move-up]').forEach((btn) => {
    btn.addEventListener('click', () => moveCartItem(btn.getAttribute('data-move-up'), -1));
  });

  mount.querySelectorAll('[data-move-down]').forEach((btn) => {
    btn.addEventListener('click', () => moveCartItem(btn.getAttribute('data-move-down'), 1));
  });
}

/**
 * Main View 1: Directory Menu (#/) — Does NOT compute any engine charts!
 */
function renderDirectoryView(mount, state) {
  const allEngines = getAllEngines();
  const activeFilter = state.directoryFilter || 'ALL';
  const filtered =
    activeFilter === 'ALL'
      ? allEngines
      : allEngines.filter((e) => e.category === activeFilter);

  const counts = {
    ALL: allEngines.length,
    NATAL: allEngines.filter((e) => e.category === 'NATAL').length,
    HORARY: allEngines.filter((e) => e.category === 'HORARY').length,
    DIVINATION: allEngines.filter((e) => e.category === 'DIVINATION').length,
  };

  mount.innerHTML = `
    <div class="directory-toolbar">
      <div class="directory-heading">
        DIRECTORY // ${filtered.length} SYSTEMS INDEXED (LAZY ON-DEMAND COMPUTATION)
      </div>
      <div class="directory-filters">
        ${['ALL', 'NATAL', 'HORARY', 'DIVINATION']
          .map(
            (cat) => `
            <button type="button" class="btn-mono ${activeFilter === cat ? 'is-active' : ''}" data-dir-filter="${cat}">
              [${cat} (${counts[cat]})]
            </button>
          `
          )
          .join('')}
      </div>
    </div>

    <div class="directory-grid">
      ${filtered
        .map((eng) => {
          const inCart = isInCart(eng.id);
          return `
            <article class="channel-card ${inCart ? 'in-cart' : ''}" data-engine-card="${eng.id}" tabindex="0" role="link" aria-label="${escapeHtml(eng.nameKo)} 워크스페이스 열기">
              <div>
                <div class="card-top">
                  <span class="card-serial">${eng.no}</span>
                  <span class="card-category">${eng.category}</span>
                </div>
                <div class="card-names">
                  <div class="card-title-ko">${escapeHtml(eng.nameKo)}</div>
                  <div class="card-title-hanja">${escapeHtml(eng.nameHanja)}</div>
                  <div class="card-title-en">${escapeHtml(eng.nameEn)}</div>
                </div>
              </div>
              <div class="card-bottom">
                <span class="card-school" title="${escapeHtml(eng.school)}">${escapeHtml(eng.school)}</span>
                <button
                  type="button"
                  class="btn-mono card-cart-btn ${inCart ? 'is-active' : ''}"
                  data-quick-cart="${eng.id}"
                  title="프롬프트 번들에 담기/제거"
                >${inCart ? '[✓ 번들 담김]' : '[+ 번들 담기]'}</button>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;

  mount.querySelectorAll('[data-dir-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setDirectoryFilter(btn.getAttribute('data-dir-filter'));
    });
  });

  mount.querySelectorAll('[data-quick-cart]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-quick-cart');
      const eng = getEngineById(id);
      toggleCartItem(id);
      showToast(
        isInCart(id)
          ? `프롬프트 번들 추가: [${eng.no}] ${eng.nameKo}`
          : `프롬프트 번들 제거: [${eng.no}] ${eng.nameKo}`
      );
    });
  });

  mount.querySelectorAll('[data-engine-card]').forEach((card) => {
    const openCard = () => navigate(`/${card.getAttribute('data-engine-card')}`);
    card.addEventListener('click', openCard);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCard();
      }
    });
  });
}

/**
 * Main View 2: Individual System Workspace (#/saju, #/liuyao, etc.)
 */
let mountedWorkspaceEngineId = null;
let workspaceComputeSeq = 0;

async function renderWorkspaceView(mount, engineId, state, { forceSlotRebuild = false } = {}) {
  const engine = getEngineById(engineId);
  if (!engine) {
    mountedWorkspaceEngineId = null;
    mount.innerHTML = `
      <div class="workspace-frame">
        <div class="workspace-header">
          <div class="workspace-title-group">
            <button type="button" class="btn-mono" id="btn-back-dir">[← DIRECTORY]</button>
            <span class="workspace-name">404 // 존재하지 않는 시스템 슬러그 (#/${escapeHtml(engineId)})</span>
          </div>
        </div>
        <div class="raw-data-section">
          <pre class="raw-data-pre"><code>- 오류: 요청하신 경로(#/${escapeHtml(engineId)})에 등록된 역학 엔진이 없습니다.\n- 상단 [← DIRECTORY] 버튼을 눌러 17개 역학 디렉토리 메뉴판으로 복귀하세요.</code></pre>
        </div>
      </div>
    `;
    document.getElementById('btn-back-dir').addEventListener('click', () => navigate('/'));
    return;
  }

  const needSkeletonMount =
    mountedWorkspaceEngineId !== engine.id || !document.getElementById('workspace-raw-code');

  if (needSkeletonMount) {
    mountedWorkspaceEngineId = engine.id;
    mount.innerHTML = `
      <section class="workspace-frame">
        <div class="workspace-header">
          <div class="workspace-title-group">
            <button type="button" class="btn-mono" id="btn-back-dir">[← DIRECTORY]</button>
            <span class="workspace-serial">${engine.no}</span>
            <span class="workspace-name">${escapeHtml(engine.nameKo)} (${escapeHtml(engine.nameHanja)})</span>
            <span class="workspace-sub">${escapeHtml(engine.nameEn)}</span>
          </div>
          <div class="workspace-badges">
            <span class="badge-mono">${engine.category}</span>
            <span class="badge-mono">${escapeHtml(engine.school)}</span>
          </div>
        </div>

        <div id="workspace-slot" class="workspace-slot"></div>

        <div class="workspace-actions">
          <div class="workspace-copy-group">
            <button type="button" id="btn-copy-raw" class="btn-mono">[📋 현재 데이터만 복사]</button>
            <button type="button" id="btn-copy-wrapped" class="btn-mono btn-solid">[🤖 질문 래퍼 + 현재 데이터 복사]</button>
          </div>
          <label class="checkbox-square workspace-cart-toggle">
            <input type="checkbox" id="chk-workspace-cart" />
            <span>[+ 프롬프트 번들에 담기]</span>
          </label>
        </div>

        <div class="raw-data-section">
          <pre class="raw-data-pre"><code id="workspace-raw-code">연산 중...</code></pre>
        </div>
      </section>
    `;

    document.getElementById('btn-back-dir').addEventListener('click', () => navigate('/'));

    document.getElementById('btn-copy-raw').addEventListener('click', async () => {
      const latestRaw = await computeEngineOutput(engine, getState());
      const payload = buildPromptPayload({ chartBlocks: [latestRaw], includeWrapper: false });
      await copyToClipboard(payload);
      showToast(`현재 순수 데이터 복사 완료: [${engine.no}] ${engine.nameKo}`);
    });

    document.getElementById('btn-copy-wrapped').addEventListener('click', async () => {
      const curr = getState();
      const latestRaw = await computeEngineOutput(engine, curr);
      const payload = buildPromptPayload({
        chartBlocks: [latestRaw],
        includeWrapper: true,
        question: curr.prompt.question,
        presetId: curr.prompt.preset,
      });
      await copyToClipboard(payload);
      showToast(`질문 래퍼 + 데이터 복사 완료: [${engine.no}] ${engine.nameKo}`);
    });

    document.getElementById('chk-workspace-cart').addEventListener('change', (e) => {
      toggleCartItem(engine.id, e.target.checked);
      showToast(
        e.target.checked
          ? `프롬프트 번들에 담았습니다: [${engine.no}] ${engine.nameKo}`
          : `프롬프트 번들에서 제거했습니다: [${engine.no}] ${engine.nameKo}`
      );
    });
  }

  // Render or refresh Engine-specific Special Input Slot
  const slotContainer = document.getElementById('workspace-slot');
  if (slotContainer && (needSkeletonMount || forceSlotRebuild)) {
    slotContainer.innerHTML = '';
    if (typeof engine.renderControls === 'function') {
      const opts = getEngineOptions(engine.id, engine.defaultOptions);
      engine.renderControls(slotContainer, opts, (patch) => {
        updateEngineOptions(engine.id, patch);
      });
    }
  }

  // Sync Cart Checkbox
  const cartChk = document.getElementById('chk-workspace-cart');
  if (cartChk) {
    cartChk.checked = isInCart(engine.id);
  }

  // Compute Lossless Raw Data
  const seq = ++workspaceComputeSeq;
  try {
    const rawText = await computeEngineOutput(engine, state);
    if (seq !== workspaceComputeSeq) return;
    const codeEl = document.getElementById('workspace-raw-code');
    if (codeEl) {
      codeEl.textContent = rawText;
    }
  } catch (err) {
    const codeEl = document.getElementById('workspace-raw-code');
    if (codeEl) {
      codeEl.textContent = `[엔진 연산 오류]\n- 시스템: ${engine.nameKo}\n- 상세 메시지: ${err.message || String(err)}`;
    }
  }
}

/**
 * Main Route + State Orchestrator
 */
function bootstrap() {
  const appRoot = document.getElementById('app');
  mountAppShell(appRoot);

  const viewMount = document.getElementById('view-mount');

  const renderActiveRoute = (route, state, meta = {}) => {
    syncGlobalHeaderDOM(state);
    renderCartDrawer(state);

    if (route.type === 'directory') {
      mountedWorkspaceEngineId = null;
      if (meta.reason !== 'prompt') {
        renderDirectoryView(viewMount, state);
      }
    } else {
      renderWorkspaceView(viewMount, route.engineId, state, {
        forceSlotRebuild: meta.reason === 'engineOptions' && meta.engineId === route.engineId,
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
        const preferredBasis = eng.category === 'NATAL' ? 'natal' : 'horary';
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

import {
  detectGpsLocation,
  findPresetCityById,
  searchNominatim,
} from './core/geo.js';
import {
  buildMultiSystemBundlePayload,
  buildPromptPayload,
  copyToClipboard,
} from './core/promptBuilder.js';
import { getCurrentRoute, initRouter, navigate } from './core/router.js';
import {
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
  getEngineById,
} from './engines/index.js';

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
 * Binds event listeners once to the static Global Header controls in index.html.
 */
function bindGlobalHeaderEvents() {
  document.getElementById('brand-logo')?.addEventListener('click', (e) => {
    e.preventDefault();
    navigate('/');
  });

  const handleShareUrlCopy = async () => {
    const shareUrl = buildShareableUrl();
    await copyToClipboard(shareUrl);
    showToast('현재 설정이 담긴 공유 URL이 클립보드에 복사되었습니다.');
  };

  document.getElementById('btn-share-url-top')?.addEventListener('click', handleShareUrlCopy);
  document.getElementById('btn-share-url-row')?.addEventListener('click', handleShareUrlCopy);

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

  document.getElementById('btn-link-if4tune')?.addEventListener('click', () => {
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
    showToast(`점사 시각 갱신 완료: ${now.date} ${now.time}`);
  });

  document.getElementById('chk-true-solar')?.addEventListener('change', (e) => {
    updateTimeConfig({ useTrueSolarTime: e.target.checked });
  });

  document.getElementById('select-zi-mode')?.addEventListener('change', (e) => {
    updateTimeConfig({ ziHourMode: e.target.value });
  });

  // Row 2: Method A Preset City + GPS
  const nomResultsEl = document.getElementById('nominatim-results');

  document.getElementById('select-preset-city')?.addEventListener('change', (e) => {
    const city = findPresetCityById(e.target.value);
    if (!city) return;
    nomResultsEl?.replaceChildren();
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
  if (gpsBtn) {
    gpsBtn.addEventListener('click', async () => {
      gpsBtn.disabled = true;
      const origText = gpsBtn.textContent;
      gpsBtn.textContent = '수신 중...';
      try {
        const loc = await detectGpsLocation();
        nomResultsEl?.replaceChildren();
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
  }

  // Row 2: Method B Nominatim Search
  const nomForm = document.getElementById('form-nominatim');
  const nomInput = document.getElementById('input-nominatim-query');
  const nomBtn = document.getElementById('btn-nominatim-search');

  if (nomForm && nomInput && nomBtn) {
    nomForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = nomInput.value.trim();
      if (!q) {
        showToast('검색할 도시명이나 주소를 입력해 주세요.');
        return;
      }
      nomBtn.disabled = true;
      nomBtn.textContent = '검색 중...';
      try {
        const results = await searchNominatim(q);
        if (results.length === 0) {
          nomResultsEl?.replaceChildren();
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

        if (results.length > 1 && nomResultsEl) {
          const items = results.map((item, idx) => {
            const itemBtn = document.createElement('button');
            itemBtn.type = 'button';
            itemBtn.className = 'nominatim-item';

            const nameSpan = document.createElement('span');
            nameSpan.textContent = `${idx === 0 ? '✓ ' : ''}${item.displayName}`;

            const coordsSpan = document.createElement('span');
            coordsSpan.className = 'nominatim-coords';
            coordsSpan.textContent = `${item.lat.toFixed(4)}, ${item.lon.toFixed(4)} | UTC${item.utcOffset >= 0 ? '+' : ''}${item.utcOffset}`;

            itemBtn.append(nameSpan, coordsSpan);
            itemBtn.addEventListener('click', () => {
              updateGeoConfig({
                presetCityId: 'custom',
                label: item.shortName,
                latitude: item.lat,
                longitude: item.lon,
                utcOffset: item.utcOffset,
              });
              nomResultsEl.replaceChildren();
              showToast(`위치 선택 완료: ${item.shortName}`);
            });
            return itemBtn;
          });
          nomResultsEl.replaceChildren(...items);
        } else {
          nomResultsEl?.replaceChildren();
        }
      } catch (err) {
        showToast(err.message || 'Nominatim 지리 검색 중 오류가 발생했습니다.');
      } finally {
        nomBtn.disabled = false;
        nomBtn.textContent = '검색';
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
  document.getElementById('input-question')?.addEventListener('input', (e) => {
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
  if (profileForm && profileNameInput) {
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
        showToast(`프로필 저장 완료: ${saved.name} (${saved.natal.date} ${saved.natal.time})`);
      }
    });
  }
}

let renderedProfilesRef = null;

/**
 * Updates global header DOM controls in place without disturbing active keyboard focus.
 */
function syncGlobalHeaderDOM(state) {
  document.documentElement.setAttribute('data-theme', state.theme);

  const frame = document.getElementById('global-frame');
  frame?.classList.toggle('is-collapsed', state.controlsCollapsed);

  const collapseBtn = document.getElementById('btn-collapse-controls');
  if (collapseBtn) {
    collapseBtn.textContent = state.controlsCollapsed ? '▼ 입력 펼치기' : '▲ 입력 접기';
  }

  const cartBtn = document.getElementById('btn-cart-drawer');
  if (cartBtn) {
    cartBtn.textContent = `번들 (${state.cart.length})`;
    cartBtn.title = `프롬프트 번들 장바구니 (${state.cart.length}개 시스템 담김)`;
    cartBtn.classList.toggle('is-active', state.cartDrawerOpen || state.cart.length > 0);
  }

  const themeBtn = document.getElementById('btn-link-if4tune');
  if (themeBtn) {
    window.open('//if4tune.netlify.app', '_blank', 'noopener,noreferrer');
  }

  const isHorary = state.timeBasis === 'horary';
  const solarSnap = getActiveBasisSolarSnapshot(state);

  const collapsedSummaryTag = document.getElementById('collapsed-summary-tag');
  const collapsedSummaryBody = document.getElementById('collapsed-summary-body');
  if (collapsedSummaryTag && collapsedSummaryBody) {
    const activeTag = isHorary ? 'HORARY' : 'NATAL';
    const activeDt = isHorary
      ? `${state.horary.date} ${state.horary.time}`
      : `${state.natal.date} ${state.natal.time}`;
    const genderShort = state.gender === 'F' ? '여(坤)' : '남(乾)';
    const tsTag = state.useTrueSolarTime ? '진태양시 ON' : '진태양시 OFF';
    collapsedSummaryTag.textContent = activeTag;
    collapsedSummaryBody.textContent = ` ${activeDt} · ${genderShort} · ${state.geo.label} · ${tsTag}`;
  }

  // Row 1 toggles
  document.querySelectorAll('[data-basis-btn]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-basis-btn') === state.timeBasis);
  });
  document.querySelectorAll('[data-gender-btn]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-gender-btn') === state.gender);
  });

  document.getElementById('natal-form-group')?.classList.toggle('is-inactive', isHorary);
  document.getElementById('horary-form-group')?.classList.toggle('is-inactive', !isHorary);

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

  setTextSafely(
    'other-basis-summary',
    isHorary
      ? `출생(Natal): ${state.natal.date} ${state.natal.time}`
      : `점사(Horary): ${state.horary.date} ${state.horary.time}`
  );

  const chkSolar = document.getElementById('chk-true-solar');
  if (chkSolar) chkSolar.checked = state.useTrueSolarTime;
  setInputSafely('select-zi-mode', state.ziHourMode);

  setTextSafely('solar-status-tag', state.useTrueSolarTime ? 'ON' : 'OFF');
  setTextSafely('solar-total-offset', solarSnap.formatted.rawTotalOffsetKo);
  setTextSafely(
    'solar-detail-offsets',
    `경도 ${solarSnap.formatted.longitudeOffsetKo} / 균시차 ${solarSnap.formatted.equationOfTimeKo}`
  );
  setTextSafely('solar-true-time', solarSnap.formatted.trueSolar);

  // Row 2 Geo
  const citySelect = document.getElementById('select-preset-city');
  if (citySelect) {
    const cityOptionExists = Array.from(citySelect.options).some((o) => o.value === state.geo.presetCityId);
    setInputSafely('select-preset-city', cityOptionExists ? state.geo.presetCityId : 'custom');
  }
  setInputSafely('input-geo-lat', state.geo.latitude);
  setInputSafely('input-geo-lon', state.geo.longitude);
  setInputSafely('input-geo-tz', state.geo.utcOffset);

  setTextSafely('geo-active-label', `적용 지점: ${state.geo.label} (${solarSnap.formatted.utcOffsetLabel})`);

  // Row 3 Question & Presets
  setInputSafely('input-question', state.prompt.question);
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
      emptyHint.textContent =
        '저장된 프로필 없음 — 자주 보는 출생 정보(생년월일시·위경도·성별)를 브라우저에 저장해 원클릭으로 불러올 수 있습니다.';
      profMount.replaceChildren(emptyHint);
    } else {
      const chips = state.profiles.map((p) => {
        const chip = document.createElement('span');
        chip.className = 'profile-chip';

        const loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.className = 'profile-chip-load';
        loadBtn.title = p.geo?.label || '';
        loadBtn.textContent = `${p.name} (${p.gender === 'F' ? '여' : '남'} · ${p.natal.date} ${p.natal.time.slice(0, 5)})`;
        loadBtn.addEventListener('click', () => {
          const loaded = loadProfileById(p.id);
          if (loaded) {
            showToast(`프로필 불러오기 완료: ${loaded.name} (${loaded.natal.date} ${loaded.natal.time})`);
          }
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'profile-chip-del';
        delBtn.title = '프로필 삭제';
        delBtn.textContent = '✕';
        delBtn.addEventListener('click', () => {
          deleteProfileById(p.id);
          showToast('저장된 프로필을 삭제했습니다.');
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
    showToast('프롬프트 장바구니를 비웠습니다.');
  });

  document.getElementById('btn-cart-copy-raw')?.addEventListener('click', async () => {
    const curr = getState();
    const bundleItems = await computeCartBundleItems(curr);
    if (bundleItems.length === 0) return;
    const rawPayload = buildMultiSystemBundlePayload({ bundleItems, includeWrapper: false });
    await copyToClipboard(rawPayload);
    showToast(`번들 순수 데이터 복사 완료 (${bundleItems.length}개 시스템)`);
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
    });
    await copyToClipboard(wrappedPayload);
    showToast(`담긴 ${bundleItems.length}개 시스템 무손실 데이터 통합 복사 완료!`);
  });
}

let cartRenderSeq = 0;

/**
 * Syncs the static Multi-System Prompt Bundle Cart Drawer when open.
 */
async function syncCartDrawer(state) {
  const mount = document.getElementById('cart-drawer-mount');
  if (!mount) return;
  if (!state.cartDrawerOpen) {
    mount.hidden = true;
    return;
  }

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
    if (titleEl) titleEl.textContent = '프롬프트 번들 장바구니 — 담긴 시스템 0개';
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

  if (titleEl) titleEl.textContent = `프롬프트 번들 장바구니 — 총 ${enginesInCart.length}개 역학 시스템 교차 검증 번들`;
  if (copyWrappedBtn) {
    copyWrappedBtn.textContent = `담긴 ${enginesInCart.length}개 시스템 무손실 데이터 통합 복사`;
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
    link.href = `#/${eng.id}`;
    link.textContent = `${idx + 1}. ${eng.nameKo}`;

    const moveUpBtn = document.createElement('button');
    moveUpBtn.type = 'button';
    moveUpBtn.className = 'cart-chip-remove';
    moveUpBtn.title = '앞으로 이동';
    moveUpBtn.disabled = idx === 0;
    moveUpBtn.textContent = '◀';
    moveUpBtn.addEventListener('click', () => moveCartItem(eng.id, -1));

    const moveDownBtn = document.createElement('button');
    moveDownBtn.type = 'button';
    moveDownBtn.className = 'cart-chip-remove';
    moveDownBtn.title = '뒤로 이동';
    moveDownBtn.disabled = idx === enginesInCart.length - 1;
    moveDownBtn.textContent = '▶';
    moveDownBtn.addEventListener('click', () => moveCartItem(eng.id, 1));

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'cart-chip-remove';
    removeBtn.title = '장바구니에서 제거';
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
  });
  if (previewCodeEl) previewCodeEl.textContent = previewWithWrapper;
}

/**
 * Binds event listeners once to the 17 static Directory cards and filter buttons in index.html.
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
      e.stopPropagation();
      const id = btn.getAttribute('data-quick-cart');
      const eng = getEngineById(id);
      toggleCartItem(id);
      if (eng) {
        showToast(
          isInCart(id)
            ? `프롬프트 번들 추가: ${eng.no} ${eng.nameKo}`
            : `프롬프트 번들 제거: ${eng.no} ${eng.nameKo}`
        );
      }
    });
  });

  dirSection.querySelectorAll('[data-engine-card]').forEach((card) => {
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
 * Main View 1: Updates static Directory Menu (#/) via hidden attribute & state classes only.
 */
function syncDirectoryView(state) {
  const dirSection = document.getElementById('view-directory');
  const wsSection = document.getElementById('view-workspace');
  if (!dirSection) return;
  dirSection.hidden = false;
  if (wsSection) wsSection.hidden = true;

  const activeFilter = state.directoryFilter || 'ALL';

  dirSection.querySelectorAll('[data-dir-filter]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-dir-filter') === activeFilter);
  });

  let visibleCount = 0;
  dirSection.querySelectorAll('.channel-card').forEach((card) => {
    const engineId = card.getAttribute('data-engine-card');
    const category = card.getAttribute('data-category');
    const shouldHide = activeFilter !== 'ALL' && category !== activeFilter;
    card.hidden = shouldHide;
    if (!shouldHide) visibleCount += 1;

    const inCart = isInCart(engineId);
    card.classList.toggle('in-cart', inCart);

    const cartBtn = card.querySelector('[data-quick-cart]');
    if (cartBtn) {
      cartBtn.classList.toggle('is-active', inCart);
      cartBtn.textContent = inCart ? '✓ 번들 담김' : '+ 번들 담기';
    }
  });

  const headingEl = document.getElementById('directory-heading');
  if (headingEl) {
    headingEl.textContent = `DIRECTORY // ${visibleCount} SYSTEMS INDEXED`;
  }
}

/**
 * Binds event listeners once to the static Workspace controls in index.html.
 */
function bindWorkspaceEvents() {
  document.getElementById('btn-back-dir')?.addEventListener('click', () => {
    navigate('/');
  });

  document.getElementById('btn-copy-raw')?.addEventListener('click', async () => {
    const engine = getEngineById(getCurrentRoute().engineId);
    if (!engine) return;
    const latestRaw = await computeEngineOutput(engine, getState());
    const payload = buildPromptPayload({ chartBlocks: [latestRaw], includeWrapper: false });
    await copyToClipboard(payload);
    showToast(`현재 순수 데이터 복사 완료: ${engine.no} ${engine.nameKo}`);
  });

  document.getElementById('btn-copy-wrapped')?.addEventListener('click', async () => {
    const engine = getEngineById(getCurrentRoute().engineId);
    if (!engine) return;
    const curr = getState();
    const latestRaw = await computeEngineOutput(engine, curr);
    const payload = buildPromptPayload({
      chartBlocks: [latestRaw],
      includeWrapper: true,
      question: curr.prompt.question,
      presetId: curr.prompt.preset,
    });
    await copyToClipboard(payload);
    showToast(`질문 래퍼 + 데이터 복사 완료: ${engine.no} ${engine.nameKo}`);
  });

  document.getElementById('chk-workspace-cart')?.addEventListener('change', (e) => {
    const engine = getEngineById(getCurrentRoute().engineId);
    if (!engine) return;
    toggleCartItem(engine.id, e.target.checked);
    showToast(
      e.target.checked
        ? `프롬프트 번들에 담았습니다: ${engine.no} ${engine.nameKo}`
        : `프롬프트 번들에서 제거했습니다: ${engine.no} ${engine.nameKo}`
    );
  });
}

/**
 * Main View 2: Updates static Individual System Workspace (#/saju, #/liuyao, etc.)
 */
let mountedWorkspaceEngineId = null;
let workspaceComputeSeq = 0;

async function syncWorkspaceView(engineId, state, { forceSlotRebuild = false } = {}) {
  const dirSection = document.getElementById('view-directory');
  const wsSection = document.getElementById('view-workspace');
  if (dirSection) dirSection.hidden = true;
  if (!wsSection) return;
  wsSection.hidden = false;

  const serialEl = document.getElementById('workspace-serial');
  const nameEl = document.getElementById('workspace-name');
  const subEl = document.getElementById('workspace-sub');
  const badgesEl = document.getElementById('workspace-badges');
  const badgeCatEl = document.getElementById('workspace-badge-category');
  const badgeSchoolEl = document.getElementById('workspace-badge-school');
  const slotContainer = document.getElementById('workspace-slot');
  const actionsEl = document.getElementById('workspace-actions');
  const cartChk = document.getElementById('chk-workspace-cart');
  const codeEl = document.getElementById('workspace-raw-code');

  const engine = getEngineById(engineId);
  if (!engine) {
    mountedWorkspaceEngineId = null;
    if (serialEl) {
      serialEl.hidden = true;
      serialEl.textContent = '';
    }
    if (nameEl) nameEl.textContent = `404 // 존재하지 않는 시스템 슬러그 (#/${engineId})`;
    if (subEl) {
      subEl.hidden = true;
      subEl.textContent = '';
    }
    if (badgesEl) badgesEl.hidden = true;
    slotContainer?.replaceChildren();
    if (actionsEl) actionsEl.hidden = true;
    if (codeEl) {
      codeEl.textContent =
        `- 오류: 요청하신 경로(#/${engineId})에 등록된 역학 엔진이 없습니다.\n` +
        '- 상단 ← DIRECTORY 버튼을 눌러 17개 역학 디렉토리 메뉴판으로 복귀하세요.';
    }
    return;
  }

  const isEngineSwitch = mountedWorkspaceEngineId !== engine.id;
  if (isEngineSwitch) {
    mountedWorkspaceEngineId = engine.id;
    if (serialEl) {
      serialEl.hidden = false;
      serialEl.textContent = engine.no;
    }
    if (nameEl) nameEl.textContent = `${engine.nameKo} (${engine.nameHanja})`;
    if (subEl) {
      subEl.hidden = false;
      subEl.textContent = engine.nameEn;
    }
    if (badgesEl) badgesEl.hidden = false;
    if (badgeCatEl) badgeCatEl.textContent = engine.category;
    if (badgeSchoolEl) badgeSchoolEl.textContent = engine.school;
    if (actionsEl) actionsEl.hidden = false;
    if (codeEl) codeEl.textContent = '연산 중...';
  }

  // Render or refresh Engine-specific Special Input Slot
  if (slotContainer && (isEngineSwitch || forceSlotRebuild)) {
    slotContainer.replaceChildren();
    if (typeof engine.renderControls === 'function') {
      const opts = getEngineOptions(engine.id, engine.defaultOptions);
      engine.renderControls(slotContainer, opts, (patch) => {
        updateEngineOptions(engine.id, patch);
      });
    }
  }

  // Sync Cart Checkbox
  if (cartChk) {
    cartChk.checked = isInCart(engine.id);
  }

  // Compute Lossless Raw Data
  const seq = ++workspaceComputeSeq;
  try {
    const rawText = await computeEngineOutput(engine, state);
    if (seq !== workspaceComputeSeq) return;
    if (codeEl) codeEl.textContent = rawText;
  } catch (err) {
    if (seq !== workspaceComputeSeq) return;
    if (codeEl) {
      codeEl.textContent = `엔진 연산 오류\n- 시스템: ${engine.nameKo}\n- 상세 메시지: ${err.message || String(err)}`;
    }
  }
}

/**
 * Main Route + State Orchestrator (Static HTML-First DOM Binding)
 */
function bootstrap() {
  bindGlobalHeaderEvents();
  bindCartDrawerEvents();
  bindDirectoryEvents();
  bindWorkspaceEvents();

  const renderActiveRoute = (route, state, meta = {}) => {
    syncGlobalHeaderDOM(state);
    syncCartDrawer(state);

    if (meta.reason === 'prompt') {
      return;
    }

    if (route.type === 'directory') {
      mountedWorkspaceEngineId = null;
      syncDirectoryView(state);
    } else {
      syncWorkspaceView(route.engineId, state, {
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

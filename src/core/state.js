import { generateCryptoSeed } from './entropy.js';
import { findPresetCityById, resolveIanaUtcOffset } from './geo.js';
import { detectBrowserDefaultLang, LANG_STORAGE_KEY } from './i18n.js';

const STORAGE_KEYS = {
  STATE: 'if4ever.state.v2',
  CART: 'if4ever.cart.v2',
  PROFILES: 'if4ever.profiles.v1',
  LANG: LANG_STORAGE_KEY,
};

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function getNowDateTimeStrings() {
  const now = new Date();
  const date = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  const time = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
  return { date, time };
}

function safeReadJson(key, fallback) {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function safeReadRaw(key) {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteRaw(key, value) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage restrictions
  }
}

const initialNow = getNowDateTimeStrings();
const savedState = safeReadJson(STORAGE_KEYS.STATE, safeReadJson('if4ever.state.v1', {}));
const savedCart = safeReadJson(STORAGE_KEYS.CART, safeReadJson('if4ever.cart.v1', []));
const savedProfiles = safeReadJson(STORAGE_KEYS.PROFILES, []);

const VALID_TIME_BASES = ['natal', 'horary', 'seed'];
const VALID_GEO_MODES = ['preset', 'search', 'manual'];
const VALID_LANGS = ['ko', 'en'];

const explicitStoredLang = safeReadRaw(STORAGE_KEYS.LANG);
const hasExplicitLang =
  VALID_LANGS.includes(explicitStoredLang) ||
  (Boolean(savedState.langExplicit) && VALID_LANGS.includes(savedState.lang));

const initialLang = VALID_LANGS.includes(explicitStoredLang)
  ? explicitStoredLang
  : Boolean(savedState.langExplicit) && VALID_LANGS.includes(savedState.lang)
  ? savedState.lang
  : detectBrowserDefaultLang();

const initialPresetId = savedState.geo?.presetCityId ?? 'kr-seoul';
const initialPresetCity = findPresetCityById(initialPresetId);
const initialGeoInputMode =
  initialPresetId && initialPresetId !== 'custom'
    ? 'preset'
    : VALID_GEO_MODES.includes(savedState.geoInputMode)
    ? savedState.geoInputMode
    : 'search';

const state = {
  lang: initialLang,
  langExplicit: hasExplicitLang,
  controlsCollapsed: Boolean(savedState.controlsCollapsed ?? false),
  visualStageCollapsed: Boolean(savedState.visualStageCollapsed ?? false),
  cartDrawerOpen: false,
  directoryFilter: 'ALL',
  geoInputMode: initialGeoInputMode,

  // Row 1: Spatio-Temporal + CSPRNG Seed Data (3 bases: natal | horary | seed)
  timeBasis: VALID_TIME_BASES.includes(savedState.timeBasis) ? savedState.timeBasis : 'natal',
  gender: savedState.gender === 'F' ? 'F' : 'M',
  seed:
    typeof savedState.seed === 'string' && savedState.seed.trim().length > 0
      ? savedState.seed.trim()
      : generateCryptoSeed('IF4E'),
  natal: {
    date: savedState.natal?.date || '1995-05-15',
    time: savedState.natal?.time || '14:30:00',
  },
  // Horary/Divination defaults to current moment (Now) on session start
  horary: {
    date: initialNow.date,
    time: initialNow.time,
  },
  useTrueSolarTime:
    savedState.useTrueSolarTime !== undefined ? Boolean(savedState.useTrueSolarTime) : true,
  ziHourMode: ['yajasi', 'jojasi', 'normal'].includes(savedState.ziHourMode)
    ? savedState.ziHourMode
    : 'yajasi',

  // Row 2: Dual Geographic Info + IANA Timezone (Method A + Offline DB B + Manual)
  geo: {
    presetCityId: initialPresetId,
    label: savedState.geo?.label || '서울특별시 (중구·종로)',
    latitude: Number.isFinite(Number(savedState.geo?.latitude))
      ? Number(savedState.geo.latitude)
      : 37.5665,
    longitude: Number.isFinite(Number(savedState.geo?.longitude))
      ? Number(savedState.geo.longitude)
      : 126.978,
    utcOffset: Number.isFinite(Number(savedState.geo?.utcOffset))
      ? Number(savedState.geo.utcOffset)
      : 9,
    ianaTz:
      typeof savedState.geo?.ianaTz === 'string'
        ? savedState.geo.ianaTz
        : initialPresetCity?.ianaTz ?? (initialPresetId === 'kr-seoul' ? 'Asia/Seoul' : ''),
  },

  // Row 3: Question & Prompt Template Preset (Session-volatile: cleared on page reload/revisit unless hydrated from URL)
  prompt: {
    question: '',
    preset: 'none',
  },

  // Per-engine extension control slot state
  engineOptions:
    savedState.engineOptions && typeof savedState.engineOptions === 'object'
      ? savedState.engineOptions
      : {},

  // LocalStorage-backed Prompt Bundle Cart (array of engine IDs)
  cart: Array.isArray(savedCart) ? savedCart.filter((id) => typeof id === 'string') : [],

  // LocalStorage-backed Saved Natal/Geo Profiles
  profiles: Array.isArray(savedProfiles)
    ? savedProfiles.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
    : [],
};

/**
 * Keeps `state.geo.utcOffset` synchronized with the active date/time when an IANA timezone is set.
 * (`Asia/Seoul` remains nominal `9` so `solarTime.js` applies KASI historical UTC+8.5 & Summer Time rules.)
 */
function syncActiveIanaUtcOffset() {
  if (!state.geo.ianaTz) return;
  const activeTime = state.timeBasis === 'natal' ? state.natal : state.horary;
  state.geo.utcOffset = resolveIanaUtcOffset(
    state.geo.ianaTz,
    activeTime.date,
    activeTime.time,
    state.geo.utcOffset
  );
}

/**
 * Automatically aligns Lenormand (#28 Gentleman / #29 Lady) and Kipper (#01 Main Male / #02 Main Female)
 * significators whenever ROW 01 gender is selected or loaded.
 */
function syncGenderSignificators(gender, { force = true } = {}) {
  const isFemale = gender === 'F';
  const curLen = state.engineOptions.lenormand || {};
  const curKip = state.engineOptions.kipper || {};

  state.engineOptions = {
    ...state.engineOptions,
    lenormand: {
      ...curLen,
      significatorNumber: force
        ? isFemale
          ? 29
          : 28
        : Number(curLen.significatorNumber) === 28 || Number(curLen.significatorNumber) === 29
        ? Number(curLen.significatorNumber)
        : isFemale
        ? 29
        : 28,
    },
    kipper: {
      ...curKip,
      mainPersonNum: force
        ? isFemale
          ? 2
          : 1
        : Number(curKip.mainPersonNum) === 1 || Number(curKip.mainPersonNum) === 2
        ? Number(curKip.mainPersonNum)
        : isFemale
        ? 2
        : 1,
    },
  };
}

// Initialize significator defaults from saved gender if not already set
syncGenderSignificators(state.gender, { force: false });

export function formatRitualTimestamp(ts = {}) {
  const d = String(ts?.date || state.horary.date || '').trim();
  const t = String(ts?.time || state.horary.time || '').trim();
  return `${d} ${t}`.trim();
}

/**
 * Hydrates state from URL Query Parameters (?nd=1995-05-15&nt=14:30:00&seed=...) if present on page load.
 */
function hydrateFromUrlQuery() {
  if (typeof window === 'undefined' || !window.location?.search) return;
  const params = new URLSearchParams(window.location.search);
  if (Array.from(params.keys()).length === 0) return;

  const nd = params.get('nd');
  const nt = params.get('nt');
  const hd = params.get('hd');
  const ht = params.get('ht');
  const g = params.get('g');
  const tb = params.get('tb');
  const seedParam = params.get('seed');
  const ts = params.get('ts');
  const zi = params.get('zi');
  const lat = params.get('lat');
  const lon = params.get('lon');
  const tz = params.get('tz');
  const itz = params.get('itz') || params.get('tzId');
  const loc = params.get('loc');
  const city = params.get('city');
  const q = params.get('q');
  const pr = params.get('pr');
  const cartParam = params.get('cart');
  const langParam = params.get('lang');

  if (VALID_LANGS.includes(String(langParam || '').toLowerCase())) {
    state.lang = String(langParam).toLowerCase();
    state.langExplicit = true;
    safeWriteRaw(STORAGE_KEYS.LANG, state.lang);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(nd || '')) state.natal.date = nd;
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(nt || '')) {
    state.natal.time = nt.length === 5 ? `${nt}:00` : nt;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(hd || '')) state.horary.date = hd;
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(ht || '')) {
    state.horary.time = ht.length === 5 ? `${ht}:00` : ht;
  }
  if (g === 'M' || g === 'F') {
    state.gender = g;
    syncGenderSignificators(g, { force: true });
  }
  if (VALID_TIME_BASES.includes(tb || '')) state.timeBasis = tb;
  if (seedParam && seedParam.trim().length > 0) state.seed = seedParam.trim();
  if (ts === '0' || ts === '1') state.useTrueSolarTime = ts === '1';
  if (['yajasi', 'jojasi', 'normal'].includes(zi || '')) state.ziHourMode = zi;

  if (lat !== null && Number.isFinite(Number(lat))) {
    state.geo.latitude = Math.max(-90, Math.min(90, Number(lat)));
  }
  if (lon !== null && Number.isFinite(Number(lon))) {
    state.geo.longitude = Math.max(-180, Math.min(180, Number(lon)));
  }
  if (tz !== null && Number.isFinite(Number(tz))) {
    state.geo.utcOffset = Math.max(-12, Math.min(14, Number(tz)));
  }
  if (loc) state.geo.label = loc;
  if (city) {
    state.geo.presetCityId = city;
    state.geoInputMode = city !== 'custom' ? 'preset' : state.geoInputMode;
  }

  if (itz !== null) {
    state.geo.ianaTz = itz.trim();
    if (state.geo.ianaTz && tz === null) {
      syncActiveIanaUtcOffset();
    }
  } else if (city && findPresetCityById(city)) {
    state.geo.ianaTz = findPresetCityById(city).ianaTz || '';
    if (tz === null) syncActiveIanaUtcOffset();
  } else if ((lat !== null || lon !== null || tz !== null) && (!city || city === 'custom')) {
    state.geo.ianaTz = '';
  }

  if (q !== null) state.prompt.question = q;
  if (pr) state.prompt.preset = pr;
  if (cartParam) {
    const items = cartParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length > 0) state.cart = items;
  }
}

hydrateFromUrlQuery();
syncActiveIanaUtcOffset();

// Sync cross-tab language changes (e.g. if user switches language in manual.html)
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEYS.LANG && VALID_LANGS.includes(e.newValue)) {
      if (state.lang !== e.newValue) {
        state.lang = e.newValue;
        state.langExplicit = true;
        notify({ reason: 'lang' });
      }
    }
  });
}

const listeners = new Set();

function persistState() {
  safeWriteJson(STORAGE_KEYS.STATE, {
    ...(state.langExplicit ? { lang: state.lang, langExplicit: true } : {}),
    controlsCollapsed: state.controlsCollapsed,
    visualStageCollapsed: state.visualStageCollapsed,
    timeBasis: state.timeBasis,
    geoInputMode: state.geoInputMode,
    gender: state.gender,
    seed: state.seed,
    natal: state.natal,
    useTrueSolarTime: state.useTrueSolarTime,
    ziHourMode: state.ziHourMode,
    geo: state.geo,
    engineOptions: state.engineOptions,
  });
  safeWriteJson(STORAGE_KEYS.CART, state.cart);
  safeWriteJson(STORAGE_KEYS.PROFILES, state.profiles);
}

function notify(meta = { reason: 'update' }) {
  listeners.forEach((fn) => fn(state, meta));
}

export function getState() {
  return state;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setControlsCollapsed(collapsed) {
  state.controlsCollapsed = Boolean(collapsed);
  persistState();
  notify({ reason: 'controlsCollapsed' });
}

export function setVisualStageCollapsed(collapsed) {
  state.visualStageCollapsed = Boolean(collapsed);
  persistState();
  notify({ reason: 'visualStageCollapsed' });
}

export function setCartDrawerOpen(open) {
  state.cartDrawerOpen = Boolean(open);
  notify({ reason: 'cartDrawer' });
}

export function setDirectoryFilter(category) {
  state.directoryFilter = category || 'ALL';
  notify({ reason: 'directoryFilter' });
}

export function setGeoInputMode(mode) {
  if (!VALID_GEO_MODES.includes(mode)) return;
  if (state.geoInputMode === mode) return;
  state.geoInputMode = mode;
  persistState();
  notify({ reason: 'geoMode' });
}

export function setLanguage(nextLang) {
  const normalized = String(nextLang || '').toLowerCase() === 'en' ? 'en' : 'ko';
  state.langExplicit = true;
  safeWriteRaw(STORAGE_KEYS.LANG, normalized);
  if (state.lang === normalized) {
    persistState();
    return state.lang;
  }
  state.lang = normalized;
  persistState();
  notify({ reason: 'lang' });
  return state.lang;
}

export function toggleLanguage() {
  return setLanguage(state.lang === 'ko' ? 'en' : 'ko');
}

export function updateTimeConfig(patch) {
  let genderChanged = false;
  if (patch.timeBasis && VALID_TIME_BASES.includes(patch.timeBasis)) {
    state.timeBasis = patch.timeBasis;
  }
  if (patch.gender === 'M' || patch.gender === 'F') {
    state.gender = patch.gender;
    syncGenderSignificators(state.gender, { force: true });
    genderChanged = true;
  }
  if (patch.natal) state.natal = { ...state.natal, ...patch.natal };
  if (patch.horary) state.horary = { ...state.horary, ...patch.horary };
  if (patch.useTrueSolarTime !== undefined) state.useTrueSolarTime = Boolean(patch.useTrueSolarTime);
  if (patch.ziHourMode) state.ziHourMode = patch.ziHourMode;
  syncActiveIanaUtcOffset();
  persistState();
  notify({ reason: genderChanged ? 'gender' : 'time' });
}

export function rollNewSeed() {
  const freshSeed = generateCryptoSeed('IF4E');
  const now = getNowDateTimeStrings();
  state.seed = freshSeed;
  state.horary = { date: now.date, time: now.time };
  syncActiveIanaUtcOffset();
  persistState();
  notify({ reason: 'seedRoll', animate: true });
  return freshSeed;
}

export function setSeedValue(rawSeed) {
  const cleaned = String(rawSeed || '').trim();
  state.seed = cleaned || generateCryptoSeed('IF4E');
  persistState();
  notify({ reason: 'seedEdit', animate: true });
  return state.seed;
}

export function refreshHoraryNow() {
  const now = getNowDateTimeStrings();
  state.horary = { date: now.date, time: now.time };
  syncActiveIanaUtcOffset();
  notify({ reason: 'horaryNow' });
  return now;
}

function syncUrlGeoParams() {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const params = new URLSearchParams(window.location.search);
    params.set('lat', String(state.geo.latitude));
    params.set('lon', String(state.geo.longitude));
    params.set('tz', String(state.geo.utcOffset));
    if (state.geo.ianaTz) {
      params.set('itz', state.geo.ianaTz);
      params.set('tzId', state.geo.ianaTz);
    } else {
      params.delete('itz');
      params.delete('tzId');
    }
    params.set('loc', state.geo.label || '');
    params.set('city', state.geo.presetCityId || 'custom');
    const pathname = window.location.pathname || '/';
    const hash = window.location.hash || '';
    window.history.replaceState(window.history.state, '', `${pathname}?${params.toString()}${hash}`);
  } catch {
    // Ignore History API restrictions
  }
}

export function updateGeoConfig(patch) {
  state.geo = {
    ...state.geo,
    ...patch,
    latitude: patch.latitude !== undefined ? Number(patch.latitude) : state.geo.latitude,
    longitude: patch.longitude !== undefined ? Number(patch.longitude) : state.geo.longitude,
    utcOffset: patch.utcOffset !== undefined ? Number(patch.utcOffset) : state.geo.utcOffset,
    ianaTz: patch.ianaTz !== undefined ? String(patch.ianaTz || '') : state.geo.ianaTz || '',
  };
  if (patch.ianaTz && patch.utcOffset === undefined) {
    syncActiveIanaUtcOffset();
  }
  persistState();
  syncUrlGeoParams();
  notify({ reason: 'geo' });
}

export function updatePromptConfig(patch) {
  state.prompt = { ...state.prompt, ...patch };
  notify({ reason: 'prompt' });
}

export function getEngineOptions(engineId, defaults = {}) {
  return {
    ...defaults,
    ...(state.engineOptions[engineId] || {}),
  };
}

export function updateEngineOptions(engineId, patch, metaReason = 'engineOptions') {
  state.engineOptions = {
    ...state.engineOptions,
    [engineId]: {
      ...(state.engineOptions[engineId] || {}),
      ...patch,
    },
  };
  persistState();
  notify({ reason: metaReason, engineId });
}

export function isInCart(engineId) {
  return state.cart.includes(engineId);
}

export function addToCart(engineId) {
  if (!engineId || state.cart.includes(engineId)) return;
  state.cart = [...state.cart, engineId];
  persistState();
  notify({ reason: 'cart' });
}

export function removeFromCart(engineId) {
  if (!state.cart.includes(engineId)) return;
  state.cart = state.cart.filter((id) => id !== engineId);
  persistState();
  notify({ reason: 'cart' });
}

export function toggleCartItem(engineId, forceState) {
  const shouldInclude = forceState !== undefined ? Boolean(forceState) : !isInCart(engineId);
  if (shouldInclude) {
    addToCart(engineId);
  } else {
    removeFromCart(engineId);
  }
}

export function moveCartItem(engineId, direction) {
  const idx = state.cart.indexOf(engineId);
  if (idx === -1) return;
  const targetIdx = idx + direction;
  if (targetIdx < 0 || targetIdx >= state.cart.length) return;
  const next = [...state.cart];
  const [item] = next.splice(idx, 1);
  next.splice(targetIdx, 0, item);
  state.cart = next;
  persistState();
  notify({ reason: 'cart' });
}

export function clearCart() {
  state.cart = [];
  persistState();
  notify({ reason: 'cart' });
}

/**
 * Profile Management (LocalStorage) — Save, Load, Delete
 */
export function saveCurrentProfile(rawName) {
  const name = String(rawName || '').trim();
  if (!name) return null;

  const existingIdx = state.profiles.findIndex((p) => p.name === name);
  const profileObj = {
    id: existingIdx >= 0 ? state.profiles[existingIdx].id : `prof_${Date.now().toString(36)}`,
    name,
    gender: state.gender,
    natal: { ...state.natal },
    useTrueSolarTime: state.useTrueSolarTime,
    ziHourMode: state.ziHourMode,
    geo: { ...state.geo },
    updatedAt: new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    const next = [...state.profiles];
    next[existingIdx] = profileObj;
    state.profiles = next;
  } else {
    state.profiles = [profileObj, ...state.profiles];
  }

  persistState();
  notify({ reason: 'profiles' });
  return profileObj;
}

export function loadProfileById(profileId) {
  const found = state.profiles.find((p) => p.id === profileId);
  if (!found) return null;

  state.gender = found.gender === 'F' ? 'F' : 'M';
  syncGenderSignificators(state.gender, { force: true });
  state.natal = { ...found.natal };
  if (found.useTrueSolarTime !== undefined) {
    state.useTrueSolarTime = Boolean(found.useTrueSolarTime);
  }
  if (['yajasi', 'jojasi', 'normal'].includes(found.ziHourMode)) {
    state.ziHourMode = found.ziHourMode;
  }
  if (found.geo) {
    const presetCity = found.geo.presetCityId ? findPresetCityById(found.geo.presetCityId) : null;
    state.geo = {
      ...state.geo,
      ...found.geo,
      ianaTz:
        typeof found.geo.ianaTz === 'string'
          ? found.geo.ianaTz
          : presetCity?.ianaTz || '',
    };
    if (state.geo.presetCityId && state.geo.presetCityId !== 'custom') {
      state.geoInputMode = 'preset';
    } else if (
      String(state.geo.label || '').startsWith('수동 좌표') ||
      String(state.geo.label || '').startsWith('Manual Coords')
    ) {
      state.geoInputMode = 'manual';
    }
    syncActiveIanaUtcOffset();
  }

  persistState();
  syncUrlGeoParams();
  notify({ reason: 'profileLoaded', profileId });
  return found;
}

export function deleteProfileById(profileId) {
  const before = state.profiles.length;
  state.profiles = state.profiles.filter((p) => p.id !== profileId);
  if (state.profiles.length !== before) {
    persistState();
    notify({ reason: 'profiles' });
  }
}

/**
 * Builds a clean, serverless Shareable URL (without /#/) encoding Spatio-Temporal, Seed, Geo, IANA TZ, Question & Cart state.
 */
export function buildShareableUrl() {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams();
  params.set('lang', state.lang);
  params.set('nd', state.natal.date);
  params.set('nt', state.natal.time);
  params.set('hd', state.horary.date);
  params.set('ht', state.horary.time);
  params.set('g', state.gender);
  params.set('tb', state.timeBasis);
  params.set('seed', state.seed);
  params.set('ts', state.useTrueSolarTime ? '1' : '0');
  params.set('zi', state.ziHourMode);
  params.set('lat', String(state.geo.latitude));
  params.set('lon', String(state.geo.longitude));
  params.set('tz', String(state.geo.utcOffset));
  if (state.geo.ianaTz) {
    params.set('itz', state.geo.ianaTz);
    params.set('tzId', state.geo.ianaTz);
  }
  params.set('loc', state.geo.label);
  params.set('city', state.geo.presetCityId || 'custom');
  if (state.prompt.question) params.set('q', state.prompt.question);
  if (state.prompt.preset && state.prompt.preset !== 'none') {
    params.set('pr', state.prompt.preset);
  }
  if (state.cart.length > 0) {
    params.set('cart', state.cart.join(','));
  }

  const cleanPathname =
    window.location.pathname === '/index.html' ? '/' : window.location.pathname || '/';
  return `${window.location.origin}${cleanPathname}?${params.toString()}`;
}

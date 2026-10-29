const STORAGE_KEYS = {
  STATE: 'if4destiny.state.v1',
  CART: 'if4destiny.cart.v1',
  THEME: 'if4destiny.theme.v1',
  PROFILES: 'if4destiny.profiles.v1',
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

const initialNow = getNowDateTimeStrings();
const savedState = safeReadJson(STORAGE_KEYS.STATE, {});
const savedCart = safeReadJson(STORAGE_KEYS.CART, []);
const savedProfiles = safeReadJson(STORAGE_KEYS.PROFILES, []);
const savedTheme =
  typeof window !== 'undefined' && window.localStorage
    ? window.localStorage.getItem(STORAGE_KEYS.THEME) || 'light'
    : 'light';

const state = {
  theme: savedTheme === 'dark' ? 'dark' : 'light',
  controlsCollapsed: Boolean(savedState.controlsCollapsed ?? false),
  cartDrawerOpen: false,
  directoryFilter: 'ALL',

  // Row 1: Spatio-Temporal Data
  timeBasis: savedState.timeBasis === 'horary' ? 'horary' : 'natal',
  gender: savedState.gender === 'F' ? 'F' : 'M',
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

  // Row 2: Dual Geographic Info (Method A + B + Manual)
  geo: {
    presetCityId: savedState.geo?.presetCityId ?? 'kr-seoul',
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
  },

  // Row 3: Question & Prompt Template Preset
  prompt: {
    question: savedState.prompt?.question || '',
    preset: savedState.prompt?.preset || 'none',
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
 * Hydrates state from URL Query Parameters (?nd=1995-05-15&nt=14:30:00&...) if present on page load.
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
  const ts = params.get('ts');
  const zi = params.get('zi');
  const lat = params.get('lat');
  const lon = params.get('lon');
  const tz = params.get('tz');
  const loc = params.get('loc');
  const city = params.get('city');
  const q = params.get('q');
  const pr = params.get('pr');
  const cartParam = params.get('cart');

  if (/^\d{4}-\d{2}-\d{2}$/.test(nd || '')) state.natal.date = nd;
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(nt || '')) {
    state.natal.time = nt.length === 5 ? `${nt}:00` : nt;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(hd || '')) state.horary.date = hd;
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(ht || '')) {
    state.horary.time = ht.length === 5 ? `${ht}:00` : ht;
  }
  if (g === 'M' || g === 'F') state.gender = g;
  if (tb === 'natal' || tb === 'horary') state.timeBasis = tb;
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
  if (city) state.geo.presetCityId = city;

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

const listeners = new Set();

function persistState() {
  safeWriteJson(STORAGE_KEYS.STATE, {
    controlsCollapsed: state.controlsCollapsed,
    timeBasis: state.timeBasis,
    gender: state.gender,
    natal: state.natal,
    useTrueSolarTime: state.useTrueSolarTime,
    ziHourMode: state.ziHourMode,
    geo: state.geo,
    prompt: state.prompt,
    engineOptions: state.engineOptions,
  });
  safeWriteJson(STORAGE_KEYS.CART, state.cart);
  safeWriteJson(STORAGE_KEYS.PROFILES, state.profiles);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
    } catch {
      // Ignore
    }
  }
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

export function setTheme(nextTheme) {
  state.theme = nextTheme === 'dark' ? 'dark' : 'light';
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', state.theme);
  }
  persistState();
  notify({ reason: 'theme' });
}

export function toggleTheme() {
  setTheme(state.theme === 'light' ? 'dark' : 'light');
}

export function setControlsCollapsed(collapsed) {
  state.controlsCollapsed = Boolean(collapsed);
  persistState();
  notify({ reason: 'controlsCollapsed' });
}

export function setCartDrawerOpen(open) {
  state.cartDrawerOpen = Boolean(open);
  notify({ reason: 'cartDrawer' });
}

export function setDirectoryFilter(category) {
  state.directoryFilter = category || 'ALL';
  notify({ reason: 'directoryFilter' });
}

export function updateTimeConfig(patch) {
  if (patch.timeBasis) state.timeBasis = patch.timeBasis;
  if (patch.gender) state.gender = patch.gender;
  if (patch.natal) state.natal = { ...state.natal, ...patch.natal };
  if (patch.horary) state.horary = { ...state.horary, ...patch.horary };
  if (patch.useTrueSolarTime !== undefined) state.useTrueSolarTime = Boolean(patch.useTrueSolarTime);
  if (patch.ziHourMode) state.ziHourMode = patch.ziHourMode;
  persistState();
  notify({ reason: 'time' });
}

export function refreshHoraryNow() {
  const now = getNowDateTimeStrings();
  state.horary = { date: now.date, time: now.time };
  notify({ reason: 'horaryNow' });
  return now;
}

export function updateGeoConfig(patch) {
  state.geo = {
    ...state.geo,
    ...patch,
    latitude: patch.latitude !== undefined ? Number(patch.latitude) : state.geo.latitude,
    longitude: patch.longitude !== undefined ? Number(patch.longitude) : state.geo.longitude,
    utcOffset: patch.utcOffset !== undefined ? Number(patch.utcOffset) : state.geo.utcOffset,
  };
  persistState();
  notify({ reason: 'geo' });
}

export function updatePromptConfig(patch) {
  state.prompt = { ...state.prompt, ...patch };
  persistState();
  notify({ reason: 'prompt' });
}

export function getEngineOptions(engineId, defaults = {}) {
  return {
    ...defaults,
    ...(state.engineOptions[engineId] || {}),
  };
}

export function updateEngineOptions(engineId, patch) {
  state.engineOptions = {
    ...state.engineOptions,
    [engineId]: {
      ...(state.engineOptions[engineId] || {}),
      ...patch,
    },
  };
  persistState();
  notify({ reason: 'engineOptions', engineId });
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
  state.natal = { ...found.natal };
  if (found.useTrueSolarTime !== undefined) {
    state.useTrueSolarTime = Boolean(found.useTrueSolarTime);
  }
  if (['yajasi', 'jojasi', 'normal'].includes(found.ziHourMode)) {
    state.ziHourMode = found.ziHourMode;
  }
  if (found.geo) {
    state.geo = { ...state.geo, ...found.geo };
  }

  persistState();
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
 * Builds a clean, serverless Shareable URL encoding current Spatio-Temporal, Geo, Question & Cart state.
 */
export function buildShareableUrl() {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams();
  params.set('nd', state.natal.date);
  params.set('nt', state.natal.time);
  params.set('hd', state.horary.date);
  params.set('ht', state.horary.time);
  params.set('g', state.gender);
  params.set('tb', state.timeBasis);
  params.set('ts', state.useTrueSolarTime ? '1' : '0');
  params.set('zi', state.ziHourMode);
  params.set('lat', String(state.geo.latitude));
  params.set('lon', String(state.geo.longitude));
  params.set('tz', String(state.geo.utcOffset));
  params.set('loc', state.geo.label);
  params.set('city', state.geo.presetCityId || 'custom');
  if (state.prompt.question) params.set('q', state.prompt.question);
  if (state.prompt.preset && state.prompt.preset !== 'none') {
    params.set('pr', state.prompt.preset);
  }
  if (state.cart.length > 0) {
    params.set('cart', state.cart.join(','));
  }

  const hash = window.location.hash || '#/';
  return `${window.location.origin}${window.location.pathname}?${params.toString()}${hash}`;
}

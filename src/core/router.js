/**
 * Lightweight Hash-based SPA Router (#/ and #/:engineSlug)
 */

const routeListeners = new Set();

export function parseHashRoute(hash = window.location.hash) {
  const raw = String(hash || '').trim();
  if (!raw || raw === '#' || raw === '#/') {
    return {
      type: 'directory',
      path: '/',
      engineId: null,
    };
  }

  const normalized = raw.startsWith('#') ? raw.slice(1) : raw;
  const cleanPath = normalized.startsWith('/') ? normalized : `/${normalized}`;
  const segments = cleanPath.split('/').filter(Boolean);

  if (segments.length === 0) {
    return {
      type: 'directory',
      path: '/',
      engineId: null,
    };
  }

  return {
    type: 'engine',
    path: `/${segments[0]}`,
    engineId: decodeURIComponent(segments[0]).toLowerCase(),
  };
}

export function getCurrentRoute() {
  return parseHashRoute(window.location.hash);
}

export function navigate(path = '/') {
  const clean = path.startsWith('/') ? path : `/${path}`;
  const targetHash = `#${clean}`;
  if (window.location.hash === targetHash) {
    const route = parseHashRoute(targetHash);
    routeListeners.forEach((fn) => fn(route));
    return;
  }
  window.location.hash = targetHash;
}

export function onRouteChange(listener) {
  routeListeners.add(listener);
  return () => routeListeners.delete(listener);
}

let initialized = false;

export function initRouter(initialCallback) {
  if (typeof initialCallback === 'function') {
    routeListeners.add(initialCallback);
  }

  if (!initialized) {
    initialized = true;
    window.addEventListener('hashchange', () => {
      const route = getCurrentRoute();
      routeListeners.forEach((fn) => fn(route));
    });
  }

  if (!window.location.hash) {
    window.history.replaceState(null, '', '#/');
  }

  const initialRoute = getCurrentRoute();
  routeListeners.forEach((fn) => fn(initialRoute));
  return initialRoute;
}

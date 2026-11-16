/**
 * Clean History API Router (/, /:engineSlug) with Legacy Hash (#/:engineSlug) Auto-Upgrade
 * & Dynamic Client-Side SEO Meta Synchronization for https://if4ever.work
 */

import { getEngineCodeLabel, getEngineDescription } from './i18n.js';

export const SITE_ORIGIN = 'https://if4ever.work';

const DEFAULT_SEO = {
  ko: {
    title: 'IF4EVER',
    description:
      '사주팔자, 자미두수, 기문둔갑, 대육임, 서양·베딕 점성술부터 주역 대연설시, 육효 문왕괘 3D 동전 투척, 웨이트 타로, 레노먼드, 지오맨시까지 26대 정통 역학·오라클 원시 데이터를 무손실 연산하는 IF4EVER 통합 엔진.',
  },
  en: {
    title: 'IF4EVER — 26 Canonical East & West Astrology, Metaphysics & Oracle Lossless Engine',
    description:
      'Unified lossless computation & 3D physics ritual archive for 26 East & West systems: BaZi, Zi Wei Dou Shu, Qi Men Dun Jia, Da Liu Ren, Western & Vedic Astrology, I Ching, Liu Yao 3D Coins, Tarot, Runes, Lenormand, Geomancy & more.',
  },
};

const routeListeners = new Set();

function normalizePathname(rawPathname = '/') {
  let cleaned = String(rawPathname || '/').trim();
  cleaned = cleaned.replace(/\/index\.html$/i, '/');
  if (!cleaned.startsWith('/')) cleaned = `/${cleaned}`;
  if (cleaned.length > 1 && cleaned.endsWith('/')) {
    cleaned = cleaned.slice(0, -1);
  }
  return cleaned || '/';
}

function upgradeLegacyHashUrlIfNeeded() {
  if (typeof window === 'undefined') return;
  const rawHash = String(window.location.hash || '').trim();
  if (!rawHash.startsWith('#/')) return;

  const hashBody = rawHash.slice(1); // e.g. "/tarot" or "/"
  const hashUrl = new URL(hashBody, window.location.origin);
  const cleanPath = normalizePathname(hashUrl.pathname);

  const mergedParams = new URLSearchParams(window.location.search);
  hashUrl.searchParams.forEach((val, key) => {
    if (!mergedParams.has(key)) mergedParams.set(key, val);
  });

  const searchStr = mergedParams.toString();
  const nextUrl = `${cleanPath}${searchStr ? `?${searchStr}` : ''}`;
  window.history.replaceState(null, '', nextUrl);
}

export function parsePathnameRoute(pathname = window.location.pathname) {
  const cleanPath = normalizePathname(pathname);
  const segments = cleanPath.split('/').filter(Boolean);

  if (segments.length === 0) {
    return {
      type: 'directory',
      path: '/',
      engineId: null,
    };
  }

  const slug = decodeURIComponent(segments[0]).toLowerCase();
  const subSegment = segments[1] ? decodeURIComponent(segments[1]) : '';
  const parsedPostId = /^\d+$/.test(subSegment) ? Number.parseInt(subSegment, 10) : null;
  if (slug === 'notice') {
    return {
      type: 'notice',
      path: parsedPostId ? `/notice/${parsedPostId}` : '/notice',
      basePath: '/notice',
      postId: parsedPostId,
      engineId: null,
    };
  }
  if (slug === 'community') {
    return {
      type: 'community',
      path: parsedPostId ? `/community/${parsedPostId}` : '/community',
      basePath: '/community',
      postId: parsedPostId,
      engineId: null,
    };
  }
  return {
    type: 'engine',
    path: `/${slug}`,
    engineId: slug,
  };
}

export function getCurrentRoute() {
  return parsePathnameRoute(window.location.pathname);
}

export function navigate(path = '/', { replace = false } = {}) {
  const cleanTarget = normalizePathname(path);
  const currentClean = normalizePathname(window.location.pathname);
  let activeSearch = '';
  if (typeof window !== 'undefined' && window.location.search) {
    const params = new URLSearchParams(window.location.search);
    params.delete('signup');
    params.delete('authError');
    const s = params.toString();
    activeSearch = s ? `?${s}` : '';
  }
  const targetWithSearch = `${cleanTarget}${activeSearch}`;

  if (currentClean === cleanTarget && !window.location.hash) {
    const route = parsePathnameRoute(cleanTarget);
    routeListeners.forEach((fn) => fn(route));
    return;
  }

  if (replace) {
    window.history.replaceState(null, '', targetWithSearch);
  } else {
    window.history.pushState(null, '', targetWithSearch);
  }

  const route = parsePathnameRoute(cleanTarget);
  routeListeners.forEach((fn) => fn(route));
}

export function onRouteChange(listener) {
  routeListeners.add(listener);
  return () => routeListeners.delete(listener);
}

function setMetaContent(selector, attrName, attrValue, content) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalHref(href) {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function updateDocumentSeoMeta(route, engine = null, lang = 'ko') {
  if (typeof document === 'undefined') return;
  const isEn = lang === 'en';
  document.documentElement.lang = isEn ? 'en' : 'ko';

  const baseSeo = isEn ? DEFAULT_SEO.en : DEFAULT_SEO.ko;
  let title = baseSeo.title;
  let description = baseSeo.description;
  let canonicalUrl = `${SITE_ORIGIN}/`;

  if (route?.type === 'engine' && engine) {
    if (isEn) {
      title = `${getEngineCodeLabel(engine, 'en')} | IF4EVER`;
      description = `${getEngineDescription(engine, 'en')} — IF4EVER [${engine.category}] Lossless Raw Telemetry & Ritual Simulation Workspace.`;
    } else {
      title = `${engine.codeLabel} (${engine.nameEn}) | IF4EVER`;
      description = `${engine.description} — IF4EVER [${engine.category}] 무손실 원시 데이터 및 리추얼 시뮬레이션 워크스페이스.`;
    }
    canonicalUrl = `${SITE_ORIGIN}/${engine.id}`;
  } else if (route?.type === 'notice') {
    title = isEn ? 'Notice | IF4EVER' : '공지사항 | IF4EVER';
    description = isEn
      ? 'Official announcements and release notes for IF4EVER v3.0.'
      : 'IF4EVER 업데이트 내역 및 공식 공지사항 안내.';
    canonicalUrl = `${SITE_ORIGIN}/notice`;
  } else if (route?.type === 'community') {
    title = isEn ? 'Community | IF4EVER' : '커뮤니티 | IF4EVER';
    description = isEn
      ? 'IF4EVER anonymous divination & metaphysics community board.'
      : 'IF4EVER 역학·오라클 자유 익명 게시판.';
    canonicalUrl = `${SITE_ORIGIN}/community`;
  } else if (route?.type === 'engine' && route.engineId) {
    title = `404 Not Found (${route.engineId}) | IF4EVER`;
    canonicalUrl = `${SITE_ORIGIN}/${route.engineId}`;
  }

  document.title = title;
  setMetaContent('meta[name="description"]', 'name', 'description', description);
  setMetaContent('meta[property="og:title"]', 'property', 'og:title', title);
  setMetaContent('meta[property="og:description"]', 'property', 'og:description', description);
  setMetaContent('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  setMetaContent('meta[name="twitter:title"]', 'name', 'twitter:title', title);
  setMetaContent('meta[name="twitter:description"]', 'name', 'twitter:description', description);
  setCanonicalHref(canonicalUrl);
}

let initialized = false;

export function initRouter(initialCallback) {
  if (typeof initialCallback === 'function') {
    routeListeners.add(initialCallback);
  }

  upgradeLegacyHashUrlIfNeeded();

  if (!initialized) {
    initialized = true;

    window.addEventListener('popstate', () => {
      upgradeLegacyHashUrlIfNeeded();
      const route = getCurrentRoute();
      routeListeners.forEach((fn) => fn(route));
    });

    window.addEventListener('hashchange', () => {
      if (window.location.hash.startsWith('#/')) {
        upgradeLegacyHashUrlIfNeeded();
        const route = getCurrentRoute();
        routeListeners.forEach((fn) => fn(route));
      }
    });
  }

  const initialRoute = getCurrentRoute();
  routeListeners.forEach((fn) => fn(initialRoute));
  return initialRoute;
}

/**
 * Web Crypto Stateless Session & Google OAuth 2.0 Helper Module for Cloudflare Workers
 */

const SESSION_COOKIE_NAME = 'if4ever_session';
const OAUTH_STATE_COOKIE_NAME = 'if4ever_oauth_state';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const padded = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function getHmacKey(secret) {
  const keyMaterial = encoder.encode(String(secret || 'dev-insecure-fallback-change-in-prod'));
  return crypto.subtle.importKey(
    'raw',
    keyMaterial,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signToken(payloadObj, secret) {
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payloadObj)));
  const key = await getHmacKey(secret);
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

export async function verifyToken(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  try {
    const key = await getHmacKey(secret);
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(payloadB64));
    if (!valid) return null;
    const payload = JSON.parse(decoder.decode(fromBase64Url(payloadB64)));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  const parts = String(cookieHeader).split(';');
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

export function buildCookieHeader(name, value, { maxAge = SESSION_TTL_SECONDS, isHttps = true } = {}) {
  const attrs = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}

export function clearCookieHeader(name, { isHttps = true } = {}) {
  return buildCookieHeader(name, '', { maxAge: 0, isHttps });
}

export async function createSessionCookie(userId, env, isHttps) {
  const token = await signToken(
    {
      uid: Number(userId),
      exp: Date.now() + SESSION_TTL_SECONDS * 1000,
    },
    env.SESSION_SECRET
  );
  return buildCookieHeader(SESSION_COOKIE_NAME, token, {
    maxAge: SESSION_TTL_SECONDS,
    isHttps,
  });
}

export function clearSessionCookie(isHttps) {
  return clearCookieHeader(SESSION_COOKIE_NAME, { isHttps });
}

export async function createOAuthStateCookie(returnTo, env, isHttps) {
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const nonce = toBase64Url(nonceBytes);
  const signed = await signToken(
    {
      nonce,
      returnTo: sanitizeReturnTo(returnTo),
      exp: Date.now() + 10 * 60 * 1000, // 10 minutes
    },
    env.SESSION_SECRET
  );
  return {
    stateParam: nonce,
    cookieHeader: buildCookieHeader(OAUTH_STATE_COOKIE_NAME, signed, {
      maxAge: 600,
      isHttps,
    }),
  };
}

export async function verifyOAuthStateCookie(request, stateParam, env) {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const raw = cookies[OAUTH_STATE_COOKIE_NAME];
  const payload = await verifyToken(raw, env.SESSION_SECRET);
  if (!payload || !stateParam || payload.nonce !== stateParam) {
    return null;
  }
  return payload;
}

export function clearOAuthStateCookie(isHttps) {
  return clearCookieHeader(OAUTH_STATE_COOKIE_NAME, { isHttps });
}

export function sanitizeReturnTo(rawPath) {
  const str = String(rawPath || '/community').trim();
  if (!str.startsWith('/') || str.startsWith('//') || str.startsWith('/api/')) {
    return '/community';
  }
  return str;
}

export async function getAuthenticatedUser(request, env) {
  if (!env.DB) return null;
  const cookies = parseCookies(request.headers.get('Cookie'));
  const rawSession = cookies[SESSION_COOKIE_NAME];
  if (!rawSession) return null;

  const session = await verifyToken(rawSession, env.SESSION_SECRET);
  if (!session?.uid) return null;

  const user = await env.DB.prepare(
    'SELECT id, google_sub, email, role, status, terms_agreed_at, created_at FROM users WHERE id = ? LIMIT 1'
  )
    .bind(Number(session.uid))
    .first();

  if (!user || user.status === 'banned') return null;
  return user;
}

export function maskEmail(email) {
  const str = String(email || '');
  const atIdx = str.indexOf('@');
  if (atIdx <= 0) return '***';
  const local = str.slice(0, atIdx);
  const domain = str.slice(atIdx + 1);
  const visible = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export function cleanSecretValue(val) {
  return String(val ?? '').trim().replace(/^(['"])(.*)\1$/, '$2').trim();
}

export function isConfiguredAdminEmail(email, env) {
  const rawList = cleanSecretValue(env.ADMIN_EMAILS);
  if (!rawList || !email) return false;
  const normalizedTarget = String(email).trim().toLowerCase();
  const set = new Set(
    rawList
      .split(',')
      .map((s) => cleanSecretValue(s).toLowerCase())
      .filter(Boolean)
  );
  return set.has(normalizedTarget);
}

export async function hashIpAddress(request, env) {
  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    '';
  if (!ip) return '';
  const salt = String(env.SESSION_SECRET || 'if4ever-ip-salt').slice(0, 16);
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(`${salt}:${ip}`));
  return toBase64Url(new Uint8Array(digest)).slice(0, 24);
}

export function getGoogleCallbackUrl(requestUrl, env) {
  const customRedirect = cleanSecretValue(env.GOOGLE_REDIRECT_URI);
  if (customRedirect) {
    return customRedirect;
  }
  return `${requestUrl.origin}/api/auth/google/callback`;
}

export function buildGoogleAuthUrl({ clientId, redirectUri, state }) {
  const params = new URLSearchParams({
    client_id: cleanSecretValue(clientId),
    redirect_uri: cleanSecretValue(redirectUri),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleCodeForProfile({ code, clientId, clientSecret, redirectUri }) {
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: cleanSecretValue(clientId),
      client_secret: cleanSecretValue(clientSecret),
      redirect_uri: cleanSecretValue(redirectUri),
      grant_type: 'authorization_code',
    }).toString(),
  });

  if (!tokenRes.ok) {
    const errBody = await tokenRes.text().catch(() => '');
    throw new Error(`Google token exchange failed (${tokenRes.status}): ${errBody.slice(0, 180)}`);
  }

  const tokenData = await tokenRes.json();
  const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
    },
  });

  if (!userRes.ok) {
    throw new Error(`Google userinfo fetch failed (${userRes.status})`);
  }

  return userRes.json();
}

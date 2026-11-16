/**
 * IF4EVER v3.0 Board & Auth Fetch Client (/api/*)
 */

async function requestJson(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = res.headers.get('Content-Type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error('API 서버에 연결할 수 없습니다. (Cloudflare Worker / D1 구동 확인 필요)');
    err.code = 'API_UNAVAILABLE';
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.message || `요청 처리 실패 (${res.status})`);
    err.code = data?.error || 'HTTP_ERROR';
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function fetchAuthMe() {
  return requestJson('/api/auth/me', { method: 'GET' });
}

export function getGoogleLoginHref(returnTo = '/community') {
  return `/api/auth/google?returnTo=${encodeURIComponent(returnTo)}`;
}

export async function completeGoogleSignup(agreeTerms = true) {
  return requestJson('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ agreeTerms: Boolean(agreeTerms) }),
  });
}

export async function logoutGoogleSession() {
  return requestJson('/api/auth/logout', { method: 'POST' });
}

export async function fetchPostList({ category = 'uncategorized', page = 1, limit = 20, q = '' } = {}) {
  const params = new URLSearchParams({
    category,
    page: String(page),
    limit: String(limit),
  });
  if (q && q.trim()) {
    params.set('q', q.trim());
  }
  return requestJson(`/api/posts?${params.toString()}`, { method: 'GET' });
}

export async function fetchPostDetail(postId, { noView = false } = {}) {
  const qs = noView ? '?noView=1' : '';
  return requestJson(`/api/posts/${encodeURIComponent(postId)}${qs}`, { method: 'GET' });
}

export async function createPost({ category, title, contentHtml }) {
  return requestJson('/api/posts', {
    method: 'POST',
    body: JSON.stringify({ category, title, contentHtml }),
  });
}

export async function updatePost(postId, { category, title, contentHtml }) {
  return requestJson(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'PUT',
    body: JSON.stringify({ category, title, contentHtml }),
  });
}

export async function deletePost(postId) {
  return requestJson(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
  });
}

export async function createComment(postId, { content, parentId = null }) {
  return requestJson(`/api/posts/${encodeURIComponent(postId)}/comments`, {
    method: 'POST',
    body: JSON.stringify({ content, parentId }),
  });
}

export async function updateComment(commentId, { content }) {
  return requestJson(`/api/comments/${encodeURIComponent(commentId)}`, {
    method: 'PUT',
    body: JSON.stringify({ content }),
  });
}

export async function deleteComment(commentId) {
  return requestJson(`/api/comments/${encodeURIComponent(commentId)}`, {
    method: 'DELETE',
  });
}

/**
 * IF4EVER v3.0 Cloudflare Worker Backend
 * - Google OAuth 2.0 Sign-up & Session Management
 * - Unified D1 Board API (/notice = 'notice', /community = 'uncategorized')
 * - Outwardly Anonymous, Inwardly Authenticated (Google OAuth user_id stored in D1)
 * - Rich HTML Post Sanitization (Zero file attachments) & Infinite-Depth Plain-Text Comments
 */

import {
  buildGoogleAuthUrl,
  clearOAuthStateCookie,
  clearSessionCookie,
  createOAuthStateCookie,
  createSessionCookie,
  exchangeGoogleCodeForProfile,
  getAuthenticatedUser,
  getGoogleCallbackUrl,
  hashIpAddress,
  isConfiguredAdminEmail,
  maskEmail,
  sanitizeReturnTo,
  verifyOAuthStateCookie,
} from './auth.js';
import { extractPlainTextFromHtml, sanitizeRichHtml } from './sanitize.js';

let schemaInitialized = false;

async function ensureSchema(db) {
  if (schemaInitialized || !db) return;
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        google_sub TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL,
        email_verified INTEGER NOT NULL DEFAULT 1,
        google_name TEXT NOT NULL DEFAULT '',
        google_picture TEXT NOT NULL DEFAULT '',
        locale TEXT NOT NULL DEFAULT '',
        role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'banned')),
        terms_agreed_at TEXT,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        last_login_at TEXT
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL DEFAULT 'uncategorized' CHECK (category IN ('notice', 'uncategorized')),
        author_user_id INTEGER NOT NULL REFERENCES users(id),
        author_is_admin INTEGER NOT NULL DEFAULT 0,
        author_ip_hash TEXT NOT NULL DEFAULT '',
        title TEXT NOT NULL,
        content_html TEXT NOT NULL,
        content_text TEXT NOT NULL DEFAULT '',
        view_count INTEGER NOT NULL DEFAULT 0,
        comment_count INTEGER NOT NULL DEFAULT 0,
        is_deleted INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      )
    `),
    db.prepare(
      'CREATE INDEX IF NOT EXISTS idx_posts_category_list ON posts(category, is_deleted, id DESC)'
    ),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS post_anon_map (
        post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id),
        anon_number INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        PRIMARY KEY (post_id, user_id)
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
        parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
        author_user_id INTEGER NOT NULL REFERENCES users(id),
        author_is_admin INTEGER NOT NULL DEFAULT 0,
        anon_number INTEGER NOT NULL DEFAULT 0,
        author_ip_hash TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL,
        is_deleted INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      )
    `),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id, id ASC)'),
  ]);
  schemaInitialized = true;
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  for (const [k, v] of Object.entries(extraHeaders)) {
    if (Array.isArray(v)) {
      for (const item of v) headers.append(k, item);
    } else if (v !== undefined) {
      headers.set(k, v);
    }
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function redirectResponse(location, cookies = []) {
  const headers = new Headers({
    Location: location,
    'Cache-Control': 'no-store',
  });
  for (const c of cookies) {
    headers.append('Set-Cookie', c);
  }
  return new Response(null, { status: 302, headers });
}

function sanitizePlainComment(rawText) {
  return String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

function sanitizePostTitle(rawTitle) {
  return String(rawTitle || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();
}

async function resolveCommentAnonNumber(db, postId, postAuthorUserId, commenterUserId) {
  if (Number(commenterUserId) === Number(postAuthorUserId)) {
    return 0;
  }

  const existing = await db
    .prepare('SELECT anon_number FROM post_anon_map WHERE post_id = ? AND user_id = ? LIMIT 1')
    .bind(postId, commenterUserId)
    .first();

  if (existing && Number.isFinite(Number(existing.anon_number))) {
    return Number(existing.anon_number);
  }

  const nextRow = await db
    .prepare(
      `INSERT INTO post_anon_map (post_id, user_id, anon_number)
       VALUES (?, ?, COALESCE((SELECT MAX(anon_number) FROM post_anon_map WHERE post_id = ?), 0) + 1)
       ON CONFLICT(post_id, user_id) DO UPDATE SET anon_number = post_anon_map.anon_number
       RETURNING anon_number`
    )
    .bind(postId, commenterUserId, postId)
    .first();

  return Number(nextRow?.anon_number || 1);
}

async function handleApiRequest(request, env) {
  const url = new URL(request.url);
  const { pathname } = url;
  const method = request.method.toUpperCase();
  const isHttps = url.protocol === 'https:';

  if (!env.DB) {
    return jsonResponse(
      {
        error: 'DB_NOT_BOUND',
        message: 'Cloudflare D1 데이터베이스(DB) 바인딩이 아직 연결되지 않았습니다.',
      },
      503
    );
  }

  await ensureSchema(env.DB);

  const oauthConfigured = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

  // =========================================================================
  // 1. Auth & Google OAuth 2.0 Sign-Up / Login Endpoints
  // =========================================================================

  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = await getAuthenticatedUser(request, env);
    if (!user) {
      return jsonResponse({
        authenticated: false,
        oauthConfigured,
        user: null,
      });
    }
    return jsonResponse({
      authenticated: true,
      oauthConfigured,
      user: {
        status: user.status,
        isAdmin: user.role === 'admin',
        emailMasked: maskEmail(user.email),
      },
    });
  }

  if (pathname === '/api/auth/google' && method === 'GET') {
    const returnTo = sanitizeReturnTo(url.searchParams.get('returnTo') || '/community');
    if (!oauthConfigured) {
      return redirectResponse(`${returnTo}?authError=oauth_unconfigured`);
    }
    const { stateParam, cookieHeader } = await createOAuthStateCookie(returnTo, env, isHttps);
    const redirectUri = getGoogleCallbackUrl(url, env);
    const googleUrl = buildGoogleAuthUrl({
      clientId: env.GOOGLE_CLIENT_ID,
      redirectUri,
      state: stateParam,
    });
    return redirectResponse(googleUrl, [cookieHeader]);
  }

  if (pathname === '/api/auth/google/callback' && method === 'GET') {
    const code = url.searchParams.get('code');
    const stateParam = url.searchParams.get('state');
    const oauthErr = url.searchParams.get('error');

    const statePayload = await verifyOAuthStateCookie(request, stateParam, env);
    const clearStateCookie = clearOAuthStateCookie(isHttps);
    const fallbackReturn = sanitizeReturnTo(statePayload?.returnTo || '/community');

    if (oauthErr || !code || !statePayload) {
      return redirectResponse(`${fallbackReturn}?authError=oauth_cancelled`, [clearStateCookie]);
    }

    try {
      const redirectUri = getGoogleCallbackUrl(url, env);
      const profile = await exchangeGoogleCodeForProfile({
        code,
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        redirectUri,
      });

      const googleSub = String(profile.sub || '').trim();
      const email = String(profile.email || '').trim().toLowerCase();
      const emailVerified = profile.email_verified ? 1 : 0;
      const googleName = String(profile.name || '').trim();
      const googlePicture = String(profile.picture || '').trim();
      const locale = String(profile.locale || '').trim();

      if (!googleSub || !email || !emailVerified) {
        return redirectResponse(`${fallbackReturn}?authError=unverified_email`, [clearStateCookie]);
      }

      const nowIso = new Date().toISOString();
      const envAdmin = isConfiguredAdminEmail(email, env);

      let userRow = await env.DB.prepare(
        'SELECT id, role, status FROM users WHERE google_sub = ? LIMIT 1'
      )
        .bind(googleSub)
        .first();

      if (userRow) {
        if (userRow.status === 'banned') {
          return redirectResponse(`${fallbackReturn}?authError=banned`, [clearStateCookie]);
        }
        const nextRole = envAdmin || userRow.role === 'admin' ? 'admin' : 'user';
        await env.DB.prepare(
          `UPDATE users
           SET email = ?, email_verified = ?, google_name = ?, google_picture = ?, locale = ?,
               role = ?, last_login_at = ?, updated_at = ?
           WHERE id = ?`
        )
          .bind(
            email,
            emailVerified,
            googleName,
            googlePicture,
            locale,
            nextRole,
            nowIso,
            nowIso,
            userRow.id
          )
          .run();
      } else {
        const initialRole = envAdmin ? 'admin' : 'user';
        userRow = await env.DB.prepare(
          `INSERT INTO users (
             google_sub, email, email_verified, google_name, google_picture, locale,
             role, status, created_at, updated_at, last_login_at
           )
           VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)
           RETURNING id, role, status`
        )
          .bind(
            googleSub,
            email,
            emailVerified,
            googleName,
            googlePicture,
            locale,
            initialRole,
            nowIso,
            nowIso,
            nowIso
          )
          .first();
      }

      const sessionCookie = await createSessionCookie(userRow.id, env, isHttps);
      const sep = fallbackReturn.includes('?') ? '&' : '?';
      const dest =
        userRow.status === 'pending' ? `${fallbackReturn}${sep}signup=1` : fallbackReturn;
      return redirectResponse(dest, [clearStateCookie, sessionCookie]);
    } catch {
      return redirectResponse(`${fallbackReturn}?authError=oauth_failed`, [clearStateCookie]);
    }
  }

  if (pathname === '/api/auth/signup' && method === 'POST') {
    const user = await getAuthenticatedUser(request, env);
    if (!user) {
      return jsonResponse({ error: 'UNAUTHORIZED', message: '구글 로그인이 필요합니다.' }, 401);
    }
    const body = await request.json().catch(() => ({}));
    if (!body.agreeTerms) {
      return jsonResponse(
        { error: 'TERMS_REQUIRED', message: '이용약관 및 익명 게시판 운영정책 동의가 필요합니다.' },
        400
      );
    }
    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `UPDATE users
       SET status = 'active',
           terms_agreed_at = COALESCE(terms_agreed_at, ?),
           updated_at = ?
       WHERE id = ?`
    )
      .bind(nowIso, nowIso, user.id)
      .run();

    return jsonResponse({
      ok: true,
      user: {
        status: 'active',
        isAdmin: user.role === 'admin',
        emailMasked: maskEmail(user.email),
      },
    });
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    return jsonResponse(
      { ok: true },
      200,
      {
        'Set-Cookie': clearSessionCookie(isHttps),
      }
    );
  }

  // =========================================================================
  // 2. Unified Posts Endpoints (/api/posts & /api/posts/:id)
  // =========================================================================

  if (pathname === '/api/posts' && method === 'GET') {
    const rawCategory = url.searchParams.get('category');
    const category = rawCategory === 'notice' ? 'notice' : 'uncategorized';
    if (category === 'uncategorized') {
      const viewer = await getAuthenticatedUser(request, env);
      if (!viewer) {
        return jsonResponse(
          { error: 'UNAUTHORIZED', message: '커뮤니티 게시판을 이용하려면 구글 로그인이 필요합니다.' },
          401
        );
      }
      if (viewer.status !== 'active') {
        return jsonResponse(
          { error: 'SIGNUP_REQUIRED', message: '회원가입 약관 동의를 완료해 주세요.' },
          403
        );
      }
    }
    const page = Math.max(1, Math.min(10000, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1));
    const limit = Math.max(1, Math.min(50, Number.parseInt(url.searchParams.get('limit') || '20', 10) || 20));
    const offset = (page - 1) * limit;
    const searchQ = String(url.searchParams.get('q') || '').trim().slice(0, 80);

    let total = 0;
    let rows = [];

    if (searchQ) {
      const likeParam = `%${searchQ}%`;
      const countRow = await env.DB.prepare(
        `SELECT COUNT(*) AS cnt FROM posts
         WHERE category = ? AND is_deleted = 0 AND (title LIKE ? OR content_text LIKE ?)`
      )
        .bind(category, likeParam, likeParam)
        .first();
      total = Number(countRow?.cnt || 0);

      const res = await env.DB.prepare(
        `SELECT id, title, author_is_admin, view_count, comment_count, created_at, updated_at
         FROM posts
         WHERE category = ? AND is_deleted = 0 AND (title LIKE ? OR content_text LIKE ?)
         ORDER BY id DESC
         LIMIT ? OFFSET ?`
      )
        .bind(category, likeParam, likeParam, limit, offset)
        .all();
      rows = res.results || [];
    } else {
      const countRow = await env.DB.prepare(
        'SELECT COUNT(*) AS cnt FROM posts WHERE category = ? AND is_deleted = 0'
      )
        .bind(category)
        .first();
      total = Number(countRow?.cnt || 0);

      const res = await env.DB.prepare(
        `SELECT id, title, author_is_admin, view_count, comment_count, created_at, updated_at
         FROM posts
         WHERE category = ? AND is_deleted = 0
         ORDER BY id DESC
         LIMIT ? OFFSET ?`
      )
        .bind(category, limit, offset)
        .all();
      rows = res.results || [];
    }

    const items = rows.map((r) => ({
      id: r.id,
      title: r.title,
      authorType: category === 'notice' ? 'admin' : 'anon',
      viewCount: Number(r.view_count || 0),
      commentCount: Number(r.comment_count || 0),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

    return jsonResponse({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  }

  if (pathname === '/api/posts' && method === 'POST') {
    const user = await getAuthenticatedUser(request, env);
    if (!user) {
      return jsonResponse(
        { error: 'UNAUTHORIZED', message: '글을 작성하려면 구글 로그인이 필요합니다.' },
        401
      );
    }
    if (user.status !== 'active') {
      return jsonResponse(
        { error: 'SIGNUP_REQUIRED', message: '회원가입 약관 동의를 먼저 완료해 주세요.' },
        403
      );
    }

    const body = await request.json().catch(() => ({}));
    const isAdmin = user.role === 'admin';
    if (body.category === 'notice' && !isAdmin) {
      return jsonResponse(
        { error: 'FORBIDDEN', message: '공지사항 작성 권한이 없습니다.' },
        403
      );
    }
    const category = isAdmin && body.category === 'notice' ? 'notice' : 'uncategorized';

    const title = sanitizePostTitle(body.title);
    if (!title || title.length > 200) {
      return jsonResponse(
        { error: 'INVALID_TITLE', message: '제목을 1~200자 이내로 입력해 주세요.' },
        400
      );
    }

    const contentHtml = sanitizeRichHtml(body.contentHtml);
    const contentText = extractPlainTextFromHtml(contentHtml);
    if (!contentText || contentText.length > 50000) {
      return jsonResponse(
        { error: 'INVALID_CONTENT', message: '본문 내용을 입력해 주세요. (최대 50,000자)' },
        400
      );
    }

    const ipHash = await hashIpAddress(request, env);
    const nowIso = new Date().toISOString();
    const authorIsAdmin = category === 'notice' && isAdmin ? 1 : 0;

    const inserted = await env.DB.prepare(
      `INSERT INTO posts (
         category, author_user_id, author_is_admin, author_ip_hash,
         title, content_html, content_text, created_at, updated_at
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING id, category`
    )
      .bind(category, user.id, authorIsAdmin, ipHash, title, contentHtml, contentText, nowIso, nowIso)
      .first();

    return jsonResponse(
      {
        ok: true,
        id: inserted.id,
        category: inserted.category,
      },
      201
    );
  }

  // Match /api/posts/:postId and /api/posts/:postId/comments
  const postCommentsMatch = pathname.match(/^\/api\/posts\/(\d+)\/comments$/);
  if (postCommentsMatch && method === 'POST') {
    const postId = Number.parseInt(postCommentsMatch[1], 10);
    const user = await getAuthenticatedUser(request, env);
    if (!user) {
      return jsonResponse(
        { error: 'UNAUTHORIZED', message: '댓글을 작성하려면 구글 로그인이 필요합니다.' },
        401
      );
    }
    if (user.status !== 'active') {
      return jsonResponse(
        { error: 'SIGNUP_REQUIRED', message: '회원가입 약관 동의를 먼저 완료해 주세요.' },
        403
      );
    }

    const post = await env.DB.prepare(
      'SELECT id, category, author_user_id, is_deleted FROM posts WHERE id = ? LIMIT 1'
    )
      .bind(postId)
      .first();

    if (!post || post.is_deleted) {
      return jsonResponse({ error: 'NOT_FOUND', message: '존재하지 않는 게시글입니다.' }, 404);
    }

    const body = await request.json().catch(() => ({}));
    const content = sanitizePlainComment(body.content);
    if (!content || content.length > 2000) {
      return jsonResponse(
        { error: 'INVALID_COMMENT', message: '댓글 내용을 1~2,000자 이내로 입력해 주세요.' },
        400
      );
    }

    let parentId = null;
    if (body.parentId !== null && body.parentId !== undefined && body.parentId !== '') {
      const parsedParent = Number.parseInt(String(body.parentId), 10);
      if (!Number.isFinite(parsedParent) || parsedParent <= 0) {
        return jsonResponse({ error: 'INVALID_PARENT', message: '유효하지 않은 상위 댓글입니다.' }, 400);
      }
      const parentRow = await env.DB.prepare(
        'SELECT id, post_id FROM comments WHERE id = ? AND post_id = ? LIMIT 1'
      )
        .bind(parsedParent, postId)
        .first();
      if (!parentRow) {
        return jsonResponse({ error: 'PARENT_NOT_FOUND', message: '상위 댓글을 찾을 수 없습니다.' }, 404);
      }
      parentId = parsedParent;
    }

    const anonNumber = await resolveCommentAnonNumber(
      env.DB,
      postId,
      post.author_user_id,
      user.id
    );
    const ipHash = await hashIpAddress(request, env);
    const nowIso = new Date().toISOString();
    const authorIsAdmin = post.category === 'notice' && user.role === 'admin' ? 1 : 0;

    const inserted = await env.DB.prepare(
      `INSERT INTO comments (
         post_id, parent_id, author_user_id, author_is_admin, anon_number,
         author_ip_hash, content, created_at, updated_at
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING id`
    )
      .bind(postId, parentId, user.id, authorIsAdmin, anonNumber, ipHash, content, nowIso, nowIso)
      .first();

    await env.DB.prepare('UPDATE posts SET comment_count = comment_count + 1 WHERE id = ?')
      .bind(postId)
      .run();

    return jsonResponse({ ok: true, id: inserted.id }, 201);
  }

  const postItemMatch = pathname.match(/^\/api\/posts\/(\d+)$/);
  if (postItemMatch) {
    const postId = Number.parseInt(postItemMatch[1], 10);
    const currentUser = await getAuthenticatedUser(request, env);

    if (method === 'GET') {
      const post = await env.DB.prepare(
        `SELECT id, category, author_user_id, author_is_admin, title, content_html,
                view_count, comment_count, is_deleted, created_at, updated_at
         FROM posts
         WHERE id = ? AND is_deleted = 0
         LIMIT 1`
      )
        .bind(postId)
        .first();

      if (!post) {
        return jsonResponse({ error: 'NOT_FOUND', message: '존재하지 않거나 삭제된 게시글입니다.' }, 404);
      }

      if (post.category === 'uncategorized') {
        if (!currentUser) {
          return jsonResponse(
            { error: 'UNAUTHORIZED', message: '커뮤니티 게시글을 열람하려면 구글 로그인이 필요합니다.' },
            401
          );
        }
        if (currentUser.status !== 'active') {
          return jsonResponse(
            { error: 'SIGNUP_REQUIRED', message: '회원가입 약관 동의를 완료해 주세요.' },
            403
          );
        }
      }

      const noViewInc = url.searchParams.get('noView') === '1';
      let nextViewCount = Number(post.view_count || 0);
      if (!noViewInc) {
        await env.DB.prepare('UPDATE posts SET view_count = view_count + 1 WHERE id = ?')
          .bind(postId)
          .run();
        nextViewCount += 1;
      }

      const commentsRes = await env.DB.prepare(
        `SELECT id, parent_id, author_user_id, author_is_admin, anon_number,
                content, is_deleted, created_at, updated_at
         FROM comments
         WHERE post_id = ?
         ORDER BY id ASC`
      )
        .bind(postId)
        .all();

      const isActiveUser = Boolean(currentUser && currentUser.status === 'active');
      const isAdminUser = Boolean(isActiveUser && currentUser.role === 'admin');
      const isPostOwner = Boolean(isActiveUser && Number(currentUser.id) === Number(post.author_user_id));

      const comments = (commentsRes.results || []).map((c) => {
        const deleted = Boolean(c.is_deleted);
        const isCommentOwner = Boolean(
          isActiveUser && !deleted && Number(currentUser.id) === Number(c.author_user_id)
        );
        const isPostAuthor = !deleted && Number(c.author_user_id) === Number(post.author_user_id);
        const authorType = deleted
          ? 'deleted'
          : post.category === 'notice' && c.author_is_admin
          ? 'admin'
          : isPostAuthor
          ? 'author'
          : 'anon';

        return {
          id: c.id,
          parentId: c.parent_id ?? null,
          authorType,
          anonNumber: deleted ? 0 : Number(c.anon_number || 0),
          content: deleted ? '' : c.content,
          isDeleted: deleted,
          createdAt: c.created_at,
          updatedAt: c.updated_at,
          canEdit: isCommentOwner,
          canDelete: !deleted && (isCommentOwner || isAdminUser),
        };
      });

      const postPayload = {
        id: post.id,
        ...(isAdminUser || post.category === 'notice' ? { category: post.category } : {}),
        title: post.title,
        contentHtml: post.content_html,
        authorType: post.category === 'notice' ? 'admin' : 'anon',
        viewCount: nextViewCount,
        commentCount: Number(post.comment_count || 0),
        createdAt: post.created_at,
        updatedAt: post.updated_at,
        canEdit: isPostOwner,
        canDelete: isPostOwner || isAdminUser,
      };

      return jsonResponse({
        post: postPayload,
        comments,
      });
    }

    if (method === 'PUT') {
      if (!currentUser || currentUser.status !== 'active') {
        return jsonResponse({ error: 'UNAUTHORIZED', message: '로그인이 필요합니다.' }, 401);
      }
      const existing = await env.DB.prepare(
        'SELECT id, category, author_user_id, is_deleted FROM posts WHERE id = ? LIMIT 1'
      )
        .bind(postId)
        .first();
      if (!existing || existing.is_deleted) {
        return jsonResponse({ error: 'NOT_FOUND', message: '게시글을 찾을 수 없습니다.' }, 404);
      }

      const isAdmin = currentUser.role === 'admin';
      const isOwner = Number(existing.author_user_id) === Number(currentUser.id);
      if (!isOwner && !isAdmin) {
        return jsonResponse({ error: 'FORBIDDEN', message: '수정 권한이 없습니다.' }, 403);
      }

      const body = await request.json().catch(() => ({}));
      const title = sanitizePostTitle(body.title);
      if (!title || title.length > 200) {
        return jsonResponse(
          { error: 'INVALID_TITLE', message: '제목을 1~200자 이내로 입력해 주세요.' },
          400
        );
      }

      const contentHtml = sanitizeRichHtml(body.contentHtml);
      const contentText = extractPlainTextFromHtml(contentHtml);
      if (!contentText || contentText.length > 50000) {
        return jsonResponse(
          { error: 'INVALID_CONTENT', message: '본문 내용을 입력해 주세요. (최대 50,000자)' },
          400
        );
      }

      const nextCategory = isAdmin
        ? body.category === 'notice'
          ? 'notice'
          : body.category === 'uncategorized'
          ? 'uncategorized'
          : existing.category
        : 'uncategorized';
      const nextAuthorIsAdmin = nextCategory === 'notice' && isAdmin ? 1 : 0;
      const nowIso = new Date().toISOString();

      await env.DB.prepare(
        `UPDATE posts
         SET category = ?, author_is_admin = ?, title = ?, content_html = ?, content_text = ?, updated_at = ?
         WHERE id = ?`
      )
        .bind(nextCategory, nextAuthorIsAdmin, title, contentHtml, contentText, nowIso, postId)
        .run();

      return jsonResponse({ ok: true, id: postId, category: nextCategory });
    }

    if (method === 'DELETE') {
      if (!currentUser || currentUser.status !== 'active') {
        return jsonResponse({ error: 'UNAUTHORIZED', message: '로그인이 필요합니다.' }, 401);
      }
      const existing = await env.DB.prepare(
        'SELECT id, author_user_id, is_deleted FROM posts WHERE id = ? LIMIT 1'
      )
        .bind(postId)
        .first();
      if (!existing || existing.is_deleted) {
        return jsonResponse({ error: 'NOT_FOUND', message: '게시글을 찾을 수 없습니다.' }, 404);
      }

      const isAdmin = currentUser.role === 'admin';
      const isOwner = Number(existing.author_user_id) === Number(currentUser.id);
      if (!isOwner && !isAdmin) {
        return jsonResponse({ error: 'FORBIDDEN', message: '삭제 권한이 없습니다.' }, 403);
      }

      const nowIso = new Date().toISOString();
      await env.DB.prepare('UPDATE posts SET is_deleted = 1, updated_at = ? WHERE id = ?')
        .bind(nowIso, postId)
        .run();

      return jsonResponse({ ok: true });
    }
  }

  // =========================================================================
  // 3. Individual Comment Endpoints (/api/comments/:commentId)
  // =========================================================================

  const commentItemMatch = pathname.match(/^\/api\/comments\/(\d+)$/);
  if (commentItemMatch) {
    const commentId = Number.parseInt(commentItemMatch[1], 10);
    const currentUser = await getAuthenticatedUser(request, env);
    if (!currentUser || currentUser.status !== 'active') {
      return jsonResponse({ error: 'UNAUTHORIZED', message: '로그인이 필요합니다.' }, 401);
    }

    const existing = await env.DB.prepare(
      'SELECT id, post_id, author_user_id, is_deleted FROM comments WHERE id = ? LIMIT 1'
    )
      .bind(commentId)
      .first();

    if (!existing || existing.is_deleted) {
      return jsonResponse({ error: 'NOT_FOUND', message: '댓글을 찾을 수 없습니다.' }, 404);
    }

    const isAdmin = currentUser.role === 'admin';
    const isOwner = Number(existing.author_user_id) === Number(currentUser.id);

    if (method === 'PUT') {
      if (!isOwner) {
        return jsonResponse({ error: 'FORBIDDEN', message: '댓글 수정 권한이 없습니다.' }, 403);
      }
      const body = await request.json().catch(() => ({}));
      const content = sanitizePlainComment(body.content);
      if (!content || content.length > 2000) {
        return jsonResponse(
          { error: 'INVALID_COMMENT', message: '댓글 내용을 1~2,000자 이내로 입력해 주세요.' },
          400
        );
      }
      const nowIso = new Date().toISOString();
      await env.DB.prepare('UPDATE comments SET content = ?, updated_at = ? WHERE id = ?')
        .bind(content, nowIso, commentId)
        .run();
      return jsonResponse({ ok: true, id: commentId });
    }

    if (method === 'DELETE') {
      if (!isOwner && !isAdmin) {
        return jsonResponse({ error: 'FORBIDDEN', message: '댓글 삭제 권한이 없습니다.' }, 403);
      }
      const nowIso = new Date().toISOString();
      await env.DB.batch([
        env.DB.prepare('UPDATE comments SET is_deleted = 1, updated_at = ? WHERE id = ?').bind(
          nowIso,
          commentId
        ),
        env.DB.prepare(
          'UPDATE posts SET comment_count = MAX(0, comment_count - 1) WHERE id = ?'
        ).bind(existing.post_id),
      ]);
      return jsonResponse({ ok: true });
    }
  }

  return jsonResponse({ error: 'API_ROUTE_NOT_FOUND', message: '존재하지 않는 API 경로입니다.' }, 404);
}

const CANONICAL_HOST = 'if4ever.work';
const LEGACY_REDIRECT_HOSTS = new Set([
  'if4ever.ywsz.work',
  'www.if4ever.ywsz.work',
  'www.if4ever.work',
]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const hostname = url.hostname.toLowerCase();

    if (LEGACY_REDIRECT_HOSTS.has(hostname)) {
      // Browsers reject Service Worker script updates that return HTTP redirects.
      // Serve a 200 OK self-unregistering worker at /sw.js on legacy hosts so cached SWs clean up immediately.
      if (url.pathname === '/sw.js') {
        const cleanupSw = [
          'self.addEventListener("install",()=>self.skipWaiting());',
          'self.addEventListener("activate",e=>{e.waitUntil((async()=>{const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)));await self.registration.unregister();const cs=await self.clients.matchAll({type:"window"});for(const c of cs){const u=new URL(c.url);c.navigate("https://if4ever.work"+u.pathname+u.search+u.hash);}})());});',
        ].join('\n');
        return new Response(cleanupSw, {
          status: 200,
          headers: {
            'Content-Type': 'application/javascript; charset=utf-8',
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        });
      }

      const targetUrl = `https://${CANONICAL_HOST}${url.pathname}${url.search}`;
      return Response.redirect(targetUrl, 301);
    }

    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApiRequest(request, env);
      } catch (err) {
        return jsonResponse(
          {
            error: 'INTERNAL_SERVER_ERROR',
            message: err?.message || '서버 처리 중 오류가 발생했습니다.',
          },
          500
        );
      }
    }

    // Serve static SPA & SEO assets from Cloudflare Workers Static Assets binding
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Not Found', { status: 404 });
  },
};

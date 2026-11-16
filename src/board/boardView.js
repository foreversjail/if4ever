/**
 * IF4EVER v3.0 Unified Notice & Anonymous Community Board View
 * - Single D1 board shared by /notice ('notice') and /community ('uncategorized')
 * - Category selector visible ONLY to Admins; hidden on /community and for general users
 * - Google OAuth 2.0 Sign-Up + Login flow
 * - Rich Text Editor for posts (no file attachments), Plain Text for infinite-depth comments
 */

import { navigate } from '../core/router.js';
import {
  completeGoogleSignup,
  createComment,
  createPost,
  deleteComment,
  deletePost,
  fetchAuthMe,
  fetchPostDetail,
  fetchPostList,
  getGoogleLoginHref,
  logoutGoogleSession,
  updateComment,
  updatePost,
} from './boardApi.js';
import { createRichEditor, sanitizeClientHtml } from './richEditor.js';

const boardState = {
  authLoaded: false,
  authenticated: false,
  oauthConfigured: true,
  apiUnavailable: false,
  user: null, // { status: 'pending' | 'active', isAdmin: boolean, emailMasked: string }

  // List state per tab
  noticePage: 1,
  communityPage: 1,
  noticeQuery: '',
  communityQuery: '',

  // Editor mode override ('none' | 'write' | 'edit')
  editorMode: 'none',
  editingPost: null, // full post object when editing
  signupModalOpen: false,
};

let renderSeq = 0;
let toastHandler = null;

export function setBoardToastHandler(fn) {
  toastHandler = fn;
}

function notifyToast(msg) {
  if (typeof toastHandler === 'function') {
    toastHandler(msg);
  }
}

function formatBoardDate(isoStr, { includeTime = false } = {}) {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return String(isoStr).slice(0, 16);
  const pad = (n) => String(n).padStart(2, '0');
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const mi = pad(d.getMinutes());

  if (includeTime) {
    return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
  }

  const now = new Date();
  const isSameDay =
    now.getFullYear() === yyyy && now.getMonth() + 1 === Number(mm) && now.getDate() === Number(dd);
  return isSameDay ? `${hh}:${mi}` : `${yyyy}-${mm}-${dd}`;
}

function consumeUrlAuthNotice(lang) {
  if (typeof window === 'undefined' || !window.location.search) return;
  const params = new URLSearchParams(window.location.search);
  const authError = params.get('authError');
  const hasSignupFlag = params.has('signup');
  if (!authError && !hasSignupFlag) return;

  if (hasSignupFlag) {
    boardState.signupModalOpen = true;
  }

  const isEn = lang === 'en';
  if (authError) {
    const messages = {
      oauth_unconfigured: isEn
        ? 'Google OAuth credentials (GOOGLE_CLIENT_ID / SECRET) are not configured on the server yet.'
        : '서버에 Google OAuth 클라이언트 설정(GOOGLE_CLIENT_ID / SECRET)이 아직 등록되지 않았습니다.',
      oauth_cancelled: isEn
        ? 'Google sign-in was cancelled or expired.'
        : '구글 로그인 인증이 취소되었거나 만료되었습니다.',
      unverified_email: isEn
        ? 'A verified Google email account is required.'
        : '이메일 인증이 완료된 Google 계정만 사용할 수 있습니다.',
      banned: isEn
        ? 'This account has been restricted from using the board.'
        : '운영정책 위반으로 게시판 이용이 제한된 계정입니다.',
      oauth_failed: isEn
        ? 'Google authentication failed. Please try again.'
        : '구글 로그인 처리 중 오류가 발생했습니다. 다시 시도해 주세요.',
    };
    notifyToast(messages[authError] || messages.oauth_failed);
  }

  params.delete('authError');
  params.delete('signup');
  const qs = params.toString();
  const cleanUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
  window.history.replaceState(window.history.state, '', cleanUrl);
}

async function ensureAuthSession({ force = false } = {}) {
  if (boardState.authLoaded && !force) return;
  try {
    const data = await fetchAuthMe();
    boardState.authLoaded = true;
    boardState.apiUnavailable = false;
    boardState.authenticated = Boolean(data.authenticated);
    boardState.oauthConfigured = Boolean(data.oauthConfigured);
    boardState.user = data.user || null;
  } catch (err) {
    boardState.authLoaded = true;
    if (err.code === 'API_UNAVAILABLE') {
      boardState.apiUnavailable = true;
    }
    boardState.authenticated = false;
    boardState.user = null;
  }
}

function renderHeaderActions(headerActionsEl, route, lang) {
  if (!headerActionsEl) return;
  headerActionsEl.replaceChildren();
  const isEn = lang === 'en';
  const isNotice = route.type === 'notice';
  const returnTo = route.path || (isNotice ? '/notice' : '/community');

  if (boardState.apiUnavailable) {
    return;
  }

  if (!boardState.authenticated || !boardState.user) {
    if (!isNotice && boardState.editorMode === 'none') {
      const guestWriteBtn = document.createElement('button');
      guestWriteBtn.type = 'button';
      guestWriteBtn.className = 'btn-mono';
      guestWriteBtn.textContent = isEn ? '✏️ Write Post' : '✏️ 글쓰기';
      guestWriteBtn.addEventListener('click', () => {
        boardState.editorMode = 'write';
        boardState.editingPost = null;
        syncBoardRouteView(route, { lang });
      });
      headerActionsEl.appendChild(guestWriteBtn);
    }

    const loginLink = document.createElement('a');
    loginLink.href = getGoogleLoginHref(returnTo);
    loginLink.className = 'btn-mono btn-solid';
    loginLink.textContent = isEn ? '🔑 Google Sign Up / Login' : '🔑 Google 회원가입 / 로그인';
    headerActionsEl.appendChild(loginLink);
    return;
  }

  const userBadge = document.createElement('span');
  userBadge.className = 'badge-mono board-user-badge';
  if (boardState.user.status === 'pending') {
    userBadge.textContent = isEn
      ? `Pending Sign-Up (${boardState.user.emailMasked})`
      : `가입 동의 대기 (${boardState.user.emailMasked})`;
  } else if (boardState.user.isAdmin) {
    userBadge.textContent = isEn
      ? `🛡️ ADMIN (${boardState.user.emailMasked})`
      : `🛡️ 관리자 (${boardState.user.emailMasked})`;
  } else {
    userBadge.textContent = isEn
      ? `Anonymous (${boardState.user.emailMasked})`
      : `익명 회원 (${boardState.user.emailMasked})`;
  }
  userBadge.title = isEn
    ? 'Your email is visible only to you and never shown on posts or comments.'
    : '본인 확인용 마스킹 이메일이며 게시글·댓글에는 절대 노출되지 않습니다.';
  headerActionsEl.appendChild(userBadge);

  if (boardState.user.status === 'pending' && !boardState.signupModalOpen) {
    const finishSignupBtn = document.createElement('button');
    finishSignupBtn.type = 'button';
    finishSignupBtn.className = 'btn-mono btn-solid';
    finishSignupBtn.textContent = isEn ? '✓ Complete Sign-Up' : '✓ 회원가입 완료하기';
    finishSignupBtn.addEventListener('click', () => {
      boardState.signupModalOpen = true;
      syncBoardRouteView(route, { lang });
    });
    headerActionsEl.appendChild(finishSignupBtn);
  }

  const canWriteHere =
    boardState.user.status === 'active' && (!isNotice || boardState.user.isAdmin);
  if (canWriteHere && boardState.editorMode === 'none') {
    const writeBtn = document.createElement('button');
    writeBtn.type = 'button';
    writeBtn.className = 'btn-mono btn-solid';
    writeBtn.textContent = isNotice
      ? isEn
        ? '✏️ Write Notice'
        : '✏️ 공지 작성'
      : isEn
      ? '✏️ Write Post'
      : '✏️ 글쓰기';
    writeBtn.addEventListener('click', () => {
      boardState.editorMode = 'write';
      boardState.editingPost = null;
      syncBoardRouteView(route, { lang });
    });
    headerActionsEl.appendChild(writeBtn);
  }

  const logoutBtn = document.createElement('button');
  logoutBtn.type = 'button';
  logoutBtn.className = 'btn-mono';
  logoutBtn.textContent = isEn ? 'Logout' : '로그아웃';
  logoutBtn.addEventListener('click', async () => {
    try {
      await logoutGoogleSession();
      boardState.authenticated = false;
      boardState.user = null;
      boardState.editorMode = 'none';
      boardState.editingPost = null;
      boardState.signupModalOpen = false;
      notifyToast(isEn ? 'Signed out.' : '로그아웃되었습니다.');
      syncBoardRouteView(route, { lang });
    } catch (err) {
      notifyToast(err.message);
    }
  });
  headerActionsEl.appendChild(logoutBtn);
}

function buildApiUnavailableCard(lang) {
  const isEn = lang === 'en';
  const box = document.createElement('div');
  box.className = 'board-gate-card';

  const title = document.createElement('h3');
  title.className = 'board-gate-title';
  title.textContent = isEn
    ? 'Cloudflare Worker + D1 Backend Required'
    : 'Cloudflare Worker + D1 백엔드 연결 안내';

  const desc = document.createElement('p');
  desc.className = 'board-gate-desc';
  desc.textContent = isEn
    ? 'The board API (/api/*) runs on Cloudflare Workers + D1. In local development, run `npm run dev:worker` (or start `npx wrangler dev` alongside Vite) after applying the local D1 migration.'
    : '게시판 및 Google OAuth API(/api/*)는 Cloudflare Workers + D1 환경에서 동작합니다. 로컬에서 테스트하시려면 D1 마이그레이션 적용 후 `npm run dev:worker` (또는 `npx wrangler dev`)로 실행해 주세요.';

  box.append(title, desc);
  return box;
}

function buildLoginRequiredGate(route, lang) {
  const isEn = lang === 'en';
  const returnTo = route.path || '/community';
  const card = document.createElement('div');
  card.className = 'board-gate-card';

  const badge = document.createElement('span');
  badge.className = 'control-panel-badge';
  badge.textContent = 'GOOGLE OAUTH // ANONYMOUS BOARD';

  const title = document.createElement('h3');
  title.className = 'board-gate-title';
  title.textContent = isEn
    ? 'Sign up with Google to Write Posts & Comments'
    : '글·댓글 작성을 위해 Google 회원가입·로그인이 필요합니다';

  const list = document.createElement('ul');
  list.className = 'board-gate-list';
  const points = isEn
    ? [
        'Reading posts and comments is open to everyone without signing in.',
        'All posts and comments are displayed 100% anonymously (no nickname, email, or avatar exposed).',
        'Only writing posts or comments requires Google OAuth sign-up to prevent spam and abuse.',
      ]
    : [
        '게시글 목록 및 본문·댓글 읽기는 비회원도 자유롭게 열람할 수 있습니다.',
        '모든 게시글과 댓글은 100% 익명(익명, 익명 1 등)으로만 표시되며 이름·이메일·프로필은 절대 노출되지 않습니다.',
        '무분별한 도배·스팸 방지를 위해 글·댓글 작성 시에만 Google OAuth 회원가입 인증이 필요합니다.',
      ];
  points.forEach((txt) => {
    const li = document.createElement('li');
    li.textContent = txt;
    list.appendChild(li);
  });

  const actions = document.createElement('div');
  actions.className = 'board-gate-actions';

  const googleBtn = document.createElement('a');
  googleBtn.href = getGoogleLoginHref(returnTo);
  googleBtn.className = 'btn-mono btn-solid board-google-btn';
  googleBtn.textContent = isEn
    ? '🔑 Continue with Google (Sign Up / Login)'
    : '🔑 Google 계정으로 회원가입 / 로그인';

  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'btn-mono';
  backBtn.textContent = isEn ? '← Back to Reading' : '← 글 읽기로 돌아가기';
  backBtn.addEventListener('click', () => {
    boardState.editorMode = 'none';
    boardState.editingPost = null;
    syncBoardRouteView(route, { lang });
  });

  actions.append(googleBtn, backBtn);
  card.append(badge, title, list, actions);
  return card;
}

function buildPendingSignupCard(route, lang) {
  const isEn = lang === 'en';
  const card = document.createElement('div');
  card.className = 'board-gate-card';

  const badge = document.createElement('span');
  badge.className = 'control-panel-badge';
  badge.textContent = 'SIGN-UP STEP // TERMS & PRIVACY';

  const title = document.createElement('h3');
  title.className = 'board-gate-title';
  title.textContent = isEn
    ? 'Complete Your IF4EVER Anonymous Board Sign-Up'
    : 'IF4EVER 익명 게시판 회원가입 완료';

  const accountInfo = document.createElement('p');
  accountInfo.className = 'board-gate-desc';
  accountInfo.textContent = isEn
    ? `Verified Google Account: ${boardState.user?.emailMasked || ''} (Private — never shown publicly)`
    : `인증된 Google 계정: ${boardState.user?.emailMasked || ''} (비공개 보관 — 외부에 절대 노출되지 않음)`;

  const list = document.createElement('ul');
  list.className = 'board-gate-list';
  const rules = isEn
    ? [
        'All community posts and comments appear strictly as "Anonymous" to other users.',
        'Your verified Google account identifier and email are stored privately in the database solely for account authentication and legal/abuse accountability.',
        'Defamation, illegal content, spam, or harassment may result in post deletion and account suspension.',
      ]
    : [
        '게시판에 작성하는 모든 글과 댓글은 다른 이용자에게 철저히 익명으로만 표시됩니다.',
        '본인 확인 및 불법 게시물·권리침해 대응을 위해 내부 DB에는 인증된 Google 계정 식별 정보가 안전하게 보관됩니다.',
        '타인 비방, 도배, 불법 정보 게시 시 게시물 삭제 및 계정 이용 제한 조치가 이루어질 수 있습니다.',
      ];
  rules.forEach((r) => {
    const li = document.createElement('li');
    li.textContent = r;
    list.appendChild(li);
  });

  const chkLabel = document.createElement('label');
  chkLabel.className = 'checkbox-square board-signup-check';
  const chk = document.createElement('input');
  chk.type = 'checkbox';
  const chkSpan = document.createElement('span');
  chkSpan.innerHTML = isEn
    ? '[Required] I agree to the <a href="/terms?lang=en" target="_blank" rel="noopener">Terms of Service</a> and <a href="/privacy?lang=en" target="_blank" rel="noopener">Privacy Policy</a>.'
    : '[필수] <a href="/terms" target="_blank" rel="noopener">서비스 이용약관</a> 및 <a href="/privacy" target="_blank" rel="noopener">개인정보처리방침</a>에 동의합니다.';
  chkLabel.append(chk, chkSpan);

  const actions = document.createElement('div');
  actions.className = 'board-gate-actions';

  const submitBtn = document.createElement('button');
  submitBtn.type = 'button';
  submitBtn.className = 'btn-mono btn-solid';
  submitBtn.textContent = isEn ? '✓ Complete Sign-Up' : '✓ 회원가입 완료하고 시작하기';

  const readOnlyBtn = document.createElement('button');
  readOnlyBtn.type = 'button';
  readOnlyBtn.className = 'btn-mono';
  readOnlyBtn.textContent = isEn ? 'Read Only for Now' : '나중에 동의 (읽기만 계속)';
  readOnlyBtn.addEventListener('click', () => {
    boardState.signupModalOpen = false;
    boardState.editorMode = 'none';
    syncBoardRouteView(route, { lang });
  });

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn-mono';
  cancelBtn.textContent = isEn ? 'Cancel (Logout)' : '취소 (로그아웃)';

  submitBtn.addEventListener('click', async () => {
    if (!chk.checked) {
      notifyToast(
        isEn
          ? 'Please check the agreement box to complete sign-up.'
          : '필수 동의 항목에 체크해 주세요.'
      );
      return;
    }
    submitBtn.disabled = true;
    try {
      const res = await completeGoogleSignup(true);
      boardState.user = res.user;
      boardState.signupModalOpen = false;
      notifyToast(
        isEn
          ? 'Sign-up completed! Welcome to the IF4EVER board.'
          : '회원가입이 완료되었습니다!'
      );
      syncBoardRouteView(route, { lang });
    } catch (err) {
      submitBtn.disabled = false;
      notifyToast(err.message);
    }
  });

  cancelBtn.addEventListener('click', async () => {
    await logoutGoogleSession().catch(() => {});
    boardState.authenticated = false;
    boardState.user = null;
    boardState.signupModalOpen = false;
    syncBoardRouteView(route, { lang });
  });

  actions.append(submitBtn, readOnlyBtn, cancelBtn);
  card.append(badge, title, accountInfo, list, chkLabel, actions);
  return card;
}

function buildPostEditorView(route, lang) {
  const isEn = lang === 'en';
  const isEdit = boardState.editorMode === 'edit' && Boolean(boardState.editingPost);
  const targetPost = boardState.editingPost;
  const isAdmin = Boolean(boardState.user?.isAdmin);

  const wrap = document.createElement('div');
  wrap.className = 'board-editor-wrap';

  const headingBar = document.createElement('div');
  headingBar.className = 'board-subtoolbar';

  const headingTitle = document.createElement('strong');
  headingTitle.className = 'board-subtoolbar-title';
  headingTitle.textContent = isEdit
    ? isEn
      ? 'EDIT POST'
      : '게시글 수정'
    : route.type === 'notice' && isAdmin
    ? isEn
      ? 'NEW NOTICE'
      : '새 공지사항 작성'
    : isEn
    ? 'NEW ANONYMOUS POST'
    : '새 익명 게시글 작성';

  const anonHint = document.createElement('span');
  anonHint.className = 'field-tag';
  anonHint.textContent = isAdmin
    ? isEn
      ? 'Admin mode: Category selection enabled'
      : '관리자 권한: 카테고리 선택 가능 (공지사항 / 미분류)'
    : isEn
    ? 'Posted anonymously · File attachments disabled'
    : '작성자 정보는 익명으로 표시됩니다 · 파일 첨부 없음';

  headingBar.append(headingTitle, anonHint);
  wrap.appendChild(headingBar);

  // Admin-ONLY Category Selector (Hidden completely for regular users!)
  let categorySelect = null;
  if (isAdmin) {
    const catRow = document.createElement('div');
    catRow.className = 'board-form-row';

    const catLabel = document.createElement('label');
    catLabel.className = 'field-inline';

    const catTag = document.createElement('span');
    catTag.className = 'field-tag';
    catTag.textContent = isEn ? 'Category (Admin Only):' : '카테고리 선택 (관리자 전용):';

    categorySelect = document.createElement('select');
    categorySelect.className = 'input-mono board-category-select';

    const optUncat = document.createElement('option');
    optUncat.value = 'uncategorized';
    optUncat.textContent = isEn ? 'Uncategorized' : '미분류';

    const optNotice = document.createElement('option');
    optNotice.value = 'notice';
    optNotice.textContent = isEn ? 'Notice' : '공지사항';

    categorySelect.append(optUncat, optNotice);
    const defaultCat = isEdit
      ? targetPost?.category || (route.type === 'notice' ? 'notice' : 'uncategorized')
      : route.type === 'notice'
      ? 'notice'
      : 'uncategorized';
    categorySelect.value = defaultCat;

    catLabel.append(catTag, categorySelect);
    catRow.appendChild(catLabel);
    wrap.appendChild(catRow);
  }

  // Title Row
  const titleRow = document.createElement('div');
  titleRow.className = 'board-form-row';
  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.className = 'input-mono board-title-input';
  titleInput.maxLength = 200;
  titleInput.placeholder = isEn ? 'Enter post title...' : '제목을 입력하세요...';
  if (isEdit && targetPost?.title) {
    titleInput.value = targetPost.title;
  }
  titleRow.appendChild(titleInput);
  wrap.appendChild(titleRow);

  // Rich Text Editor
  const richEditor = createRichEditor({
    initialHtml: isEdit ? targetPost?.contentHtml || '' : '',
    lang,
    onFileBlocked: (msg) => notifyToast(msg),
  });
  wrap.appendChild(richEditor.el);

  // Action Buttons
  const actionsRow = document.createElement('div');
  actionsRow.className = 'board-editor-actions';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn-mono';
  cancelBtn.textContent = isEn ? 'Cancel' : '취소';
  cancelBtn.addEventListener('click', () => {
    boardState.editorMode = 'none';
    boardState.editingPost = null;
    syncBoardRouteView(route, { lang });
  });

  const submitBtn = document.createElement('button');
  submitBtn.type = 'button';
  submitBtn.className = 'btn-mono btn-solid';
  submitBtn.textContent = isEdit
    ? isEn
      ? 'Save Changes'
      : '수정 저장'
    : isEn
    ? 'Publish Post'
    : '게시글 등록';

  submitBtn.addEventListener('click', async () => {
    const titleVal = titleInput.value.trim();
    if (!titleVal) {
      notifyToast(isEn ? 'Please enter a title.' : '제목을 입력해 주세요.');
      titleInput.focus();
      return;
    }
    const plainText = richEditor.getText();
    const htmlVal = richEditor.getHtml();
    if (!plainText && !htmlVal.includes('<hr')) {
      notifyToast(isEn ? 'Please enter post content.' : '본문 내용을 입력해 주세요.');
      richEditor.focus();
      return;
    }

    const chosenCategory = isAdmin && categorySelect ? categorySelect.value : 'uncategorized';
    submitBtn.disabled = true;

    try {
      if (isEdit && targetPost) {
        const res = await updatePost(targetPost.id, {
          category: chosenCategory,
          title: titleVal,
          contentHtml: htmlVal,
        });
        boardState.editorMode = 'none';
        boardState.editingPost = null;
        notifyToast(isEn ? 'Post updated.' : '게시글이 수정되었습니다.');
        const destBase = res.category === 'notice' ? '/notice' : '/community';
        navigate(`${destBase}/${targetPost.id}`);
      } else {
        const res = await createPost({
          category: chosenCategory,
          title: titleVal,
          contentHtml: htmlVal,
        });
        boardState.editorMode = 'none';
        boardState.editingPost = null;
        if (res.category === 'notice') boardState.noticePage = 1;
        else boardState.communityPage = 1;
        notifyToast(isEn ? 'Post published.' : '게시글이 등록되었습니다.');
        const destBase = res.category === 'notice' ? '/notice' : '/community';
        navigate(`${destBase}/${res.id}`);
      }
    } catch (err) {
      submitBtn.disabled = false;
      notifyToast(err.message);
    }
  });

  actionsRow.append(cancelBtn, submitBtn);
  wrap.appendChild(actionsRow);

  requestAnimationFrame(() => titleInput.focus());
  return wrap;
}

function buildCommentTree(flatComments = []) {
  const byId = new Map();
  const roots = [];

  flatComments.forEach((c) => {
    byId.set(c.id, { ...c, children: [] });
  });

  byId.forEach((node) => {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId).children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

function formatCommentAuthorLabel(node, lang) {
  const isEn = lang === 'en';
  if (node.isDeleted || node.authorType === 'deleted') {
    return isEn ? '(Deleted)' : '(삭제됨)';
  }
  if (node.authorType === 'admin') {
    return isEn ? '🛡️ ADMIN' : '🛡️ 관리자';
  }
  if (node.authorType === 'author') {
    return isEn ? 'Anonymous (Author)' : '익명 (글쓴이)';
  }
  const num = Number(node.anonNumber || 0);
  return num > 0 ? (isEn ? `Anonymous ${num}` : `익명 ${num}`) : isEn ? 'Anonymous' : '익명';
}

function renderCommentSection(post, flatComments, route, lang, refreshDetail) {
  const isEn = lang === 'en';
  const section = document.createElement('div');
  section.className = 'board-comments-section';

  const header = document.createElement('div');
  header.className = 'board-comments-header';
  const activeCount = flatComments.filter((c) => !c.isDeleted).length;
  header.textContent = isEn ? `COMMENTS (${activeCount})` : `댓글 (${activeCount})`;
  section.appendChild(header);

  const canComment = Boolean(boardState.authenticated && boardState.user?.status === 'active');

  // Root Comment Input Form (Plain Text Only)
  if (canComment) {
    const rootForm = document.createElement('form');
    rootForm.className = 'board-comment-form';
    const textarea = document.createElement('textarea');
    textarea.className = 'input-mono board-comment-textarea';
    textarea.rows = 3;
    textarea.maxLength = 2000;
    textarea.placeholder = isEn
      ? 'Write an anonymous plain-text comment...'
      : '댓글을 입력하세요... (플레인 텍스트 · 익명 등록)';

    const submitRow = document.createElement('div');
    submitRow.className = 'board-comment-form-actions';
    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'btn-mono btn-solid';
    submitBtn.textContent = isEn ? 'Post Comment' : '댓글 등록';
    submitRow.appendChild(submitBtn);

    rootForm.append(textarea, submitRow);
    rootForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const content = textarea.value.trim();
      if (!content) {
        notifyToast(isEn ? 'Please enter a comment.' : '댓글 내용을 입력해 주세요.');
        textarea.focus();
        return;
      }
      submitBtn.disabled = true;
      try {
        await createComment(post.id, { content, parentId: null });
        textarea.value = '';
        notifyToast(isEn ? 'Comment posted.' : '댓글이 등록되었습니다.');
        await refreshDetail();
      } catch (err) {
        submitBtn.disabled = false;
        notifyToast(err.message);
      }
    });
    section.appendChild(rootForm);
  } else {
    const loginPrompt = document.createElement('div');
    loginPrompt.className = 'board-comment-login-prompt';
    const msg = document.createElement('span');
    if (boardState.authenticated && boardState.user?.status === 'pending') {
      msg.textContent = isEn
        ? 'Complete the one-time sign-up agreement to write anonymous comments.'
        : '회원가입 약관 동의를 완료하면 익명 댓글·답글을 작성할 수 있습니다.';
      const finishBtn = document.createElement('button');
      finishBtn.type = 'button';
      finishBtn.className = 'btn-mono btn-solid';
      finishBtn.textContent = isEn ? '✓ Complete Sign-Up' : '✓ 회원가입 완료하기';
      finishBtn.addEventListener('click', () => {
        boardState.signupModalOpen = true;
        syncBoardRouteView(route, { lang });
      });
      loginPrompt.append(msg, finishBtn);
    } else {
      msg.textContent = isEn
        ? 'Sign up / log in with Google to leave an anonymous comment.'
        : '댓글·답글을 작성하려면 Google 회원가입·로그인이 필요합니다. (작성자는 익명으로 표시됩니다)';
      const link = document.createElement('a');
      link.href = getGoogleLoginHref(route.path);
      link.className = 'btn-mono btn-solid';
      link.textContent = isEn ? '🔑 Google Sign Up / Login' : '🔑 Google 회원가입 / 로그인';
      loginPrompt.append(msg, link);
    }
    section.appendChild(loginPrompt);
  }

  // Infinite-depth Comment Tree
  const treeRoots = buildCommentTree(flatComments);
  const treeWrap = document.createElement('div');
  treeWrap.className = 'board-comment-tree';

  if (treeRoots.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'board-empty-state board-comments-empty';
    empty.textContent = isEn ? 'No comments yet.' : '아직 등록된 댓글이 없습니다.';
    treeWrap.appendChild(empty);
  } else {
    const renderNode = (node, depth, parentLabel = null) => {
      // Keep visible even if soft-deleted when it has nested replies (or show tombstones cleanly)
      const itemWrap = document.createElement('div');
      itemWrap.className = `board-comment-node${depth > 0 ? ' is-reply' : ''}`;

      const card = document.createElement('div');
      card.className = `board-comment-card${node.isDeleted ? ' is-deleted' : ''}${
        node.authorType === 'author' ? ' is-post-author' : ''
      }`;

      const metaBar = document.createElement('div');
      metaBar.className = 'board-comment-meta';

      const leftMeta = document.createElement('div');
      leftMeta.className = 'board-comment-meta-left';

      if (depth > 0) {
        const arrow = document.createElement('span');
        arrow.className = 'comment-reply-prefix';
        arrow.textContent = '↳';
        leftMeta.appendChild(arrow);
      }

      const authorSpan = document.createElement('strong');
      authorSpan.className = `board-comment-author type-${node.authorType}`;
      authorSpan.textContent = formatCommentAuthorLabel(node, lang);
      leftMeta.appendChild(authorSpan);

      if (depth >= 7 && parentLabel && !node.isDeleted) {
        const toSpan = document.createElement('span');
        toSpan.className = 'comment-deep-target';
        toSpan.textContent = `→ ${parentLabel}`;
        leftMeta.appendChild(toSpan);
      }

      const dateSpan = document.createElement('span');
      dateSpan.className = 'board-comment-date';
      dateSpan.textContent = formatBoardDate(node.createdAt, { includeTime: true });
      leftMeta.appendChild(dateSpan);

      metaBar.appendChild(leftMeta);

      const inlineFormSlot = document.createElement('div');
      inlineFormSlot.className = 'board-comment-inline-slot';

      const bodyEl = document.createElement('div');
      bodyEl.className = 'board-comment-body';
      if (node.isDeleted) {
        bodyEl.textContent = isEn ? 'This comment has been deleted.' : '삭제된 댓글입니다.';
      } else {
        bodyEl.textContent = node.content;
      }

      if (!node.isDeleted) {
        const rightActions = document.createElement('div');
        rightActions.className = 'board-comment-actions';

        if (canComment) {
          const replyBtn = document.createElement('button');
          replyBtn.type = 'button';
          replyBtn.className = 'comment-action-btn';
          replyBtn.textContent = isEn ? 'Reply' : '답글';
          replyBtn.addEventListener('click', () => {
            if (inlineFormSlot.dataset.mode === 'reply') {
              inlineFormSlot.dataset.mode = '';
              inlineFormSlot.replaceChildren();
              return;
            }
            inlineFormSlot.dataset.mode = 'reply';
            inlineFormSlot.replaceChildren();

            const rForm = document.createElement('form');
            rForm.className = 'board-comment-form is-inline';
            const rArea = document.createElement('textarea');
            rArea.className = 'input-mono board-comment-textarea';
            rArea.rows = 2;
            rArea.maxLength = 2000;
            const targetAuthor = formatCommentAuthorLabel(node, lang);
            rArea.placeholder = isEn
              ? `Reply to ${targetAuthor}...`
              : `${targetAuthor}님에게 답글 입력... (플레인 텍스트)`;

            const rBtns = document.createElement('div');
            rBtns.className = 'board-comment-form-actions';
            const rCancel = document.createElement('button');
            rCancel.type = 'button';
            rCancel.className = 'btn-mono';
            rCancel.textContent = isEn ? 'Cancel' : '취소';
            rCancel.addEventListener('click', () => {
              inlineFormSlot.dataset.mode = '';
              inlineFormSlot.replaceChildren();
            });
            const rSubmit = document.createElement('button');
            rSubmit.type = 'submit';
            rSubmit.className = 'btn-mono btn-solid';
            rSubmit.textContent = isEn ? 'Post Reply' : '답글 등록';
            rBtns.append(rCancel, rSubmit);

            rForm.append(rArea, rBtns);
            rForm.addEventListener('submit', async (e) => {
              e.preventDefault();
              const val = rArea.value.trim();
              if (!val) {
                notifyToast(isEn ? 'Please enter a reply.' : '답글 내용을 입력해 주세요.');
                rArea.focus();
                return;
              }
              rSubmit.disabled = true;
              try {
                await createComment(post.id, { content: val, parentId: node.id });
                notifyToast(isEn ? 'Reply posted.' : '답글이 등록되었습니다.');
                await refreshDetail();
              } catch (err) {
                rSubmit.disabled = false;
                notifyToast(err.message);
              }
            });

            inlineFormSlot.appendChild(rForm);
            requestAnimationFrame(() => rArea.focus());
          });
          rightActions.appendChild(replyBtn);
        } else {
          const guestReplyBtn = document.createElement('button');
          guestReplyBtn.type = 'button';
          guestReplyBtn.className = 'comment-action-btn';
          guestReplyBtn.textContent = isEn ? 'Reply' : '답글';
          guestReplyBtn.addEventListener('click', () => {
            if (boardState.authenticated && boardState.user?.status === 'pending') {
              boardState.signupModalOpen = true;
              syncBoardRouteView(route, { lang });
              return;
            }
            notifyToast(
              isEn
                ? 'Please sign up / log in with Google to write a reply.'
                : '답글을 작성하려면 Google 회원가입·로그인이 필요합니다.'
            );
          });
          rightActions.appendChild(guestReplyBtn);
        }

        if (node.canEdit) {
          const editBtn = document.createElement('button');
          editBtn.type = 'button';
          editBtn.className = 'comment-action-btn';
          editBtn.textContent = isEn ? 'Edit' : '수정';
          editBtn.addEventListener('click', () => {
            if (inlineFormSlot.dataset.mode === 'edit') {
              inlineFormSlot.dataset.mode = '';
              inlineFormSlot.replaceChildren();
              return;
            }
            inlineFormSlot.dataset.mode = 'edit';
            inlineFormSlot.replaceChildren();

            const eForm = document.createElement('form');
            eForm.className = 'board-comment-form is-inline';
            const eArea = document.createElement('textarea');
            eArea.className = 'input-mono board-comment-textarea';
            eArea.rows = 2;
            eArea.maxLength = 2000;
            eArea.value = node.content;

            const eBtns = document.createElement('div');
            eBtns.className = 'board-comment-form-actions';
            const eCancel = document.createElement('button');
            eCancel.type = 'button';
            eCancel.className = 'btn-mono';
            eCancel.textContent = isEn ? 'Cancel' : '취소';
            eCancel.addEventListener('click', () => {
              inlineFormSlot.dataset.mode = '';
              inlineFormSlot.replaceChildren();
            });
            const eSubmit = document.createElement('button');
            eSubmit.type = 'submit';
            eSubmit.className = 'btn-mono btn-solid';
            eSubmit.textContent = isEn ? 'Save' : '수정 완료';
            eBtns.append(eCancel, eSubmit);

            eForm.append(eArea, eBtns);
            eForm.addEventListener('submit', async (e) => {
              e.preventDefault();
              const val = eArea.value.trim();
              if (!val) {
                notifyToast(isEn ? 'Comment cannot be empty.' : '댓글 내용을 입력해 주세요.');
                eArea.focus();
                return;
              }
              eSubmit.disabled = true;
              try {
                await updateComment(node.id, { content: val });
                notifyToast(isEn ? 'Comment updated.' : '댓글이 수정되었습니다.');
                await refreshDetail();
              } catch (err) {
                eSubmit.disabled = false;
                notifyToast(err.message);
              }
            });

            inlineFormSlot.appendChild(eForm);
            requestAnimationFrame(() => eArea.focus());
          });
          rightActions.appendChild(editBtn);
        }

        if (node.canDelete) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'comment-action-btn is-danger';
          delBtn.textContent = isEn ? 'Delete' : '삭제';
          delBtn.addEventListener('click', async () => {
            const ok = window.confirm(
              isEn ? 'Delete this comment?' : '이 댓글을 삭제하시겠습니까?'
            );
            if (!ok) return;
            try {
              await deleteComment(node.id);
              notifyToast(isEn ? 'Comment deleted.' : '댓글이 삭제되었습니다.');
              await refreshDetail();
            } catch (err) {
              notifyToast(err.message);
            }
          });
          rightActions.appendChild(delBtn);
        }

        if (rightActions.childNodes.length > 0) {
          metaBar.appendChild(rightActions);
        }
      }

      card.append(metaBar, bodyEl, inlineFormSlot);
      itemWrap.appendChild(card);

      if (node.children.length > 0) {
        const childrenContainer = document.createElement('div');
        childrenContainer.className = `board-comment-children${depth >= 6 ? ' is-deep' : ''}`;
        const curLabel = formatCommentAuthorLabel(node, lang);
        node.children.forEach((child) => {
          childrenContainer.appendChild(renderNode(child, depth + 1, curLabel));
        });
        itemWrap.appendChild(childrenContainer);
      }

      return itemWrap;
    };

    treeRoots.forEach((rootNode) => {
      treeWrap.appendChild(renderNode(rootNode, 0, null));
    });
  }

  section.appendChild(treeWrap);
  return section;
}

async function renderPostDetailView(mountEl, route, lang, currentSeq) {
  const isEn = lang === 'en';
  const isNoticeRoute = route.type === 'notice';
  const basePath = isNoticeRoute ? '/notice' : '/community';

  mountEl.innerHTML = '';
  const loadingEl = document.createElement('div');
  loadingEl.className = 'board-loading';
  loadingEl.textContent = isEn ? 'Loading post...' : '게시글을 불러오는 중...';
  mountEl.appendChild(loadingEl);

  const loadAndPaint = async (noView = false) => {
    try {
      const data = await fetchPostDetail(route.postId, { noView });
      if (currentSeq !== renderSeq) return;

      const { post, comments } = data;
      // Enforce view route consistency: Notice posts belong on /notice/:id, Uncategorized on /community/:id
      if (post.category === 'notice' && !isNoticeRoute) {
        navigate(`/notice/${post.id}`, { replace: true });
        return;
      }
      if (post.category === 'uncategorized' && isNoticeRoute) {
        navigate(`/community/${post.id}`, { replace: true });
        return;
      }

      mountEl.replaceChildren();

      // Top Detail Toolbar
      const topBar = document.createElement('div');
      topBar.className = 'board-detail-topbar';

      const backListBtn = document.createElement('button');
      backListBtn.type = 'button';
      backListBtn.className = 'btn-mono';
      backListBtn.textContent = isEn ? '← Back to List' : '← 목록으로';
      backListBtn.addEventListener('click', () => navigate(basePath));
      topBar.appendChild(backListBtn);

      const ownerBtns = document.createElement('div');
      ownerBtns.className = 'board-detail-owner-actions';

      if (post.canEdit) {
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn-mono';
        editBtn.textContent = isEn ? 'Edit Post' : '수정';
        editBtn.addEventListener('click', () => {
          boardState.editorMode = 'edit';
          boardState.editingPost = post;
          syncBoardRouteView(route, { lang });
        });
        ownerBtns.appendChild(editBtn);
      }

      if (post.canDelete) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn-mono';
        delBtn.textContent = isEn ? 'Delete Post' : '삭제';
        delBtn.addEventListener('click', async () => {
          const ok = window.confirm(
            isEn ? 'Are you sure you want to delete this post?' : '이 게시글을 삭제하시겠습니까?'
          );
          if (!ok) return;
          try {
            await deletePost(post.id);
            notifyToast(isEn ? 'Post deleted.' : '게시글이 삭제되었습니다.');
            navigate(basePath);
          } catch (err) {
            notifyToast(err.message);
          }
        });
        ownerBtns.appendChild(delBtn);
      }

      if (ownerBtns.childNodes.length > 0) {
        topBar.appendChild(ownerBtns);
      }

      // Article Card
      const article = document.createElement('article');
      article.className = 'board-article';

      const articleHead = document.createElement('header');
      articleHead.className = 'board-article-header';

      const h1 = document.createElement('h1');
      h1.className = 'board-article-title';
      h1.textContent = post.title;

      const metaRow = document.createElement('div');
      metaRow.className = 'board-article-meta';

      const authorSpan = document.createElement('span');
      authorSpan.className = 'board-article-author';
      authorSpan.textContent =
        post.authorType === 'admin'
          ? isEn
            ? '🛡️ ADMIN'
            : '🛡️ 관리자'
          : isEn
          ? 'Anonymous'
          : '익명';

      const dateSpan = document.createElement('span');
      dateSpan.textContent = formatBoardDate(post.createdAt, { includeTime: true });

      metaRow.append(authorSpan, dateSpan);
      // View count is shown ONLY on Community ('uncategorized'), NOT on Notice ('notice')
      if (!isNoticeRoute && post.category !== 'notice') {
        const viewsSpan = document.createElement('span');
        viewsSpan.textContent = isEn
          ? `Views ${post.viewCount ?? 0}`
          : `조회 ${post.viewCount ?? 0}`;
        metaRow.appendChild(viewsSpan);
      }
      articleHead.append(h1, metaRow);

      const contentDiv = document.createElement('div');
      contentDiv.className = 'board-article-content';
      contentDiv.innerHTML = sanitizeClientHtml(post.contentHtml);

      article.append(articleHead, contentDiv);

      const commentsEl = renderCommentSection(post, comments, route, lang, () => loadAndPaint(true));
      mountEl.append(topBar, article, commentsEl);
    } catch (err) {
      if (currentSeq !== renderSeq) return;
      mountEl.replaceChildren();
      const errBox = document.createElement('div');
      errBox.className = 'board-empty-state';
      errBox.textContent = err.message;
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'btn-mono';
      backBtn.style.marginTop = '10px';
      backBtn.textContent = isEn ? '← Back to List' : '← 목록으로 돌아가기';
      backBtn.addEventListener('click', () => navigate(basePath));
      errBox.appendChild(document.createElement('br'));
      errBox.appendChild(backBtn);
      mountEl.appendChild(errBox);
    }
  };

  await loadAndPaint(false);
}

async function renderPostListView(mountEl, route, lang, currentSeq) {
  const isEn = lang === 'en';
  const isNotice = route.type === 'notice';
  const category = isNotice ? 'notice' : 'uncategorized';
  const basePath = isNotice ? '/notice' : '/community';
  const activePage = isNotice ? boardState.noticePage : boardState.communityPage;
  const activeQuery = isNotice ? boardState.noticeQuery : boardState.communityQuery;

  mountEl.innerHTML = '';

  // Toolbar (Search + Count)
  const toolbar = document.createElement('div');
  toolbar.className = 'board-list-toolbar';

  const searchForm = document.createElement('form');
  searchForm.className = 'board-search-form';
  const searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.className = 'input-mono board-search-input';
  searchInput.value = activeQuery;
  searchInput.placeholder = isEn ? 'Search title or content...' : '제목 또는 본문 검색...';

  const searchBtn = document.createElement('button');
  searchBtn.type = 'submit';
  searchBtn.className = 'btn-mono';
  searchBtn.textContent = isEn ? 'Search' : '검색';
  searchForm.append(searchInput, searchBtn);

  if (activeQuery) {
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn-mono';
    resetBtn.textContent = isEn ? 'Reset' : '전체보기';
    resetBtn.addEventListener('click', () => {
      if (isNotice) {
        boardState.noticeQuery = '';
        boardState.noticePage = 1;
      } else {
        boardState.communityQuery = '';
        boardState.communityPage = 1;
      }
      syncBoardRouteView(route, { lang });
    });
    searchForm.appendChild(resetBtn);
  }

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = searchInput.value.trim();
    if (isNotice) {
      boardState.noticeQuery = q;
      boardState.noticePage = 1;
    } else {
      boardState.communityQuery = q;
      boardState.communityPage = 1;
    }
    syncBoardRouteView(route, { lang });
  });

  const totalLabel = document.createElement('span');
  totalLabel.className = 'field-tag';
  totalLabel.textContent = isEn ? 'Loading...' : '불러오는 중...';

  toolbar.append(totalLabel, searchForm);
  mountEl.appendChild(toolbar);

  const listBox = document.createElement('div');
  listBox.className = `board-list-table${isNotice ? ' is-notice-list' : ''}`;
  mountEl.appendChild(listBox);

  try {
    const data = await fetchPostList({
      category,
      page: activePage,
      limit: 20,
      q: activeQuery,
    });
    if (currentSeq !== renderSeq) return;

    const { items, pagination } = data;
    totalLabel.textContent = isEn
      ? `TOTAL ${pagination.total} POSTS`
      : `총 ${pagination.total}개의 게시글`;

    if (!items || items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'board-empty-state';
      empty.textContent = activeQuery
        ? isEn
          ? `No posts found matching "${activeQuery}".`
          : `"${activeQuery}" 검색 결과가 없습니다.`
        : isNotice
        ? isEn
          ? 'No announcements have been posted yet.'
          : '등록된 공지사항이 없습니다.'
        : isEn
        ? 'No posts yet. Be the first to write an anonymous post!'
        : '아직 작성된 게시글이 없습니다. 첫 익명 글을 남겨보세요!';
      listBox.appendChild(empty);
      return;
    }

    const headRow = document.createElement('div');
    headRow.className = 'board-list-row board-list-head';
    headRow.innerHTML = `
      <span class="col-id">${isEn ? 'NO' : '번호'}</span>
      <span class="col-title">${isEn ? 'TITLE' : '제목'}</span>
      <span class="col-author">${isEn ? 'AUTHOR' : '작성자'}</span>
      <span class="col-date">${isEn ? 'DATE' : '작성일'}</span>
      ${isNotice ? '' : `<span class="col-views">${isEn ? 'VIEWS' : '조회'}</span>`}
    `;
    listBox.appendChild(headRow);

    items.forEach((item) => {
      const rowLink = document.createElement('a');
      rowLink.href = `${basePath}/${item.id}`;
      rowLink.className = 'board-list-row board-list-item';
      rowLink.addEventListener('click', (e) => {
        if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          navigate(`${basePath}/${item.id}`);
        }
      });

      const idSpan = document.createElement('span');
      idSpan.className = 'col-id';
      idSpan.textContent = String(item.id);

      const titleWrap = document.createElement('span');
      titleWrap.className = 'col-title';
      const titleText = document.createElement('span');
      titleText.className = 'board-item-title-text';
      titleText.textContent = item.title;
      titleWrap.appendChild(titleText);

      if (item.commentCount > 0) {
        const cmtBadge = document.createElement('strong');
        cmtBadge.className = 'board-item-cmt-count';
        cmtBadge.textContent = `[${item.commentCount}]`;
        titleWrap.appendChild(cmtBadge);
      }

      const authorSpan = document.createElement('span');
      authorSpan.className = 'col-author';
      authorSpan.textContent =
        item.authorType === 'admin' ? (isEn ? 'ADMIN' : '관리자') : isEn ? 'Anonymous' : '익명';

      const dateSpan = document.createElement('span');
      dateSpan.className = 'col-date';
      dateSpan.textContent = formatBoardDate(item.createdAt);

      rowLink.append(idSpan, titleWrap, authorSpan, dateSpan);
      if (!isNotice) {
        const viewsSpan = document.createElement('span');
        viewsSpan.className = 'col-views';
        viewsSpan.dataset.viewsLabel = isEn ? 'Views ' : '조회 ';
        viewsSpan.textContent = String(item.viewCount ?? 0);
        rowLink.appendChild(viewsSpan);
      }

      listBox.appendChild(rowLink);
    });

    if (pagination.totalPages > 1) {
      const pager = document.createElement('div');
      pager.className = 'board-pagination';

      const setPage = (nextP) => {
        if (isNotice) boardState.noticePage = nextP;
        else boardState.communityPage = nextP;
        syncBoardRouteView(route, { lang });
      };

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'btn-mono';
      prevBtn.disabled = pagination.page <= 1;
      prevBtn.textContent = isEn ? '◀ Prev' : '◀ 이전';
      prevBtn.addEventListener('click', () => setPage(pagination.page - 1));
      pager.appendChild(prevBtn);

      const startPage = Math.max(1, pagination.page - 2);
      const endPage = Math.min(pagination.totalPages, startPage + 4);
      for (let p = startPage; p <= endPage; p += 1) {
        const pBtn = document.createElement('button');
        pBtn.type = 'button';
        pBtn.className = `btn-mono${p === pagination.page ? ' is-active' : ''}`;
        pBtn.textContent = String(p);
        pBtn.addEventListener('click', () => setPage(p));
        pager.appendChild(pBtn);
      }

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn-mono';
      nextBtn.disabled = pagination.page >= pagination.totalPages;
      nextBtn.textContent = isEn ? 'Next ▶' : '다음 ▶';
      nextBtn.addEventListener('click', () => setPage(pagination.page + 1));
      pager.appendChild(nextBtn);

      mountEl.appendChild(pager);
    }
  } catch (err) {
    if (currentSeq !== renderSeq) return;
    listBox.replaceChildren();
    const errDiv = document.createElement('div');
    errDiv.className = 'board-empty-state';
    errDiv.textContent = err.message;
    listBox.appendChild(errDiv);
  }
}

export async function syncBoardRouteView(route, state) {
  const currentSeq = ++renderSeq;
  const lang = state?.lang === 'en' ? 'en' : 'ko';
  const isEn = lang === 'en';
  const isNotice = route.type === 'notice';

  const dirSection = document.getElementById('view-directory');
  const wsSection = document.getElementById('view-workspace');
  const boardSection = document.getElementById('view-board');
  if (dirSection) dirSection.hidden = true;
  if (wsSection) wsSection.hidden = true;
  if (!boardSection) return;
  boardSection.hidden = false;

  const serialEl = document.getElementById('board-serial');
  const titleEl = document.getElementById('board-title');
  const subEl = document.getElementById('board-sub');
  const headerActionsEl = document.getElementById('board-header-actions');
  const bodyMount = document.getElementById('board-body-mount');
  if (!bodyMount) return;

  if (serialEl) serialEl.textContent = isNotice ? 'NOTICE //' : 'COMMUNITY //';
  if (titleEl) {
    titleEl.textContent = isNotice
      ? isEn
        ? 'Announcements'
        : '공지사항'
      : isEn
      ? 'Anonymous Community'
      : '익명 커뮤니티';
  }
  if (subEl) {
    subEl.textContent = isNotice
      ? isEn
        ? 'IF4EVER OFFICIAL UPDATES'
        : 'IF4EVER 공식 안내 및 업데이트 내역'
      : isEn
      ? 'ANONYMOUS FORUM'
      : '자유 익명 게시판';
  }

  consumeUrlAuthNotice(lang);
  await ensureAuthSession();
  if (currentSeq !== renderSeq) return;

  // Reset write mode if user switched routes away from where they started editing
  if (boardState.editorMode === 'edit' && route.postId !== boardState.editingPost?.id) {
    boardState.editorMode = 'none';
    boardState.editingPost = null;
  }

  renderHeaderActions(headerActionsEl, route, lang);

  if (boardState.apiUnavailable) {
    bodyMount.replaceChildren(buildApiUnavailableCard(lang));
    return;
  }

  // First-time Google OAuth user completing sign-up agreement
  if (boardState.authenticated && boardState.user?.status === 'pending' && boardState.signupModalOpen) {
    bodyMount.replaceChildren(buildPendingSignupCard(route, lang));
    return;
  }

  // Write or Edit Mode (Writing requires Google OAuth sign-up!)
  if (boardState.editorMode === 'write' || boardState.editorMode === 'edit') {
    if (!boardState.authenticated || !boardState.user) {
      bodyMount.replaceChildren(buildLoginRequiredGate(route, lang));
      return;
    }
    if (boardState.user.status === 'pending') {
      boardState.signupModalOpen = true;
      bodyMount.replaceChildren(buildPendingSignupCard(route, lang));
      return;
    }
    bodyMount.replaceChildren(buildPostEditorView(route, lang));
    return;
  }

  // Detail View (/notice/:id or /community/:id)
  if (route.postId) {
    await renderPostDetailView(bodyMount, route, lang, currentSeq);
    return;
  }

  // List View (/notice or /community)
  await renderPostListView(bodyMount, route, lang, currentSeq);
}

export function resetBoardEditorMode() {
  boardState.editorMode = 'none';
  boardState.editingPost = null;
}

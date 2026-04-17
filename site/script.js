// ══════════════════════════════════════
// CUSTOM MODAL & TOAST SYSTEM
// ══════════════════════════════════════
function showModal({ icon = '', title = '', message = '', buttons = [] }) {
    const overlay = document.getElementById('ccModalOverlay');
    document.getElementById('ccModalIcon').textContent = icon;
    document.getElementById('ccModalTitle').textContent = title;
    document.getElementById('ccModalMessage').textContent = message;
    const actionsEl = document.getElementById('ccModalActions');
    actionsEl.innerHTML = '';
    buttons.forEach(({ label, style, onClick }) => {
        const btn = document.createElement('button');
        btn.className = `cc-btn cc-btn-${style}`;
        btn.textContent = label;
        btn.onclick = () => { closeModal(); if (onClick) onClick(); };
        actionsEl.appendChild(btn);
    });
    overlay.classList.add('open');
}
function closeModal() {
    document.getElementById('ccModalOverlay').classList.remove('open');
}
function showAlert(icon, title, message, onOk) {
    showModal({ icon, title, message, buttons: [{ label: 'OK', style: 'primary', onClick: onOk }] });
}
function showConfirm(icon, title, message, onConfirm, confirmLabel = 'Confirm', confirmStyle = 'primary') {
    showModal({ icon, title, message, buttons: [
        { label: 'Cancel', style: 'secondary' },
        { label: confirmLabel, style: confirmStyle, onClick: onConfirm }
    ]});
}
function showToast(message) {
    const toast = document.getElementById('ccToast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2800);
}
document.getElementById('ccModalOverlay')?.addEventListener('click', (e) => {
    if (e.target === document.getElementById('ccModalOverlay')) closeModal();
});

// ══════════════════════════════════════
// AUTH
// ══════════════════════════════════════
function getCurrentUser() {
    const s = localStorage.getItem('cloudNineSession') || sessionStorage.getItem('cloudNineSession');
    if (s) return JSON.parse(s);
    return null;
}
function requireAuth(action) {
    const user = getCurrentUser();
    if (!user) {
        showConfirm('🔐', 'Login Required', `Please login to ${action}. Would you like to go to the login page?`,
            () => window.location.href = 'login.html', 'Login / Sign Up');
        return false;
    }
    if (user.isGuest) {
        showConfirm('👤', 'Account Required', `Guests cannot ${action}. Create a free account to unlock this feature.`,
            () => window.location.href = 'login.html', 'Create Account');
        return false;
    }
    return true;
}
function logout() {
    showConfirm('👋', 'Logout', 'Are you sure you want to logout?', () => {
        localStorage.removeItem('cloudNineSession');
        sessionStorage.removeItem('cloudNineSession');
        location.reload();
    }, 'Logout', 'danger');
}

// ══════════════════════════════════════
// PAGE LOAD
// ══════════════════════════════════════
window.addEventListener('DOMContentLoaded', () => {
    const user = getCurrentUser();
    updateUserUI(user);
    checkAdminAccess(user);
    injectInlineCommentStyles();
    initFeed();
    document.addEventListener('click', (e) => {
        const dropdown = document.getElementById('dropdownMenu');
        const hamburgerWrap = document.querySelector('.hamburger-wrap');
        if (dropdown && hamburgerWrap && !hamburgerWrap.contains(e.target)) {
            dropdown.classList.remove('open');
        }
    });
});
function toggleMenu() {
    document.getElementById('dropdownMenu').classList.toggle('open');
}
// ── Verify admin status against cloudNineUsers DB (not just session) ──
function isAdminVerified(session) {
    if (!session || session.isGuest || !session.email) return false;
    const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
    const dbUser = users.find(u => u.email === session.email);
    return !!(dbUser && dbUser.isAdmin === true);
}

function checkAdminAccess(user) {
    const adminVerified = isAdminVerified(user);
    document.querySelectorAll('#adminLi').forEach(el => {
        el.style.display = adminVerified ? 'flex' : 'none';
    });
    // If session claims admin but DB disagrees, quietly correct the session
    if (user && user.isAdmin && !adminVerified) {
        const corrected = { ...user, isAdmin: false };
        if (localStorage.getItem('cloudNineSession')) {
            localStorage.setItem('cloudNineSession', JSON.stringify(corrected));
        } else {
            sessionStorage.setItem('cloudNineSession', JSON.stringify(corrected));
        }
    }
}
function showAbout() {
    document.getElementById('dropdownMenu').classList.remove('open');
    showAlert('🎓', 'Cloud Nine v1.0', 'Your campus news hub — stay connected with everything happening on campus.\n\nDeveloped with ❤️ for students.');
}
function showHelp() {
    document.getElementById('dropdownMenu').classList.remove('open');
    showAlert('💬', 'Need Help?', 'Email: support@campusconnect.com\nPhone: +234 812 626 2501\n\nOr visit our help centre at campusconnect.com/help');
}

// ══════════════════════════════════════
// UI: AVATAR
// ══════════════════════════════════════
function updateUserUI(user) {
    const profileAvatarBtn = document.getElementById('profileAvatarBtn');
    if (!profileAvatarBtn) return;
    if (user && !user.isGuest) {
        const initial = user.name.charAt(0).toUpperCase();
        profileAvatarBtn.innerHTML = `<div style="background:var(--blue);color:#fff;width:2rem;height:2rem;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;cursor:pointer;border:2px solid #e8f0fe;">${initial}</div>`;
    } else {
        profileAvatarBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M18.685 19.097A9.723 9.723 0 0 0 21.75 12c0-5.385-4.365-9.75-9.75-9.75S2.25 6.615 2.25 12a9.723 9.723 0 0 0 3.065 7.097A9.716 9.716 0 0 0 12 21.75a9.716 9.716 0 0 0 6.685-2.653Zm-12.54-1.285A7.486 7.486 0 0 1 12 15a7.486 7.486 0 0 1 5.855 2.812A8.224 8.224 0 0 1 12 20.25a8.224 8.224 0 0 1-5.855-2.438ZM15.75 9a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" clip-rule="evenodd" /></svg>`;
    }
    profileAvatarBtn.style.cursor = 'pointer';
    profileAvatarBtn.onclick = openProfileModal;
}

// ══════════════════════════════════════
// PROFILE MODAL
// ══════════════════════════════════════
function openProfileModal() {
    const user = getCurrentUser();
    const overlay = document.getElementById('profileModalOverlay');
    const avatarEl = document.getElementById('profileModalAvatar');
    const nameEl = document.getElementById('profileModalName');
    const emailEl = document.getElementById('profileModalEmail');
    const badgeEl = document.getElementById('profileModalBadge');
    const statsEl = document.getElementById('profileModalStats');
    const actionsEl = document.getElementById('profileModalActionsDiv');
    const modal = document.getElementById('profileModal');
    if (!modal.querySelector('.profile-modal-header-bg')) {
        const bg = document.createElement('div');
        bg.className = 'profile-modal-header-bg';
        modal.insertBefore(bg, modal.firstChild);
    }
    if (user && !user.isGuest) {
        avatarEl.textContent = user.name.charAt(0).toUpperCase();
        nameEl.textContent = user.name;
        emailEl.textContent = user.email || '';
        badgeEl.innerHTML = isAdminVerified(user) ? `<span class="profile-badge admin">⚙️ Admin</span>` : `<span class="profile-badge member">✅ Member</span>`;
        const allPosts = getAllPosts();
        const allComments = JSON.parse(localStorage.getItem('cloudNineComments') || '{}');
        let commentCount = 0;
        Object.values(allComments).forEach(arr => { if (Array.isArray(arr)) arr.forEach(c => { if (c.author === user.name) commentCount++; }); });
        const likedPosts = JSON.parse(localStorage.getItem('cloudNineLikes_' + user.email) || '[]');
        statsEl.innerHTML = `
            <div class="profile-stat"><span class="profile-stat-num">${likedPosts.length}</span><span class="profile-stat-label">Liked</span></div>
            <div class="profile-stat"><span class="profile-stat-num">${commentCount}</span><span class="profile-stat-label">Comments</span></div>
            <div class="profile-stat"><span class="profile-stat-num">${allPosts.length}</span><span class="profile-stat-label">Posts</span></div>`;
        let adminBtn = isAdminVerified(user) ? `<a href="admin.html" class="profile-action-btn neutral"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0H3" /></svg>Admin Dashboard</a>` : '';
        actionsEl.innerHTML = `${adminBtn}<button class="profile-action-btn danger" onclick="closeProfileModal(); logout();"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" /></svg>Logout</button>`;
    } else if (user && user.isGuest) {
        avatarEl.textContent = '👤';
        avatarEl.style.fontSize = '28px';
        nameEl.textContent = 'Guest User';
        emailEl.textContent = 'Browsing without an account';
        badgeEl.innerHTML = `<span class="profile-badge guest">👋 Guest</span>`;
        statsEl.innerHTML = '';
        actionsEl.innerHTML = `<a href="login.html" class="profile-action-btn login-btn"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" /></svg>Login or Create Account</a>`;
    } else {
        avatarEl.textContent = '?';
        nameEl.textContent = 'Not Signed In';
        emailEl.textContent = '';
        badgeEl.innerHTML = '';
        statsEl.innerHTML = '';
        actionsEl.innerHTML = `<a href="login.html" class="profile-action-btn login-btn"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" /></svg>Login or Create Account</a>`;
    }
    overlay.classList.add('open');
}
function closeProfileModal(e) {
    const overlay = document.getElementById('profileModalOverlay');
    if (!e || e.target === overlay) overlay.classList.remove('open');
}
function promptLogin() {
    showConfirm('🔐', 'Login Required', 'You need to login to access all features. Would you like to login or create an account?', () => window.location.href = 'login.html', 'Login / Sign Up');
}

// ══════════════════════════════════════
// DATA — SEED + localStorage MERGER
// ══════════════════════════════════════
const SEED_POSTS = [
   ];

const TAG_CLASS_MAP = { 'Gist': 'tag-gist', 'Academics': 'tag-academic', 'Events': 'tag-event', 'Sports': 'tag-sport', 'Opportunities': 'tag-opportunity', 'Others': 'tag-other' };

function getAllPosts() {
    const deletedIds = new Set();
    const adminPosts = JSON.parse(localStorage.getItem('cloudNinePosts') || '[]');
    adminPosts.filter(p => p._deleted).forEach(p => deletedIds.add(p.id));
    const map = {};
    SEED_POSTS.filter(p => !deletedIds.has(p.id)).forEach(p => { map[p.id] = p; });
    adminPosts.filter(p => !p._deleted).forEach(p => { map[p.id] = p; });
    const all = Object.values(map);
    all.sort((a, b) => b.id - a.id);
    return all;
}
function getPostById(id) {
    return getAllPosts().find(p => p.id == id) || null;
}

// ══════════════════════════════════════
// INLINE COMMENT STYLES
// ══════════════════════════════════════
function injectInlineCommentStyles() {
    if (document.getElementById('inlineCommentStyle')) return;
    const style = document.createElement('style');
    style.id = 'inlineCommentStyle';
    style.textContent = `
        .inline-comment-drawer { display: none; border-top: 1px solid var(--border); background: #fafbfd; }
        .inline-comment-drawer.open { display: block; animation: drawerSlide 0.22s ease; }
        @keyframes drawerSlide { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
        .icd-comments { max-height: 280px; overflow-y: auto; padding: 8px 16px 0; }
        .icd-comments::-webkit-scrollbar { width: 4px; }
        .icd-comments::-webkit-scrollbar-thumb { background: #dde; border-radius: 4px; }
        .icd-comment-item { display: flex; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--border); }
        .icd-comment-item:last-child { border-bottom: none; }
        .icd-avatar { width: 32px; height: 32px; border-radius: 50%; background: var(--blue); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; flex-shrink: 0; }
        .icd-comment-body { flex: 1; }
        .icd-comment-meta { display: flex; align-items: center; gap: 6px; margin-bottom: 3px; }
        .icd-author { font-size: 13px; font-weight: 700; color: var(--text-dark); }
        .icd-time { font-size: 11px; color: var(--text-light); }
        .icd-comment-text { font-size: 13px; color: var(--text-mid); line-height: 1.5; }
        .icd-empty { text-align: center; padding: 20px 16px; color: var(--text-light); font-size: 13px; }
        .icd-input-row { display: flex; align-items: flex-end; gap: 10px; padding: 10px 16px 14px; border-top: 1px solid var(--border); background: #fff; }
        .icd-input-avatar { width: 30px; height: 30px; border-radius: 50%; background: var(--blue); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 12px; flex-shrink: 0; margin-bottom: 2px; }
        .icd-textarea { flex: 1; border: 1.5px solid var(--border); border-radius: 20px; padding: 8px 14px; font-size: 13px; font-family: inherit; resize: none; outline: none; transition: border-color 0.2s; max-height: 80px; line-height: 1.4; }
        .icd-textarea:focus { border-color: var(--blue); }
        .icd-post-btn { padding: 8px 16px; background: var(--blue); color: #fff; border: none; border-radius: 20px; font-size: 13px; font-weight: 700; cursor: pointer; transition: background 0.2s; white-space: nowrap; }
        .icd-post-btn:hover { background: #1558b0; }
        .comment-btn.active { color: var(--blue) !important; }
        .post-card-wrapper { display: block; }
    `;
    document.head.appendChild(style);
}

// ══════════════════════════════════════
// FEED RENDERING
// ══════════════════════════════════════
function initFeed() {
    const feedsPane = document.getElementById('feedsPane');
    if (!feedsPane) return;
    const posts = getAllPosts();
    feedsPane.innerHTML = '';
    if (posts.length === 0) {
        feedsPane.innerHTML = `<div style="text-align:center;padding:60px 20px;color:var(--text-light);"><p style="font-size:16px;">No posts yet. Check back soon!</p></div>`;
        return;
    }
    posts.forEach(post => feedsPane.appendChild(createPostCard(post)));
    document.querySelectorAll('.cate-list a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.cate-list a').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            filterByCategory(link.textContent.trim());
        });
    });
}

function createPostCard(post) {
    const allComments = JSON.parse(localStorage.getItem('cloudNineComments') || '{}');
    const commentCount = (allComments[post.id] || []).length;
    const likeCount = post.likes || 0;
    const wrapper = document.createElement('div');
    wrapper.className = 'post-card-wrapper';
    wrapper.dataset.tag = post.tag;
    const isMedia = (post.type === 'image' && post.image) || post.type === 'video';
    let mediaHTML = '';
    if (post.type === 'image' && post.image) {
        mediaHTML = `<div class="card-media" style="cursor:pointer;" onclick="openStory(${post.id})"><img src="${post.image}" alt="${post.title}" loading="lazy" onerror="this.parentElement.style.display='none'"></div>`;
    } else if (post.type === 'video') {
        mediaHTML = `<div class="card-media"  onclick="openStory(${post.id})"> <video preload="metadata"><source src="${post.id}" type="video/mp4"></video>
                    <div class="play-overlay"><div class="play-btn-circle">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clip-rule="evenodd" /></svg>
                    </div></div>
                    <span class="tag overlay-tag ${post.id}">${post.tag}</span></div>`;
    }
    const innerClass = isMedia ? 'card-content' : 'text-card-inner';
    const tagsClass = isMedia ? 'card-tags' : 'text-card-tags';
    wrapper.innerHTML = `
        <article class="card ${isMedia ? 'image-card' : 'text-card'}" data-id="${post.id}">
            ${mediaHTML}
            <div class="${innerClass}">
                <div class="${tagsClass}" style="cursor:pointer;" onclick="openStory(${post.id})">
                    <span class="tag ${post.tagClass || TAG_CLASS_MAP[post.tag] || 'tag-other'}">${post.tag}</span>
                </div>
                <h2 class="card-title" style="cursor:pointer;" onclick="openStory(${post.id})">${post.title}</h2>
                <p class="card-desc" style="cursor:pointer;" onclick="openStory(${post.id})">${post.desc}</p>
                <div class="card-footer">
                    <div class="card-meta">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
                        <span>${post.time || 'Recently'} · ${post.author || 'Staff'}</span>
                    </div>
                    <div class="card-stats">
                        <button class="like-btn" data-id="${post.id}" onclick="event.stopPropagation(); handleLike(this, ${post.id})">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" /></svg>
                            <span class="like-count">${likeCount}</span>
                        </button>
                        <button class="comment-btn" data-id="${post.id}" onclick="event.stopPropagation(); toggleInlineComments(${post.id}, this)">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.76c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 0 1 1.037-.443 48.282 48.282 0 0 0 5.68-.494c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" /></svg>
                            <span class="comment-count">${commentCount}</span>
                        </button>
                        <button class="share-btn" data-id="${post.id}" onclick="event.stopPropagation(); sharePost(${post.id}, '${(post.title || '').replace(/'/g, "\\'")}')">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" /></svg>
                        </button>
                    </div>
                </div>
            </div>
            <div class="inline-comment-drawer" id="icd-${post.id}">
                <div class="icd-comments" id="icd-list-${post.id}"></div>
                <div class="icd-input-row" id="icd-input-${post.id}"></div>
            </div>
        </article>`;
    return wrapper;
}

// ══════════════════════════════════════
// INLINE COMMENTS (X / Twitter style)
// ══════════════════════════════════════
let openDrawerId = null;

function toggleInlineComments(postId, btn) {
    const drawer = document.getElementById('icd-' + postId);
    if (!drawer) return;
    const isOpen = drawer.classList.contains('open');
    if (openDrawerId && openDrawerId !== postId) {
        const prev = document.getElementById('icd-' + openDrawerId);
        if (prev) prev.classList.remove('open');
        document.querySelectorAll('.comment-btn.active').forEach(b => b.classList.remove('active'));
    }
    if (isOpen) {
        drawer.classList.remove('open');
        btn.classList.remove('active');
        openDrawerId = null;
    } else {
        drawer.classList.add('open');
        btn.classList.add('active');
        openDrawerId = postId;
        renderInlineComments(postId);
        const user = getCurrentUser();
        if (user && !user.isGuest) {
            setTimeout(() => { const ta = drawer.querySelector('.icd-textarea'); if (ta) ta.focus(); }, 120);
        }
    }
}

function renderInlineComments(postId) {
    const listEl = document.getElementById('icd-list-' + postId);
    const inputRow = document.getElementById('icd-input-' + postId);
    if (!listEl || !inputRow) return;
    const allComments = JSON.parse(localStorage.getItem('cloudNineComments') || '{}');
    const comments = allComments[postId] || [];
    if (comments.length === 0) {
        listEl.innerHTML = `<div class="icd-empty">💬 No comments yet — be the first!</div>`;
    } else {
        listEl.innerHTML = comments.map(c => `
            <div class="icd-comment-item">
                <div class="icd-avatar">${c.author.charAt(0).toUpperCase()}</div>
                <div class="icd-comment-body">
                    <div class="icd-comment-meta">
                        <span class="icd-author">${c.author}</span>
                        <span class="icd-time">${c.time || 'Just now'}</span>
                    </div>
                    <p class="icd-comment-text">${c.text}</p>
                </div>
            </div>`).join('');
    }
    listEl.scrollTop = listEl.scrollHeight;
    const user = getCurrentUser();
    if (user && !user.isGuest) {
        inputRow.innerHTML = `
            <div class="icd-input-avatar">${user.name.charAt(0).toUpperCase()}</div>
            <textarea class="icd-textarea" placeholder="Add a comment…" rows="1"
                onkeydown="handleCommentKey(event,${postId},this)"
                oninput="autoResizeTextarea(this)"></textarea>
            <button class="icd-post-btn" onclick="submitInlineComment(${postId})">Post</button>`;
    } else {
        inputRow.innerHTML = `<div style="width:100%;text-align:center;padding:4px 0;"><a href="login.html" style="font-size:13px;color:var(--blue);font-weight:600;text-decoration:none;">Login to comment</a></div>`;
    }
}

function handleCommentKey(e, postId) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitInlineComment(postId); }
}
function autoResizeTextarea(ta) {
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 80) + 'px';
}
function submitInlineComment(postId) {
    const drawer = document.getElementById('icd-' + postId);
    const ta = drawer ? drawer.querySelector('.icd-textarea') : null;
    if (!ta) return;
    const text = ta.value.trim();
    if (!text) return;
    const user = getCurrentUser();
    if (!user || user.isGuest) { window.location.href = 'login.html'; return; }
    const allComments = JSON.parse(localStorage.getItem('cloudNineComments') || '{}');
    if (!allComments[postId]) allComments[postId] = [];
    allComments[postId].push({ author: user.name, text, time: 'Just now' });
    localStorage.setItem('cloudNineComments', JSON.stringify(allComments));
    ta.value = '';
    ta.style.height = 'auto';
    renderInlineComments(postId);
    const countEl = document.querySelector('.comment-btn[data-id="' + postId + '"] .comment-count');
    if (countEl) countEl.textContent = allComments[postId].length;
    showToast('Comment posted ✓');
}

// ══════════════════════════════════════
// LIKES
// ══════════════════════════════════════
const likeState = {};
function handleLike(btn, postId) {
    if (!requireAuth('like posts')) return;
    const user = getCurrentUser();
    const key = 'cloudNineLikes_' + (user.email || 'guest');
    const liked = JSON.parse(localStorage.getItem(key) || '[]');
    if (!likeState[postId]) {
        likeState[postId] = { liked: liked.includes(postId), count: parseInt(btn.querySelector('.like-count').textContent) || 0 };
    }
    likeState[postId].liked = !likeState[postId].liked;
    likeState[postId].count += likeState[postId].liked ? 1 : -1;
    btn.querySelector('.like-count').textContent = likeState[postId].count;
    btn.classList.toggle('liked', likeState[postId].liked);
    const idx = liked.indexOf(postId);
    if (likeState[postId].liked && idx === -1) liked.push(postId);
    else if (!likeState[postId].liked && idx > -1) liked.splice(idx, 1);
    localStorage.setItem(key, JSON.stringify(liked));
}

// ══════════════════════════════════════
// STORY OVERLAY
// ══════════════════════════════════════
// Active story post id
let _storyPostId = null;

function openStory(id) {
    const post = getPostById(id);
    if (!post) return;
    _storyPostId = id;

    const overlay = document.getElementById('storyOverlay');
    const storyPage = document.getElementById('storyPage');

    // Build media
   let mediaHTML = '';
    if (post.type === 'image' && post.image) {
        mediaHTML = `<div class="story-media"><img src="${post.image}" alt="${post.title}" style="width:100%;border-radius:14px;" /></div>`;
    } else if ((post.type === 'video') && post.video) {
        mediaHTML = `
            <div class="story-media">
                <video controls preload="metadata" style="width:100%;border-radius:14px;">
                    <source src="${post.video}" type="video/mp4">
                </video>
            </div>`;
    }

    const bodyFormatted = (post.body || post.desc).replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>');
    const allComments = JSON.parse(localStorage.getItem('cloudNineComments') || '{}');
    const comments = allComments[id] || [];
    const user = getCurrentUser();
    const userInitial = (user && !user.isGuest) ? user.name.charAt(0).toUpperCase() : '?';

    storyPage.innerHTML = `
        <div class="sx-layout">

            <!-- LEFT: Article -->
            <div class="sx-article" id="sxArticle">
                <button class="story-back" onclick="closeStory()">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" /></svg>
                    Back
                </button>

                <div class="sx-tag-row">
                    <span class="tag ${post.tagClass || TAG_CLASS_MAP[post.tag] || 'tag-other'}">${post.tag}</span>
                </div>
                <h1 class="sx-title">${escHtml(post.title)}</h1>
                <div class="sx-byline">
                    <div class="sx-author-avatar">${(post.author || 'A').charAt(0).toUpperCase()}</div>
                    <div>
                        <span class="sx-author-name">${escHtml(post.author || 'Author')}</span>
                        <span class="sx-author-time"> · ${post.time || 'Recently'}</span>
                    </div>
                </div>

                ${mediaHTML}

                <div class="sx-body"><p>${bodyFormatted}</p></div>

                <!-- Action bar (like / comment / share) -->
                <div class="sx-actions">
                    <button class="sx-action-btn sx-like-btn" id="sxLikeBtn_${id}" onclick="handleStoryLike(${id})">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" /></svg>
                        <span id="sxLikeCount_${id}">${parseInt(localStorage.getItem('cloudNineLikeCount_'+id) || post.likes || 0)}</span>
                    </button>
                    <button class="sx-action-btn" onclick="document.getElementById('sxCommentInput').focus()">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.76c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 0 1 1.037-.443 48.282 48.282 0 0 0 5.68-.494c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" /></svg>
                        <span id="sxCommentCount_${id}">${comments.length}</span>
                    </button>
                    <button class="sx-action-btn" onclick="sharePost(${id}, '${escHtml(post.title).replace(/'/g,"\\'")}')">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" /></svg>
                        Share
                    </button>
                </div>

                <!-- Mobile-only: comment input sits below actions on small screens -->
                <div class="sx-mobile-comment-input">
                    <div class="sx-input-avatar">${userInitial}</div>
                    <div class="sx-input-wrap">
                        <textarea id="sxCommentInputMobile" class="sx-textarea" placeholder="Post your reply…" rows="1"
                            oninput="autoResizeTextarea(this)"
                            onkeydown="if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();submitStoryComment(${id},'sxCommentInputMobile')}"></textarea>
                        <button class="sx-reply-btn" onclick="submitStoryComment(${id},'sxCommentInputMobile')">Reply</button>
                    </div>
                </div>
            </div>

            <!-- RIGHT: Comments column -->
            <aside class="sx-comments-col" id="sxCommentsCol">
                <div class="sx-comments-header">
                    <h3>Replies <span class="sx-reply-count" id="sxReplyCount">${comments.length}</span></h3>
                </div>

                <div class="sx-comments-list" id="sxCommentsList">
                    <!-- populated by renderStoryComments() -->
                </div>

                <!-- Sticky input at bottom of sidebar -->
                <div class="sx-comment-composer">
                    <div class="sx-input-avatar">${userInitial}</div>
                    <div class="sx-input-wrap">
                        <textarea id="sxCommentInput" class="sx-textarea" placeholder="Post your reply…" rows="1"
                            oninput="autoResizeTextarea(this)"
                            onkeydown="if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();submitStoryComment(${id},'sxCommentInput')}"></textarea>
                        <button class="sx-reply-btn" onclick="submitStoryComment(${id},'sxCommentInput')">Reply</button>
                    </div>
                </div>
            </aside>

        </div>`;

    // Render comments
    renderStoryComments(id);

    // Sync like state
    syncStoryLikeBtn(id);

    overlay.style.display = 'flex';
    requestAnimationFrame(() => overlay.classList.add('open'));
    document.body.style.overflow = 'hidden';
}

function closeStory() {
    const overlay = document.getElementById('storyOverlay');
    overlay.classList.remove('open');
    setTimeout(() => { overlay.style.display = 'none'; }, 320);
    document.body.style.overflow = '';
    _storyPostId = null;
}

// ── Escape helper ──
function escHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── Auto-resize textarea ──
function autoResizeTextarea(el) {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

// ── Render comments into the sidebar ──
function renderStoryComments(postId) {
    const list = document.getElementById('sxCommentsList');
    if (!list) return;
    const allComments = JSON.parse(localStorage.getItem('cloudNineComments') || '{}');
    const comments = allComments[postId] || [];

    // Update counts
    const countEls = [
        document.getElementById('sxReplyCount'),
        document.getElementById(`sxCommentCount_${postId}`)
    ];
    countEls.forEach(el => { if (el) el.textContent = comments.length; });

    if (comments.length === 0) {
        list.innerHTML = `
            <div class="sx-no-comments">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.3" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M8.625 9.75a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 0 1 .778-.332 48.294 48.294 0 0 0 5.83-.498c1.585-.233 2.708-1.625 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" /></svg>
                <p>No replies yet</p>
                <span>Be the first to reply to this post</span>
            </div>`;
        return;
    }

    list.innerHTML = comments.map((c, i) => {
        const colorSeed = c.author.charCodeAt(0) % 6;
        const avatarColors = ['#1A73E8','#764ba2','#00897B','#e53935','#f57c00','#0288d1'];
        const color = avatarColors[colorSeed];
        return `
        <div class="sx-comment" style="animation-delay:${i * 0.04}s">
            <div class="sx-comment-avatar" style="background:${color};">${c.author.charAt(0).toUpperCase()}</div>
            <div class="sx-comment-body">
                <div class="sx-comment-meta">
                    <span class="sx-comment-author">${escHtml(c.author)}</span>
                    <span class="sx-comment-time">${c.time || 'Just now'}</span>
                </div>
                <p class="sx-comment-text">${escHtml(c.text)}</p>
                <div class="sx-comment-actions">
                    <button class="sx-comment-like-btn ${c._liked ? 'liked' : ''}"
                        onclick="likeStoryComment(${postId},${i},this)">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="${c._liked ? 'currentColor' : 'none'}" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" /></svg>
                        ${c.likes || 0}
                    </button>
                </div>
            </div>
        </div>`;
    }).join('');

    // Scroll to bottom of list so newest is visible if user just posted
    list.scrollTop = list.scrollHeight;
}

// ── Submit a comment from the story overlay ──
function submitStoryComment(postId, inputId) {
    if (!requireAuth('reply to posts')) return;
    const input = document.getElementById(inputId);
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;

    const user = getCurrentUser();
    const allComments = JSON.parse(localStorage.getItem('cloudNineComments') || '{}');
    if (!allComments[postId]) allComments[postId] = [];
    allComments[postId].push({ author: user.name, text, time: 'Just now', likes: 0 });
    localStorage.setItem('cloudNineComments', JSON.stringify(allComments));

    input.value = '';
    input.style.height = 'auto';

    // Re-render comments in both the sidebar and any inline drawers on the feed
    renderStoryComments(postId);

    // Also sync the inline comment drawer on the feed card if open
    const drawerList = document.getElementById('icd-list-' + postId);
    if (drawerList) renderInlineComments(postId);

    // Sync comment count on the feed card button
    const countEl = document.querySelector(`.comment-btn[data-id="${postId}"] .comment-count`);
    if (countEl) countEl.textContent = allComments[postId].length;

    showToast('Reply posted ✓');
}

// ── Like a comment inside the story ──
function likeStoryComment(postId, commentIndex, btn) {
    const allComments = JSON.parse(localStorage.getItem('cloudNineComments') || '{}');
    const comments = allComments[postId] || [];
    if (!comments[commentIndex]) return;
    if (comments[commentIndex]._liked) return; // already liked
    comments[commentIndex].likes = (comments[commentIndex].likes || 0) + 1;
    comments[commentIndex]._liked = true;
    allComments[postId] = comments;
    localStorage.setItem('cloudNineComments', JSON.stringify(allComments));
    renderStoryComments(postId);
}

// ── Like button in story header ──
function handleStoryLike(postId) {
    if (!requireAuth('like posts')) return;
    const user = getCurrentUser();
    const key = 'cloudNineLikes_' + user.email;
    const liked = JSON.parse(localStorage.getItem(key) || '[]');
    const isLiked = liked.includes(postId);
    let count = parseInt(localStorage.getItem('cloudNineLikeCount_' + postId) || 0);

    if (isLiked) {
        liked.splice(liked.indexOf(postId), 1);
        count = Math.max(0, count - 1);
    } else {
        liked.push(postId);
        count++;
    }
    localStorage.setItem(key, JSON.stringify(liked));
    localStorage.setItem('cloudNineLikeCount_' + postId, count);
    syncStoryLikeBtn(postId);

    // Also sync feed card
    const feedBtn = document.querySelector(`.like-btn[data-id="${postId}"]`);
    if (feedBtn) {
        feedBtn.querySelector('.like-count').textContent = count;
        feedBtn.classList.toggle('liked', !isLiked);
    }
}

function syncStoryLikeBtn(postId) {
    const btn = document.getElementById('sxLikeBtn_' + postId);
    const countEl = document.getElementById('sxLikeCount_' + postId);
    if (!btn || !countEl) return;
    const user = getCurrentUser();
    const liked = user ? JSON.parse(localStorage.getItem('cloudNineLikes_' + user.email) || '[]') : [];
    const count = parseInt(localStorage.getItem('cloudNineLikeCount_' + postId) || 0);
    countEl.textContent = count;
    btn.classList.toggle('liked', liked.includes(postId));
}

// ══════════════════════════════════════
// SHARE
// ══════════════════════════════════════
function sharePost(postId, title) {
    const post = getPostById(postId);
    const shareUrl = window.location.origin + window.location.pathname + '?post=' + postId;
    const overlay = document.createElement('div');
    overlay.className = 'share-modal-overlay open';
    overlay.innerHTML = `
        <div class="share-modal">
            <div class="share-modal-header">
                <h3>Share Post</h3>
                <button class="share-modal-close" onclick="this.closest('.share-modal-overlay').remove()">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
                </button>
            </div>
            <div class="share-modal-body">
                <div class="share-post-preview"><h4>${title || post?.title || 'Post'}</h4><p>${(post?.desc || '').substring(0,80)}...</p></div>
                <div class="share-options">
                    <a href="https://wa.me/?text=${encodeURIComponent((title||'') + ' ' + shareUrl)}" target="_blank" class="share-option"><div class="share-option-icon whatsapp">💬</div><span class="share-option-label">WhatsApp</span></a>
                    <a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(title||'')}&url=${encodeURIComponent(shareUrl)}" target="_blank" class="share-option"><div class="share-option-icon twitter">🐦</div><span class="share-option-label">Twitter</span></a>
                    <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}" target="_blank" class="share-option"><div class="share-option-icon facebook">📘</div><span class="share-option-label">Facebook</span></a>
                    <div class="share-option" onclick="copyShareLink('${shareUrl}',this)"><div class="share-option-icon copy">📋</div><span class="share-option-label">Copy</span></div>
                </div>
                <div class="share-link-copy">
                    <input type="text" class="share-link-input" value="${shareUrl}" readonly>
                    <button class="copy-link-btn" onclick="copyShareLink('${shareUrl}',this)">Copy</button>
                </div>
            </div>
        </div>`;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
}
function copyShareLink(url, btn) {
    navigator.clipboard.writeText(url).then(() => {
        showToast('Link copied to clipboard ✓');
        if (btn && btn.classList.contains('copy-link-btn')) {
            btn.textContent = 'Copied!';
            btn.classList.add('copied');
            setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 2000);
        }
    });
}

// ══════════════════════════════════════
// CATEGORIES FILTER
// ══════════════════════════════════════
function filterByCategory(category) {
    document.querySelectorAll('#feedsPane .post-card-wrapper').forEach(wrapper => {
        const tag = wrapper.dataset.tag || '';
        wrapper.style.display = (category === 'All' || tag === category) ? '' : 'none';
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ══════════════════════════════════════
// SEARCH
// ══════════════════════════════════════
const searchBtn = document.querySelector('.nav ul li:first-child');
let searchOverlay = null;
searchBtn?.addEventListener('click', openSearch);
function openSearch() {
    if (!searchOverlay) {
        searchOverlay = document.createElement('div');
        searchOverlay.className = 'search-overlay';
        searchOverlay.innerHTML = `<div class="search-modal"><div class="search-header"><input type="text" id="searchInput" placeholder="Search posts..." autofocus /><button class="close-search" onclick="closeSearch()"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" /></svg></button></div><div class="search-results" id="searchResults"><p class="search-hint">Type to search posts by title or description...</p></div></div>`;
        document.body.appendChild(searchOverlay);
        document.getElementById('searchInput').addEventListener('input', handleSearch);
    }
    searchOverlay.classList.add('open');
    setTimeout(() => document.getElementById('searchInput').focus(), 100);
}
function closeSearch() {
    if (searchOverlay) {
        searchOverlay.classList.remove('open');
        document.getElementById('searchInput').value = '';
        document.getElementById('searchResults').innerHTML = '<p class="search-hint">Type to search posts...</p>';
    }
}
function handleSearch(e) {
    const query = e.target.value.toLowerCase().trim();
    const resultsDiv = document.getElementById('searchResults');
    if (!query) { resultsDiv.innerHTML = '<p class="search-hint">Type to search posts...</p>'; return; }
    const results = getAllPosts().filter(p => p.title.toLowerCase().includes(query) || p.desc.toLowerCase().includes(query) || p.tag.toLowerCase().includes(query));
    if (results.length === 0) {
        resultsDiv.innerHTML = '<p class="no-results">No posts found</p>';
    } else {
        resultsDiv.innerHTML = results.map(p => `<div class="search-result-item" onclick="closeSearch(); openStory(${p.id})"><span class="tag ${p.tagClass || TAG_CLASS_MAP[p.tag] || 'tag-other'}">${p.tag}</span><h3>${p.title}</h3><p>${p.desc.substring(0,100)}...</p></div>`).join('');
    }
}

// ══════════════════════════════════════
// NOTIFICATIONS
// ══════════════════════════════════════
const notifBtn = document.querySelector('#notificationLi')
let notifPanel = null;
notifBtn?.addEventListener('click', toggleNotifications);
function toggleNotifications() {
    if (!notifPanel) {
        notifPanel = document.createElement('div');
        notifPanel.className = 'notif-panel';
        notifPanel.innerHTML = `<div class="notif-header"><h3>Notifications</h3><button class="close-notif" onclick="closeNotifications()"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" /></svg></button></div><div class="notif-list"><div class="notif-item unread"><div class="notif-icon">📢</div><div class="notif-content"><p><strong>New post:</strong> Final Exams Timetable Released</p><span class="notif-time">3 hours ago</span></div></div><div class="notif-item"><div class="notif-icon">💬</div><div class="notif-content"><p><strong>Chisom B.</strong> replied to your comment</p><span class="notif-time">5 hours ago</span></div></div><div class="notif-item"><div class="notif-icon">❤️</div><div class="notif-content"><p><strong>Ada O.</strong> liked your comment</p><span class="notif-time">1 day ago</span></div></div></div>`;
        document.body.appendChild(notifPanel);
    }
    notifPanel.classList.toggle('open');
}
function closeNotifications() {
    if (notifPanel) notifPanel.classList.remove('open');
}

// ══════════════════════════════════════
// REAL-TIME NOTIFICATION SYSTEM
// Uses localStorage + storage event to
// receive signals from the admin tab
// ══════════════════════════════════════

const NOTIF_KEY   = 'cloudNineNotifications';
const SIGNAL_KEY  = 'cloudNineNotifSignal';
const READ_KEY    = 'cloudNineNotifRead';

/* ── Helpers ── */
function getNotifications() {
    return JSON.parse(localStorage.getItem(NOTIF_KEY) || '[]');
}
function getReadIds() {
    return new Set(JSON.parse(localStorage.getItem(READ_KEY) || '[]'));
}
function markAllRead() {
    const ids = getNotifications().map(n => n.id);
    localStorage.setItem(READ_KEY, JSON.stringify(ids));
    updateNotifBadge();
    if (notifPanel) renderNotifPanel();
}

/* ── Badge on the bell icon ── */
function updateNotifBadge() {
    const unread = getNotifications().filter(n => !getReadIds().has(n.id)).length;
    let badge = document.getElementById('notifBadge');
    const bellLi = document.querySelector('#notification', '#notificationLi');
    if (!bellLi) return;

    if (!badge) {
        badge = document.createElement('span');
        badge.id = 'notifBadge';
        badge.className = 'notif-badge';
        bellLi.style.position = 'relative';
        bellLi.appendChild(badge);
    }
    if (unread > 0) {
        badge.textContent = unread > 9 ? '9+' : unread;
        badge.style.display = 'flex';
    } else {
        badge.style.display = 'none';
    }
}

/* ── Live alert banner (slides in from top) ── */
function showLiveAlert(notif) {
    // Dismiss any existing
    document.querySelectorAll('.live-alert-banner').forEach(b => b.remove());

    const banner = document.createElement('div');
    banner.className = 'live-alert-banner';
    const icon = { 'new': '🔔', 'updated': '✏️', 'deleted': '🗑️' }[notif.action] || '📢';
    const label = { 'new': 'New Post', 'updated': 'Post Updated', 'deleted': 'Post Removed' }[notif.action] || 'Update';

    banner.innerHTML = `
        <div class="live-alert-inner">
            <span class="live-alert-icon">${icon}</span>
            <div class="live-alert-text">
                <span class="live-alert-label">${label}</span>
                <span class="live-alert-title">${notif.title}</span>
            </div>
            ${notif.action !== 'deleted' ? `<button class="live-alert-view" onclick="closeLiveAlert(this.closest('.live-alert-banner')); openStory(${notif.postId})">View</button>` : ''}
            <button class="live-alert-dismiss" onclick="closeLiveAlert(this.closest('.live-alert-banner'))">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
            </button>
        </div>
        <div class="live-alert-progress"></div>`;

    document.body.appendChild(banner);
    requestAnimationFrame(() => banner.classList.add('visible'));

    const AUTO_DISMISS_MS = 6000;
    const progress = banner.querySelector('.live-alert-progress');
    progress.style.animationDuration = AUTO_DISMISS_MS + 'ms';
    progress.classList.add('running');

    banner._timeout = setTimeout(() => closeLiveAlert(banner), AUTO_DISMISS_MS);
}

function closeLiveAlert(banner) {
    if (!banner) return;
    clearTimeout(banner._timeout);
    banner.classList.remove('visible');
    banner.classList.add('hiding');
    setTimeout(() => banner.remove(), 400);
}

/* ── Render notification panel ── */
function renderNotifPanel() {
    if (!notifPanel) return;
    const notifications = getNotifications();
    const readIds = getReadIds();

    const listEl = notifPanel.querySelector('.notif-list');
    if (!listEl) return;

    if (notifications.length === 0) {
        listEl.innerHTML = `
            <div class="notif-empty">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" /></svg>
                <p>No notifications yet</p>
                <span>You'll see updates here when posts are published or changed.</span>
            </div>`;
        return;
    }

    listEl.innerHTML = [...notifications].reverse().map(n => {
        const isUnread = !readIds.has(n.id);
        const icon = { 'new': '🔔', 'updated': '✏️', 'deleted': '🗑️' }[n.action] || '📢';
        const actionText = { 'new': 'New post published', 'updated': 'Post updated', 'deleted': 'Post removed' }[n.action] || 'Activity';
        const clickable = n.action !== 'deleted';
        return `
        <div class="notif-item ${isUnread ? 'unread' : ''}" 
             onclick="${clickable ? `markNotifRead(${n.id}); openStory(${n.postId}); closeNotifications();` : `markNotifRead(${n.id})`}"
             style="${clickable ? 'cursor:pointer' : 'cursor:default'}">
            <div class="notif-icon">${icon}</div>
            <div class="notif-content">
                <p><strong>${actionText}:</strong> ${n.title}</p>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:2px;">
                    <span class="notif-time">${n.time}</span>
                    <span style="font-size:10px;color:#888;">by ${n.author || 'Admin'}</span>
                </div>
            </div>
            ${isUnread ? '<span class="notif-unread-dot"></span>' : ''}
        </div>`;
    }).join('');
}

function markNotifRead(id) {
    const readIds = getReadIds();
    readIds.add(id);
    localStorage.setItem(READ_KEY, JSON.stringify([...readIds]));
    updateNotifBadge();
    if (notifPanel) renderNotifPanel();
}

/* ── Rebuild notification panel with real data ── */
function buildNotifPanel() {
    if (notifPanel) return; // already built
    notifPanel = document.createElement('div');
    notifPanel.className = 'notif-panel';

    const unread = getNotifications().filter(n => !getReadIds().has(n.id)).length;
    notifPanel.innerHTML = `
        <div class="notif-header">
            <h3>Notifications</h3>
            <div style="display:flex;align-items:center;gap:8px;">
                ${unread > 0 ? `<button class="mark-read-btn" onclick="markAllRead()">Mark all read</button>` : ''}
                <button class="close-notif" onclick="closeNotifications()">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
                </button>
            </div>
        </div>
        <div class="notif-list"></div>`;

    document.body.appendChild(notifPanel);
    renderNotifPanel();
}

/* ── Override toggleNotifications to use real data ── */
// Re-define the function so it replaces the old one
window.toggleNotifications = function() {
    buildNotifPanel();
    const isOpen = notifPanel.classList.contains('open');
    if (!isOpen) {
        notifPanel.classList.add('open');
        // Rebuild header in case unread count changed
        const markBtn = notifPanel.querySelector('.mark-read-btn');
        const unread = getNotifications().filter(n => !getReadIds().has(n.id)).length;
        if (!markBtn && unread > 0) {
            const header = notifPanel.querySelector('.notif-header div');
            if (header) {
                const btn = document.createElement('button');
                btn.className = 'mark-read-btn';
                btn.textContent = 'Mark all read';
                btn.onclick = markAllRead;
                header.prepend(btn);
            }
        }
        renderNotifPanel();
    } else {
        notifPanel.classList.remove('open');
    }
};
window.closeNotifications = function() {
    if (notifPanel) notifPanel.classList.remove('open');
};

/* ── Listen for real-time signals from admin tab ── */
window.addEventListener('storage', (e) => {
    if (e.key !== SIGNAL_KEY) return;
    if (!e.newValue) return;

    const notif = JSON.parse(e.newValue);
    // Add to notifications list
    const notifs = getNotifications();
    notifs.push(notif);
    // Cap at 50 notifications
    if (notifs.length > 50) notifs.splice(0, notifs.length - 50);
    localStorage.setItem(NOTIF_KEY, JSON.stringify(notifs));

    // Show live banner
    showLiveAlert(notif);

    // Update badge
    updateNotifBadge();

    // Re-render panel if open
    if (notifPanel && notifPanel.classList.contains('open')) {
        renderNotifPanel();
    }
});

/* ── Also poll every 3s as fallback (same tab testing, BroadcastChannel) ── */
let _lastSignal = localStorage.getItem(SIGNAL_KEY);
setInterval(() => {
    const current = localStorage.getItem(SIGNAL_KEY);
    if (current && current !== _lastSignal) {
        _lastSignal = current;
        // Already handled by storage event in cross-tab; this covers same-tab edge cases
        updateNotifBadge();
        if (notifPanel && notifPanel.classList.contains('open')) renderNotifPanel();
    }
}, 3000);

/* ── Init badge on load ── */
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(updateNotifBadge, 200);
});

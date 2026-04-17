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
function closeModal() { document.getElementById('ccModalOverlay').classList.remove('open'); }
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
// SEED POSTS (same as script.js — needed for display + management)
// ══════════════════════════════════════
const SEED_POSTS = [
    ];

const TAG_CLASS_MAP = { 'Gist':'tag-gist','Academics':'tag-academic','Events':'tag-event','Sports':'tag-sport','Opportunities':'tag-opportunity','Others':'tag-other' };

// ══════════════════════════════════════
// POST DATA FUNCTIONS
// ══════════════════════════════════════
function getAdminPosts() {
    return JSON.parse(localStorage.getItem('cloudNinePosts') || '[]');
}
function saveAdminPosts(posts) {
    localStorage.setItem('cloudNinePosts', JSON.stringify(posts));
}

// All posts: seed + admin-created, deduplicated (admin overrides seed by id)
function getAllPosts() {
    const adminPosts = getAdminPosts();
    const deletedIds = new Set(adminPosts.filter(p => p._deleted).map(p => p.id));
    const map = {};
    SEED_POSTS.filter(p => !deletedIds.has(p.id)).forEach(p => { map[p.id] = { ...p, _seed: true }; });
    adminPosts.filter(p => !p._deleted).forEach(p => { map[p.id] = { ...p, _seed: false }; });
    const all = Object.values(map);
    all.sort((a, b) => b.id - a.id);
    return all;
}
function getNextId() {
    const all = getAllPosts();
    const adminPosts = getAdminPosts();
    const maxSeed = SEED_POSTS.reduce((m, p) => Math.max(m, p.id), 0);
    const maxAdmin = adminPosts.reduce((m, p) => Math.max(m, p.id), 0);
    return Math.max(maxSeed, maxAdmin) + 1;
}

// ══════════════════════════════════════
// AUTH CHECK
// ══════════════════════════════════════
function getCurrentUser() {
    const s = localStorage.getItem('cloudNineSession') || sessionStorage.getItem('cloudNineSession');
    if (s) return JSON.parse(s);
    return null;
}

// ══════════════════════════════════════
// VERIFY ADMIN AGAINST THE DATABASE
// The session token alone is NOT trusted.
// We always cross-check cloudNineUsers.
// ══════════════════════════════════════
function verifyAdminFromDB(session) {
    if (!session || !session.email) return false;
    const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
    const dbUser = users.find(u => u.email === session.email);
    // Must exist in DB AND have isAdmin: true in DB record
    return !!(dbUser && dbUser.isAdmin === true);
}

function adminLogout() {
    showConfirm('👋', 'Logout', 'Are you sure you want to logout?', () => {
        localStorage.removeItem('cloudNineSession');
        sessionStorage.removeItem('cloudNineSession');
        window.location.href = 'login.html';
    }, 'Logout', 'danger');
}

// ══════════════════════════════════════
// PAGE INIT — DB-verified admin gate
// ══════════════════════════════════════
window.addEventListener('DOMContentLoaded', () => {
    const session = getCurrentUser();

    // Gate 1: must be logged in
    if (!session) {
        showAccessDenied('You must be logged in to access the admin panel.');
        return;
    }

    // Gate 2: must be verified as admin IN THE DATABASE
    if (!verifyAdminFromDB(session)) {
        showAccessDenied('You do not have admin privileges. Contact an administrator to request access.');
        return;
    }

    // Sync session isAdmin flag with DB truth (in case it drifted)
    const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
    const dbUser = users.find(u => u.email === session.email);
    if (!dbUser) {
        showAccessDenied('Your account no longer exists in the database.');
        return;
    }
    const verifiedSession = { ...session, name: dbUser.name, isAdmin: true };
    // Persist corrected session back
    if (localStorage.getItem('cloudNineSession')) {
        localStorage.setItem('cloudNineSession', JSON.stringify(verifiedSession));
    } else {
        sessionStorage.setItem('cloudNineSession', JSON.stringify(verifiedSession));
    }

    document.getElementById('adminName').textContent = verifiedSession.name || 'Admin';
    document.querySelector('.admin-avatar').textContent = (verifiedSession.name || 'A').charAt(0).toUpperCase();

    loadStats();
    loadPosts();
    loadUsers();

    // Nav switching
    document.querySelectorAll('.nav-item[data-section]').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            switchSection(item.dataset.section);
        });
    });

    // Search
    document.getElementById('searchPosts')?.addEventListener('input', (e) => {
        filterPostsTable(e.target.value.toLowerCase());
    });
    document.getElementById('searchUsers')?.addEventListener('input', (e) => {
        filterUsersTable(e.target.value.toLowerCase());
    });
});

function switchSection(section) {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
    document.querySelector(`.nav-item[data-section="${section}"]`)?.classList.add('active');
    document.getElementById(section + 'Section')?.classList.add('active');
    const titles = { posts: 'Manage Posts', create: 'Create Post', users: 'Manage Users' };
    document.getElementById('sectionTitle').textContent = titles[section] || 'Admin';
    if (section === 'posts') loadPosts();
    if (section === 'users') loadUsers();
}

// ══════════════════════════════════════
// STATS
// ══════════════════════════════════════
function loadStats() {
    const allPosts = getAllPosts();
    const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
    document.getElementById('totalPosts').textContent = allPosts.length;
    document.getElementById('totalUsers').textContent = users.length;
}

// ══════════════════════════════════════
// POSTS TABLE
// ══════════════════════════════════════
function loadPosts(filter = '') {
    const allPosts = getAllPosts();
    const table = document.getElementById('postsTable');
    const allComments = JSON.parse(localStorage.getItem('cloudNineComments') || '{}');

    const filtered = filter
        ? allPosts.filter(p => p.title.toLowerCase().includes(filter) || p.tag.toLowerCase().includes(filter) || (p.author||'').toLowerCase().includes(filter))
        : allPosts;

    if (filtered.length === 0) {
        table.innerHTML = `<div style="padding:40px;text-align:center;color:#888;">No posts found.</div>`;
        return;
    }

    table.innerHTML = filtered.map(post => {
        const commentCount = (allComments[post.id] || []).length;
        const isSeed = post._seed;
        let thumbHTML = '';
        if (post.type === 'image' && post.image) {
            thumbHTML = `<img class="post-thumb" src="${post.image}" alt="" onerror="this.style.background='#e8f0fe'">`;
        } else if (post.type === 'video') {
            thumbHTML = `<div class="post-thumb" style="background:linear-gradient(135deg,#667eea,#764ba2);display:flex;align-items:center;justify-content:center;font-size:24px;">▶</div>`;
        } else {
            thumbHTML = `<div class="post-thumb" style="background:#e8f0fe;display:flex;align-items:center;justify-content:center;font-size:24px;">📝</div>`;
        }
        return `
        <div class="post-item" data-id="${post.id}">
            ${thumbHTML}
            <div class="post-info">
                <div class="post-title">${post.title}</div>
                <div class="post-meta">
                    <span class="tag ${post.tagClass || TAG_CLASS_MAP[post.tag] || 'tag-other'}" style="font-size:11px;padding:2px 8px;">${post.tag}</span>
                    &nbsp;·&nbsp; ${post.time || 'Unknown'} &nbsp;·&nbsp; By ${post.author || 'Staff'}
                    ${isSeed ? '<span style="font-size:11px;color:#888;margin-left:6px;">(built-in)</span>' : ''}
                </div>
                <div class="post-desc">${(post.desc || '').substring(0, 120)}...</div>
                <div class="post-stats">
                    <span>❤️ ${post.likes || 0} likes</span>
                    <span>💬 ${commentCount} comments</span>
                    <span>🆔 ID: ${post.id}</span>
                </div>
            </div>
            <div class="post-actions">
                <button class="btn-edit" onclick="editPost(${post.id})">Edit</button>
                <button class="btn-delete" onclick="deletePost(${post.id})">Delete</button>
            </div>
        </div>`;
    }).join('');
}

function filterPostsTable(query) {
    loadPosts(query);
}

// ══════════════════════════════════════
// DELETE POST
// ══════════════════════════════════════
function deletePost(id) {
    const all = getAllPosts();
    const post = all.find(p => p.id == id);
    if (!post) return;

    showConfirm('🗑️', 'Delete Post',
        `Are you sure you want to delete "${post.title}"? This action cannot be undone.`,
        () => {
            // If it's a seed post, we mark it as deleted in admin posts with a _deleted flag
            // by adding/overriding in adminPosts
            const adminPosts = getAdminPosts();
            const existingIdx = adminPosts.findIndex(p => p.id == id);
            if (existingIdx > -1) {
                adminPosts.splice(existingIdx, 1); // Remove admin-created post
            } else {
                // Seed post: mark as deleted by storing a tombstone
                adminPosts.push({ id, _deleted: true });
            }
            saveAdminPosts(adminPosts);
            loadStats();
            loadPosts();
            dispatchNotification('deleted', post);
            showToast('Post deleted ✓');
        },
        'Delete', 'danger'
    );
}

// ══════════════════════════════════════
// EDIT POST — pre-fills create form
// ══════════════════════════════════════
function editPost(id) {
    const post = getAllPosts().find(p => p.id == id);
    if (!post) return;

    switchSection('create');
    document.querySelector('.create-post-form h2').textContent = 'Edit Post';

    document.getElementById('postTitle').value = post.title || '';
    document.getElementById('postCategory').value = post.tag || '';
    document.getElementById('postDesc').value = post.desc || '';
    document.getElementById('postBody').value = post.body || '';
    document.getElementById('postType').value = post.type || 'text';
    toggleMediaInput();

    // Pre-load existing media into upload state
    if (post.type === 'image' && post.image) {
        _uploadedImageData = post.image;
        _uploadedImageName = 'existing-image';
        setTimeout(() => {
            const area = document.getElementById('imageUploadArea');
            const preview = document.getElementById('imagePreview');
            const img = document.getElementById('imagePreviewImg');
            if (area) area.style.display = 'none';
            if (preview) preview.style.display = 'flex';
            if (img) img.src = post.image;
        }, 50);
    }
    if (post.type === 'video' && post.video) {
        _uploadedVideoData = post.video;
        _uploadedVideoName = 'existing-video';
        setTimeout(() => {
            const area = document.getElementById('videoUploadArea');
            const preview = document.getElementById('videoPreview');
            const vid = document.getElementById('videoPreviewEl');
            if (area) area.style.display = 'none';
            if (preview) preview.style.display = 'block';
            if (vid) vid.src = post.video;
        }, 50);
    }

    // Store editing id
    document.getElementById('createPostForm').dataset.editId = id;
    document.querySelector('.create-post-form h2').textContent = `Editing Post #${id}`;
    showToast('Post loaded for editing');
}

// ══════════════════════════════════════
// CREATE / UPDATE POST
// ══════════════════════════════════════
function createPost(e) {
    e.preventDefault();

    const title = document.getElementById('postTitle').value.trim();
    const tag = document.getElementById('postCategory').value;
    const desc = document.getElementById('postDesc').value.trim();
    const body = document.getElementById('postBody').value.trim();
    const type = document.getElementById('postType').value;
    // Read from uploaded file data instead of URL inputs
    const imageUrl = _uploadedImageData || '';
    const videoUrl = _uploadedVideoData || '';

    if (!title || !tag || !desc || !body) {
        showAlert('⚠️', 'Missing Fields', 'Please fill in all required fields.');
        return;
    }

    const adminPosts = getAdminPosts();
    const editId = document.getElementById('createPostForm').dataset.editId;

    const postData = {
        id: editId ? parseInt(editId) : getNextId(),
        type,
        tag,
        tagClass: TAG_CLASS_MAP[tag] || 'tag-other',
        title,
        desc,
        body,
        time: editId ? (getAllPosts().find(p => p.id == editId)?.time || 'Just now') : 'Just now',
        author: getCurrentUser()?.name || 'Admin',
        likes: editId ? (getAllPosts().find(p => p.id == editId)?.likes || 0) : 0,
        _seed: false
    };

    if (type === 'image' && imageUrl) postData.image = imageUrl;
    if (type === 'video' && videoUrl) postData.video = videoUrl;

    if (editId) {
        const idx = adminPosts.findIndex(p => p.id == editId);
        if (idx > -1) {
            adminPosts[idx] = postData;
        } else {
            adminPosts.push(postData); // Was seed post, now admin version overrides
        }
        showToast('Post updated ✓');
    } else {
        adminPosts.push(postData);
        showToast('Post published ✓');
    }

    saveAdminPosts(adminPosts);
    loadStats();
    resetForm();
    switchSection('posts');

    // Dispatch real-time notification
    const savedPosts = getAdminPosts();
    const savedPost = savedPosts.find(p => p.id === postData.id);
    if (savedPost) dispatchNotification(editId ? 'updated' : 'new', savedPost);

    showAlert('✅', editId ? 'Post Updated!' : 'Post Published!',
        editId
            ? `"${title}" has been updated and is now live on the site.`
            : `"${title}" has been published and is now live on the site.`
    );
}

function resetForm() {
    removeMediaUpload('image');
    removeMediaUpload('video');
    document.getElementById('createPostForm').reset();
    delete document.getElementById('createPostForm').dataset.editId;
    document.querySelector('.create-post-form h2').textContent = 'Create New Post';
    toggleMediaInput();
}

function toggleMediaInput() {
    const type = document.getElementById('postType').value;
    document.getElementById('imageUrlGroup').style.display = (type === 'image') ? 'block' : 'none';
    document.getElementById('videoUrlGroup').style.display = (type === 'video') ? 'block' : 'none';
    // Reset upload state when switching types
    if (type !== 'image') removeMediaUpload('image');
    if (type !== 'video') removeMediaUpload('video');
}

// ── Uploaded media data (base64) stored here temporarily ──
let _uploadedImageData = null;   // base64 dataURL
let _uploadedImageName = '';
let _uploadedVideoData = null;   // base64 dataURL
let _uploadedVideoName = '';

function handleImageUpload(input) {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
        showAlert('⚠️', 'File Too Large', 'Image must be under 5MB. Please choose a smaller file.');
        input.value = '';
        return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
        _uploadedImageData = e.target.result;
        _uploadedImageName = file.name;
        // Show preview
        document.getElementById('imageUploadArea').style.display = 'none';
        const preview = document.getElementById('imagePreview');
        preview.style.display = 'flex';
        document.getElementById('imagePreviewImg').src = _uploadedImageData;
    };
    reader.readAsDataURL(file);
}

function handleVideoUpload(input) {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
        showAlert('⚠️', 'File Too Large', 'Video must be under 50MB. Please choose a smaller file.');
        input.value = '';
        return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
        _uploadedVideoData = e.target.result;
        _uploadedVideoName = file.name;
        // Show preview
        document.getElementById('videoUploadArea').style.display = 'none';
        const preview = document.getElementById('videoPreview');
        preview.style.display = 'block';
        document.getElementById('videoPreviewEl').src = _uploadedVideoData;
    };
    reader.readAsDataURL(file);
}

function removeMediaUpload(type) {
    if (type === 'image') {
        _uploadedImageData = null;
        _uploadedImageName = '';
        const input = document.getElementById('imageFileInput');
        if (input) input.value = '';
        const area = document.getElementById('imageUploadArea');
        const preview = document.getElementById('imagePreview');
        if (area) area.style.display = 'flex';
        if (preview) preview.style.display = 'none';
        const img = document.getElementById('imagePreviewImg');
        if (img) img.src = '';
    } else {
        _uploadedVideoData = null;
        _uploadedVideoName = '';
        const input = document.getElementById('videoFileInput');
        if (input) input.value = '';
        const area = document.getElementById('videoUploadArea');
        const preview = document.getElementById('videoPreview');
        if (area) area.style.display = 'flex';
        if (preview) preview.style.display = 'none';
        const vid = document.getElementById('videoPreviewEl');
        if (vid) { vid.src = ''; vid.load(); }
    }
}

// ── Toggle mobile sidebar ──
function toggleAdminSidebar() {
    const sidebar = document.querySelector('.admin-sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    sidebar.classList.toggle('open');
    overlay.classList.toggle('open');
    document.body.classList.toggle('sidebar-open');
}

// ══════════════════════════════════════
// USERS TABLE
// ══════════════════════════════════════
function loadUsers(filter = '') {
    const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
    const table = document.getElementById('usersTable');
    const filtered = filter
        ? users.filter(u => u.name.toLowerCase().includes(filter) || u.email.toLowerCase().includes(filter))
        : users;

    if (filtered.length === 0) {
        table.innerHTML = `<div style="padding:40px;text-align:center;color:#888;">No registered users yet.</div>`;
        return;
    }

    table.innerHTML = filtered.map((user, i) => `
        <div class="user-item">
           <div class="user-d">
                <div class="user-avatar" style="background:${getAvatarColor(i)}">${user.name.charAt(0).toUpperCase()}</div>
            <div class="user-details">
                <div class="user-name">${user.name}</div>
                <div class="user-email">${user.email}</div>
                <div style="font-size:11px;color:#aaa;margin-top:2px;">Joined: ${user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric'}) : 'Unknown'}</div>
            </div>
           </div>
           
            <div style="display:flex;gap:8px;">
                <span class="user-role ${user.isAdmin ? 'admin' : 'user'}">${user.isAdmin ? '⚙️ Admin' : '👤 User'}</span>
                ${!user.isAdmin ? `<button class="btn-edit" style="font-size:12px;padding:6px 12px;" onclick="promoteUser('${user.email}')">Make Admin</button>` : `<button class="btn-delete" style="font-size:12px;padding:6px 12px;" onclick="demoteUser('${user.email}')">Remove Admin</button>`}
                <button class="btn-delete" style="font-size:12px;padding:6px 12px;" onclick="deleteUser('${user.email}')">Delete</button>
            </div>
        </div>`).join('');
}

function filterUsersTable(query) {
    loadUsers(query);
}

function getAvatarColor(i) {
    const colors = ['#1A73E8','#764ba2','#28a745','#dc3545','#fd7e14','#6f42c1'];
    return colors[i % colors.length];
}

function promoteUser(email) {
    showConfirm('⚙️', 'Make Admin', `Grant admin privileges to ${email}?`, () => {
        const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
        const u = users.find(u => u.email === email);
        if (u) { u.isAdmin = true; localStorage.setItem('cloudNineUsers', JSON.stringify(users)); }
        loadUsers();
        showToast('User promoted to admin ✓');
    }, 'Confirm');
}
function demoteUser(email) {
    const currentUser = getCurrentUser();
    if (currentUser && currentUser.email === email) {
        showAlert('⚠️', 'Cannot Demote', 'You cannot remove your own admin privileges.');
        return;
    }
    showConfirm('👤', 'Remove Admin', `Remove admin privileges from ${email}?`, () => {
        const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
        const u = users.find(u => u.email === email);
        if (u) { u.isAdmin = false; localStorage.setItem('cloudNineUsers', JSON.stringify(users)); }
        loadUsers();
        showToast('Admin privileges removed ✓');
    }, 'Confirm', 'danger');
}
function deleteUser(email) {
    const currentUser = getCurrentUser();
    if (currentUser && currentUser.email === email) {
        showAlert('⚠️', 'Cannot Delete', 'You cannot delete your own account from here.');
        return;
    }
    showConfirm('🗑️', 'Delete User', `Permanently delete user "${email}"? This cannot be undone.`, () => {
        const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
        const updated = users.filter(u => u.email !== email);
        localStorage.setItem('cloudNineUsers', JSON.stringify(updated));
        loadStats();
        loadUsers();
        showToast('User deleted ✓');
    }, 'Delete', 'danger');
}

// ══════════════════════════════════════
// REAL-TIME NOTIFICATION DISPATCH
// Writes a signal to localStorage that
// script.js picks up via storage event
// ══════════════════════════════════════

function dispatchNotification(action, post) {
    const user = getCurrentUser();
    const notif = {
        id: Date.now(),
        action,           // 'new' | 'updated' | 'deleted'
        postId: post.id,
        title: post.title,
        tag: post.tag,
        tagClass: post.tagClass,
        author: user ? user.name : 'Admin',
        time: formatNotifTime(new Date())
    };

    // Write signal — storage event fires in ALL OTHER tabs
    localStorage.setItem('cloudNineNotifSignal', JSON.stringify(notif));

    // Also push into the persistent list so the same tab can see it too
    const NOTIF_KEY = 'cloudNineNotifications';
    const notifs = JSON.parse(localStorage.getItem(NOTIF_KEY) || '[]');
    notifs.push(notif);
    if (notifs.length > 50) notifs.splice(0, notifs.length - 50);
    localStorage.setItem(NOTIF_KEY, JSON.stringify(notifs));

    // Small delay then clear the signal key so next identical post triggers again
    setTimeout(() => {
        if (localStorage.getItem('cloudNineNotifSignal') === JSON.stringify(notif)) {
            localStorage.removeItem('cloudNineNotifSignal');
        }
    }, 500);
}

function formatNotifTime(date) {
    const h = date.getHours().toString().padStart(2, '0');
    const m = date.getMinutes().toString().padStart(2, '0');
    const day = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    return `${day} at ${h}:${m}`;
}

// ══════════════════════════════════════
// BULK POST MANAGEMENT
// ══════════════════════════════════════
function restoreBuiltInPosts() {
    showConfirm('🔄', 'Restore Built-in Posts',
        'This will restore all deleted built-in posts. Your custom posts will not be affected.',
        () => {
            const adminPosts = getAdminPosts();
            // Remove all tombstone entries (deleted built-ins)
            const cleaned = adminPosts.filter(p => !p._deleted);
            saveAdminPosts(cleaned);
            loadStats();
            loadPosts();
            showToast('Built-in posts restored ✓');
        }, 'Restore');
}

function deleteAllCustomPosts() {
    showConfirm('🗑️', 'Delete All Custom Posts',
        'This will permanently delete all admin-created posts. Built-in posts will not be affected.',
        () => {
            const adminPosts = getAdminPosts();
            // Keep only tombstones (deleted seed markers), remove custom posts
            const tombstones = adminPosts.filter(p => p._deleted);
            saveAdminPosts(tombstones);
            loadStats();
            loadPosts();
            showToast('All custom posts deleted ✓');
        }, 'Delete All', 'danger');
}


// ══════════════════════════════════════
// ACCESS DENIED SCREEN
// Shows a styled block page instead of
// just redirecting (prevents flash attacks)
// ══════════════════════════════════════
function showAccessDenied(reason) {
    document.body.innerHTML = `
        <style>
            body { margin:0; background:#f0f4f8; font-family:'Lucida Sans',Verdana,sans-serif;
                   display:flex; align-items:center; justify-content:center; min-height:100vh; }
            .denied-card {
                background:#fff; border-radius:20px; padding:48px 40px; text-align:center;
                max-width:420px; width:90%; box-shadow:0 8px 32px rgba(0,0,0,0.12);
                animation: popIn 0.3s cubic-bezier(0.34,1.56,0.64,1);
            }
            @keyframes popIn { from{opacity:0;transform:scale(0.88)} to{opacity:1;transform:scale(1)} }
            .denied-icon { font-size:56px; margin-bottom:16px; line-height:1; }
            .denied-title { font-size:22px; font-weight:800; color:#1a1a2e; margin-bottom:10px; }
            .denied-msg { font-size:14px; color:#666; line-height:1.65; margin-bottom:28px; }
            .denied-btn {
                display:inline-flex; align-items:center; gap:8px;
                padding:12px 28px; background:#1A73E8; color:#fff;
                border:none; border-radius:12px; font-size:14px; font-weight:700;
                cursor:pointer; text-decoration:none; transition:background 0.2s;
            }
            .denied-btn:hover { background:#1558b0; }
            .denied-badge {
                display:inline-block; margin-top:16px; padding:4px 14px;
                background:#fee2e2; color:#dc2626; border-radius:20px;
                font-size:11px; font-weight:700; letter-spacing:0.04em;
            }
        </style>
        <div class="denied-card">
            <div class="denied-icon">🔒</div>
            <h1 class="denied-title">Access Denied</h1>
            <p class="denied-msg">${reason}</p>
            <a href="index.html" class="denied-btn">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" style="width:16px;height:16px"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" /></svg>
                Back to Site
            </a>
            <br>
            <span class="denied-badge">⛔ ADMIN ONLY</span>
        </div>`;
}

// ══════════════════════════════════════
// CONTINUOUS RE-VERIFICATION
// If admin rights are revoked mid-session,
// kick the user out within 10 seconds.
// ══════════════════════════════════════
setInterval(() => {
    const session = getCurrentUser();
    if (!verifyAdminFromDB(session)) {
        showAccessDenied('Your admin privileges have been revoked. You have been signed out of the admin panel.');
        setTimeout(() => { window.location.href = 'index.html'; }, 3000);
    }
}, 10000);

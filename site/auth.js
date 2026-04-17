// ══════════════════════════════════════
// CUSTOM MODAL & TOAST SYSTEM (auth pages)
// ══════════════════════════════════════
function showModal({ icon = '', title = '', message = '', buttons = [] }) {
    let overlay = document.getElementById('ccModalOverlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'cc-modal-overlay';
        overlay.id = 'ccModalOverlay';
        overlay.innerHTML = `
            <div class="cc-modal" id="ccModal">
                <div class="cc-modal-icon" id="ccModalIcon"></div>
                <h3 class="cc-modal-title" id="ccModalTitle"></h3>
                <p class="cc-modal-message" id="ccModalMessage"></p>
                <div class="cc-modal-actions" id="ccModalActions"></div>
            </div>`;
        document.body.appendChild(overlay);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
    }
    document.getElementById('ccModalIcon').textContent = icon;
    document.getElementById('ccModalTitle').textContent = title;
    document.getElementById('ccModalMessage').innerHTML = message;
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
    const overlay = document.getElementById('ccModalOverlay');
    if (overlay) overlay.classList.remove('open');
}
function showAlert(icon, title, message, onOk) {
    showModal({ icon, title, message, buttons: [{ label: 'OK', style: 'primary', onClick: onOk }] });
}

// ══════════════════════════════════════
// EMAIL VERIFICATION SYSTEM
// ══════════════════════════════════════

/**
 * Generates a simple verification code (6 digits)
 * In production, you'd send this via email service
 */
function generateVerificationCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Generate a verification token (used to track which email is being verified)
 */
function generateVerificationToken() {
    return 'verify_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Store verification attempt with timeout
 */
function storeVerificationAttempt(email, code) {
    const attempt = {
        email: email,
        code: code,
        token: generateVerificationToken(),
        timestamp: Date.now(),
        attempts: 0,
        maxAttempts: 3,
        expiresAt: Date.now() + (10 * 60 * 1000) // 10 minutes
    };
    
    const verifications = JSON.parse(localStorage.getItem('cloudNineVerifications') || '{}');
    verifications[email] = attempt;
    localStorage.setItem('cloudNineVerifications', JSON.stringify(verifications));
    
    return attempt;
}

/**
 * Retrieve verification attempt for an email
 */
function getVerificationAttempt(email) {
    const verifications = JSON.parse(localStorage.getItem('cloudNineVerifications') || '{}');
    const attempt = verifications[email];
    
    if (!attempt) return null;
    
    // Check if expired
    if (Date.now() > attempt.expiresAt) {
        delete verifications[email];
        localStorage.setItem('cloudNineVerifications', JSON.stringify(verifications));
        return null;
    }
    
    return attempt;
}

/**
 * Verify the code entered by user
 */
function verifyCode(email, userCode) {
    const attempt = getVerificationAttempt(email);
    
    if (!attempt) {
        return { success: false, message: 'Verification session expired. Please signup again.' };
    }
    
    if (attempt.attempts >= attempt.maxAttempts) {
        return { success: false, message: 'Too many incorrect attempts. Please try signing up again.' };
    }
    
    if (attempt.code !== userCode) {
        attempt.attempts++;
        const verifications = JSON.parse(localStorage.getItem('cloudNineVerifications') || '{}');
        verifications[email] = attempt;
        localStorage.setItem('cloudNineVerifications', JSON.stringify(verifications));
        
        const remaining = attempt.maxAttempts - attempt.attempts;
        return { 
            success: false, 
            message: `Incorrect code. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`
        };
    }
    
    // Code is correct - mark email as verified
    const verifications = JSON.parse(localStorage.getItem('cloudNineVerifications') || '{}');
    delete verifications[email];
    localStorage.setItem('cloudNineVerifications', JSON.stringify(verifications));
    
    return { success: true, message: 'Email verified successfully!' };
}

/**
 * Check if an email is already verified
 */
function isEmailVerified(email) {
    const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
    const user = users.find(u => u.email === email);
    return user ? user.emailVerified === true : false;
}

/**
 * Mark email as verified
 */
function markEmailAsVerified(email) {
    const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
    const user = users.find(u => u.email === email);
    if (user) {
        user.emailVerified = true;
        user.verifiedAt = Date.now();
        localStorage.setItem('cloudNineUsers', JSON.stringify(users));
    }
}

// ══════════════════════════════════════
// AUTH SYSTEM
// ══════════════════════════════════════

// Check if user is already logged in on page load
window.addEventListener('DOMContentLoaded', () => {
    const user = getCurrentUser();
    if (user) {
        window.location.href = 'index.html';
    }
    injectAuthModalStyles();
});

function injectAuthModalStyles() {
    if (document.getElementById('ccAuthModalStyle')) return;
    const style = document.createElement('style');
    style.id = 'ccAuthModalStyle';
    style.textContent = `
        .cc-modal-overlay {
            position: fixed; inset: 0;
            background: rgba(0,0,0,0.45);
            backdrop-filter: blur(3px);
            z-index: 9000;
            display: none;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .cc-modal-overlay.open { display: flex; }
        .cc-modal {
            background: #fff;
            border-radius: 20px;
            padding: 32px 28px 24px;
            width: 100%; max-width: 380px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.2);
            animation: modalPop 0.22s cubic-bezier(0.34,1.56,0.64,1);
            text-align: center;
        }
        @keyframes modalPop {
            from { opacity: 0; transform: scale(0.88); }
            to   { opacity: 1; transform: scale(1); }
        }
        .cc-modal-icon { font-size: 40px; margin-bottom: 14px; line-height: 1; }
        .cc-modal-title { font-size: 18px; font-weight: 800; color: #1a1a2e; margin-bottom: 10px; }
        .cc-modal-message { font-size: 14px; color: #444; line-height: 1.6; margin-bottom: 24px; }
        .cc-modal-actions { display: flex; flex-direction: column; gap: 10px; }
        .cc-btn { padding: 11px 24px; border: none; border-radius: 10px; font-size: 14px; font-weight: 700; cursor: pointer; transition: all 0.18s; font-family: inherit; }
        .cc-btn-primary { background: #1A73E8; color: #fff; }
        .cc-btn-primary:hover { background: #1558b0; }
        .cc-btn-secondary { background: #f0f4f8; color: #444; border: 1.5px solid #e4e8f0; }
        .cc-btn-secondary:hover { background: #e8ecf0; }
        .code-input-group {
            display: flex;
            gap: 8px;
            justify-content: center;
            margin: 20px 0;
        }
        .code-digit {
            width: 50px;
            height: 50px;
            font-size: 24px;
            font-weight: 700;
            text-align: center;
            border: 2px solid #e4e8f0;
            border-radius: 10px;
            transition: all 0.2s;
        }
        .code-digit:focus {
            border-color: #1A73E8;
            box-shadow: 0 0 0 3px rgba(26, 115, 232, 0.1);
            outline: none;
        }
        .verification-timer {
            font-size: 12px;
            color: #888;
            text-align: center;
            margin: 12px 0;
        }
        .verification-resend {
            font-size: 13px;
            text-align: center;
            color: #888;
        }
        .verification-resend a {
            color: #1A73E8;
            text-decoration: none;
            font-weight: 600;
            cursor: pointer;
        }
        .verification-resend a:hover {
            opacity: 0.8;
        }
    `;
    document.head.appendChild(style);
}

// Switch between login and signup forms
function showSignup() {
    document.getElementById('loginBox').style.display = 'none';
    document.getElementById('signupBox').style.display = 'block';
}

function showLogin() {
    document.getElementById('signupBox').style.display = 'none';
    document.getElementById('loginBox').style.display = 'block';
}

// Handle Login
function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const remember = document.getElementById('rememberMe').checked;

    const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        // Check if email is verified
        if (!user.emailVerified) {
            showAlert('📧', 'Email Not Verified', 'Please verify your email before logging in. Check your email for the verification code.');
            return;
        }

        // Always read isAdmin from the stored DB record — never trust a default
        const session = {
            email: user.email,
            name: user.name,
            isAdmin: user.isAdmin === true,   // strict: only true if explicitly set in DB
            isGuest: false,
            loginTime: Date.now()
        };
        if (remember) {
            localStorage.setItem('cloudNineSession', JSON.stringify(session));
        } else {
            sessionStorage.setItem('cloudNineSession', JSON.stringify(session));
        }
        window.location.href = 'index.html';
    } else {
        showAlert('❌', 'Login Failed', 'Invalid email or password. Please check your details and try again.');
    }
}

// Handle Signup with Email Verification
function handleSignup(e) {
    e.preventDefault();

    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('signupConfirmPassword').value;

    if (password !== confirmPassword) {
        showAlert('⚠️', 'Password Mismatch', 'Passwords do not match! Please check and try again.');
        return;
    }

    if (password.length < 8) {
        showAlert('⚠️', 'Password Too Short', 'Your password must be at least 8 characters long.');
        return;
    }

    const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');

    if (users.some(u => u.email === email)) {
        showAlert('📧', 'Email Already Exists', 'An account with this email already exists. Try logging in instead.');
        return;
    }

    // Generate verification code
    const verificationCode = generateVerificationCode();
    storeVerificationAttempt(email, verificationCode);

    // Show verification modal
    showVerificationCodeModal(email, name, password, verificationCode);
}

/**
 * Show the email verification modal with code input
 */
function showVerificationCodeModal(email, name, password, verificationCode) {
    const overlay = document.getElementById('ccModalOverlay');
    
    document.getElementById('ccModalIcon').textContent = '📧';
    document.getElementById('ccModalTitle').textContent = 'Verify Your Email';
    document.getElementById('ccModalMessage').innerHTML = `
        <p>We've sent a verification code to:</p>
        <p style="font-weight: 700; color: #1A73E8; margin: 8px 0;">${email}</p>
        <p style="font-size: 12px; margin-top: 12px;">Enter the 6-digit code below.</p>
        <p style="font-size: 11px; background: #f0f4f8; padding: 10px; border-radius: 8px; margin-top: 12px; color: #666;">
            <strong>Demo:</strong> Code is <span id="verificationCode" style="color: #1A73E8; font-weight: 700;">${verificationCode}</span>
        </p>
    `;
    
    const actionsEl = document.getElementById('ccModalActions');
    actionsEl.innerHTML = '';
    
    // Create code input fields
    const codeInputContainer = document.createElement('div');
    codeInputContainer.className = 'code-input-group';
    
    const inputs = [];
    for (let i = 0; i < 6; i++) {
        const input = document.createElement('input');
        input.type = 'text';
        input.maxLength = '1';
        input.className = 'code-digit';
        input.inputMode = 'numeric';
        input.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/[^0-9]/g, '');
            if (e.target.value && i < 5) {
                inputs[i + 1].focus();
            }
        });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !e.target.value && i > 0) {
                inputs[i - 1].focus();
            }
        });
        inputs.push(input);
        codeInputContainer.appendChild(input);
    }
    
    // Timer
    let timeLeft = 600; // 30 minutes
    const timerEl = document.createElement('div');
    timerEl.className = 'verification-timer';
    const updateTimer = () => {
        const mins = Math.floor(timeLeft / 60);
        const secs = timeLeft % 60;
        timerEl.textContent = `Code expires in ${mins}:${secs.toString().padStart(2, '0')}`;
        timeLeft--;
        if (timeLeft < 0) {
            timerEl.textContent = 'Code has expired. Please sign up again.';
            inputs.forEach(inp => inp.disabled = true);
        }
    };
    updateTimer();
    const timerInterval = setInterval(updateTimer, 1000);
    
    // Resend button
    const resendEl = document.createElement('div');
    resendEl.className = 'verification-resend';
    let resendCooldown = 0;
    const updateResend = () => {
        if (resendCooldown > 0) {
            resendBtn.style.opacity = '0.5';
            resendBtn.style.cursor = 'not-allowed';
            resendBtn.textContent = `Resend in ${resendCooldown}s`;
            resendCooldown--;
        } else {
            resendBtn.style.opacity = '1';
            resendBtn.style.cursor = 'pointer';
            resendBtn.textContent = 'Resend Code';
        }
    };
    const resendBtn = document.createElement('a');
    resendBtn.textContent = 'Resend Code';
    resendBtn.onclick = (e) => {
        e.preventDefault();
        if (resendCooldown <= 0) {
            const newCode = generateVerificationCode();
            storeVerificationAttempt(email, newCode);
            const codeElement = document.getElementById('verificationCode');
            if (codeElement) {
                codeElement.textContent = newCode
            }
            timeLeft = 600;
            updateTimer();
            resendCooldown = 30;
            const resendInterval = setInterval(() => {
                updateResend();
                if (resendCooldown <= 0) clearInterval(resendInterval);
            }, 1000);
            inputs.forEach(inp => inp.value = '');
            inputs[0].focus();
        }
    };
    resendEl.appendChild(document.createTextNode('Didn\'t receive code? '));
    resendEl.appendChild(resendBtn);
    
    // Verify button
    const verifyBtn = document.createElement('button');
    verifyBtn.className = 'cc-btn cc-btn-primary';
    verifyBtn.textContent = 'Verify & Create Account';
    verifyBtn.onclick = () => {
        const userCode = inputs.map(inp => inp.value).join('');
        if (userCode.length !== 6) {
            showAlert('⚠️', 'Incomplete Code', 'Please enter all 6 digits of the verification code.');
            return;
        }
        
        const result = verifyCode(email, userCode);
        if (result.success) {
            clearInterval(timerInterval);
            closeModal();
            
            // Create the account
            const newUser = { 
                name, 
                email, 
                password, 
                isAdmin: false, 
                emailVerified: true,
                verifiedAt: Date.now(),
                createdAt: Date.now() 
            };
            const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
            users.push(newUser);
            localStorage.setItem('cloudNineUsers', JSON.stringify(users));
            
            // Auto-login
            const session = {
                email: newUser.email,
                name: newUser.name,
                isAdmin: false,
                isGuest: false,
                loginTime: Date.now()
            };
            localStorage.setItem('cloudNineSession', JSON.stringify(session));
            
            showAlert('✅', 'Account Created', 'Your email has been verified. Welcome to Cloud Nine!', 
                () => window.location.href = 'index.html');
        } else {
            showAlert('❌', 'Verification Failed', result.message);
            inputs.forEach(inp => inp.value = '');
            inputs[0].focus();
        }
    };
    
    // Cancel button
    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'cc-btn cc-btn-secondary';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.onclick = () => {
        clearInterval(timerInterval);
        const verifications = JSON.parse(localStorage.getItem('cloudNineVerifications') || '{}');
        delete verifications[email];
        localStorage.setItem('cloudNineVerifications', JSON.stringify(verifications));
        closeModal();
        showSignup();
    };
    
    const btnContainer = document.createElement('div');
    btnContainer.style.display = 'flex';
    btnContainer.style.gap = '8px';
    btnContainer.appendChild(cancelBtn);
    btnContainer.appendChild(verifyBtn);
    
    actionsEl.appendChild(codeInputContainer);
    actionsEl.appendChild(timerEl);
    actionsEl.appendChild(resendEl);
    actionsEl.appendChild(btnContainer);
    
    overlay.classList.add('open');
    inputs[0].focus();
}

// Continue as Guest
function continueAsGuest() {
    const session = {
        name: 'Guest',
        email: null,
        isGuest: true,
        loginTime: Date.now()
    };
    sessionStorage.setItem('cloudNineSession', JSON.stringify(session));
    window.location.href = 'index.html';
}

// Get current user session
function getCurrentUser() {
    const sessionData = localStorage.getItem('cloudNineSession') ||
                       sessionStorage.getItem('cloudNineSession');
    if (sessionData) return JSON.parse(sessionData);
    return null;
}

// Reset Auth State

function resetAuthState() {
    verificationCode = '';

    // reset cooldown if exists
    if (typeof resendCooldown !== 'undefined') {
        resendCooldown = 0;
    }

    // re-enablen signup button
    const btn = 
    document.getElementById('createAccountBtn');
    if (btn) {
        btn.disabled = false;
        btn.style.opacity ='1'
        btn.style.cursor = 'pointer'
    }

    // clear input if needed
    document.querySelectorAll('input').forEach(input => input.value = '');
}
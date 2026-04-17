// ══════════════════════════════════════
// FORGOT PASSWORD — Cloud Nine
// Depends on helpers already defined in auth_enhanced.js:
//   showModal, closeModal, showAlert,
//   generateVerificationCode, storeVerificationAttempt, verifyCode
// ══════════════════════════════════════

(function () {

    // ── Wire the "Forgot password?" link once the DOM is ready ──────────
    document.addEventListener('DOMContentLoaded', () => {
        const link = document.querySelector('.forgot-link');
        if (link) {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                showForgotStep1();
            });
        }
    });

    // ── STEP 1 — ask for email ──────────────────────────────────────────
    function showForgotStep1() {
        showModal({
            icon: '🔑',
            title: 'Reset Password',
            message: `
                <p style="margin-bottom:16px;">Enter the email address linked to your account and we'll send you a reset code.</p>
                <input
                    id="fpEmail"
                    type="email"
                    placeholder="you@example.com"
                    style="width:100%;padding:11px 14px;border:1.5px solid #e4e8f0;
                           border-radius:10px;font-size:14px;outline:none;
                           font-family:inherit;box-sizing:border-box;"
                    oninput="document.getElementById('fpEmail').style.borderColor='#e4e8f0'"
                >
            `,
            buttons: [
                {
                    label: 'Cancel',
                    style: 'secondary',
                    onClick: null
                },
                {
                    label: 'Send Reset Code',
                    style: 'primary',
                    onClick: handleSendCode
                }
            ]
        });

        // Auto-focus the input after modal animation
        setTimeout(() => {
            const inp = document.getElementById('fpEmail');
            if (inp) inp.focus();
        }, 80);
    }

    // ── STEP 1 handler — validate email & send code ─────────────────────
    function handleSendCode() {
        const inp = document.getElementById('fpEmail');
        const email = inp ? inp.value.trim() : '';

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showForgotStep1();
            setTimeout(() => {
                const i = document.getElementById('fpEmail');
                if (i) {
                    i.value = email;
                    i.style.borderColor = '#e53e3e';
                    i.focus();
                }
            }, 80);
            return;
        }

        // Check account exists
        const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
        const user = users.find(u => u.email === email);

        if (!user) {
            showAlert('📭', 'Account Not Found',
                'No account found with that email address. Please check and try again.',
                () => showForgotStep1());
            return;
        }

        // Generate & store code (reuses the same verification infrastructure)
        const code = generateVerificationCode();
        storeVerificationAttempt(email, code);

        showForgotStep2(email, code);
    }

    // ── STEP 2 — 6-digit code entry ─────────────────────────────────────
    function showForgotStep2(email, code) {
        const overlay = document.getElementById('ccModalOverlay');

        document.getElementById('ccModalIcon').textContent = '📧';
        document.getElementById('ccModalTitle').textContent = 'Enter Reset Code';
        document.getElementById('ccModalMessage').innerHTML = `
            <p>A reset code has been sent to:</p>
            <p style="font-weight:700;color:#1A73E8;margin:8px 0;">${email}</p>
            <p style="font-size:12px;margin-top:10px;">Enter the 6-digit code below.</p>
            <p style="font-size:11px;background:#f0f4f8;padding:10px;border-radius:8px;
                      margin-top:12px;color:#666;">
                <strong>Demo:</strong> Code is
                <span id="fpResetCode" style="color:#1A73E8;font-weight:700;">${code}</span>
            </p>
        `;

        const actionsEl = document.getElementById('ccModalActions');
        actionsEl.innerHTML = '';

        // 6 digit inputs
        const codeGroup = document.createElement('div');
        codeGroup.className = 'code-input-group';
        const inputs = [];
        for (let i = 0; i < 6; i++) {
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.maxLength = '1';
            inp.className = 'code-digit';
            inp.inputMode = 'numeric';
            inp.addEventListener('input', (e) => {
                e.target.value = e.target.value.replace(/[^0-9]/g, '');
                if (e.target.value && i < 5) inputs[i + 1].focus();
            });
            inp.addEventListener('keydown', (e) => {
                if (e.key === 'Backspace' && !e.target.value && i > 0) inputs[i - 1].focus();
            });
            inputs.push(inp);
            codeGroup.appendChild(inp);
        }

        // Countdown timer
        let timeLeft = 600;
        const timerEl = document.createElement('div');
        timerEl.className = 'verification-timer';
        const tick = () => {
            const m = Math.floor(timeLeft / 60);
            const s = timeLeft % 60;
            timerEl.textContent = `Code expires in ${m}:${s.toString().padStart(2, '0')}`;
            timeLeft--;
            if (timeLeft < 0) {
                timerEl.textContent = 'Code has expired. Please try again.';
                inputs.forEach(i => i.disabled = true);
            }
        };
        tick();
        const timerInterval = setInterval(tick, 1000);

        // Resend link
        const resendWrap = document.createElement('div');
        resendWrap.className = 'verification-resend';
        const resendLink = document.createElement('a');
        resendLink.textContent = 'Resend Code';
        let cooldown = 0;
        resendLink.onclick = (e) => {
            e.preventDefault();
            if (cooldown > 0) return;
            const newCode = generateVerificationCode();
            storeVerificationAttempt(email, newCode);
            const el = document.getElementById('fpResetCode');
            if (el) el.textContent = newCode;
            timeLeft = 600; tick();
            inputs.forEach(i => { i.value = ''; i.disabled = false; });
            inputs[0].focus();
            cooldown = 30;
            resendLink.style.opacity = '0.5';
            resendLink.style.cursor = 'not-allowed';
            const cd = setInterval(() => {
                cooldown--;
                resendLink.textContent = cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Code';
                if (cooldown <= 0) {
                    clearInterval(cd);
                    resendLink.style.opacity = '1';
                    resendLink.style.cursor = 'pointer';
                }
            }, 1000);
        };
        resendWrap.appendChild(document.createTextNode("Didn't receive code? "));
        resendWrap.appendChild(resendLink);

        // Verify button
        const verifyBtn = document.createElement('button');
        verifyBtn.className = 'cc-btn cc-btn-primary';
        verifyBtn.textContent = 'Verify Code';
        verifyBtn.onclick = () => {
            const entered = inputs.map(i => i.value).join('');
            if (entered.length !== 6) {
                showAlert('⚠️', 'Incomplete Code', 'Please enter all 6 digits.', () => {
                    showForgotStep2(email, code);
                });
                return;
            }
            const result = verifyCode(email, entered);
            if (result.success) {
                clearInterval(timerInterval);
                closeModal();
                showForgotStep3(email);
            } else {
                showAlert('❌', 'Incorrect Code', result.message, () => {
                    // Rebuild step 2 fresh but with same stored attempt
                    const remaining = getVerificationAttempt(email);
                    if (remaining) showForgotStep2(email, remaining.code);
                });
                inputs.forEach(i => i.value = '');
            }
        };

        // Cancel button
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'cc-btn cc-btn-secondary';
        cancelBtn.textContent = 'Back';
        cancelBtn.onclick = () => { clearInterval(timerInterval); closeModal(); showForgotStep1(); };

        const btnRow = document.createElement('div');
        btnRow.style.cssText = 'display:flex;gap:8px;';
        btnRow.appendChild(cancelBtn);
        btnRow.appendChild(verifyBtn);

        actionsEl.appendChild(codeGroup);
        actionsEl.appendChild(timerEl);
        actionsEl.appendChild(resendWrap);
        actionsEl.appendChild(btnRow);

        overlay.classList.add('open');
        setTimeout(() => inputs[0].focus(), 80);
    }

    // ── STEP 3 — new password entry ──────────────────────────────────────
    function showForgotStep3(email) {
        showModal({
            icon: '🔒',
            title: 'New Password',
            message: `
                <p style="margin-bottom:14px;">Choose a strong new password for your account.</p>
                <input
                    id="fpNewPwd"
                    type="password"
                    placeholder="New password (min 8 chars)"
                    style="width:100%;padding:11px 14px;border:1.5px solid #e4e8f0;
                           border-radius:10px;font-size:14px;outline:none;
                           font-family:inherit;box-sizing:border-box;margin-bottom:10px;"
                >
                <input
                    id="fpConfirmPwd"
                    type="password"
                    placeholder="Confirm new password"
                    style="width:100%;padding:11px 14px;border:1.5px solid #e4e8f0;
                           border-radius:10px;font-size:14px;outline:none;
                           font-family:inherit;box-sizing:border-box;"
                >
            `,
            buttons: [
                { label: 'Cancel', style: 'secondary', onClick: null },
                { label: 'Save Password', style: 'primary', onClick: () => handleSavePassword(email) }
            ]
        });
        setTimeout(() => {
            const inp = document.getElementById('fpNewPwd');
            if (inp) inp.focus();
        }, 80);
    }

    // ── STEP 3 handler — save new password ──────────────────────────────
    function handleSavePassword(email) {
        const pwd = (document.getElementById('fpNewPwd') || {}).value || '';
        const confirm = (document.getElementById('fpConfirmPwd') || {}).value || '';

        if (pwd.length < 8) {
            showForgotStep3(email);
            setTimeout(() => {
                const i = document.getElementById('fpNewPwd');
                if (i) { i.style.borderColor = '#e53e3e'; i.focus(); }
            }, 80);
            return;
        }

        if (pwd !== confirm) {
            showForgotStep3(email);
            setTimeout(() => {
                const i = document.getElementById('fpConfirmPwd');
                if (i) { i.style.borderColor = '#e53e3e'; i.focus(); }
            }, 80);
            return;
        }

        // Update password in localStorage
        const users = JSON.parse(localStorage.getItem('cloudNineUsers') || '[]');
        const idx = users.findIndex(u => u.email === email);
        if (idx !== -1) {
            users[idx].password = pwd;
            localStorage.setItem('cloudNineUsers', JSON.stringify(users));
        }

        showAlert('✅', 'Password Reset!',
            'Your password has been updated successfully. You can now log in.',
            () => showLogin());
    }

})();

// RadMate v6.1.11 — Verified Firebase Auth + 2-Layer Admin Security
// Layer 1: Must be signed in via Firebase with verified Founder Gmail.
// Layer 2: Normal sign-in stays non-Admin; tap RadMate logo 6x -> private Admin Password (SHA-256 hash).
(function () {
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyB0Vh4ITmYlWmqZJUzvgXB10wUBuA3R6Js",
    authDomain: "radmate-auth.firebaseapp.com",
    projectId: "radmate-auth",
    storageBucket: "radmate-auth.firebasestorage.app",
    messagingSenderId: "933015316766",
    appId: "1:933015316766:web:bfac5c6c6b129a1cbf810f"
  };
  const ADMIN_EMAILS = ['dr.naylinnaung20619@gmail.com'];
  const ADMIN_HASH_KEY = 'rm_admin_pw_sha256_v1';

  const isAdminEmail = (em) => ADMIN_EMAILS.includes(String(em || '').trim().toLowerCase());
  const isMM = () => (typeof state !== 'undefined' && state.lang === 'mm');
  const notify = (text, type) => {
    if (typeof showToast === 'function') showToast(text, type || 'info');
  };

  if (typeof firebase === 'undefined' || !firebase.auth) {
    console.warn('[RadMate Auth] Firebase SDK not loaded.');
    return;
  }
  if (!firebase.apps.length) {
    firebase.initializeApp(FIREBASE_CONFIG);
  }
  const fbAuth = firebase.auth();
  window._rmFbAuth = fbAuth;

  async function sha256Hex(str) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(str)));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function isVerifiedFounderSignedIn() {
    const u = fbAuth.currentUser;
    return !!(u && u.emailVerified && isAdminEmail(u.email));
  }

  function activateAdminMode(fbUser) {
    if (typeof state === 'undefined' || !state || !state.user) return;
    state.role = 'admin';
    state.user.role = 'admin';
    state.user.isAdmin = true;
    state.user.email = String(fbUser.email || '').toLowerCase();
    state.user.verified = true;
    state.user.name = state.user.name || 'Dr. NLA (Founder & Admin)';
    state.user.membership = 'Founder / Admin';
    state.user.premiumAccess = true;
    state.user.honorableGranted = true;
    if (typeof saveState === 'function') saveState(true);
    if (typeof closeModal === 'function') closeModal();
    if (typeof renderApp === 'function' && state.authScreen === 'app') renderApp();
    notify(isMM() ? '🛡️ Admin Control ဖွင့်ပြီးပါပြီ!' : '🛡️ Admin Control unlocked!', 'success');
  }

  // Override 6-tap Logo modal with 2-Layer Verified Web Admin Security (no Telegram ID required)
  function installAdmin2LayerModal() {
    window.openFounderLoginModal = function () {
      if (typeof openModal !== 'function') return;
      if (!isVerifiedFounderSignedIn()) {
        openModal('🛡️ Admin Access Control', `
          <div class="space-y-3 text-xs">
            <div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold leading-relaxed">
              ${isMM()
                ? 'Admin ဝင်ရောက်ရန် Founder ၏ Verified Google Account ဖြင့် အရင် Sign In ဝင်ထားရပါမည်။'
                : 'Admin access requires signing in with the verified Founder Google Account first.'}
            </div>
            <button type="button" onclick="if(typeof closeModal==='function')closeModal();" class="w-full py-2.5 rounded-xl bg-slate-800 text-white font-bold">Close</button>
          </div>
        `);
        return;
      }

      const fbUser = fbAuth.currentUser;
      const savedHash = localStorage.getItem(ADMIN_HASH_KEY) || '';
      const isFirstSetup = !savedHash;

      if (isFirstSetup) {
        openModal('🛡️ Admin Access Control (Setup)', `
          <form onsubmit="window._rmSetAdminPass(event)" class="space-y-3 text-xs">
            <p class="text-slate-600 leading-relaxed">
              ${isMM()
                ? 'Layer 1 အောင်မြင်ပါပြီ ✅ ယခု <strong>သီးသန့် Admin Password</strong> တစ်ခု သတ်မှတ်ပါ။ (Password ကို SHA-256 hash အဖြစ်သာ လုံခြုံစွာ သိမ်းထားပါမည်။)'
                : 'Layer 1 verified ✅ Set your <strong>private Admin Password</strong>. Only a SHA-256 hash is stored.'}
            </p>
            <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
              Verified Account: ${fbUser.email}
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">New Admin Password (min 6 chars)</label>
              <input id="fl-new-code" type="password" minlength="6" required placeholder="Create Admin Password" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">Confirm Admin Password</label>
              <input id="fl-confirm-code" type="password" minlength="6" required placeholder="Re-enter Admin Password" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-navy-900 hover:bg-slate-800 text-white font-bold">
              Save Password &amp; Open Admin Control
            </button>
          </form>
        `);
      } else {
        openModal('🛡️ Admin Access Control', `
          <form onsubmit="verifyFounderPasscode(event)" class="space-y-3 text-xs">
            <p class="text-slate-600 leading-relaxed">
              ${isMM()
                ? '2-Layer Security: Verified Google Account အောင်မြင်ပြီးပါပြီ။ ဆက်ဝင်ရန် သီးသန့် <strong>Admin Password</strong> ရိုက်ထည့်ပါ။'
                : '2-Layer Security: Verified Google Account confirmed. Enter your private <strong>Admin Password</strong> to unlock Admin Tools.'}
            </p>
            <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
              Verified Account: ${fbUser.email}
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">Admin Password</label>
              <input id="fl-code" type="password" required placeholder="Enter Admin Password" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-navy-900 hover:bg-slate-800 text-white font-bold">
              Verify &amp; Open Admin Control
            </button>
            <button type="button" onclick="window._rmResetAdminPassViaGoogle()" class="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">
              Forgot Admin Password? Re-verify with Google
            </button>
          </form>
        `);
      }
    };

    window._rmSetAdminPass = async function (e) {
      e.preventDefault();
      if (!isVerifiedFounderSignedIn()) {
        notify('Verified Founder Google Account required.', 'error');
        return;
      }
      const p1 = (document.getElementById('fl-new-code')?.value || '').trim();
      const p2 = (document.getElementById('fl-confirm-code')?.value || '').trim();
      if (p1.length < 6) {
        notify(isMM() ? 'Password ကို အနည်းဆုံး ၆ လုံး ထားပါ။' : 'Password must be at least 6 characters.', 'error');
        return;
      }
      if (p1 !== p2) {
        notify(isMM() ? 'Password နှစ်ခု မတူပါ။' : 'Passwords do not match.', 'error');
        return;
      }
      const hash = await sha256Hex(p1);
      localStorage.setItem(ADMIN_HASH_KEY, hash);
      activateAdminMode(fbAuth.currentUser);
    };

    window.verifyFounderPasscode = async function (e) {
      e.preventDefault();
      if (!isVerifiedFounderSignedIn()) {
        notify('Access denied — Verified Founder account required.', 'error');
        return;
      }
      const savedHash = localStorage.getItem(ADMIN_HASH_KEY) || '';
      const code = (document.getElementById('fl-code')?.value || '').trim();
      if (!savedHash) {
        window.openFounderLoginModal();
        return;
      }
      const enteredHash = await sha256Hex(code);
      if (enteredHash !== savedHash) {
        notify(isMM() ? 'Admin Password မှားနေပါသည်။' : 'Incorrect Admin Password!', 'error');
        return;
      }
      activateAdminMode(fbAuth.currentUser);
    };

    window._rmResetAdminPassViaGoogle = async function () {
      try {
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        const cred = await fbAuth.signInWithPopup(provider);
        if (cred && cred.user && cred.user.emailVerified && isAdminEmail(cred.user.email)) {
          localStorage.removeItem(ADMIN_HASH_KEY);
          notify(isMM() ? 'Google အတည်ပြုပြီးပါပြီ! Password အသစ် သတ်မှတ်ပါ။' : 'Google re-verified! Set your new Admin Password.', 'success');
          window.openFounderLoginModal();
        } else {
          notify('Not authorized Founder Gmail.', 'error');
        }
      } catch (err) {
        notify('Re-verify cancelled or failed: ' + (err.message || err), 'error');
      }
    };
  }

  function setBoxMessage(formEl, id, html, tone) {
    if (!formEl) return;
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      formEl.prepend(el);
    }
    const cls = tone === 'error'
      ? 'text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5 leading-relaxed'
      : tone === 'success'
        ? 'text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5 leading-relaxed'
        : 'text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 leading-relaxed';
    el.className = cls;
    el.innerHTML = html;
  }

  function clearBox(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  function getPendingProfile(email) {
    try {
      const raw = localStorage.getItem('rm_fb_pending_' + String(email || '').toLowerCase());
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }
  function savePendingProfile(profile) {
    try {
      if (!profile || !profile.email) return;
      localStorage.setItem('rm_fb_pending_' + profile.email.toLowerCase(), JSON.stringify(profile));
    } catch (_) {}
  }
  function clearPendingProfile(email) {
    try {
      localStorage.removeItem('rm_fb_pending_' + String(email || '').toLowerCase());
    } catch (_) {}
  }

  async function findExistingRadMateUser(email) {
    const target = String(email || '').trim().toLowerCase();
    if (!target) return null;
    let users = (typeof getRegisteredUsers === 'function') ? getRegisteredUsers() : [];
    let matched = users.find((x) => x.email && x.email.toLowerCase() === target);
    if (!matched && typeof syncRegisteredUsersFromCloud === 'function') {
      try {
        const cloudUsers = await syncRegisteredUsersFromCloud(true);
        if (Array.isArray(cloudUsers)) {
          matched = cloudUsers.find((x) => x.email && x.email.toLowerCase() === target);
        }
      } catch (_) {}
    }
    return matched || null;
  }

  async function enterRadMateWithVerifiedUser(fbUser, rememberDevice) {
    const email = String(fbUser.email || '').trim().toLowerCase();
    const existing = await findExistingRadMateUser(email);
    const pending = getPendingProfile(email);

    let record = existing ? { ...existing } : {
      name: (pending && pending.name) || fbUser.displayName || email.split('@')[0],
      phone: (pending && pending.phone) || '',
      email: email,
      password: '',
      rank: (pending && pending.rank) || 'Learner',
      dept: (pending && pending.dept) || '',
      location: (pending && pending.location) || '',
      credits: 0,
      coins: 0,
      points: 0,
      trophies: 0,
      streak: 0,
      achievements: [],
      certificates: [],
      premiumAccess: false,
      honorableGranted: false,
      premiumDurationLabel: '',
      premiumExpiresAt: ''
    };

    record.email = email;
    record.verified = true;
    record.authProvider = (fbUser.providerData && fbUser.providerData[0] && fbUser.providerData[0].providerId) || 'firebase';
    record.firebaseUid = fbUser.uid;
    if (pending) {
      if (!record.name && pending.name) record.name = pending.name;
      if (!record.phone && pending.phone) record.phone = pending.phone;
      if ((!record.rank || record.rank === 'Learner') && pending.rank) record.rank = pending.rank;
      if (!record.dept && pending.dept) record.dept = pending.dept;
      if (!record.location && pending.location) record.location = pending.location;
      clearPendingProfile(email);
    }
    if (typeof saveRegisteredUser === 'function') {
      try { saveRegisteredUser(record); } catch (_) {}
    }

    const _vipSign = (typeof window._rmLookupVipLedger === 'function') ? window._rmLookupVipLedger(record) : null;
    const _signExp = record.premiumExpiresAt || (_vipSign && _vipSign.premiumExpiresAt) || '';
    const _signValid = !_signExp || (new Date(_signExp).getTime() > Date.now());
    const _revokedSign = record.revokedByAdmin === true;
    const isHonSign = !_revokedSign && (!!record.honorableGranted || !!(_vipSign && _vipSign.honorableGranted && _signValid));
    const isPremSign = !_revokedSign && (!!(record.premiumAccess || isHonSign) || !!(_vipSign && _vipSign.premiumAccess && _signValid));

    // Normal sign-in stays NON-Admin (2-Layer: tap logo 6x + Admin Password to unlock Admin Tools)
    state.role = isPremSign ? 'paid' : 'free';
    if (record.assignedFrameId) state.user.assignedFrameId = record.assignedFrameId;
    if (record.defaultAvatarId) state.user.defaultAvatarId = record.defaultAvatarId;
    if (!record.premiumExpiresAt && _vipSign && _vipSign.premiumExpiresAt) record.premiumExpiresAt = _vipSign.premiumExpiresAt;
    if (!record.premiumDurationLabel && _vipSign && _vipSign.premiumDurationLabel) record.premiumDurationLabel = _vipSign.premiumDurationLabel;
    if (isPremSign && typeof window._rmUpsertVipLedger === 'function') {
      window._rmUpsertVipLedger({ ...record, honorableGranted: isHonSign, premiumAccess: isPremSign });
    }

    state.user.name = record.name;
    state.user.phone = record.phone || '';
    state.user.email = record.email;
    state.user.rank = record.rank || 'Learner';
    state.user.dept = record.dept || '';
    state.user.location = record.location || '';
    state.user.verified = true;
    state.user.honorableGranted = isHonSign;
    state.user.premiumAccess = isPremSign;
    state.user.membership = isHonSign ? 'Honorable Premium' : (isPremSign ? 'Monthly Premium' : 'Free Member');
    state.user.coins = typeof record.coins === 'number' ? record.coins : 0;
    state.user.credits = typeof record.credits === 'number' ? record.credits : 0;
    state.user.points = typeof record.points === 'number' ? record.points : 0;
    state.user.trophies = typeof record.trophies === 'number' ? record.trophies : 0;
    state.user.streak = typeof record.streak === 'number' ? record.streak : 0;
    state.user.achievements = Array.isArray(record.achievements) ? record.achievements : [];
    state.user.certificates = Array.isArray(record.certificates) ? record.certificates : [];
    state.user.premiumDurationLabel = record.premiumDurationLabel || '';
    state.user.premiumPlanCode = record.premiumPlanCode || '';
    state.user.discountPct = typeof record.discountPct === 'number' ? record.discountPct : 0;
    state.user.customDiscounts = record.customDiscounts || {};
    state.user.termsAccepted = Boolean(record.termsAccepted);
    state.user.termsAcceptedAt = record.termsAcceptedAt || '';
    state.user.termsAcceptedLang = record.termsAcceptedLang || '';
    state.user.purchasedAt = record.purchasedAt || '';
    state.user.premiumExpiresAt = record.premiumExpiresAt || '';
    state.user.membershipExpiry = record.premiumExpiresAt || '';
    if (record.unlockedCourses && typeof record.unlockedCourses === 'object') {
      state.unlockedCourses = { ...state.unlockedCourses, ...record.unlockedCourses };
    }
    if (record.unlockedReports && typeof record.unlockedReports === 'object') {
      state.user.unlockedReports = { ...(state.user.unlockedReports || {}), ...record.unlockedReports };
    }
    if (typeof saveState === 'function') saveState(rememberDevice !== false);
    if (typeof showAuthScreen === 'function') showAuthScreen('agreement');
  }

  async function handleGoogleLogin(btn) {
    const origText = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = isMM() ? 'Google ချိတ်နေပါသည်...' : 'Connecting to Google...'; }
    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await fbAuth.signInWithPopup(provider);
      clearBox('signin-error');
      notify(isMM() ? 'Google Sign-In အောင်မြင်ပါပြီ!' : 'Signed in with Google!', 'success');
      await enterRadMateWithVerifiedUser(cred.user, true);
    } catch (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) {
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        await fbAuth.signInWithRedirect(provider);
        return;
      }
      const msg = e && e.code === 'auth/popup-closed-by-user'
        ? (isMM() ? 'Google Sign-In ကို ပိတ်လိုက်ပါသည်။' : 'Google Sign-In cancelled.')
        : (isMM() ? 'Google Sign-In မအောင်မြင်ပါ: ' : 'Google Sign-In failed: ') + (e.message || e);
      setBoxMessage(document.getElementById('form-signin'), 'signin-error', msg, 'error');
      notify(msg, 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = origText; }
    }
  }

  window._rmResendVerifyEmail = async function () {
    const formSignin = document.getElementById('form-signin');
    try {
      if (fbAuth.currentUser) {
        await fbAuth.currentUser.sendEmailVerification();
        const okMsg = isMM()
          ? 'Verification link ကို Gmail (Spam folder ပါ) ဆီ ပြန်ပို့ပြီးပါပြီ။ Link နှိပ်အတည်ပြုပြီးမှ Sign In ပြန်ဝင်ပါ။'
          : 'Verification email resent! Please check your inbox/spam, click the link, then sign in again.';
        setBoxMessage(formSignin, 'signin-error', okMsg, 'success');
        notify(okMsg, 'success');
      } else {
        notify(isMM() ? 'အရင်ဆုံး Gmail နဲ့ Password ထည့်ပြီး Sign In နှိပ်ပါ။' : 'Please enter your email and password first.', 'warning');
      }
    } catch (e) {
      notify('Error: ' + (e.message || e), 'error');
    }
  };

  function makeGoogleBtn(id) {
    const wrap = document.createElement('div');
    wrap.id = id + '-wrap';
    wrap.className = 'space-y-2.5 pb-2';
    wrap.innerHTML = `
      <button type="button" id="${id}" class="w-full py-2.5 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-sm shadow-sm flex items-center justify-center gap-2.5 transition">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.9z"/>
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
          <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z"/>
        </svg>
        <span>Continue with Google (Recommended)</span>
      </button>
      <div class="flex items-center gap-2 text-[11px] font-semibold text-slate-400">
        <div class="flex-1 h-px bg-slate-200"></div>
        <span>OR VERIFIED EMAIL</span>
        <div class="flex-1 h-px bg-slate-200"></div>
      </div>
    `;
    const btn = wrap.querySelector('#' + id);
    btn.addEventListener('click', () => handleGoogleLogin(btn));
    return wrap;
  }

  function installBridge() {
    installAdmin2LayerModal();
    setTimeout(installAdmin2LayerModal, 500);

    const formSignin = document.getElementById('form-signin');
    const formSignup = document.getElementById('form-signup');
    const forgotBtn = document.getElementById('btn-forgot-pw');

    if (formSignin && !document.getElementById('rm-google-signin-btn')) {
      formSignin.prepend(makeGoogleBtn('rm-google-signin-btn'));
      const userLbl = formSignin.querySelector('label');
      if (userLbl && userLbl.textContent.includes('Username')) {
        userLbl.textContent = 'Verified Email (Gmail)';
      }
      const userInput = document.getElementById('signin-username');
      if (userInput) {
        userInput.type = 'email';
        userInput.placeholder = 'name@gmail.com';
      }
    }

    if (formSignup && !document.getElementById('rm-google-signup-btn')) {
      formSignup.prepend(makeGoogleBtn('rm-google-signup-btn'));
      const pwInput = document.getElementById('signup-password');
      if (pwInput) {
        pwInput.minLength = 6;
        pwInput.placeholder = 'Minimum 6 characters';
      }
    }

    if (formSignup) {
      formSignup.addEventListener('submit', async (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();

        const name = (document.getElementById('signup-name')?.value || '').trim();
        const phone = (document.getElementById('signup-phone')?.value || '').trim();
        const email = (document.getElementById('signup-email')?.value || '').trim().toLowerCase();
        const password = document.getElementById('signup-password')?.value || '';
        const rank = (document.getElementById('signup-rank')?.value || 'Learner');
        const dept = (document.getElementById('signup-dept')?.value || '').trim();
        const location = (document.getElementById('signup-location')?.value || '').trim();

        const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
        if (!emailOk) {
          setBoxMessage(formSignup, 'signup-error',
            isMM() ? 'မှန်ကန်သော email အစစ်အမှန်ကိုသာ ရိုက်ထည့်ပါ (သို့မဟုတ် Continue with Google သုံးပါ)။' : 'Please enter a valid real email address (or use Continue with Google).',
            'error');
          return;
        }
        if (password.length < 6) {
          setBoxMessage(formSignup, 'signup-error',
            isMM() ? 'Password ကို အနည်းဆုံး ၆ လုံး ထည့်ပေးပါ။' : 'Password must be at least 6 characters.',
            'error');
          return;
        }

        const submitBtn = formSignup.querySelector('button[type="submit"]');
        const oldTxt = submitBtn ? submitBtn.textContent : '';
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = isMM() ? 'စစ်ဆေးနေပါသည်...' : 'Creating account...'; }

        try {
          savePendingProfile({ name, phone, email, rank, dept, location });
          const cred = await fbAuth.createUserWithEmailAndPassword(email, password);
          await cred.user.sendEmailVerification();
          await fbAuth.signOut();
          clearBox('signup-error');
          formSignup.reset();
          const tabSignin = document.getElementById('tab-signin');
          if (tabSignin) tabSignin.click();
          const siUser = document.getElementById('signin-username');
          const siPw = document.getElementById('signin-password');
          if (siUser) siUser.value = email;
          if (siPw) siPw.value = '';
          const okText = isMM()
            ? `Verification link ကို <strong>${email}</strong> ဆီ ပို့လိုက်ပါပြီ။ Gmail (Spam folder ပါ) ဖွင့်ပြီး link နှိပ်အတည်ပြုပြီးမှ Sign In ဝင်ပါ။`
            : `Verification link sent to <strong>${email}</strong>. Open your Gmail (check Spam too), click the link, then Sign In.`;
          setBoxMessage(formSignin, 'signin-error', okText, 'success');
          notify(isMM() ? 'Verification email ပို့ပြီးပါပြီ! Gmail စစ်ပါ။' : 'Verification email sent! Check your Gmail.', 'success');
        } catch (err) {
          const msg = err && err.code === 'auth/email-already-in-use'
            ? (isMM() ? 'ဒီ email နဲ့ အကောင့်ဖွင့်ပြီးသားပါ။ Sign In tab မှ ဝင်ပါ (သို့မဟုတ် Google Sign-In သုံးပါ)။' : 'This email is already registered. Please Sign In instead.')
            : (err.message || String(err));
          setBoxMessage(formSignup, 'signup-error', msg, 'error');
          notify(msg, 'error');
        } finally {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = oldTxt; }
        }
      }, true);
    }

    if (formSignin) {
      formSignin.addEventListener('submit', async (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();

        const email = (document.getElementById('signin-username')?.value || '').trim().toLowerCase();
        const password = document.getElementById('signin-password')?.value || '';
        const rec = !!(document.getElementById('signin-recognize')?.checked);

        if (!email || !email.includes('@')) {
          setBoxMessage(formSignin, 'signin-error',
            isMM() ? 'Verified Email အစစ်အမှန် (သို့မဟုတ် Continue with Google) နဲ့သာ ဝင်လို့ရပါသည်။' : 'Please sign in with your verified email address (or Continue with Google).',
            'error');
          return;
        }

        const submitBtn = formSignin.querySelector('button[type="submit"]');
        const oldTxt = submitBtn ? submitBtn.textContent : '';
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = isMM() ? 'စစ်ဆေးနေပါသည်...' : 'Signing in...'; }

        try {
          const cred = await fbAuth.signInWithEmailAndPassword(email, password);
          await cred.user.reload();
          if (!cred.user.emailVerified) {
            const warnHtml = (isMM()
              ? 'ဒီ email ကို မအတည်ပြုရသေးပါ။ Gmail (Spam ပါ) ထဲက verification link ကို အရင်နှိပ်ပြီးမှ Sign In ဝင်ပါ။ '
              : 'Your email is not verified yet. Please click the verification link in your Gmail (check Spam too) first. ') +
              '<button type="button" onclick="window._rmResendVerifyEmail()" class="underline font-extrabold text-amber-900 ml-1">Resend link</button>';
            setBoxMessage(formSignin, 'signin-error', warnHtml, 'warn');
            notify(isMM() ? 'Email မအတည်ပြုရသေးပါ။ Gmail စစ်ပါ။' : 'Please verify your email first.', 'warning');
            return;
          }
          clearBox('signin-error');
          await enterRadMateWithVerifiedUser(cred.user, rec);
        } catch (err) {
          const code = err && err.code;
          let msg;
          if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
            msg = isMM()
              ? 'Email သို့မဟုတ် Password မှားနေပါသည်။ အကောင့်အသစ်ဆိုရင် Sign up အရင်လုပ်ပါ (သို့မဟုတ် Google နဲ့ ဝင်ပါ)။'
              : 'Invalid email or password. Sign up first (or use Continue with Google).';
          } else if (code === 'auth/too-many-requests') {
            msg = isMM() ? 'ကြိုးစားမှု အကြိမ်များသွားပါတယ်။ ခဏစောင့်ပြီး ပြန်စမ်းပါ။' : 'Too many attempts. Please wait a moment and try again.';
          } else {
            msg = (err && err.message) || String(err);
          }
          setBoxMessage(formSignin, 'signin-error', msg, 'error');
          notify(msg, 'error');
        } finally {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = oldTxt; }
        }
      }, true);
    }

    if (forgotBtn) {
      forgotBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        const email = (document.getElementById('signin-username')?.value || '').trim().toLowerCase();
        if (!email || !email.includes('@')) {
          notify(isMM() ? 'Password ပြန်ယူဖို့ Gmail အရင်ထည့်ပါ။' : 'Enter your email address first.', 'warning');
          return;
        }
        try {
          await fbAuth.sendPasswordResetEmail(email);
          notify(isMM() ? 'Password reset link ကို Gmail ဆီ ပို့ပြီးပါပြီ။' : 'Password reset link sent to your email.', 'success');
          setBoxMessage(formSignin, 'signin-error',
            isMM() ? `Password reset link ကို <strong>${email}</strong> ဆီ ပို့ပြီးပါပြီ။ Gmail စစ်ပါ။` : `Password reset email sent to <strong>${email}</strong>.`,
            'success');
        } catch (err) {
          notify('Error: ' + (err.message || err), 'error');
        }
      }, true);
    }

    fbAuth.getRedirectResult().then(async (res) => {
      if (res && res.user) {
        notify(isMM() ? 'Google Sign-In အောင်မြင်ပါပြီ!' : 'Signed in with Google!', 'success');
        await enterRadMateWithVerifiedUser(res.user, true);
      }
    }).catch((err) => {
      if (err && err.message) console.warn('[RadMate Auth redirect]', err.message);
    });
  }

  
  window.assignClassicRoleFrame = function (frameId) {
    if (typeof state === 'undefined' || state.role !== 'admin') {
      notify('Admin only.', 'error');
      return;
    }
    const sel = document.getElementById('afp-user-select');
    const userKey = (sel ? sel.value : '').trim();
    const norm = v => String(v || '').trim().toLowerCase();
    const ukNorm = norm(userKey);
    const users = typeof getRegisteredUsers === 'function' ? getRegisteredUsers() : [];
    let u = users.find(x => norm(x.email) === ukNorm || norm(x.phone) === ukNorm || norm(x.name) === ukNorm);
    const isSelf = !userKey || (state.user && (norm(state.user.email) === ukNorm || norm(state.user.phone) === ukNorm || norm(state.user.name) === ukNorm));
    if (!u && isSelf) {
      u = { ...state.user };
      users.push(u);
    }
    if (u) {
      u.adminFrameChoice = frameId;
      u.assignedFrameId = 'default';
      u.defaultAvatarId = 'default';
      if (typeof saveRegisteredUser === 'function') {
        try { saveRegisteredUser(u); } catch (_) {}
      }
      if (typeof _saveRegisteredUsersSafe === 'function') {
        try { _saveRegisteredUsersSafe(users); } catch (_) {}
      }
    }
    if (isSelf && state.user) {
      state.user.adminFrameChoice = frameId;
      state.user.assignedFrameId = 'default';
      state.user.defaultAvatarId = 'default';
      if (typeof saveState === 'function') saveState(true);
    }
    notify('✅ Classic frame set to "' + frameId + '"!', 'success');
    if (typeof renderApp === 'function') renderApp();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installBridge);
  } else {
    installBridge();
  }
})();

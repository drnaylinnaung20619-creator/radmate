// RadMate v6.5.3 (r38) — Hardened Firebase Auth + Cloud-Locked 2-Layer Admin Security
// Layer 1: Must be signed in via Firebase with verified Founder Gmail.
// Layer 2: PBKDF2-SHA256 (120,000 iterations, random salt) stored in Firestore + cached locally.
//          Once set, the Admin Password is permanently locked across devices/browsers/incognito.
//          No arbitrary "New Password" setup when localStorage is empty or offline (fail-closed).
//          Resetting requires verified Founder re-auth + Recovery Confirmation Code (or Gmail reset link).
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
  const ADMIN_SEC_COL = 'radmate_admin_security';
  const ADMIN_SEC_DOC = 'config';
  const ADMIN_HASH_KEY_V2 = 'rm_admin_pw_pbkdf2_v2';
  const LEGACY_HASH_KEY_V1 = 'rm_admin_pw_sha256_v1';
  const ADMIN_LOCK_KEY = 'rm_admin_pw_lock_v2';
  const PBKDF2_ITERS = 120000;
  const MAX_FAILS = 5;
  const LOCK_MS = 5 * 60 * 1000; // 5 minutes lockout

  const isAdminEmail = (em) => ADMIN_EMAILS.includes(String(em || '').trim().toLowerCase());
  const isMM = () => (typeof state !== 'undefined' && state.lang === 'mm');
  const notify = (text, type) => {
    if (typeof showToast === 'function') showToast(text, type || 'info');
  };
  const escHtml = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  if (typeof firebase === 'undefined' || !firebase.auth) {
    console.warn('[RadMate Auth] Firebase SDK not loaded.');
    return;
  }
  if (!firebase.apps.length) {
    firebase.initializeApp(FIREBASE_CONFIG);
  }
  const fbAuth = firebase.auth();
  window._rmFbAuth = fbAuth;

  function getDb() {
    try {
      return (typeof firebase !== 'undefined' && firebase.firestore) ? firebase.firestore() : null;
    } catch (_) { return null; }
  }

  function bytesToHex(bytes) {
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function hexToBytes(hex) {
    const clean = String(hex || '').trim();
    const out = new Uint8Array(Math.floor(clean.length / 2));
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(clean.substr(i * 2, 2), 16);
    }
    return out;
  }

  function timingSafeEqualHex(a, b) {
    const sa = String(a || '');
    const sb = String(b || '');
    if (sa.length !== sb.length || !sa.length) return false;
    let diff = 0;
    for (let i = 0; i < sa.length; i++) {
      diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
    }
    return diff === 0;
  }

  async function sha256Hex(str) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(str)));
    return bytesToHex(new Uint8Array(buf));
  }

  async function pbkdf2Hex(secret, saltHex, iterations) {
    const enc = new TextEncoder();
    const keyMat = await crypto.subtle.importKey(
      'raw', enc.encode(String(secret)), { name: 'PBKDF2' }, false, ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: hexToBytes(saltHex),
        iterations: Number(iterations) || PBKDF2_ITERS,
        hash: 'SHA-256'
      },
      keyMat,
      256
    );
    return bytesToHex(new Uint8Array(bits));
  }

  function randomSaltHex(len) {
    const arr = new Uint8Array(len || 16);
    crypto.getRandomValues(arr);
    return bytesToHex(arr);
  }

  async function makePasswordRecord(plain) {
    const saltHex = randomSaltHex(16);
    const hashHex = await pbkdf2Hex(plain, saltHex, PBKDF2_ITERS);
    return { algo: 'PBKDF2-SHA256', iterations: PBKDF2_ITERS, saltHex, hashHex };
  }

  async function verifySecretAgainstRecord(plain, rec) {
    if (!rec) return false;
    if (rec.algo === 'PBKDF2-SHA256' && rec.saltHex && rec.hashHex) {
      const h = await pbkdf2Hex(plain, rec.saltHex, rec.iterations || PBKDF2_ITERS);
      return timingSafeEqualHex(h, rec.hashHex);
    }
    if (typeof rec.legacySha256 === 'string' && rec.legacySha256.length === 64) {
      const h = await sha256Hex(plain);
      return timingSafeEqualHex(h, rec.legacySha256);
    }
    return false;
  }

  // Brute-force lockout helpers
  function readLockState() {
    try {
      const raw = localStorage.getItem(ADMIN_LOCK_KEY);
      if (raw) return JSON.parse(raw) || { fails: 0, lockedUntil: 0 };
    } catch (_) {}
    return { fails: 0, lockedUntil: 0 };
  }

  function writeLockState(st) {
    try { localStorage.setItem(ADMIN_LOCK_KEY, JSON.stringify(st)); } catch (_) {}
  }

  function getLockRemainingMs() {
    const st = readLockState();
    const rem = (Number(st.lockedUntil) || 0) - Date.now();
    return rem > 0 ? rem : 0;
  }

  function recordFailedAttempt() {
    const st = readLockState();
    const fails = (Number(st.fails) || 0) + 1;
    if (fails >= MAX_FAILS) {
      writeLockState({ fails: 0, lockedUntil: Date.now() + LOCK_MS });
      return { locked: true, remaining: LOCK_MS, left: 0 };
    }
    writeLockState({ fails, lockedUntil: 0 });
    return { locked: false, remaining: 0, left: MAX_FAILS - fails };
  }

  function resetLockState() {
    try { localStorage.removeItem(ADMIN_LOCK_KEY); } catch (_) {}
  }

  function readCachedRecord() {
    try {
      const raw = localStorage.getItem(ADMIN_HASH_KEY_V2);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.hashHex && parsed.saltHex) return parsed;
      }
    } catch (_) {}
    const legacy = localStorage.getItem(LEGACY_HASH_KEY_V1) || '';
    if (legacy && legacy.length === 64) {
      return { algo: 'LEGACY-SHA256', legacySha256: legacy };
    }
    return null;
  }

  function saveCachedRecord(rec) {
    try {
      if (rec && rec.hashHex && rec.saltHex) {
        localStorage.setItem(ADMIN_HASH_KEY_V2, JSON.stringify(rec));
        localStorage.removeItem(LEGACY_HASH_KEY_V1);
      }
    } catch (_) {}
  }

  // Returns { status: 'configured' | 'unconfigured' | 'offline_locked', record, remoteExists, hasRecoveryCode }
  async function loadAdminSecurityConfig() {
    const cached = readCachedRecord();
    const db = getDb();
    if (!db || !isVerifiedFounderSignedIn()) {
      return cached
        ? { status: 'configured', record: cached, remoteExists: false, hasRecoveryCode: false }
        : { status: 'offline_locked', record: null, remoteExists: false, hasRecoveryCode: false };
    }
    try {
      const snap = await db.collection(ADMIN_SEC_COL).doc(ADMIN_SEC_DOC).get();
      if (snap.exists) {
        const data = snap.data() || {};
        if (data.hashHex && data.saltHex) {
          const rec = {
            algo: data.algo || 'PBKDF2-SHA256',
            iterations: Number(data.iterations) || PBKDF2_ITERS,
            saltHex: data.saltHex,
            hashHex: data.hashHex,
            updatedAt: data.updatedAt || '',
            recoveryHashHex: data.recoveryHashHex || '',
            recoverySaltHex: data.recoverySaltHex || '',
            recoveryIterations: Number(data.recoveryIterations) || PBKDF2_ITERS
          };
          saveCachedRecord(rec);
          return {
            status: 'configured',
            record: rec,
            remoteExists: true,
            hasRecoveryCode: Boolean(rec.recoveryHashHex && rec.recoverySaltHex)
          };
        }
      }
      // Firestore responded cleanly and document does NOT exist yet.
      if (cached) {
        return { status: 'configured', record: cached, remoteExists: false, hasRecoveryCode: false };
      }
      return { status: 'unconfigured', record: null, remoteExists: false, hasRecoveryCode: false };
    } catch (_) {
      // Fail-closed: if Firestore cannot be reached and no local hash exists, DO NOT allow arbitrary setup!
      if (cached) {
        return { status: 'configured', record: cached, remoteExists: false, hasRecoveryCode: false };
      }
      return { status: 'offline_locked', record: null, remoteExists: false, hasRecoveryCode: false };
    }
  }

  async function saveAdminSecurityToFirestore(rec) {
    const db = getDb();
    if (!db || !isVerifiedFounderSignedIn()) return { ok: false, error: 'Database unavailable or unauthorized.' };
    try {
      const u = fbAuth.currentUser;
      await db.collection(ADMIN_SEC_COL).doc(ADMIN_SEC_DOC).set({
        algo: rec.algo || 'PBKDF2-SHA256',
        iterations: Number(rec.iterations) || PBKDF2_ITERS,
        saltHex: rec.saltHex,
        hashHex: rec.hashHex,
        updatedAt: new Date().toISOString(),
        updatedBy: String(u.email || '').toLowerCase(),
        ...(rec.recoveryHashHex ? {
          recoveryHashHex: rec.recoveryHashHex,
          recoverySaltHex: rec.recoverySaltHex,
          recoveryIterations: Number(rec.recoveryIterations) || PBKDF2_ITERS
        } : {})
      }, { merge: true });
      saveCachedRecord(rec);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err && err.message) ? err.message : String(err) };
    }
  }

  function isVerifiedFounderSignedIn() {
    const u = fbAuth.currentUser;
    return !!(u && u.emailVerified && isAdminEmail(u.email));
  }

  function activateAdminMode(fbUser) {
    if (typeof state === 'undefined' || !state || !state.user) return;
    resetLockState();
    state.role = 'admin';
    state.user.role = 'admin';
    state.user.isAdmin = true;
    state.user.email = String(fbUser.email || '').toLowerCase();
    state.user.verified = true;
    state.user.name = state.user.name || 'Dr. NLA (Founder & Admin)';
    state.user.membership = 'Founder / Admin';
    state.user.premiumAccess = true;
    state.user.honorableGranted = true;
    window.__RM_ADMIN_SESSION_UNLOCKED__ = true;
    if (typeof saveState === 'function') saveState(true);
    if (typeof closeModal === 'function') closeModal();
    if (typeof renderApp === 'function' && state.authScreen === 'app') renderApp();
    notify(isMM() ? '🛡️ Admin Control ဖွင့်ပြီးပါပြီ!' : '🛡️ Admin Control unlocked!', 'success');
  }

  // Expose secure verifier for Maintenance Lock Screen and Security Modal
  window._rmVerifyAdminPasswordPlain = async function (plain) {
    if (!isVerifiedFounderSignedIn()) {
      return { ok: false, reason: isMM() ? 'Verified Founder Google Account ဖြင့် အရင် Sign In ဝင်ထားရပါမည်။' : 'Verified Founder Google Account required.' };
    }
    const rem = getLockRemainingMs();
    if (rem > 0) {
      const mins = Math.ceil(rem / 60000);
      return { ok: false, reason: isMM() ? `အကြိမ်များစွာ မှားယွင်းသဖြင့် ${mins} မိနစ် ပိတ်ထားပါသည်။` : `Too many failed attempts. Locked for ${mins} min.` };
    }
    const cfg = await loadAdminSecurityConfig();
    if (cfg.status !== 'configured' || !cfg.record) {
      return { ok: false, reason: isMM() ? 'Admin Password မသတ်မှတ်ရသေးပါ (သို့) Internet မရှိသဖြင့် စစ်ဆေး၍မရပါ။' : 'Admin Password is not configured or cannot be verified offline.' };
    }
    const matched = await verifySecretAgainstRecord(String(plain || '').trim(), cfg.record);
    if (!matched) {
      const st = recordFailedAttempt();
      if (st.locked) {
        return { ok: false, reason: isMM() ? '၅ ကြိမ် မှားယွင်းသဖြင့် ၅ မိနစ် ပိတ်လိုက်ပါသည်။' : '5 failed attempts. Locked for 5 minutes.' };
      }
      return { ok: false, reason: isMM() ? `Admin Password မှားနေပါသည်။ (${st.left} ကြိမ်ကျန်)` : `Incorrect Admin Password. (${st.left} attempts left)` };
    }
    // Transparently upgrade legacy SHA-256 to salted PBKDF2-SHA256 in Firestore
    if (cfg.record.algo === 'LEGACY-SHA256') {
      const upgraded = await makePasswordRecord(String(plain || '').trim());
      await saveAdminSecurityToFirestore(upgraded);
    }
    resetLockState();
    return { ok: true };
  };

  function installAdmin2LayerModal() {
    window.openFounderLoginModal = async function () {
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
      const safeEmail = escHtml(fbUser.email || '');

      openModal('🛡️ Admin Access Control', `
        <div class="py-6 text-center text-xs text-slate-600 font-semibold">
          ${isMM() ? '🔐 Admin Security အချက်အလက်ကို စစ်ဆေးနေပါသည်...' : '🔐 Checking Admin Security lock status...'}
        </div>
      `);

      const cfg = await loadAdminSecurityConfig();

      if (cfg.status === 'offline_locked') {
        openModal('🛡️ Admin Access Control (Locked)', `
          <div class="space-y-3 text-xs">
            <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold leading-relaxed">
              ${isMM()
                ? '⚠️ Internet/Firestore ချိတ်ဆက်မှု မရှိသဖြင့် Admin Password အခြေအနေကို စစ်ဆေး၍ မရပါ။ လုံခြုံရေးအရ Password အသစ် သတ်မှတ်ခွင့်ကို ပိတ်ထားပါသည်။ Internet ချိတ်ပြီး ပြန်စမ်းပါ။'
                : '⚠️ Could not verify Admin Password lock status from Cloud (Firestore). For security, creating a new password is blocked while offline. Please reconnect and retry.'}
            </div>
            <button type="button" onclick="window.openFounderLoginModal()" class="w-full py-2.5 rounded-xl bg-med-600 hover:bg-med-700 text-white font-bold">Retry Verification</button>
            <button type="button" onclick="if(typeof closeModal==='function')closeModal();" class="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">Close</button>
          </div>
        `);
        return;
      }

      if (cfg.status === 'unconfigured') {
        openModal('🛡️ Admin Access Control (Initial Setup)', `
          <form onsubmit="window._rmSetAdminPass(event)" class="space-y-3 text-xs">
            <p class="text-slate-600 leading-relaxed">
              ${isMM()
                ? 'Layer 1 အောင်မြင်ပါပြီ ✅ <strong>တစ်ကြိမ်သာ</strong> သတ်မှတ်ရမည့် <strong>Admin Password</strong> (အနည်းဆုံး ၈ လုံး) နှင့် <strong>6-digit Recovery Confirmation Code</strong> ကို သတ်မှတ်ပါ။ Cloud (Firestore) တွင် PBKDF2-SHA256 hash အဖြစ် လုံခြုံစွာ သော့ခတ်သိမ်းထားပါမည်။'
                : 'Layer 1 verified ✅ Set your one-time <strong>Admin Password</strong> (min 8 chars) and a <strong>6-digit Recovery Confirmation Code</strong>. Stored locked in Cloud (Firestore) as PBKDF2-SHA256 hashes.'}
            </p>
            <div class="p-2.5 rounded-xl bg-med-50 border border-med-200 text-med-800 font-bold">
              Verified Account: ${safeEmail}
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">New Admin Password (min 8 chars)</label>
              <input id="fl-new-code" type="password" minlength="8" autocomplete="new-password" required placeholder="Create strong Admin Password" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">Confirm Admin Password</label>
              <input id="fl-confirm-code" type="password" minlength="8" autocomplete="new-password" required placeholder="Re-enter Admin Password" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">6-digit Recovery Confirmation Code (Save safely!)</label>
              <input id="fl-recovery-code" type="password" pattern="\\d{6}" maxlength="6" inputmode="numeric" required placeholder="e.g. 6-digit code for password reset" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
              <p class="text-[11px] text-slate-500 mt-1">
                ${isMM() ? 'Password မေ့သွားပါက ဤ 6-digit Code ကို ထည့်သွင်းမှသာ Password အသစ် ပြင်ခွင့်ရှိပါမည်။' : 'Required to reset your Admin Password if forgotten.'}
              </p>
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-med-600 hover:bg-med-700 text-white font-bold">
              🔒 Lock Password &amp; Open Admin Control
            </button>
          </form>
        `);
        return;
      }

      const rem = getLockRemainingMs();
      const lockBanner = rem > 0
        ? `<div class="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-bold">🔒 ${isMM() ? `အကြိမ်များစွာ မှားယွင်းသဖြင့် ${Math.ceil(rem / 60000)} မိနစ် ပိတ်ထားပါသည်။` : `Locked for ${Math.ceil(rem / 60000)} min due to failed attempts.`}</div>`
        : '';

      openModal('🛡️ Admin Access Control', `
        <form onsubmit="verifyFounderPasscode(event)" class="space-y-3 text-xs">
          <p class="text-slate-600 leading-relaxed">
            ${isMM()
              ? '2-Layer Security 🔒 မူလသတ်မှတ်ထားသော <strong>Admin Password</strong> ကို ရိုက်ထည့်မှသာ Admin Control ဝင်ရောက်နိုင်ပါမည်။'
              : '2-Layer Security 🔒 Enter your original locked <strong>Admin Password</strong> to unlock Admin Tools.'}
          </p>
          ${lockBanner}
          <div class="p-2.5 rounded-xl bg-med-50 border border-med-200 text-med-800 font-bold">
            Verified Account: ${safeEmail}
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">Admin Password</label>
            <input id="fl-code" type="password" autocomplete="current-password" required ${rem > 0 ? 'disabled' : ''} placeholder="Enter Admin Password" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
          <button type="submit" ${rem > 0 ? 'disabled' : ''} class="w-full py-2.5 rounded-xl bg-med-600 hover:bg-med-700 disabled:opacity-50 text-white font-bold">
            Verify &amp; Open Admin Control
          </button>
          <button type="button" onclick="window._rmOpenForgotAdminPassModal()" class="w-full py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-semibold">
            ${isMM() ? 'Password မေ့သွားပါသလား? (Recovery Verification)' : 'Forgot Admin Password? (Recovery Verification)'}
          </button>
        </form>
      `);
    };

    window._rmSetAdminPass = async function (e) {
      e.preventDefault();
      if (!isVerifiedFounderSignedIn()) {
        notify('Verified Founder Google Account required.', 'error');
        return;
      }
      // Double-check Firestore to prevent overwriting an already-configured password
      const current = await loadAdminSecurityConfig();
      if (current.status === 'configured') {
        notify(isMM() ? 'Admin Password သတ်မှတ်ပြီးသားဖြစ်ပါသည်။ မူလ Password ဖြင့်သာ ဝင်ပါ။' : 'Admin Password is already set and locked.', 'error');
        window.openFounderLoginModal();
        return;
      }
      if (current.status === 'offline_locked') {
        notify(isMM() ? 'Internet/Firestore မချိတ်ထားသဖြင့် သိမ်းဆည်း၍ မရပါ။' : 'Cannot save while offline.', 'error');
        return;
      }
      const p1 = (document.getElementById('fl-new-code')?.value || '').trim();
      const p2 = (document.getElementById('fl-confirm-code')?.value || '').trim();
      const recCode = (document.getElementById('fl-recovery-code')?.value || '').trim();
      if (p1.length < 8) {
        notify(isMM() ? 'Password ကို အနည်းဆုံး ၈ လုံး ထားပါ။' : 'Password must be at least 8 characters.', 'error');
        return;
      }
      if (p1 !== p2) {
        notify(isMM() ? 'Password နှစ်ခု မတူပါ။' : 'Passwords do not match.', 'error');
        return;
      }
      if (!/^\d{6}$/.test(recCode)) {
        notify(isMM() ? 'Recovery Confirmation Code ကို ဂဏန်း ၆ လုံး အတိအကျ ထည့်ပါ။' : 'Recovery code must be exactly 6 digits.', 'error');
        return;
      }
      const pwRec = await makePasswordRecord(p1);
      const rcRec = await makePasswordRecord(recCode);
      const fullRec = {
        ...pwRec,
        recoveryHashHex: rcRec.hashHex,
        recoverySaltHex: rcRec.saltHex,
        recoveryIterations: rcRec.iterations
      };
      const saved = await saveAdminSecurityToFirestore(fullRec);
      if (!saved.ok) {
        notify((isMM() ? 'Cloud သို့ သိမ်းဆည်း၍ မရပါ: ' : 'Failed to lock password in Cloud: ') + (saved.error || ''), 'error');
        return;
      }
      activateAdminMode(fbAuth.currentUser);
    };

    window.verifyFounderPasscode = async function (e) {
      e.preventDefault();
      const code = (document.getElementById('fl-code')?.value || '').trim();
      const res = await window._rmVerifyAdminPasswordPlain(code);
      if (!res.ok) {
        notify(res.reason || 'Incorrect Admin Password!', 'error');
        if (getLockRemainingMs() > 0) window.openFounderLoginModal();
        return;
      }
      activateAdminMode(fbAuth.currentUser);
    };

    window._rmOpenForgotAdminPassModal = async function () {
      if (!isVerifiedFounderSignedIn()) {
        notify('Verified Founder Google Account required.', 'error');
        return;
      }
      const cfg = await loadAdminSecurityConfig();
      const hasRec = Boolean(cfg && cfg.hasRecoveryCode);
      const safeEmail = escHtml((fbAuth.currentUser && fbAuth.currentUser.email) || ADMIN_EMAILS[0]);
      openModal('🔑 Reset Admin Password (Verification)', `
        <form onsubmit="window._rmConfirmResetAdminPass(event)" class="space-y-3 text-xs">
          <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 leading-relaxed space-y-1">
            <div class="font-bold">⚠️ ${isMM() ? 'လုံခြုံရေး အတည်ပြုချက် လိုအပ်ပါသည်' : 'Security Verification Required'}</div>
            <p>${isMM()
              ? `Admin Password အသစ် ပြင်ရန် (၁) <strong>${safeEmail}</strong> သို့ Reset Email ပို့/အတည်ပြုခြင်း သို့မဟုတ် (၂) သတ်မှတ်ထားသော <strong>6-digit Recovery Confirmation Code</strong> ကို ရိုက်ထည့်ရပါမည်။`
              : `To reset your Admin Password, verify your Founder Gmail (${safeEmail}) and enter your <strong>6-digit Recovery Confirmation Code</strong>.`}</p>
          </div>
          <button type="button" onclick="window._rmSendAdminGmailReset()" class="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-bold">
            📧 Send Password Reset Link to ${safeEmail}
          </button>
          ${hasRec ? `
          <div>
            <label class="block font-bold text-slate-700 mb-1">6-digit Recovery Confirmation Code</label>
            <input id="fr-recovery-code" type="password" pattern="\\d{6}" maxlength="6" inputmode="numeric" required placeholder="Enter 6-digit code" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">New Admin Password (min 8 chars)</label>
            <input id="fr-new-pass" type="password" minlength="8" autocomplete="new-password" required placeholder="New strong password" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">Confirm New Password</label>
            <input id="fr-confirm-pass" type="password" minlength="8" autocomplete="new-password" required placeholder="Re-enter new password" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-med-600 hover:bg-med-700 text-white font-bold">
            Verify Code &amp; Update Admin Password
          </button>
          ` : `
          <div class="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold leading-relaxed">
            ${isMM()
              ? 'Recovery Code မသတ်မှတ်ရသေးပါ။ Password အသစ် ပြင်ခွင့်မပြုမီ Firebase Console → Firestore (<code>radmate_admin_security/config</code>) မှ Admin ကိုယ်တိုင် အတည်ပြု ဖျက်သိမ်းပြီးမှ Setup ပြန်လုပ်နိုင်ပါသည်။'
              : 'No Recovery Confirmation Code is configured yet. For security, an unauthorized reset is blocked. To recover, remove <code>radmate_admin_security/config</code> directly inside your private Firebase Console.'}
          </div>
          `}
          <button type="button" onclick="window.openFounderLoginModal()" class="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">← Back to Login</button>
        </form>
      `);
    };

    window._rmSendAdminGmailReset = async function () {
      try {
        await fbAuth.sendPasswordResetEmail(ADMIN_EMAILS[0]);
        notify(isMM() ? `📧 ${ADMIN_EMAILS[0]} သို့ Reset Email ပို့လိုက်ပါပြီ။` : `📧 Reset email sent to ${ADMIN_EMAILS[0]}.`, 'success');
      } catch (err) {
        notify('Email reset failed: ' + (err && err.message ? err.message : err), 'error');
      }
    };

    window._rmConfirmResetAdminPass = async function (e) {
      e.preventDefault();
      if (!isVerifiedFounderSignedIn()) {
        notify('Verified Founder Google Account required.', 'error');
        return;
      }
      const rem = getLockRemainingMs();
      if (rem > 0) {
        notify(isMM() ? `${Math.ceil(rem / 60000)} မိနစ် စောင့်ပြီးမှ ပြန်စမ်းပါ။` : `Locked for ${Math.ceil(rem / 60000)} min.`, 'error');
        return;
      }
      const recCode = (document.getElementById('fr-recovery-code')?.value || '').trim();
      const p1 = (document.getElementById('fr-new-pass')?.value || '').trim();
      const p2 = (document.getElementById('fr-confirm-pass')?.value || '').trim();
      if (p1.length < 8 || p1 !== p2) {
        notify(isMM() ? 'Password အနည်းဆုံး ၈ လုံး ထားပြီး နှစ်ခုတူအောင် ရိုက်ထည့်ပါ။' : 'Passwords must match and be at least 8 characters.', 'error');
        return;
      }
      const cfg = await loadAdminSecurityConfig();
      if (!cfg.hasRecoveryCode || !cfg.record) {
        notify('Recovery Code not configured.', 'error');
        return;
      }
      const okRec = await verifySecretAgainstRecord(recCode, {
        algo: 'PBKDF2-SHA256',
        iterations: cfg.record.recoveryIterations || PBKDF2_ITERS,
        saltHex: cfg.record.recoverySaltHex,
        hashHex: cfg.record.recoveryHashHex
      });
      if (!okRec) {
        const st = recordFailedAttempt();
        notify(st.locked
          ? (isMM() ? 'Recovery Code ၅ ကြိမ် မှားသဖြင့် ၅ မိနစ် ပိတ်လိုက်ပါသည်။' : 'Locked for 5 min.')
          : (isMM() ? `Recovery Code မှားနေပါသည်။ (${st.left} ကြိမ်ကျန်)` : `Incorrect Recovery Code. (${st.left} left)`), 'error');
        return;
      }
      // Require fresh Google re-authentication with verified Founder account
      try {
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        const cred = await fbAuth.signInWithPopup(provider);
        if (!cred || !cred.user || !cred.user.emailVerified || !isAdminEmail(cred.user.email)) {
          notify('Not authorized Founder Gmail.', 'error');
          return;
        }
      } catch (err) {
        notify('Google re-verification cancelled or failed.', 'error');
        return;
      }
      const newPwRec = await makePasswordRecord(p1);
      const saved = await saveAdminSecurityToFirestore({
        ...newPwRec,
        recoveryHashHex: cfg.record.recoveryHashHex,
        recoverySaltHex: cfg.record.recoverySaltHex,
        recoveryIterations: cfg.record.recoveryIterations || PBKDF2_ITERS
      });
      if (!saved.ok) {
        notify('Failed to update Admin Password: ' + (saved.error || ''), 'error');
        return;
      }
      activateAdminMode(fbAuth.currentUser);
      notify(isMM() ? '✅ Admin Password အသစ်ကို လုံခြုံစွာ ပြောင်းလဲပြီးပါပြီ။' : '✅ Admin Password updated securely!', 'success');
    };

    window.openFounderSecurityModal = function () {
      if (typeof state === 'undefined' || state.role !== 'admin' || !isVerifiedFounderSignedIn()) {
        notify('Admin access required.', 'error');
        return;
      }
      openModal('🔑 Founder Security Settings', `
        <form onsubmit="window._rmChangeAdminSecurity(event)" class="space-y-3 text-xs">
          <div class="p-2.5 rounded-xl bg-med-50 border border-med-200 text-med-800 font-semibold leading-relaxed">
            ${isMM() ? 'လုံခြုံရေးအရ မူလ Password ကို ရိုက်ထည့်မှသာ Password သို့မဟုတ် Recovery Code ပြောင်းလဲနိုင်ပါမည်။' : 'Enter your current Admin Password to update your password or 6-digit recovery code.'}
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">Current Admin Password</label>
            <input id="fs-curr-code" type="password" required placeholder="Enter current password" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">New Admin Password (leave blank to keep current)</label>
            <input id="fs-new-code" type="password" minlength="8" autocomplete="new-password" placeholder="Min 8 chars" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">New 6-digit Recovery Code (leave blank to keep current)</label>
            <input id="fs-new-rec" type="password" pattern="\\d{6}" maxlength="6" inputmode="numeric" placeholder="Optional 6-digit code" class="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-med-600 hover:bg-med-700 text-white font-bold">Update Admin Security</button>
        </form>
      `);
    };

    window._rmChangeAdminSecurity = async function (e) {
      e.preventDefault();
      if (!isVerifiedFounderSignedIn()) return;
      const curr = (document.getElementById('fs-curr-code')?.value || '').trim();
      const newPw = (document.getElementById('fs-new-code')?.value || '').trim();
      const newRec = (document.getElementById('fs-new-rec')?.value || '').trim();
      const ver = await window._rmVerifyAdminPasswordPlain(curr);
      if (!ver.ok) {
        notify(ver.reason || 'Current password incorrect.', 'error');
        return;
      }
      if (!newPw && !newRec) {
        notify(isMM() ? 'ပြောင်းလဲလိုသော အချက်အလက်ကို ထည့်ပါ။' : 'Nothing to update.', 'info');
        return;
      }
      const cfg = await loadAdminSecurityConfig();
      let payload = {
        algo: (cfg.record && cfg.record.algo) || 'PBKDF2-SHA256',
        iterations: (cfg.record && cfg.record.iterations) || PBKDF2_ITERS,
        saltHex: cfg.record && cfg.record.saltHex,
        hashHex: cfg.record && cfg.record.hashHex,
        recoveryHashHex: (cfg.record && cfg.record.recoveryHashHex) || '',
        recoverySaltHex: (cfg.record && cfg.record.recoverySaltHex) || '',
        recoveryIterations: (cfg.record && cfg.record.recoveryIterations) || PBKDF2_ITERS
      };
      if (newPw) {
        if (newPw.length < 8) { notify('New password must be at least 8 characters.', 'error'); return; }
        const pr = await makePasswordRecord(newPw);
        payload = { ...payload, ...pr };
      }
      if (newRec) {
        if (!/^\d{6}$/.test(newRec)) { notify('Recovery code must be exactly 6 digits.', 'error'); return; }
        const rr = await makePasswordRecord(newRec);
        payload.recoveryHashHex = rr.hashHex;
        payload.recoverySaltHex = rr.saltHex;
        payload.recoveryIterations = rr.iterations;
      }
      const saved = await saveAdminSecurityToFirestore(payload);
      if (!saved.ok) {
        notify('Update failed: ' + (saved.error || ''), 'error');
        return;
      }
      if (typeof closeModal === 'function') closeModal();
      notify(isMM() ? '✅ Admin Security Settings ပြောင်းလဲပြီးပါပြီ။' : '✅ Admin Security Settings updated!', 'success');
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
          try { if (typeof window.rmLogSecurityEvent === 'function') window.rmLogSecurityEvent(code === 'auth/too-many-requests' ? 'LOGIN_TOO_MANY' : 'LOGIN_FAIL', 'Sign-in failed (' + (code || 'unknown') + ')', { email: email || '' }); } catch (_) {}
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

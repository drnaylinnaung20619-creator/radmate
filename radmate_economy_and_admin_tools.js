// RadMate v6.4.1 — Admin Economy, Consultation Coin Meter, Device Report, Gold Coin Pricing & Pro Access 3-Choice Gate
(function () {
  const RATE_KEY = 'rm_gold_coin_rate_mmk_v1';
  const CALC_MAP_KEY = 'rm_calc_access_map_v1';
  const CALC_PASSES_KEY = 'rm_calc_passes_v1';
  const DEV_REPORTS_KEY = 'rm_device_reports_v1';
  const ADMIN_EMAIL = 'dr.naylinnaung20619@gmail.com';

  const DEFAULT_CALC_ITEMS = [
    'eGFR (CKD-EPI)', 'Contrast Dose (kg/lb)', 'Organ / Lesion Volume',
    'Adrenal Washout (APW/RPW)', 'RECIST 1.1', 'BI-RADS / TI-RADS / PI-RADS / LI-RADS',
    'Bosniak Cyst Classification', 'TNM Staging (16 Cancers)', 'ASPECTS Score',
    'Wells PE / DVT Score', 'Fleischner Nodule Guideline', 'CT Radiation Dose (DLP→mSv)'
  ];

  function isVerifiedAdmin() {
    try {
      const u = (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth().currentUser : null;
      return !!(typeof state !== 'undefined' && state.role === 'admin' && u && u.emailVerified && String(u.email || '').toLowerCase() === ADMIN_EMAIL);
    } catch (_) { return false; }
  }

  function isUserPremiumOrAdmin() {
    try {
      if (typeof state === 'undefined') return false;
      return !!(
        state.role === 'admin' ||
        state.role === 'paid' ||
        state.isPremium ||
        (state.user && (state.user.isPremium || state.user.premiumAccess || state.user.honorableGranted))
      );
    } catch (_) { return false; }
  }

  function getGoldCoinRateMMK() {
    const raw = Number(localStorage.getItem(RATE_KEY));
    return (Number.isFinite(raw) && raw > 0) ? raw : 100;
  }

  function setGoldCoinRateMMK(rate) {
    if (!isVerifiedAdmin()) { alert('Admin only setting.'); return false; }
    const n = Number(rate);
    if (!Number.isFinite(n) || n <= 0) { alert('Please enter a valid positive MMK rate.'); return false; }
    localStorage.setItem(RATE_KEY, String(Math.round(n)));
    try {
      document.querySelectorAll('[data-rm-coin-rate-badge]').forEach(el => {
        el.textContent = `1 Gold Coin = ${Math.round(n).toLocaleString()} MMK`;
      });
    } catch (_) {}
    return true;
  }

  function mmkToGoldCoins(mmk) {
    return Math.ceil(Number(mmk || 0) / getGoldCoinRateMMK());
  }

  function fmtGoldCoinPrice(mmk) {
    return `${mmkToGoldCoins(mmk).toLocaleString()} Gold Coins`;
  }

  function getUserCoins() {
    try { return Number((state && state.user && state.user.coins) || 0); } catch (_) { return 0; }
  }
  function getUserCredits() {
    try { return Number((state && state.user && state.user.credits) || 0); } catch (_) { return 0; }
  }
  function getCalcPasses() {
    return Math.max(0, parseInt(localStorage.getItem(CALC_PASSES_KEY) || '0', 10) || 0);
  }
  function setCalcPasses(n) {
    localStorage.setItem(CALC_PASSES_KEY, String(Math.max(0, parseInt(n, 10) || 0)));
  }

  function getCalcAccessMap() {
    try { return JSON.parse(localStorage.getItem(CALC_MAP_KEY) || '{}') || {}; } catch (_) { return {}; }
  }
  function setCalcAccess(name, tier) {
    if (!isVerifiedAdmin()) return;
    const map = getCalcAccessMap();
    map[name] = (tier === 'premium') ? 'premium' : 'free';
    localStorage.setItem(CALC_MAP_KEY, JSON.stringify(map));
  }

  function getDeviceReports() {
    try { return JSON.parse(localStorage.getItem(DEV_REPORTS_KEY) || '[]') || []; } catch (_) { return []; }
  }
  function reportDeviceToAdmin(deviceLabel, reason) {
    const list = getDeviceReports();
    const userEmail = (typeof state !== 'undefined' && state.user && state.user.email) ? state.user.email : 'Unknown';
    list.unshift({
      id: 'rep_' + Date.now(),
      email: userEmail,
      device: deviceLabel || 'Unknown device',
      reason: reason || 'User requested device removal',
      reportedAt: new Date().toLocaleString()
    });
    localStorage.setItem(DEV_REPORTS_KEY, JSON.stringify(list.slice(0, 50)));
    if (typeof showToast === 'function') showToast('🚩 Reported to Admin! Admin will review & remove this device.', 'success');
    else alert('Reported to Admin! Admin will review and remove this device.');
  }

  function closeChooser() {
    const ov = document.getElementById('rm-pro-chooser-modal');
    if (ov) ov.remove();
  }

  function navToMarketSection(kind) {
    closeChooser();
    if (kind === 'coins' && typeof window.goToMarketCoins === 'function') {
      window.goToMarketCoins();
    } else if (typeof window.goToMarketPremium === 'function') {
      window.goToMarketPremium();
    } else if (typeof switchTab === 'function') {
      switchTab('marketplace');
    }
  }

  // 3-Choice Paywall for Pro Calculators / 2-Choice for other Pro features
  function openProAccessChooser(featureName, kind, onAllow) {
    if (isUserPremiumOrAdmin()) {
      if (typeof onAllow === 'function') onAllow();
      return true;
    }

    const isCalc = (kind === 'calculator');
    const coins = getUserCoins();
    const credits = getUserCredits();
    const passes = getCalcPasses();

    // If user already has remaining Gold-Coin calculator passes, consume 1 and allow immediately
    if (isCalc && passes > 0 && typeof onAllow === 'function') {
      setCalcPasses(passes - 1);
      if (typeof showToast === 'function') showToast(`🪙 Used 1 Pro Calc pass (${passes - 1} left)`, 'info');
      onAllow();
      return true;
    }

    closeChooser();
    const ov = document.createElement('div');
    ov.id = 'rm-pro-chooser-modal';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483550;background:rgba(15,23,42,0.78);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;';

    const title = isCalc ? `🧮 Pro Calculator Access` : `👑 Unlock Pro Feature`;
    const sub = featureName
      ? `Choose how you want to unlock <strong>${String(featureName).replace(/</g, '&lt;')}</strong>:`
      : 'Choose how you want to unlock this Pro feature:';

    const creditRow = isCalc ? `
      <button id="pc-credit" style="text-align:left;padding:13px 14px;border-radius:14px;border:2px solid ${credits >= 20 ? '#38bdf8' : '#cbd5e1'};background:${credits >= 20 ? '#f0f9ff' : '#f8fafc'};cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <div style="font-size:13.5px;font-weight:900;color:#0c4a6e;">⚡ Use Credits (20 Credits / 1 calculation)</div>
          <div style="font-size:11.5px;color:#475569;margin-top:2px;">Your Credit Balance: <strong>${credits.toLocaleString()} Credits</strong> ${credits < 20 ? '• Insufficient — buy Gold Coins or Premium' : '• Ready to use'}</div>
        </div>
        <span style="font-weight:900;color:#0284c7;font-size:16px;">→</span>
      </button>
    ` : '';

    ov.innerHTML = `
      <div style="background:#fff;border-radius:24px;max-width:460px;width:100%;padding:22px;box-shadow:0 24px 64px rgba(0,0,0,0.4);color:#0f172a;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h3 style="margin:0;font-size:17px;font-weight:900;">${title}</h3>
          <button id="pc-close" style="border:none;background:#f1f5f9;border-radius:10px;padding:6px 10px;font-weight:800;cursor:pointer;">✕</button>
        </div>
        <p style="font-size:12.5px;color:#475569;margin:0 0 14px;line-height:1.5;">${sub}</p>
        <div style="display:grid;gap:10px;">
          <button id="pc-premium" style="text-align:left;padding:13px 14px;border-radius:14px;border:2px solid #f59e0b;background:linear-gradient(90deg,#fffbeb,#fef3c7);cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div>
              <div style="font-size:13.5px;font-weight:900;color:#92400e;">👑 Buy Premium Membership</div>
              <div style="font-size:11.5px;color:#78350f;margin-top:2px;">Unlimited access to all Pro Calculators &amp; features</div>
            </div>
            <span style="font-weight:900;color:#b45309;font-size:16px;">→</span>
          </button>

          <button id="pc-coins" style="text-align:left;padding:13px 14px;border-radius:14px;border:2px solid #10b981;background:#ecfdf5;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div>
              <div style="font-size:13.5px;font-weight:900;color:#065f46;">🪙 ${isCalc ? 'Use / Buy Gold Coins (1 Coin = 5 calculations)' : 'Buy Gold Coins'}</div>
              <div style="font-size:11.5px;color:#047857;margin-top:2px;">Your Gold Coins: <strong>${coins.toLocaleString()} Coins</strong>${isCalc ? ` • Calc passes left: <strong>${passes}</strong>` : ''}</div>
            </div>
            <span style="font-weight:900;color:#059669;font-size:16px;">→</span>
          </button>

          ${creditRow}
        </div>
        <div id="pc-msg" style="margin-top:10px;font-size:12px;color:#be123c;font-weight:700;display:none;"></div>
      </div>
    `;
    document.body.appendChild(ov);

    document.getElementById('pc-close').onclick = closeChooser;
    document.getElementById('pc-premium').onclick = () => navToMarketSection('premium');
    document.getElementById('pc-coins').onclick = () => {
      if (isCalc && coins >= 1 && typeof onAllow === 'function') {
        state.user.coins = coins - 1;
        setCalcPasses(passes + 4); // 1 used right now + 4 remaining = 5 total
        if (typeof saveState === 'function') try { saveState(); } catch (_) {}
        closeChooser();
        if (typeof showToast === 'function') showToast('🪙 1 Gold Coin used → 5 Pro Calc uses unlocked (4 remaining)!', 'success');
        onAllow();
      } else {
        navToMarketSection('coins');
      }
    };
    const crBtn = document.getElementById('pc-credit');
    if (crBtn) {
      crBtn.onclick = () => {
        const msg = document.getElementById('pc-msg');
        if (credits >= 20 && typeof onAllow === 'function') {
          state.user.credits = credits - 20;
          if (typeof saveState === 'function') try { saveState(); } catch (_) {}
          closeChooser();
          if (typeof showToast === 'function') showToast(`⚡ 20 Credits used (${state.user.credits.toLocaleString()} Credits left)`, 'success');
          onAllow();
        } else if (credits >= 20) {
          closeChooser();
          if (typeof showToast === 'function') showToast(`⚡ You have ${credits.toLocaleString()} Credits (enough for ${Math.floor(credits / 20)} Pro calculations).`, 'info');
        } else if (msg) {
          msg.style.display = 'block';
          msg.innerHTML = `Credit balance: ${credits.toLocaleString()} (need 20 Credits per calculation). Please choose <strong>Gold Coin</strong> or <strong>Premium Membership</strong> above.`;
        }
      };
    }
    return false;
  }

  // #9: Online Consultation Billing Meter (First 3 min FREE -> 12 Gold Coins/min = 1 coin/5 sec)
  let _cTimer = null;
  function openConsultationBillingModal() {
    if (_cTimer) { clearInterval(_cTimer); _cTimer = null; }
    let elapsedSec = 0;
    let running = false;

    let ov = document.getElementById('rm-consult-modal');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'rm-consult-modal';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483500;background:rgba(15,23,42,0.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;';

    function render() {
      const freeSec = 180;
      const paidSec = Math.max(0, elapsedSec - freeSec);
      const coins = paidSec > 0 ? Math.ceil(paidSec / 5) : 0;
      const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
      const ss = String(elapsedSec % 60).padStart(2, '0');
      const freeLeft = Math.max(0, freeSec - elapsedSec);
      const flm = String(Math.floor(freeLeft / 60)).padStart(2, '0');
      const fls = String(freeLeft % 60).padStart(2, '0');
      const rate = getGoldCoinRateMMK();

      ov.innerHTML = `
        <div style="background:#fff;border-radius:24px;max-width:420px;width:100%;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,0.35);color:#0f172a;text-align:center;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 style="margin:0;font-size:16px;font-weight:900;">⏱️ Online Consultation Meter</h3>
            <button id="cm-close" style="border:none;background:#f1f5f9;border-radius:10px;padding:6px 10px;font-weight:800;cursor:pointer;">✕</button>
          </div>
          <p style="font-size:11px;color:#475569;margin:0 0 12px;">First <strong>3:00 FREE</strong> • After 3:00: <strong>12 Gold Coins / min</strong> (<strong>1 Coin / 5 sec</strong>)</p>
          <div style="padding:18px;border-radius:18px;background:${paidSec > 0 ? '#fef2f2' : '#ecfdf5'};border:2px solid ${paidSec > 0 ? '#fca5a5' : '#6ee7b7'};margin-bottom:12px;">
            <div style="font-size:38px;font-weight:900;font-family:ui-monospace,monospace;color:${paidSec > 0 ? '#b91c1c' : '#047857'};">${mm}:${ss}</div>
            <div style="font-size:12px;font-weight:700;margin-top:4px;color:#334155;">
              ${freeLeft > 0 ? `Free time left: ${flm}:${fls}` : `Paid time: ${paidSec}s`}
            </div>
            <div style="font-size:20px;font-weight:900;color:#b45309;margin-top:8px;">🪙 ${coins} Gold Coins</div>
            <div style="font-size:11px;color:#64748b;">(Rate: 1 Coin = ${rate.toLocaleString()} MMK)</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button id="cm-toggle" style="flex:1;padding:11px;border:none;border-radius:12px;background:${running ? '#f59e0b' : '#0f766e'};color:#fff;font-size:13px;font-weight:800;cursor:pointer;">${running ? '⏸ Pause' : '▶ Start'}</button>
            <button id="cm-reset" style="padding:11px 14px;border:none;border-radius:12px;background:#e2e8f0;color:#0f172a;font-size:13px;font-weight:800;cursor:pointer;">Reset</button>
          </div>
        </div>
      `;
      document.getElementById('cm-close').onclick = () => { if (_cTimer) clearInterval(_cTimer); _cTimer = null; ov.remove(); };
      document.getElementById('cm-reset').onclick = () => { running = false; elapsedSec = 0; if (_cTimer) clearInterval(_cTimer); _cTimer = null; render(); };
      document.getElementById('cm-toggle').onclick = () => {
        running = !running;
        if (running) {
          _cTimer = setInterval(() => { elapsedSec += 1; render(); }, 1000);
        } else {
          if (_cTimer) clearInterval(_cTimer);
          _cTimer = null;
        }
        render();
      };
    }
    document.body.appendChild(ov);
    render();
  }

  // Unified Admin Hub
  function openAdminEconomyHub(activeTab) {
    if (!isVerifiedAdmin()) { alert('Verified Founder Admin only.'); return; }
    const tab = activeTab || 'rate';
    let ov = document.getElementById('rm-admin-eco-modal');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'rm-admin-eco-modal';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483500;background:rgba(15,23,42,0.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;';

    const rate = getGoldCoinRateMMK();
    const map = getCalcAccessMap();
    const reports = getDeviceReports();

    let bodyHtml = '';
    if (tab === 'rate') {
      bodyHtml = `
        <div style="display:grid;gap:10px;font-size:12px;">
          <p style="margin:0;color:#475569;">Set the global conversion rate for <strong>1 Gold Coin</strong>. All dynamic coin equivalents update automatically.</p>
          <div style="display:flex;gap:8px;align-items:center;">
            <span style="font-weight:800;">1 Gold Coin =</span>
            <input id="ae-rate-inp" type="number" min="1" value="${rate}" style="flex:1;padding:10px;border:1px solid #cbd5e1;border-radius:10px;font-weight:800;" />
            <span style="font-weight:800;">MMK</span>
          </div>
          <button id="ae-rate-save" style="padding:10px;border:none;border-radius:12px;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;">💾 Save Global Coin Rate</button>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;font-size:11px;color:#334155;">
            Preview: 30,000 MMK = <strong>${Math.ceil(30000 / rate).toLocaleString()} Coins</strong> • 12 Coins/min = <strong>${(12 * rate).toLocaleString()} MMK/min</strong>
          </div>
        </div>
      `;
    } else if (tab === 'calcs') {
      bodyHtml = `
        <div style="display:grid;gap:6px;max-height:300px;overflow-y:auto;font-size:12px;">
          ${DEFAULT_CALC_ITEMS.map((name, i) => {
            const tier = map[name] || 'free';
            return `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;">
              <span style="font-weight:700;">${name}</span>
              <button data-ci="${i}" data-tier="${tier}" class="ae-calc-toggle" style="border:none;border-radius:999px;padding:5px 12px;font-size:11px;font-weight:800;cursor:pointer;background:${tier === 'premium' ? '#d97706' : '#059669'};color:#fff;">
                ${tier === 'premium' ? '👑 Premium' : '✅ Free'}
              </button>
            </div>`;
          }).join('')}
        </div>
      `;
    } else {
      bodyHtml = reports.length === 0
        ? `<p style="font-size:12px;color:#64748b;text-align:center;padding:24px 0;">No device removal reports yet.</p>`
        : `<div style="display:grid;gap:8px;max-height:300px;overflow-y:auto;font-size:12px;">
            ${reports.map(r => `<div style="padding:10px;border:1px solid #fecdd3;background:#fff1f2;border-radius:12px;">
              <div style="font-weight:800;color:#9f1239;">🚩 ${r.device}</div>
              <div style="font-size:11px;color:#475569;">User: ${r.email} • ${r.reportedAt}</div>
              <div style="font-size:11px;color:#334155;margin-top:2px;">${r.reason}</div>
            </div>`).join('')}
          </div>`;
    }

    const tabBtn = (id, label) => `<button data-tab="${id}" class="ae-tab-btn" style="flex:1;padding:8px 6px;border:none;border-radius:10px;font-size:11px;font-weight:800;cursor:pointer;background:${tab === id ? '#0f766e' : '#e2e8f0'};color:${tab === id ? '#fff' : '#334155'};">${label}</button>`;

    ov.innerHTML = `
      <div style="background:#fff;border-radius:24px;max-width:480px;width:100%;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,0.35);color:#0f172a;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 style="margin:0;font-size:16px;font-weight:900;">⚙️ Admin Economy &amp; Controls</h3>
          <button id="ae-close" style="border:none;background:#f1f5f9;border-radius:10px;padding:6px 10px;font-weight:800;cursor:pointer;">✕</button>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:14px;">
          ${tabBtn('rate', '🪙 Coin Rate')}
          ${tabBtn('calcs', '🧮 Calc Access')}
          ${tabBtn('devices', `🚩 Devices (${reports.length})`)}
        </div>
        ${bodyHtml}
      </div>
    `;
    document.body.appendChild(ov);
    document.getElementById('ae-close').onclick = () => ov.remove();
    ov.querySelectorAll('.ae-tab-btn').forEach(b => b.onclick = () => openAdminEconomyHub(b.dataset.tab));
    const saveBtn = document.getElementById('ae-rate-save');
    if (saveBtn) {
      saveBtn.onclick = () => {
        const val = document.getElementById('ae-rate-inp').value;
        if (setGoldCoinRateMMK(val)) {
          alert(`Saved! 1 Gold Coin = ${Number(val).toLocaleString()} MMK`);
          openAdminEconomyHub('rate');
        }
      };
    }
    ov.querySelectorAll('.ae-calc-toggle').forEach(b => {
      b.onclick = () => {
        const name = DEFAULT_CALC_ITEMS[Number(b.dataset.ci)];
        const next = b.dataset.tier === 'premium' ? 'free' : 'premium';
        setCalcAccess(name, next);
        openAdminEconomyHub('calcs');
      };
    });
  }

  function injectDeviceReportButtons() {
    document.querySelectorAll('div, p, span').forEach(el => {
      if (el.children.length === 0 && /Users cannot edit or remove devices/i.test(el.textContent || '')) {
        const parent = el.parentElement;
        if (parent && !parent.querySelector('.rm-report-dev-btn')) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'rm-report-dev-btn';
          btn.textContent = '🚩 Report Device to Admin';
          btn.style.cssText = 'margin-top:6px;padding:5px 10px;border:1px solid #fda4af;background:#fff1f2;color:#be123c;border-radius:8px;font-size:10px;font-weight:800;cursor:pointer;';
          btn.onclick = () => {
            const dev = navigator.userAgent.includes('Android') ? 'Android Device' : (navigator.userAgent.includes('Windows') ? 'Windows Laptop' : 'Browser Device');
            reportDeviceToAdmin(dev, 'Requested removal from Notifications / Profile');
          };
          parent.appendChild(btn);
        }
      }
    });
  }

  window.openAdminEconomyHub = openAdminEconomyHub;
  function ensureAdminEcoFab() {
    const old = document.getElementById('rm-admin-eco-fab');
    if (old) old.remove();
    return; // Moved cleanly into Admin Tool -> Economy, VIP & Player Ops
    const id = 'rm-admin-eco-fab';
    const existing = document.getElementById(id);
    if (!isVerifiedAdmin()) { if (existing) existing.remove(); return; }
    if (existing) return;
    const btn = document.createElement('button');
    btn.id = id;
    btn.type = 'button';
    btn.innerHTML = '⚙️ Coin Rate &amp; Admin Tools';
    btn.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147482000;background:#1e293b;color:#fef08a;border:2px solid #f5c542;border-radius:999px;padding:8px 14px;font-size:11px;font-weight:800;cursor:pointer;box-shadow:0 8px 24px rgba(15,23,42,0.35);';
    btn.onclick = () => openAdminEconomyHub('rate');
    document.body.appendChild(btn);
  }

  // Global helper so any "Unlock Pro" / "Upgrade to Premium" button inside dynamic modals routes cleanly to Market
  document.addEventListener('click', function (ev) {
    const btn = ev.target && ev.target.closest ? ev.target.closest('button, a') : null;
    if (!btn) return;
    if (btn.closest('#rm-pro-chooser-modal') || btn.closest('#rm-admin-eco-modal') || btn.closest('#rm-auto-quiz-overlay')) return;
    const txt = (btn.textContent || '').trim();
    const oc = btn.getAttribute('onclick') || '';
    if (oc.includes('goToMarketPremium') || oc.includes('goToMarketCoins') || oc.includes('openProAccessChooser')) return;
    if (/^(👑\s*)?(unlock\s+pro|upgrade\s+to\s+pro|unlock\s+premium|upgrade\s+premium)$/i.test(txt)) {
      ev.preventDefault();
      ev.stopPropagation();
      openProAccessChooser(txt, 'pro');
    } else if (/^buy\s+(gold\s+)?coins?$/i.test(txt)) {
      ev.preventDefault();
      ev.stopPropagation();
      navToMarketSection('coins');
    }
  }, true);

  window.getGoldCoinRateMMK = getGoldCoinRateMMK;
  window.setGoldCoinRateMMK = setGoldCoinRateMMK;
  window.mmkToGoldCoins = mmkToGoldCoins;
  window.fmtGoldCoinPrice = fmtGoldCoinPrice;
  window.getCalcAccessMap = getCalcAccessMap;
  window.isUserPremiumOrAdmin = isUserPremiumOrAdmin;
  window.openProAccessChooser = openProAccessChooser;
  window.reportDeviceToAdmin = reportDeviceToAdmin;
  window.openConsultationBillingModal = openConsultationBillingModal;
  window.openAdminEconomyHub = openAdminEconomyHub;

  setInterval(() => {
    ensureAdminEcoFab();
    injectDeviceReportButtons();
  }, 1800);
})();


// =========================================================================
// RadMate v6.4.2 — Per-Calculator 12-Hour Free Quota (3 AM + 3 PM, No Carry)
// + Unlock Pro Shield & Live Reset Countdown
// =========================================================================
(function () {
  const QUOTA_KEY = 'rm_calc_12h_quota_v1';
  const LIMIT_PER_WINDOW = 3;
  const BURST_MS = 20000; // 20s burst window so typing L/W/H counts as 1 calculation
  const _lastBurstByCalc = {};
  const _tempUnlockedByCalc = {}; // temporary unlock from Gold Coin / Credit pass

  function getWindowInfo(nowDate) {
    const d = nowDate || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const h = d.getHours();
    const isAM = h < 12;
    const winKey = `${y}-${m}-${day}_${isAM ? 'AM' : 'PM'}`;
    const label = isAM ? 'Morning (12:00 AM – 11:59 AM)' : 'Evening (12:00 PM – 11:59 PM)';
    const shortLabel = isAM ? 'AM' : 'PM';
    const nextReset = new Date(d.getTime());
    if (isAM) {
      nextReset.setHours(12, 0, 0, 0);
    } else {
      nextReset.setDate(nextReset.getDate() + 1);
      nextReset.setHours(0, 0, 0, 0);
    }
    const msLeft = Math.max(0, nextReset.getTime() - d.getTime());
    const hrsLeft = Math.floor(msLeft / 3600000);
    const minsLeft = Math.floor((msLeft % 3600000) / 60000);
    const secsLeft = Math.floor((msLeft % 60000) / 1000);
    const resetTimeStr = isAM ? '12:00 PM' : '12:00 AM';
    const countdownStr = `${hrsLeft}h ${String(minsLeft).padStart(2, '0')}m ${String(secsLeft).padStart(2, '0')}s`;
    return { winKey, label, shortLabel, resetTimeStr, countdownStr, isAM };
  }

  function loadQuotaStore() {
    try { return JSON.parse(localStorage.getItem(QUOTA_KEY) || '{}') || {}; } catch (_) { return {}; }
  }
  function saveQuotaStore(obj) {
    try { localStorage.setItem(QUOTA_KEY, JSON.stringify(obj)); } catch (_) {}
  }

  function getCalcQuota(calcKey) {
    const info = getWindowInfo();
    const store = loadQuotaStore();
    const rec = store[calcKey];
    if (!rec || rec.winKey !== info.winKey) {
      // Strictly no carry-over: fresh 0 used when window rotates
      return { calcKey, used: 0, left: LIMIT_PER_WINDOW, limit: LIMIT_PER_WINDOW, info };
    }
    const used = Math.max(0, Math.min(LIMIT_PER_WINDOW, Number(rec.used) || 0));
    return { calcKey, used, left: Math.max(0, LIMIT_PER_WINDOW - used), limit: LIMIT_PER_WINDOW, info };
  }

  function consumeCalcUse(calcKey, forceCount) {
    if (window.isUserPremiumOrAdmin && window.isUserPremiumOrAdmin()) return { allowed: true, unlimited: true };
    if (_tempUnlockedByCalc[calcKey] && Date.now() < _tempUnlockedByCalc[calcKey]) {
      return { allowed: true, paidPass: true };
    }
    const now = Date.now();
    if (!forceCount && _lastBurstByCalc[calcKey] && (now - _lastBurstByCalc[calcKey]) < BURST_MS) {
      return { allowed: true, sameBurst: true };
    }
    const q = getCalcQuota(calcKey);
    if (q.left <= 0) {
      return { allowed: false, quota: q };
    }
    const store = loadQuotaStore();
    store[calcKey] = { winKey: q.info.winKey, used: q.used + 1 };
    saveQuotaStore(store);
    _lastBurstByCalc[calcKey] = now;
    return { allowed: true, quota: getCalcQuota(calcKey) };
  }

  function findCalculatorCards() {
    // Only scan inside Workmate when calculator tab is visible
    if (typeof state === 'undefined' || state.authScreen !== 'app' || state.activeTab !== 'workmate') return [];
    if (state.workmateTool && state.workmateTool !== 'calculator') return [];
    const results = [];
    const seen = new Set();

    // Built-in calculators identified by oninput="computeX()"
    document.querySelectorAll('[oninput^="compute"]').forEach(inp => {
      const m = (inp.getAttribute('oninput') || '').match(/^(compute[A-Za-z0-9_]+)/);
      if (!m) return;
      const key = m[1];
      const card = inp.closest('.rounded-2xl, .glass-card, .border');
      if (!card || seen.has(card)) return;
      // Avoid wrapping the entire Workmate container
      if (card.querySelectorAll('[oninput^="compute"]').length > 6) return;
      seen.add(card);
      const heading = card.querySelector('h3, h4, .font-extrabold, .font-bold');
      const title = heading ? (heading.textContent || key).trim().slice(0, 60) : key;
      results.push({ el: card, key, title });
    });

    // Dynamic extra calculators from rad_calculators_pro.js
    document.querySelectorAll('#rm-extra-calcs-root > div, [data-calc-card], .rm-calc-card').forEach((card, idx) => {
      if (seen.has(card)) return;
      if (!card.querySelector('input, select')) return;
      seen.add(card);
      const heading = card.querySelector('h3, h4, .font-extrabold, .font-bold');
      const title = heading ? (heading.textContent || '').trim().slice(0, 60) : ('Calculator #' + (idx + 1));
      const key = 'extra_' + title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32);
      results.push({ el: card, key, title });
    });

    return results;
  }

  function ensureCardQuotaUI(cardObj) {
    const { el, key, title } = cardObj;
    const isVIP = (window.isUserPremiumOrAdmin && window.isUserPremiumOrAdmin());
    if (getComputedStyle(el).position === 'static') {
      el.style.position = 'relative';
    }

    let badge = el.querySelector('.rm-calc-quota-badge');
    let shield = el.querySelector('.rm-calc-lock-shield');

    if (isVIP) {
      if (badge) badge.remove();
      if (shield) shield.remove();
      return;
    }

    const q = getCalcQuota(key);
    const hasTempUnlock = _tempUnlockedByCalc[key] && Date.now() < _tempUnlockedByCalc[key];

    if (!badge) {
      badge = document.createElement('div');
      badge.className = 'rm-calc-quota-badge';
      badge.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 10px;margin-bottom:8px;border-radius:10px;font-size:11px;font-weight:800;font-family:system-ui,sans-serif;';
      el.insertBefore(badge, el.firstChild);
    }

    if (hasTempUnlock) {
      badge.style.background = '#ecfdf5';
      badge.style.border = '1px solid #6ee7b7';
      badge.style.color = '#065f46';
      badge.innerHTML = `<span>✅ Unlocked via Gold Coin / Credit</span><span style="font-weight:700;opacity:0.85;">Next free 3 at ${q.info.resetTimeStr} (${q.info.countdownStr})</span>`;
      if (shield) shield.remove();
    } else if (q.left > 0) {
      badge.style.background = q.left === 1 ? '#fffbeb' : '#f0fdfa';
      badge.style.border = `1px solid ${q.left === 1 ? '#fcd34d' : '#99f6e4'}`;
      badge.style.color = q.left === 1 ? '#92400e' : '#0f766e';
      badge.innerHTML = `<span>🎁 Free ${q.info.shortLabel}: <strong>${q.left}/${q.limit}</strong> left (no carry-over)</span><span style="font-weight:700;opacity:0.9;">Next 3 at ${q.info.resetTimeStr} (${q.info.countdownStr})</span>`;
      if (shield) shield.remove();
    } else {
      badge.style.background = '#fff1f2';
      badge.style.border = '1px solid #fda4af';
      badge.style.color = '#9f1239';
      badge.innerHTML = `<span>🔒 0/3 left (${q.info.shortLabel})</span><span>Next 3 free at <strong>${q.info.resetTimeStr}</strong> (${q.info.countdownStr})</span>`;

      if (!shield) {
        shield = document.createElement('div');
        shield.className = 'rm-calc-lock-shield';
        shield.style.cssText = 'position:absolute;inset:0;z-index:20;background:rgba(15,23,42,0.82);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);border-radius:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:18px;color:#fff;gap:8px;font-family:system-ui,sans-serif;';
        el.appendChild(shield);
      }
      shield.innerHTML = `
        <div style="width:42px;height:42px;border-radius:999px;background:rgba(245,158,11,0.2);border:2px solid #fbbf24;display:flex;align-items:center;justify-content:center;font-size:20px;">🛡️</div>
        <div style="font-size:14px;font-weight:900;color:#fef08a;">Unlock Pro to Continue</div>
        <div style="font-size:11.5px;color:#e2e8f0;max-width:260px;line-height:1.45;">
          ${q.info.shortLabel === 'AM' ? 'Morning' : 'Evening'} free limit reached (<strong>3/3 used</strong>). Unused uses never carry over.<br/>
          Next <strong>3 Free Uses</strong> at <strong style="color:#67e8f9;">${q.info.resetTimeStr}</strong><br/>
          <span style="color:#fde047;font-family:ui-monospace,monospace;font-weight:800;">⏳ ${q.info.countdownStr}</span>
        </div>
        <button type="button" class="rm-shield-unlock-btn" style="margin-top:4px;padding:9px 18px;border:none;border-radius:12px;background:linear-gradient(90deg,#f59e0b,#eab308);color:#0f172a;font-size:12.5px;font-weight:900;cursor:pointer;box-shadow:0 6px 18px rgba(245,158,11,0.35);">👑 Unlock Pro (Premium / Coin / Credit)</button>
      `;
      const unlockBtn = shield.querySelector('.rm-shield-unlock-btn');
      if (unlockBtn) {
        unlockBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (window.openProAccessChooser) {
            window.openProAccessChooser(title, 'calculator', () => {
              _tempUnlockedByCalc[key] = Date.now() + 10 * 60 * 1000; // 10-minute session for this calc pass
              ensureCardQuotaUI(cardObj);
            });
          }
        };
      }
    }

    // Bind input listener once to count 1 free use per 20-second calculation burst
    if (!el.dataset.rmQuotaBound) {
      el.dataset.rmQuotaBound = '1';
      el.addEventListener('input', (ev) => {
        if (!ev.target || (ev.target.tagName !== 'INPUT' && ev.target.tagName !== 'SELECT')) return;
        const res = consumeCalcUse(key, false);
        if (!res.allowed) {
          ev.preventDefault();
          ev.stopPropagation();
        }
        ensureCardQuotaUI(cardObj);
      }, true);
    }
  }

  function tickAllCalculatorQuotas() {
    const cards = findCalculatorCards();
    for (const c of cards) ensureCardQuotaUI(c);
  }

  window.getCalc12hQuota = getCalcQuota;
  window.consumeCalc12hUse = consumeCalcUse;
  window.tickAllCalculatorQuotas = tickAllCalculatorQuotas;

  // Update countdown timers & shields every second while on Workmate Calculators
  setInterval(tickAllCalculatorQuotas, 1000);
})();


// v6.4.3 — Auto-display any saved MMK price tags as Gold Coins inside VideoMate & Reporting Hub ONLY
// (Never alters Marketplace Premium Membership or Gold Coin Packages, which remain in MMK)
(function () {
  function normalizeNonMarketMMK() {
    if (typeof state === 'undefined' || state.authScreen !== 'app') return;
    if (state.activeTab !== 'videomate' && state.activeTab !== 'reporting') return;
    const area = document.getElementById('tab-content-area');
    if (!area) return;
    const rate = (window.getGoldCoinRateMMK ? window.getGoldCoinRateMMK() : 100);
    const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const txt = node.nodeValue;
      if (!txt || !/\bMMK\b/i.test(txt)) continue;
      if (/1\s*Gold\s*Coin\s*=/i.test(txt)) continue;
      node.nodeValue = txt.replace(/([0-9][0-9,]*)\s*MMK/gi, (_, numStr) => {
        const val = parseInt(numStr.replace(/,/g, ''), 10);
        if (!Number.isFinite(val) || val <= 0) return numStr + ' MMK';
        const coins = Math.ceil(val / rate);
        return `🪙 ${coins.toLocaleString()} Gold Coins`;
      });
    }
  }
  setInterval(normalizeNonMarketMMK, 900);
})();


// v6.4.4 — Capture-phase interceptor for ALL Pro Calculator unlock buttons (including rad_calculators_pro.js)
// Guarantees every locked Pro Calculator opens the 3-Choice Gate (Premium / Gold Coin 1=5 / Credit 20=1)
(function () {
  function removeLegacyCardLocks(card) {
    if (!card) return;
    card.querySelectorAll('.rm-calc-lock-shield, [class*="lock-overlay"], [class*="pro-lock"], [data-pro-shield]').forEach(ov => ov.remove());
    card.querySelectorAll('input, select, textarea, button').forEach(el => {
      if (el.disabled) el.disabled = false;
      el.style.pointerEvents = 'auto';
    });
    card.style.filter = 'none';
    card.style.opacity = '1';
  }

  document.addEventListener('click', function (ev) {
    const btn = ev.target && ev.target.closest ? ev.target.closest('button, a') : null;
    if (!btn) return;
    if (btn.closest('#rm-pro-chooser-modal') || btn.closest('#rm-admin-eco-modal') || btn.closest('#rm-auto-quiz-overlay')) return;
    if (btn.classList && btn.classList.contains('rm-shield-unlock-btn')) return; // handled by shield directly

    // Are we inside Workmate Calculators?
    const inCalcArea = !!(btn.closest('#rm-extra-calcs-root') || (typeof state !== 'undefined' && state.activeTab === 'workmate' && state.workmateTool === 'calculator'));
    if (!inCalcArea) return;

    const txt = (btn.textContent || '').trim();
    const looksLikeProUnlock = /(unlock\s*pro|unlock\s*premium|upgrade\s*(to\s*)?(pro|premium)|pro\s*only|locked\s*•?\s*unlock)/i.test(txt);
    if (!looksLikeProUnlock) return;

    ev.preventDefault();
    ev.stopPropagation();
    const card = btn.closest('.rounded-2xl, .glass-card, .border, [data-calc-card]') || btn.parentElement;
    const h = card ? card.querySelector('h3, h4, .font-extrabold, .font-bold') : null;
    const title = h ? (h.textContent || 'Pro Calculator').trim().slice(0, 60) : 'Pro Calculator';

    if (window.openProAccessChooser) {
      window.openProAccessChooser(title, 'calculator', () => {
        removeLegacyCardLocks(card);
        if (typeof showToast === 'function') showToast(`✅ ${title} unlocked for this session!`, 'success');
      });
    }
  }, true);
})();


// =========================================================================
// RadMate v6.4.5 — Bulletproof Market Premium/GoldCoin Navigation
// + Automatic Free-Trial Unlock for Pro Calculators & Classifications (3 AM + 3 PM)
// =========================================================================
(function () {
  function forceGoToMarket(sectionKind) {
    try { if (typeof closeModal === 'function') closeModal(); } catch (_) {}
    const chooser = document.getElementById('rm-pro-chooser-modal');
    if (chooser) chooser.remove();

    try {
      if (typeof state !== 'undefined' && state) {
        state.activeTab = 'marketplace';
        state.authScreen = 'app';
      }
      if (typeof renderApp === 'function') {
        renderApp();
      } else if (typeof switchTab === 'function') {
        switchTab('marketplace');
      }
    } catch (e) {
      console.error('forceGoToMarket error:', e);
    }

    const targetId = (sectionKind === 'coins') ? 'market-coins-section' : 'market-premium-section';
    const tryScroll = () => {
      // If somehow not on marketplace yet, click the nav button for Market
      if (!document.getElementById(targetId)) {
        const navBtns = Array.from(document.querySelectorAll('button, a'));
        const marketBtn = navBtns.find(b => {
          const oc = b.getAttribute('onclick') || '';
          const txt = (b.textContent || '').trim();
          return oc.includes("'marketplace'") || /^(🏪\s*)?Market(place)?$/i.test(txt);
        });
        if (marketBtn) { try { marketBtn.click(); } catch (_) {} }
      }
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.style.outline = '4px solid #f59e0b';
        el.style.outlineOffset = '4px';
        setTimeout(() => { el.style.outline = ''; el.style.outlineOffset = ''; }, 2400);
        return true;
      }
      return false;
    };

    [120, 420, 850].forEach(ms => setTimeout(tryScroll, ms));
  }

  // Override global helpers so EVERY Unlock / Buy Coins button lands cleanly in Market
  window.goToMarketPremium = () => forceGoToMarket('premium');
  window.goToMarketCoins = () => forceGoToMarket('coins');

  // Auto-strip legacy rad_calculators_pro.js / classification lock overlays whenever Free User still has 12h quota!
  function unlockLegacyProOverlaysForTrial() {
    if (typeof state === 'undefined' || state.authScreen !== 'app' || state.activeTab !== 'workmate') return;
    if (state.workmateTool !== 'calculator' && state.workmateTool !== 'classifications') return;

    const isVIP = (window.isUserPremiumOrAdmin && window.isUserPremiumOrAdmin());
    const area = document.getElementById('tab-content-area');
    if (!area) return;

    // Look for legacy blurred/locked pro overlays injected by rad_calculators_pro.js or index.html
    const lockCandidates = area.querySelectorAll('[class*="blur"], [class*="lock-overlay"], [class*="pro-lock"], [data-pro-shield]');
    lockCandidates.forEach(el => {
      if (el.classList && el.classList.contains('rm-calc-lock-shield')) return; // keep OUR 12h shield when 0/3 left
      const card = el.closest('.rounded-2xl, .glass-card, .border, [data-calc-card]') || el.parentElement;
      if (!card) return;
      const h = card.querySelector('h3, h4, .font-extrabold, .font-bold');
      const title = h ? (h.textContent || 'calc').trim().slice(0, 40) : 'calc';
      const key = 'pro_' + title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 28);
      const q = window.getCalc12hQuota ? window.getCalc12hQuota(key) : { left: 3 };
      if (isVIP || q.left > 0) {
        // Remove blur/lock so Free User can genuinely try it (3 AM + 3 PM)
        el.style.filter = 'none';
        el.style.webkitFilter = 'none';
        el.style.pointerEvents = 'auto';
        el.style.userSelect = 'auto';
        if (el.classList.contains('blur-sm') || el.classList.contains('blur-md') || el.classList.contains('blur')) {
          el.classList.remove('blur-sm', 'blur-md', 'blur-lg', 'blur', 'select-none', 'pointer-events-none');
        }
        // Enable disabled inputs/buttons inside
        card.querySelectorAll('input, select, textarea, button').forEach(inp => {
          if (inp.disabled) inp.disabled = false;
        });
      }
    });
  }

  // v6.4.7: Keep Preview + Lock active on Calculators & Classifications until user unlocks via 0/1/2/3 menu
})();


// =========================================================================
// RadMate v6.4.8 — Unified Preview + Lock System
// - Covers ALL Calculators & ALL Classifications (including previously unlocked Core cards)
// - Covers Auto Answer Mode (30s / 12h free) with User Email Watermark
// - Exact Market Card navigation:
//     * Premium -> #market-premium-section
//     * Gold Coin (shows wallet balance; if <1 -> #market-coins-section)
//     * Credit (shows credit balance; if <1 -> #market-coins-section Credit Exchange card)
// =========================================================================
(function () {
  const FREE_CALC_PREFIX = 'rm_calc_free60_next_';
  const FREE_AUTO_KEY = 'rm_auto_answer_free30_next';
  const TWELVE_H_MS = 12 * 60 * 60 * 1000;
  let activeSessionInterval = null;
  let modalCountdownInterval = null;
  const sessionUnlockedKeys = {}; // key -> expiry timestamp (ms)

  function detectLang() {
    try {
      const sLang = (typeof state !== 'undefined' && state && (state.lang || state.language)) || '';
      const lLang = localStorage.getItem('radmate_lang') || localStorage.getItem('lang') || '';
      const dLang = document.documentElement.lang || '';
      const raw = String(sLang || lLang || dLang || 'en').toLowerCase();
      return (raw.startsWith('my') || raw.startsWith('mm')) ? 'my' : 'en';
    } catch (_) {
      return 'en';
    }
  }

  function formatHMS(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const h = String(Math.floor(total / 3600)).padStart(2, '0');
    const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  function getToolKey(name) {
    return String(name || 'calc').toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 48);
  }

  function getNextFreeTime(storageKey) {
    try { return parseInt(localStorage.getItem(storageKey) || '0', 10) || 0; } catch (_) { return 0; }
  }
  function setNextFreeTime(storageKey, ts) {
    try { localStorage.setItem(storageKey, String(ts)); } catch (_) {}
  }

  function isVIP() {
    try {
      if (window.isUserPremiumOrAdmin && window.isUserPremiumOrAdmin()) return true;
      if (typeof state !== 'undefined' && state && (state.role === 'paid' || state.role === 'admin')) return true;
    } catch (_) {}
    return false;
  }

  function getCoins() {
    try { return Number(state && state.user && (state.user.coins ?? state.user.goldCoins) || 0); } catch (_) { return 0; }
  }
  function getCredits() {
    try { return Number(state && state.user && state.user.credits || 0); } catch (_) { return 0; }
  }
  function getUserEmail() {
    try {
      return (state && state.user && state.user.email)
        || (window.firebase && window.firebase.auth && window.firebase.auth().currentUser && window.firebase.auth().currentUser.email)
        || 'radmate-user';
    } catch (_) {
      return 'radmate-user';
    }
  }
  window.radmateGetUserEmail = getUserEmail;

  function goToMarketCard(kind) {
    try { if (typeof closeModal === 'function') closeModal(); } catch (_) {}
    closeUnifiedModal();
    try {
      if (typeof state !== 'undefined' && state) {
        state.activeTab = 'marketplace';
        state.authScreen = 'app';
      }
      if (typeof renderApp === 'function') renderApp();
      else if (typeof switchTab === 'function') switchTab('marketplace');
    } catch (_) {}

    const targetId = (kind === 'premium') ? 'market-premium-section' : 'market-coins-section';
    const tryFocus = () => {
      if (!document.getElementById(targetId)) {
        const btns = Array.from(document.querySelectorAll('button, a'));
        const mBtn = btns.find(b => {
          const oc = b.getAttribute('onclick') || '';
          const tx = (b.textContent || '').trim();
          return oc.includes("'marketplace'") || /^(🏪\s*)?Market(place)?$/i.test(tx);
        });
        if (mBtn) try { mBtn.click(); } catch (_) {}
      }
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.style.outline = '4px solid #f59e0b';
        el.style.outlineOffset = '4px';
        setTimeout(() => { el.style.outline = ''; el.style.outlineOffset = ''; }, 2800);
        if (kind === 'exchange' && typeof showToast === 'function') {
          showToast('💳 Exchange Gold Coins → Credits here (Market → Gold Coin & Credit Exchange).', 'info');
        } else if (kind === 'coins' && typeof showToast === 'function') {
          showToast('🪙 Top up Gold Coins here (Market → Gold Coin).', 'info');
        }
        return true;
      }
      return false;
    };
    [140, 450, 900].forEach(ms => setTimeout(tryFocus, ms));
  }
  window.goToMarketPremium = () => goToMarketCard('premium');
  window.goToMarketCoins = () => goToMarketCard('coins');
  window.goToMarketCreditExchange = () => goToMarketCard('exchange');

  function removeFloatingTimer() {
    const el = document.getElementById('rm-v648-active-timer');
    if (el) el.remove();
    if (activeSessionInterval) {
      clearInterval(activeSessionInterval);
      activeSessionInterval = null;
    }
  }

  function showFloatingTimer(label, onTick, onStop) {
    removeFloatingTimer();
    const pill = document.createElement('div');
    pill.id = 'rm-v648-active-timer';
    pill.style.cssText = 'position:fixed;top:68px;right:14px;z-index:2147483595;background:linear-gradient(135deg,#0f766e,#0d9488);color:#fff;padding:6px 10px 6px 14px;border-radius:999px;font-family:system-ui,sans-serif;font-size:12px;font-weight:800;box-shadow:0 8px 24px rgba(15,118,110,0.42);border:1.5px solid rgba(255,255,255,0.38);display:flex;align-items:center;gap:8px;';
    const txtSpan = document.createElement('span');
    txtSpan.id = 'rm-v648-timer-text';
    txtSpan.textContent = label;
    pill.appendChild(txtSpan);
    if (typeof onStop === 'function') {
      const stopBtn = document.createElement('button');
      stopBtn.type = 'button';
      stopBtn.textContent = '⏹ Stop';
      stopBtn.style.cssText = 'border:none;background:#e11d48;color:#fff;border-radius:999px;padding:3px 9px;font-size:11px;font-weight:900;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.25);';
      stopBtn.onclick = (e) => {
        e.stopPropagation();
        removeFloatingTimer();
        onStop();
      };
      pill.appendChild(stopBtn);
    }
    document.body.appendChild(pill);
    activeSessionInterval = setInterval(() => onTick(txtSpan), 1000);
  }

  function closeUnifiedModal() {
    if (modalCountdownInterval) {
      clearInterval(modalCountdownInterval);
      modalCountdownInterval = null;
    }
    const m = document.getElementById('rm-pro-chooser-modal');
    if (m) m.remove();
  }

  function unlockCardTemporarily(key, durationMs, onExpire) {
    sessionUnlockedKeys[key] = Date.now() + durationMs;
    refreshAllCalcClassificationLocks();
    return () => {
      delete sessionUnlockedKeys[key];
      refreshAllCalcClassificationLocks();
      if (typeof onExpire === 'function') onExpire();
    };
  }

  function openUnifiedUnlockModal(opts) {
    const {
      featureName = 'Pro Tool',
      kind = 'calculator', // 'calculator' | 'classification' | 'auto_answer'
      freeSec = 60,
      storageKey = (FREE_CALC_PREFIX + getToolKey(featureName)),
      onAllow = null,
      onExpire = null,
      cooldownMs = TWELVE_H_MS
    } = opts || {};

    if (isVIP()) {
      if (typeof onAllow === 'function') onAllow();
      return true;
    }

    closeUnifiedModal();
    const isMm = detectLang() === 'my';
    const isAuto = (kind === 'auto_answer');
    const coins = getCoins();
    const credits = getCredits();

    const opt0Label = isAuto
      ? '0. Unlock 30 Seconds/12 Hourly for free'
      : '0. Free 60 Seconds';
    const opt1Label = isAuto
      ? '1. Unlock with Premium'
      : '1. Unlock with Premium (Unlock)';
    const opt2Label = isAuto
      ? '2. Unlock with Gold Coin (2 minutes =1 Gold Coin)'
      : '2. Unlock with Gold Coin ( upto 2 minutes= 1 Gold Coin)';
    const opt3Label = isAuto
      ? '3. Unlock with Credit (1 second/Credit)'
      : '3. Unlock with Credit (1 second = 1 credit)';

    function getCooldownText(remMs) {
      const hms = formatHMS(remMs);
      return isMm
        ? `Free ${freeSec} Seconds ပြည့်သွားပါပြီ။ နောက် ${freeSec} Seconds အတွက် ၁၂ နာရီပြည့်ရန် ${hms} ကျန်ပါသေးတယ်။`
        : `Free ${freeSec} Seconds used. Next free ${freeSec} seconds available in ${hms}.`;
    }

    const remNow = getNextFreeTime(storageKey) - Date.now();
    const freeAvailable = remNow <= 0;

    const ov = document.createElement('div');
    ov.id = 'rm-pro-chooser-modal';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483585;background:rgba(15,23,42,0.82);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;';

    ov.innerHTML = `
      <div style="background:#fff;border-radius:24px;max-width:450px;width:100%;padding:22px;box-shadow:0 24px 64px rgba(0,0,0,0.45);color:#0f172a;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 style="margin:0;font-size:16px;font-weight:900;">🔒 ${String(featureName).replace(/</g, '&lt;')}</h3>
          <button id="rm648-close" style="border:none;background:#f1f5f9;border-radius:10px;padding:6px 10px;font-weight:800;cursor:pointer;">✕</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <span style="font-size:11px;font-weight:800;background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;padding:4px 9px;border-radius:999px;">🪙 Wallet Gold Coin: ${coins.toLocaleString()}</span>
          <span style="font-size:11px;font-weight:800;background:#f0f9ff;color:#0c4a6e;border:1px solid #bae6fd;padding:4px 9px;border-radius:999px;">⚡ Wallet Credit: ${credits.toLocaleString()}</span>
        </div>
        <p style="font-size:12px;color:#475569;margin:0 0 12px;line-height:1.45;">
          ${isMm ? 'အသုံးပြုရန် အောက်ပါရွေးချယ်စရာတစ်ခုကို ရွေးချယ်ပါ:' : 'PREVIEW + LOCK — Choose an option to unlock:'}
        </p>

        <div style="display:grid;gap:9px;">
          <button id="rm648-opt-0" style="text-align:left;padding:12px 14px;border-radius:14px;border:2px solid ${freeAvailable ? '#0f766e' : '#cbd5e1'};background:${freeAvailable ? '#eef7f2' : '#f8fafc'};cursor:${freeAvailable ? 'pointer' : 'not-allowed'};">
            <div style="font-size:13px;font-weight:900;color:${freeAvailable ? '#0f766e' : '#475569'};">${opt0Label}</div>
            <div id="rm648-free-sub" style="font-size:11.5px;color:${freeAvailable ? '#115e59' : '#be123c'};margin-top:3px;line-height:1.4;">
              ${freeAvailable
                ? (isMm ? `၁၂ နာရီတိုင်း ${freeSec} seconds အခမဲ့ အသုံးပြုနိုင်ပါသည်။` : `Available once every 12 hours.`)
                : getCooldownText(remNow)}
            </div>
          </button>

          <button id="rm648-opt-1" style="text-align:left;padding:12px 14px;border-radius:14px;border:2px solid #f59e0b;background:linear-gradient(90deg,#fffbeb,#fef3c7);cursor:pointer;">
            <div style="font-size:13px;font-weight:900;color:#92400e;">${opt1Label}</div>
            <div style="font-size:11px;color:#78350f;margin-top:2px;">${isMm ? 'Market → Premium card ကို ဖွင့်ပြပေးပါမည်။' : 'Opens Market → Premium card.'}</div>
          </button>

          <button id="rm648-opt-2" style="text-align:left;padding:12px 14px;border-radius:14px;border:2px solid #10b981;background:#ecfdf5;cursor:pointer;">
            <div style="font-size:13px;font-weight:900;color:#065f46;">${opt2Label}</div>
            <div style="font-size:11px;color:#047857;margin-top:2px;">
              ${isMm
                ? `လက်ရှိ Wallet Gold Coin: ${coins.toLocaleString()}${coins < 1 ? ' • မလောက်သဖြင့် Market → Gold Coin card သို့ သွားပါမည်' : ''}`
                : `Current Wallet Gold Coin: ${coins.toLocaleString()}${coins < 1 ? ' • Insufficient — opens Market Gold Coin card' : ''}`}
            </div>
          </button>

          <button id="rm648-opt-3" style="text-align:left;padding:12px 14px;border-radius:14px;border:2px solid #0284c7;background:#f0f9ff;cursor:pointer;">
            <div style="font-size:13px;font-weight:900;color:#0c4a6e;">${opt3Label}</div>
            <div style="font-size:11px;color:#0369a1;margin-top:2px;">
              ${isMm
                ? `လက်ရှိ Credit: ${credits.toLocaleString()}${credits < 1 ? ' • မလောက်သဖြင့် Market → Gold Coin & Credit Exchange card သို့ သွားပါမည်' : ''}`
                : `Current Credit: ${credits.toLocaleString()}${credits < 1 ? ' • Insufficient — opens Market Gold Coin & Credit Exchange' : ''}`}
            </div>
          </button>

          <button id="rm648-back" style="width:100%;padding:10px;border-radius:12px;border:1.5px solid #cbd5e1;background:#f8fafc;color:#334155;font-size:12.5px;font-weight:800;cursor:pointer;margin-top:2px;">
            Back
          </button>
        </div>
        <div id="rm648-msg" style="margin-top:10px;font-size:11.5px;color:#be123c;font-weight:700;display:none;line-height:1.45;"></div>
      </div>
    `;
    document.body.appendChild(ov);

    if (!freeAvailable) {
      modalCountdownInterval = setInterval(() => {
        const sub = document.getElementById('rm648-free-sub');
        const btn0 = document.getElementById('rm648-opt-0');
        if (!sub || !btn0) return;
        const left = getNextFreeTime(storageKey) - Date.now();
        if (left <= 0) {
          clearInterval(modalCountdownInterval);
          modalCountdownInterval = null;
          btn0.style.cursor = 'pointer';
          btn0.style.borderColor = '#0f766e';
          btn0.style.background = '#eef7f2';
          sub.style.color = '#115e59';
          sub.textContent = isMm ? `၁၂ နာရီတိုင်း ${freeSec} seconds အခမဲ့ အသုံးပြုနိုင်ပါသည်။` : 'Available once every 12 hours.';
        } else {
          sub.textContent = getCooldownText(left);
        }
      }, 1000);
    }

    const showMsg = (txt) => {
      const m = document.getElementById('rm648-msg');
      if (m) { m.style.display = 'block'; m.textContent = txt; }
    };

    document.getElementById('rm648-close').onclick = closeUnifiedModal;
    document.getElementById('rm648-back').onclick = closeUnifiedModal;

    // 0. Free Trial
    document.getElementById('rm648-opt-0').onclick = () => {
      const left = getNextFreeTime(storageKey) - Date.now();
      if (left > 0) {
        showMsg(getCooldownText(left));
        return;
      }
      setNextFreeTime(storageKey, Date.now() + cooldownMs);
      closeUnifiedModal();
      const key = getToolKey(featureName);
      const relock = isAuto ? null : unlockCardTemporarily(key, freeSec * 1000, onExpire);
      if (typeof onAllow === 'function') onAllow();
      let secLeft = freeSec;
      const forceRelockNow = () => {
        if (relock) relock();
        if (typeof onExpire === 'function') onExpire();
        refreshAllCalcClassificationLocks();
        if (typeof renderTabContent === 'function') { try { renderTabContent(); } catch (_) {} }
      };
      showFloatingTimer(`⏱ Free: ${secLeft}s`, (pill) => {
        secLeft -= 1;
        if (secLeft <= 0) {
          removeFloatingTimer();
          forceRelockNow();
          if (typeof showToast === 'function') showToast(getCooldownText(cooldownMs), 'info');
        } else {
          pill.textContent = `⏱ Free: ${secLeft}s`;
        }
      }, () => {
        forceRelockNow();
        if (typeof showToast === 'function') showToast(isMm ? 'Free session ရပ်လိုက်ပါပြီ။' : 'Free session stopped.', 'info');
      });
    };

    // 1. Unlock with Premium -> Market Premium card
    document.getElementById('rm648-opt-1').onclick = () => {
      goToMarketCard('premium');
    };

    // 2. Unlock with Gold Coin -> shows balance; if < 1 -> Market Gold Coin card
    document.getElementById('rm648-opt-2').onclick = () => {
      const curCoins = getCoins();
      if (curCoins < 1) {
        goToMarketCard('coins');
        return;
      }
      try {
        state.user.coins = curCoins - 1;
        if (typeof saveState === 'function') saveState();
      } catch (_) {}
      closeUnifiedModal();
      const key = getToolKey(featureName);
      const relock = isAuto ? null : unlockCardTemporarily(key, 120 * 1000, onExpire);
      if (typeof onAllow === 'function') onAllow();
      let secLeft = 120;
      const stopCoinSession = (ended) => {
        if (relock) relock();
        if (typeof onExpire === 'function') onExpire();
        refreshAllCalcClassificationLocks();
        if (typeof renderTabContent === 'function') { try { renderTabContent(); } catch (_) {} }
        if (typeof showToast === 'function') showToast(ended ? (isMm ? 'Gold Coin 2 မိနစ်ပြည့်သွားပါပြီ။' : '2-minute Gold Coin session ended.') : (isMm ? 'Gold Coin session ရပ်လိုက်ပါပြီ။' : 'Gold Coin session stopped.'), 'info');
      };
      showFloatingTimer(`🪙 Coin: 2:00`, (pill) => {
        secLeft -= 1;
        if (secLeft <= 0) {
          removeFloatingTimer();
          stopCoinSession(true);
        } else {
          pill.textContent = `🪙 Coin: ${Math.floor(secLeft / 60)}:${String(secLeft % 60).padStart(2, '0')}`;
        }
      }, () => stopCoinSession(false));
    };

    // 3. Unlock with Credit -> shows balance; if < 1 -> Market Gold Coin & Credit Exchange card
    document.getElementById('rm648-opt-3').onclick = () => {
      const curCredits = getCredits();
      if (curCredits < 1) {
        goToMarketCard('exchange');
        return;
      }
      closeUnifiedModal();
      const key = getToolKey(featureName);
      const relock = isAuto ? null : unlockCardTemporarily(key, curCredits * 1000, onExpire);
      if (typeof onAllow === 'function') onAllow();
      const stopCreditSession = (goExchange) => {
        try { if (typeof saveState === 'function') saveState(); } catch (_) {}
        if (relock) relock();
        if (typeof onExpire === 'function') onExpire();
        refreshAllCalcClassificationLocks();
        if (typeof renderTabContent === 'function') { try { renderTabContent(); } catch (_) {} }
        if (goExchange) goToMarketCard('exchange');
        else if (typeof showToast === 'function') showToast(isMm ? `Credit သုံးခြင်း ရပ်လိုက်ပါပြီ။ လက်ကျန်: ${getCredits()} ⚡` : `Credit stopped. Remaining: ${getCredits()} ⚡`, 'info');
      };
      showFloatingTimer(`⚡ Credits: ${curCredits}`, (pill) => {
        const c = getCredits();
        if (c <= 1) {
          try { state.user.credits = 0; if (typeof saveState === 'function') saveState(); } catch (_) {}
          removeFloatingTimer();
          stopCreditSession(true);
          return;
        }
        try {
          state.user.credits = c - 1;
          if (c % 5 === 0 && typeof saveState === 'function') saveState();
        } catch (_) {}
        pill.textContent = `⚡ Credits: ${getCredits()}`;
      }, () => stopCreditSession(false));
    };

    return false;
  }

  // Expose unified hooks
  window.openUnifiedUnlockModal = openUnifiedUnlockModal;
  window.openAutoAnswerUnlockModal = function (onAllow, onExpire) {
    return openUnifiedUnlockModal({
      featureName: 'Auto Answer Mode',
      kind: 'auto_answer',
      freeSec: 30,
      storageKey: FREE_AUTO_KEY,
      onAllow,
      onExpire
    });
  };
  window.openProAccessChooser = function (featureName, kind, onAllow) {
    if (kind === 'auto_answer') {
      return window.openAutoAnswerUnlockModal(onAllow, null);
    }
    if (kind === 'calculator' || kind === 'classification') {
      return openUnifiedUnlockModal({
        featureName,
        kind,
        freeSec: 60,
        storageKey: FREE_CALC_PREFIX + getToolKey(featureName),
        onAllow
      });
    }
    return openUnifiedUnlockModal({ featureName, kind, freeSec: 60, onAllow });
  };

  // Apply Preview + Lock overlay to ALL Calculator & ALL Classification cards (including Core)
  function collectAllCalcAndClassCards() {
    const area = document.getElementById('tab-content-area');
    if (!area) return [];
    const results = [];
    const seen = new Set();

    const addCard = (card, idx) => {
      if (!card || seen.has(card)) return;
      if (card.closest('#rm-pro-chooser-modal') || card.closest('#rm-auto-quiz-overlay')) return;
      if (card.id === 'rm-extra-calcs-root' || card.id === 'tab-content-area') return;
      const rect = card.getBoundingClientRect ? card.getBoundingClientRect() : null;
      if (rect && rect.height < 60) return;
      seen.add(card);
      const h = card.querySelector('h3, h4, h2, .font-extrabold, .font-bold');
      const title = h ? (h.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 64) : ((state.workmateTool === 'classifications' ? 'Classification #' : 'Calculator #') + (idx + 1));
      const key = getToolKey(title);
      results.push({ el: card, title, key });
    };

    const extraRoot = document.getElementById('rm-extra-calcs-root');
    if (extraRoot) {
      Array.from(extraRoot.querySelectorAll(':scope > div, :scope > section, .rounded-2xl, .glass-card, [data-calc-card]')).forEach((c, i) => {
        if (c.querySelector('input, select, button, h3, h4, table, .font-bold')) addCard(c, i);
      });
    }

    Array.from(area.querySelectorAll('.glass-card, .rounded-2xl, [data-calc-card]')).forEach((c, i) => {
      if (c.closest('#rm-extra-calcs-root')) return;
      if (c.parentElement && c.parentElement.closest('.glass-card, .rounded-2xl')) return;
      const hasInteractive = c.querySelector('input, select, textarea, .calc-input, button');
      const hasTitle = c.querySelector('h3, h4, .font-extrabold, .font-bold');
      if (hasInteractive && hasTitle) addCard(c, 100 + i);
    });

    return results;
  }

  function refreshAllCalcClassificationLocks() {
    if (typeof state === 'undefined' || !state || state.authScreen !== 'app' || state.activeTab !== 'workmate') return;
    const isToolTab = (state.workmateTool === 'calculator' || state.workmateTool === 'classifications');
    if (!isToolTab) return;

    const vip = isVIP();
    const cards = collectAllCalcAndClassCards();

    cards.forEach(({ el, title, key }) => {
      const existing = el.querySelector(':scope > .rm-v648-preview-lock');
      const isTempUnlocked = sessionUnlockedKeys[key] && Date.now() < sessionUnlockedKeys[key];

      if (vip || isTempUnlocked) {
        if (existing) existing.remove();
        el.querySelectorAll('.rm-v648-blurred').forEach(b => {
          b.classList.remove('rm-v648-blurred');
          b.style.filter = '';
          b.style.webkitFilter = '';
          b.style.pointerEvents = '';
          b.style.userSelect = '';
        });
        return;
      }

      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.style.overflow = 'hidden';

      if (!existing) {
        const ov = document.createElement('div');
        ov.className = 'rm-v648-preview-lock';
        ov.style.cssText = 'position:absolute;inset:0;z-index:28;background:rgba(255,255,255,0.42);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;cursor:pointer;border-radius:inherit;padding:12px;';
        ov.innerHTML = `
          <div style="background:#fff;border:1.5px solid #cbd5e1;border-radius:18px;padding:12px 18px;box-shadow:0 10px 28px rgba(15,23,42,0.16);display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;">
            <span style="font-size:22px;line-height:1;">🔒</span>
            <span style="font-size:11px;font-weight:900;letter-spacing:0.08em;color:#0f172a;">PREVIEW</span>
            <span style="font-size:10px;font-weight:700;color:#0f766e;">Tap to Unlock</span>
          </div>
        `;
        ov.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          openUnifiedUnlockModal({
            featureName: title,
            kind: state.workmateTool === 'classifications' ? 'classification' : 'calculator',
            freeSec: 60,
            storageKey: FREE_CALC_PREFIX + key
          });
        });
        el.appendChild(ov);
      }
    });
  }

  window.refreshAllCalcClassificationLocks = refreshAllCalcClassificationLocks;
  setInterval(refreshAllCalcClassificationLocks, 1000);
})();

// RadMate v6.5.1 — In-App Admin Firestore Uploader shortcut (visible ONLY to Founder Admin)
(function () {
  window.openFirestoreAdminUploader = function () {
    window.open('./upload_to_firestore.html', '_blank');
  };
  function ensureAdminUploadShortcut() {
    const old = document.getElementById('rm-admin-fs-upload-btn');
    if (old) old.remove();
    return; // Moved cleanly into Admin Tool -> Content & Cloud Pipeline
    const email = (window.radmateGetUserEmail ? window.radmateGetUserEmail() : '').toLowerCase();
    const isFounder = email === 'dr.naylinnaung20619@gmail.com' || (typeof state !== 'undefined' && state && state.role === 'admin');
    let btn = document.getElementById('rm-admin-fs-upload-btn');
    if (!isFounder) {
      if (btn) btn.remove();
      return;
    }
    if (btn) return;
    btn = document.createElement('button');
    btn.id = 'rm-admin-fs-upload-btn';
    btn.title = 'Open Firestore Content Uploader';
    btn.style.cssText = 'position:fixed;bottom:76px;left:12px;z-index:2147482400;background:#0f766e;color:#fff;border:1.5px solid rgba(255,255,255,0.35);border-radius:999px;padding:7px 12px;font-family:system-ui,sans-serif;font-size:11px;font-weight:800;box-shadow:0 6px 18px rgba(15,118,110,0.35);cursor:pointer;';
    btn.textContent = '☁️ Firestore Uploader';
    btn.onclick = () => window.open('./upload_to_firestore.html', '_blank');
    document.body.appendChild(btn);
  }
  setInterval(ensureAdminUploadShortcut, 2000);
})();


// RadMate v6.5.2-r5 — WorkMate Menu Always Open + Per-Tab 3-Min Free / 8 Hours (No Carryover)
(function () {
  const EIGHT_H_MS = 8 * 60 * 60 * 1000;
  const FREE_TAB_SEC = 180; // 3 minutes per tab every 8h, NO carryover
  const WM_PREFIX = 'rm_wm_tab_free_8h_v1_';
  const _wmActiveTab = { tab: null, timer: null, rem: 0 };

  function isVip() {
    return (window.isUserPremiumOrAdmin && window.isUserPremiumOrAdmin()) ||
      (typeof state !== 'undefined' && state && (state.role === 'paid' || state.role === 'admin' || state.isPremium));
  }

  function updateWmBadge(text, showStop) {
    let el = document.getElementById('rm-wm-tab-free-pill');
    if (!text) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'rm-wm-tab-free-pill';
      el.style.cssText = 'position:fixed;bottom:76px;right:14px;z-index:2147482300;background:#0f172a;color:#67e8f9;border:1.5px solid #22d3ee;border-radius:999px;padding:6px 12px;font-family:system-ui,sans-serif;font-size:11px;font-weight:800;box-shadow:0 6px 18px rgba(0,0,0,0.35);';
      document.body.appendChild(el);
    }
    el.textContent = text;
  }

  function getNext8h(tab) {
    try { return Number(localStorage.getItem(WM_PREFIX + tab) || '0'); } catch (_) { return 0; }
  }
  function setNext8h(tab, ts) {
    try { localStorage.setItem(WM_PREFIX + tab, String(ts)); } catch (_) {}
  }

  function checkWmTab() {
    if (typeof state === 'undefined' || !state || state.authScreen !== 'app') {
      updateWmBadge('');
      return;
    }
    if (isVip() || state.activeTab !== 'workmate') {
      if (_wmActiveTab.timer) { clearInterval(_wmActiveTab.timer); _wmActiveTab.timer = null; }
      _wmActiveTab.tab = null;
      updateWmBadge('');
      return;
    }
    const tab = state.workmateTool || 'calculator';
    if (tab === _wmActiveTab.tab) return;
    // Switched to a WorkMate tab: stop previous countdown (NO carryover — 8h cooldown already set on start)
    if (_wmActiveTab.timer) { clearInterval(_wmActiveTab.timer); _wmActiveTab.timer = null; }
    _wmActiveTab.tab = tab;

    const now = Date.now();
    const nextAvail = getNext8h(tab);
    if (nextAvail <= now) {
      // Grant fresh 3-minute free session for THIS tab (starts 8h cooldown immediately, no carryover)
      setNext8h(tab, now + EIGHT_H_MS);
      _wmActiveTab.rem = FREE_TAB_SEC;
      updateWmBadge(`⏱ ${tab}: Free 3:00 (8h)`);
      _wmActiveTab.timer = setInterval(() => {
        if (state.activeTab !== 'workmate' || state.workmateTool !== tab) {
          clearInterval(_wmActiveTab.timer); _wmActiveTab.timer = null; return;
        }
        _wmActiveTab.rem -= 1;
        if (_wmActiveTab.rem <= 0) {
          clearInterval(_wmActiveTab.timer); _wmActiveTab.timer = null;
          updateWmBadge(`🔒 ${tab}: Free 3m used (8h reset)`);
          if (typeof window.openUnifiedUnlockModal === 'function') {
            window.openUnifiedUnlockModal({
              featureName: 'WorkMate • ' + tab,
              kind: 'classification',
              freeSec: FREE_TAB_SEC,
              cooldownMs: EIGHT_H_MS,
              storageKey: WM_PREFIX + tab
            });
          }
        } else {
          const m = Math.floor(_wmActiveTab.rem / 60);
          const s = String(_wmActiveTab.rem % 60).padStart(2, '0');
          updateWmBadge(`⏱ ${tab}: Free ${m}:${s} (8h)`);
        }
      }, 1000);
    } else {
      const remMs = nextAvail - now;
      const hrs = Math.floor(remMs / 3600000);
      const mins = Math.floor((remMs % 3600000) / 60000);
      updateWmBadge(`🔒 ${tab}: Next free 3m in ${hrs}h ${mins}m`);
    }
  }
  setInterval(checkWmTab, 900);
})();

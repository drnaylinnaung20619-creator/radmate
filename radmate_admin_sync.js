// RadMate v6.5.2 R10 — Live-Ops Two-Way Firestore Support Sync, Bot Auto-Reply & Admin Alerts
// No floating clutter buttons — lives cleanly inside the "Admin Tool" page menu + nav tab badge.
(function () {
  const ADMIN_EMAIL = 'dr.naylinnaung20619@gmail.com';
  const BOT_CFG_KEY = 'rm_admin_bot_cfg_v1';
  let db = null;
  let unsubOrders = null;
  let unsubBugQa = null;
  let unsubUser = null;
  let unsubSec = null;
  let startedForUid = null;
  let startedAsAdmin = null;
  let lastOrderIds = null;
  let lastBugIds = null;
  let lastSecIds = null;
  const SEC_LOGS_KEY = 'radmate_security_logs_v1';
  const SEC_SEEN_KEY = 'rm_admin_sec_seen_ms_v1';
  const _secThrottle = new Map();

  function getDb() {
    if (db) return db;
    try {
      if (typeof firebase !== 'undefined' && firebase.firestore) {
        db = firebase.firestore();
        return db;
      }
    } catch (_) {}
    return null;
  }

  function currentFbUser() {
    try {
      return (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth().currentUser : null;
    } catch (_) { return null; }
  }

  function isFounderAdmin() {
    const u = currentFbUser();
    const verifiedFounder = Boolean(u && u.emailVerified && String(u.email || '').toLowerCase() === ADMIN_EMAIL);
    return Boolean(verifiedFounder && typeof state !== 'undefined' && state.role === 'admin');
  }

  function loadBotCfg() {
    const def = {
      status: 'away', // 'online' | 'away'
      soundAlerts: true,
      awayMessage: 'မင်္ဂလာပါ။ RadMate မှ ကြိုဆိုပါတယ်။ Admin ခဏမအားလပ်သေးသဖြင့် Auto-Assistant မှ လက်ခံထားပါသည်။\n• Urgent ကိစ္စများအတွက် Telegram: t.me/DrNayLinnAung သို့မဟုတ် Viber: +959258299925 / +959797231280 သို့ ဆက်သွယ်နိုင်ပါသည်။\n• Admin ပြန်လည်ရောက်ရှိသည်နှင့် အမြန်ဆုံး အကြောင်းပြန်ပေးပါမည်။'
    };
    try {
      const raw = localStorage.getItem(BOT_CFG_KEY);
      if (raw) return { ...def, ...JSON.parse(raw) };
    } catch (_) {}
    return def;
  }

  function saveBotCfg(cfg) {
    try { localStorage.setItem(BOT_CFG_KEY, JSON.stringify(cfg)); } catch (_) {}
  }

  function safeSetLS(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function notify(msg, type) {
    if (typeof showToast === 'function') showToast(msg, type || 'info');
  }

  function playAlertChime() {
    if (!loadBotCfg().soundAlerts) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(880, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(1174, ctx.currentTime + 0.14);
      g.gain.setValueAtTime(0.08, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.36);
    } catch (_) {}
  }

  function pushDesktopAlert(title, body) {
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification(title, { body, icon: './icon-192.png' });
      }
    } catch (_) {}
  }

  async function pushOrderToFirestore(order) {
    const d = getDb();
    const u = currentFbUser();
    if (!d || !u || !order || !order.id) return;
    try {
      const payload = {
        ...order,
        userUid: order.userUid || u.uid,
        userEmail: order.userEmail || u.email || '',
        updatedAtMs: Date.now()
      };
      await d.collection('radmate_orders').doc(String(order.id)).set(payload, { merge: true });
    } catch (err) {
      console.warn('[RadMate Sync] pushOrder error:', err && err.message ? err.message : err);
    }
  }
  window.rmSyncOrderNow = pushOrderToFirestore;
  async function logSecurityEvent(type, detail, meta) {
    try {
      const evtType = String(type || 'SUSPICIOUS').toUpperCase();
      const now = Date.now();
      const prevTs = _secThrottle.get(evtType) || 0;
      if (now - prevTs < 60000) return; // max 1 log per event type per 60s
      _secThrottle.set(evtType, now);

      const u = currentFbUser();
      const stUser = (typeof state !== 'undefined' && state.user) ? state.user : null;
      const rec = {
        id: 'sec_' + now + '_' + Math.floor(Math.random() * 10000),
        type: evtType,
        detail: String(detail || '').slice(0, 260),
        userUid: (u && u.uid) ? u.uid : 'anon',
        userEmail: String((meta && meta.email) || (u && u.email) || (stUser && stUser.email) || 'guest').toLowerCase(),
        userName: String((stUser && stUser.name) || (u && u.displayName) || 'Guest/Unknown'),
        userAgent: (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent.slice(0, 140) : '',
        createdAt: new Date(now).toLocaleString(),
        createdAtMs: now
      };
      // Store locally immediately (capped at 80)
      try {
        const local = JSON.parse(localStorage.getItem(SEC_LOGS_KEY) || '[]');
        local.unshift(rec);
        safeSetLS(SEC_LOGS_KEY, local.slice(0, 80));
      } catch (_) {}

      const d = getDb();
      if (d && u) {
        await d.collection('radmate_security_logs').doc(rec.id).set(rec, { merge: false });
      }
    } catch (_) {}
  }
  window.rmLogSecurityEvent = logSecurityEvent;


  async function pushBugQaToFirestore(thread) {
    const d = getDb();
    const u = currentFbUser();
    if (!d || !u || !thread || !thread.id) return;
    try {
      const payload = {
        ...thread,
        userUid: thread.userUid || u.uid,
        userEmail: thread.userEmail || u.email || '',
        updatedAtMs: Date.now()
      };
      await d.collection('radmate_bug_qa').doc(String(thread.id)).set(payload, { merge: true });
    } catch (err) {
      console.warn('[RadMate Sync] pushBugQa error:', err && err.message ? err.message : err);
    }
  }

  function maybeAttachBotReply(thread) {
    const cfg = loadBotCfg();
    if (cfg.status !== 'away') return thread;
    thread.replies = Array.isArray(thread.replies) ? thread.replies : [];
    const alreadyBot = thread.replies.some(r => r.sender === 'RadMate Auto-Assistant');
    if (!alreadyBot) {
      thread.replies.push({
        sender: 'RadMate Auto-Assistant',
        text: cfg.awayMessage + `\n(Ticket ID: ${thread.id})`,
        createdAt: new Date().toLocaleString()
      });
    }
    return thread;
  }

  function wrapLocalWriters() {
    if (typeof window.saveBugQaThreads === 'function' && !window._rmWrappedSaveBugQa) {
      window._rmWrappedSaveBugQa = true;
      const origSaveBug = window.saveBugQaThreads;
      window.saveBugQaThreads = function (arr) {
        if (Array.isArray(arr) && arr.length > 0 && !(arr[0].replies && arr[0].replies.length)) {
          arr[0] = maybeAttachBotReply(arr[0]);
        }
        const res = origSaveBug.apply(this, arguments);
        if (Array.isArray(arr) && arr.length > 0) pushBugQaToFirestore(arr[0]);
        return res;
      };
    }

    if (typeof window.submitFeedback === 'function' && !window._rmWrappedSubmitFeedback) {
      window._rmWrappedSubmitFeedback = true;
      const origSubmit = window.submitFeedback;
      window.submitFeedback = function (e) {
        const res = origSubmit.apply(this, arguments);
        try {
          const arr = JSON.parse(localStorage.getItem('radmate_bug_qa_threads_v1') || '[]');
          if (arr.length > 0) {
            arr[0] = maybeAttachBotReply(arr[0]);
            safeSetLS('radmate_bug_qa_threads_v1', arr);
            pushBugQaToFirestore(arr[0]);
            if (typeof window.renderUserBugQaHistory === 'function') window.renderUserBugQaHistory();
          }
        } catch (_) {}
        return res;
      };
    }

    if (typeof window.openAdminChatForPurchase === 'function' && !window._rmWrappedOpenOrder) {
      window._rmWrappedOpenOrder = true;
      const origOpen = window.openAdminChatForPurchase;
      window.openAdminChatForPurchase = function () {
        const res = origOpen.apply(this, arguments);
        try {
          if (typeof state !== 'undefined' && Array.isArray(state.orders) && state.orders.length > 0) {
            pushOrderToFirestore(state.orders[0]);
          }
        } catch (_) {}
        return res;
      };
    }

    if (!window._rmOrderSyncTick) {
      window._rmOrderSyncTick = true;
      const lastOrderSigs = new Map();
      setInterval(() => {
        try {
          if (typeof state === 'undefined' || !Array.isArray(state.orders) || !state.orders.length) return;
          state.orders.slice(0, 20).forEach(ord => {
            if (!ord || !ord.id) return;
            const ssLen = (ord.screenshotUrl || '').length;
            const sig = `${ord.status}|${(ord.messages || []).length}|${ssLen}|${ord.adminEta || ''}`;
            const prev = lastOrderSigs.get(String(ord.id));
            if (sig !== prev) {
              lastOrderSigs.set(String(ord.id), sig);
              if (prev !== undefined) pushOrderToFirestore(ord);
            }
          });
        } catch (_) {}
      }, 2000);
    }
  }

  function mergeById(localArr, remoteArr) {
    const map = new Map();
    (localArr || []).forEach(x => { if (x && x.id) map.set(String(x.id), x); });
    (remoteArr || []).forEach(x => { if (x && x.id) map.set(String(x.id), x); });
    return Array.from(map.values()).sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  }

  // Update unread badge directly on the Admin Tool nav button (NO floating pill!)
  function updateAdminNavBadge(totalUnread) {
    const oldFab = document.getElementById('rm-admin-inbox-fab');
    if (oldFab) oldFab.remove();
    if (!isFounderAdmin()) return;

    const targets = document.querySelectorAll('#desktop-nav button, #mobile-bottom-nav button');
    targets.forEach(btn => {
      const oc = btn.getAttribute('onclick') || '';
      if (!oc.includes("'admin'")) return;
      let badge = btn.querySelector('.rm-admin-nav-dot');
      if (totalUnread > 0) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'rm-admin-nav-dot';
          badge.style.cssText = 'margin-left:auto;background:#ef4444;color:#fff;font-size:10px;font-weight:900;padding:1px 6px;border-radius:999px;line-height:1.3;';
          btn.appendChild(badge);
        }
        badge.textContent = String(totalUnread);
      } else if (badge) {
        badge.remove();
      }
    });
  }

  function openImageZoomModal(src, title) {
    let z = document.getElementById('rm-slip-zoom-modal');
    if (z) z.remove();
    z = document.createElement('div');
    z.id = 'rm-slip-zoom-modal';
    z.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:rgba(0,0,0,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;cursor:zoom-out;';
    z.innerHTML = `<div style="color:#fff;font-size:12px;font-weight:800;margin-bottom:8px;">${escHtml(title || 'Payment Screenshot')} (Tap anywhere to close)</div><img src="${src}" style="max-width:95vw;max-height:85vh;border-radius:12px;object-fit:contain;box-shadow:0 16px 48px rgba(0,0,0,0.6);" />`;
    z.onclick = () => z.remove();
    document.body.appendChild(z);
  }

  function openAdminBotSettingsModal() {
    const cfg = loadBotCfg();
    let ov = document.getElementById('rm-admin-bot-modal');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'rm-admin-bot-modal';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483520;background:rgba(2,6,23,0.9);display:flex;align-items:center;justify-content:center;padding:12px;font-family:system-ui,sans-serif;';
    ov.innerHTML = `
      <div style="background:#fff;color:#0f172a;border-radius:20px;max-width:520px;width:96vw;padding:18px;box-shadow:0 20px 60px rgba(0,0,0,0.5);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h3 style="margin:0;font-size:16px;font-weight:900;">🤖 Bot Auto-Reply &amp; Alert Settings</h3>
          <button id="rm-bot-close" style="border:none;background:#e2e8f0;color:#0f172a;border-radius:9px;padding:4px 10px;font-weight:900;cursor:pointer;">✕</button>
        </div>
        <div style="display:grid;gap:10px;font-size:12px;">
          <div>
            <label style="font-weight:800;display:block;margin-bottom:4px;">Admin Availability Status</label>
            <select id="rm-bot-status" style="width:100%;padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;font-weight:700;">
              <option value="online" ${cfg.status==='online'?'selected':''}>🟢 Online (Direct Admin Reply)</option>
              <option value="away" ${cfg.status==='away'?'selected':''}>🌙 Away / Busy (Auto-Reply Bot ON)</option>
            </select>
          </div>
          <div>
            <label style="font-weight:800;display:block;margin-bottom:4px;">Auto-Reply Message (when Away)</label>
            <textarea id="rm-bot-msg" rows="4" style="width:100%;padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;font-size:11.5px;">${escHtml(cfg.awayMessage)}</textarea>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-weight:700;">
            <input id="rm-bot-sound" type="checkbox" ${cfg.soundAlerts?'checked':''} />
            Play alert chime on new Order / Slip / Bug Q&amp;A
          </label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="rm-bot-perm" type="button" style="flex:1;padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-weight:800;cursor:pointer;">🔔 Enable Browser Alerts</button>
            <button id="rm-bot-save" type="button" style="flex:1;padding:8px 12px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;">💾 Save Settings</button>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:14px 0 6px;gap:8px;">
          <h4 style="margin:0;font-size:13px;font-weight:900;color:#be123c;">🛡️ Security Alerts (${secLogs.length}${secUnread ? ` • ${secUnread} new` : ''})</h4>
          ${secLogs.length ? `<button id="rm-sec-mark-seen" style="border:none;background:#ffe4e6;color:#9f1239;border-radius:8px;padding:3px 9px;font-size:10px;font-weight:800;cursor:pointer;">Mark Seen</button>` : ''}
        </div>
        <div style="display:grid;gap:6px;margin-bottom:6px;">
          ${secLogs.slice(0, 25).map(s => {
            const isHigh = /TAMPER|DEVTOOLS|TOO_MANY/.test(s.type || '');
            return `<div style="padding:8px 10px;border-radius:10px;border:1px solid ${isHigh ? '#fda4af' : '#fed7aa'};background:${isHigh ? '#fff1f2' : '#fff7ed'};font-size:11px;">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
                <span style="font-size:9.5px;font-weight:900;padding:1px 6px;border-radius:999px;background:${isHigh ? '#be123c' : '#c2410c'};color:#fff;">${escHtml(s.type || 'ALERT')}</span>
                <span style="font-size:9.5px;color:#64748b;">${escHtml(s.createdAt || '')}</span>
              </div>
              <div style="margin-top:3px;color:#0f172a;font-weight:700;">${escHtml(s.userEmail || 'guest')} — ${escHtml(s.detail || '')}</div>
            </div>`;
          }).join('') || '<p style="font-size:11px;color:#94a3b8;">No security alerts recorded.</p>'}
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    document.getElementById('rm-bot-close').onclick = () => ov.remove();
    document.getElementById('rm-bot-perm').onclick = async () => {
      if (typeof Notification === 'undefined') return notify('Browser notifications not supported.', 'warning');
      const res = await Notification.requestPermission();
      notify(res === 'granted' ? '✅ Desktop Alerts Enabled!' : 'Permission: ' + res, res === 'granted' ? 'success' : 'warning');
    };
    document.getElementById('rm-bot-save').onclick = () => {
      saveBotCfg({
        status: document.getElementById('rm-bot-status').value,
        awayMessage: document.getElementById('rm-bot-msg').value.trim(),
        soundAlerts: document.getElementById('rm-bot-sound').checked
      });
      notify('✅ Bot & Alert settings saved!', 'success');
      ov.remove();
    };
  }

  function openAdminLiveInboxModal() {
    const orders = (typeof state !== 'undefined' && Array.isArray(state.orders)) ? state.orders : [];
    const bugs = (() => { try { return JSON.parse(localStorage.getItem('radmate_bug_qa_threads_v1') || '[]'); } catch (_) { return []; } })();
    const secLogs = (() => { try { return JSON.parse(localStorage.getItem(SEC_LOGS_KEY) || '[]'); } catch (_) { return []; } })();
    const secSeenMs = Number(localStorage.getItem(SEC_SEEN_KEY) || '0') || 0;
    const secUnread = secLogs.filter(x => (x.createdAtMs || 0) > secSeenMs).length;

    let ov = document.getElementById('rm-admin-live-inbox');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'rm-admin-live-inbox';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483500;background:rgba(2,6,23,0.92);display:flex;align-items:center;justify-content:center;padding:10px;font-family:system-ui,sans-serif;';
    ov.innerHTML = `
      <div style="background:#fff;color:#0f172a;border-radius:20px;max-width:740px;width:96vw;max-height:92vh;overflow-y:auto;padding:16px;box-shadow:0 20px 60px rgba(0,0,0,0.5);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap;">
          <h3 style="margin:0;font-size:16px;font-weight:900;">🔔 Live Admin Inbox (Orders, Slips &amp; Support)</h3>
          <div style="display:flex;gap:6px;">
            <button id="rm-ai-bot" style="border:none;background:#4f46e5;color:#fff;border-radius:9px;padding:5px 10px;font-size:11px;font-weight:800;cursor:pointer;">🤖 Bot (${loadBotCfg().status === 'away' ? 'Away ON' : 'Online'})</button>
            <button id="rm-ai-close" style="border:none;background:#e2e8f0;color:#0f172a;border-radius:9px;padding:5px 10px;font-weight:900;cursor:pointer;">✕</button>
          </div>
        </div>
        <h4 style="margin:8px 0 6px;font-size:13px;font-weight:900;color:#b45309;">💰 Orders, Report Hub &amp; Service Chats (${orders.length})</h4>
        <div style="display:grid;gap:8px;margin-bottom:14px;">
          ${orders.slice(0, 25).map(o => `<div style="padding:10px 12px;border-radius:12px;border:1px solid #fde68a;background:#fffbeb;font-size:11.5px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <div style="min-width:0;flex:1;">
                <strong>${escHtml(o.userName || 'User')}</strong> — ${escHtml(o.itemTitle || '')} (${escHtml(o.amount || '')})
                <div style="font-size:10px;color:#64748b;margin-top:2px;">Status: <strong>${escHtml(o.status || 'Draft')}</strong> • ${(o.messages || []).length} msgs ${o.adminEta ? `• <strong style="color:#0f766e;">ETA: ${escHtml(o.adminEta)}</strong>` : ''}</div>
              </div>
              <button data-open-ord="${escHtml(o.id)}" style="border:none;background:#0f172a;color:#fff;border-radius:8px;padding:5px 10px;font-size:10.5px;font-weight:800;cursor:pointer;">Open Chat</button>
            </div>
            ${o.screenshotUrl ? `<div style="margin-top:6px;display:flex;align-items:center;gap:8px;">
              <img data-zoom-slip="${escHtml(o.id)}" src="${o.screenshotUrl}" alt="Payment Slip" style="height:64px;width:64px;object-fit:cover;border-radius:8px;border:2px solid #f59e0b;cursor:zoom-in;" />
              <span style="font-size:10.5px;color:#92400e;font-weight:700;">📎 Screenshot attached — tap to zoom</span>
            </div>` : ''}
            <div style="display:flex;gap:6px;margin-top:6px;">
              <input data-eta-inp="${escHtml(o.id)}" type="text" value="${escHtml(o.adminEta || '')}" placeholder="Admin ETA (e.g. Ready today 5:30 PM)" style="flex:1;padding:4px 8px;border:1px solid #cbd5e1;border-radius:8px;font-size:10.5px;background:#fff;" />
              <button data-eta-btn="${escHtml(o.id)}" style="border:none;background:#0f766e;color:#fff;border-radius:8px;padding:4px 9px;font-size:10px;font-weight:800;cursor:pointer;">Save ETA</button>
            </div>
          </div>`).join('') || '<p style="font-size:11px;color:#94a3b8;">No orders yet.</p>'}
        </div>
        <h4 style="margin:8px 0 6px;font-size:13px;font-weight:900;color:#0369a1;">💬 Report a Bug / Q&amp;A (${bugs.length})</h4>
        <div style="display:grid;gap:7px;">
          ${bugs.slice(0, 25).map(t => `<div style="padding:10px 12px;border-radius:12px;border:1px solid #e2e8f0;background:#f8fafc;font-size:11.5px;">
            <div style="display:flex;justify-content:space-between;gap:8px;">
              <strong>${escHtml(t.userName || 'User')}</strong>
              <span style="font-size:10px;padding:1px 7px;border-radius:999px;background:${t.status==='Open'?'#fef3c7':'#dcfce7'};color:#0f172a;font-weight:800;">${escHtml(t.status || 'Open')}</span>
            </div>
            <div style="margin:4px 0;color:#1e293b;">${escHtml(t.message || '')}</div>
            ${(t.replies || []).map(r => `<div style="margin:3px 0;padding:4px 8px;border-radius:7px;background:${r.sender==='Admin'?'#dcfce7':'#e0f2fe'};font-size:10.5px;"><strong>${escHtml(r.sender)}:</strong> ${escHtml(r.text)}</div>`).join('')}
            <div style="font-size:10px;color:#64748b;margin:4px 0;">${escHtml(t.createdAt || '')}</div>
            <div style="display:flex;gap:6px;">
              <input data-reply-inp="${escHtml(t.id)}" type="text" placeholder="Reply to user..." style="flex:1;padding:5px 8px;border:1px solid #cbd5e1;border-radius:8px;font-size:11px;" />
              <button data-reply-btn="${escHtml(t.id)}" style="border:none;background:#0284c7;color:#fff;border-radius:8px;padding:5px 10px;font-size:10.5px;font-weight:800;cursor:pointer;">Reply</button>
            </div>
          </div>`).join('') || '<p style="font-size:11px;color:#94a3b8;">No bug/Q&amp;A messages yet.</p>'}
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    document.getElementById('rm-ai-close').onclick = () => ov.remove();
    document.getElementById('rm-ai-bot').onclick = () => { ov.remove(); openAdminBotSettingsModal(); };
    const secSeenBtn = document.getElementById('rm-sec-mark-seen');
    if (secSeenBtn) secSeenBtn.onclick = () => {
      try { localStorage.setItem(SEC_SEEN_KEY, String(Date.now())); } catch (_) {}
      updateAdminNavBadge((orders.filter(o => o.status === 'Pending' || o.status === 'Draft').length) + (bugs.filter(t => t.status === 'Open').length));
      openAdminLiveInboxModal();
    };
    ov.querySelectorAll('[data-open-ord]').forEach(b => {
      b.onclick = () => { ov.remove(); if (typeof viewOrderChat === 'function') viewOrderChat(b.dataset.openOrd); };
    });
    ov.querySelectorAll('[data-zoom-slip]').forEach(img => {
      img.onclick = () => {
        const o = orders.find(x => String(x.id) === String(img.dataset.zoomSlip));
        if (o && o.screenshotUrl) openImageZoomModal(o.screenshotUrl, `${o.userName} — ${o.itemTitle}`);
      };
    });
    ov.querySelectorAll('[data-eta-btn]').forEach(b => {
      b.onclick = async () => {
        const oid = b.dataset.etaBtn;
        const inp = ov.querySelector(`[data-eta-inp="${oid}"]`);
        const eta = (inp && inp.value || '').trim();
        const o = orders.find(x => String(x.id) === String(oid));
        if (!o) return;
        o.adminEta = eta;
        o.updatedAtMs = Date.now();
        o.messages = Array.isArray(o.messages) ? o.messages : [];
        o.messages.push({ sender: 'admin', text: `📅 Admin ခန့်မှန်းရရှိမည့်အချိန် (ETA): ${eta}` });
        safeSetLS('radmate_orders_v1', orders);
        await pushOrderToFirestore(o);
        notify('✅ Admin ETA saved & sent to user!', 'success');
        openAdminLiveInboxModal();
      };
    });
    ov.querySelectorAll('[data-reply-btn]').forEach(b => {
      b.onclick = async () => {
        const tid = b.dataset.replyBtn;
        const inp = ov.querySelector(`[data-reply-inp="${tid}"]`);
        const txt = (inp && inp.value || '').trim();
        if (!txt) return;
        const idx = bugs.findIndex(x => String(x.id) === String(tid));
        if (idx >= 0) {
          bugs[idx].replies = Array.isArray(bugs[idx].replies) ? bugs[idx].replies : [];
          bugs[idx].replies.push({ sender: 'Admin', text: txt, createdAt: new Date().toLocaleString() });
          bugs[idx].status = 'Replied';
          bugs[idx].updatedAtMs = Date.now();
          safeSetLS('radmate_bug_qa_threads_v1', bugs);
          await pushBugQaToFirestore(bugs[idx]);
          notify('✅ Reply sent to user!', 'success');
          openAdminLiveInboxModal();
        }
      };
    });
  }


  const CLAIMED_KEY = 'rm_claimed_order_grants_v1';
  function getClaimedSet() {
    try { return new Set(JSON.parse(localStorage.getItem(CLAIMED_KEY) || '[]')); } catch (_) { return new Set(); }
  }
  function saveClaimedSet(set) {
    try { localStorage.setItem(CLAIMED_KEY, JSON.stringify(Array.from(set))); } catch (_) {}
  }
  function addUserNotif(title, message) {
    try {
      const nowIso = new Date().toISOString();
      const nid = 'n_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      const key = 'radmate_user_notifs_v1';
      const arr = JSON.parse(localStorage.getItem(key) || '[]');
      arr.unshift({ id: nid, title, message, createdAt: nowIso, read: false, category: 'grant' });
      localStorage.setItem(key, JSON.stringify(arr.slice(0, 40)));
      if (typeof state !== 'undefined') {
        if (!Array.isArray(state.notifications)) state.notifications = [];
        state.notifications.unshift({ id: nid, title, msg: message, time: nowIso, read: false });
        if (!Array.isArray(state.notificationsFeed)) state.notificationsFeed = [];
        state.notificationsFeed.unshift({ id: nid, title, body: message, timestamp: nowIso, read: false, category: 'grant' });
        state.notificationsFeed = state.notificationsFeed.slice(0, 60);
        if (typeof saveState === 'function') saveState(true);
        if (typeof updateNotifBadge === 'function') updateNotifBadge();
      }
    } catch (_) {}
  }
  function applyApprovedGrantsForBuyer(remoteOrders) {
    if (isFounderAdmin() || typeof state === 'undefined' || !state.user) return;
    const claimed = getClaimedSet();
    let changed = false;
    (remoteOrders || []).forEach(o => {
      if (!o || !o.id || o.status !== 'Approved' || claimed.has(String(o.id))) return;
      const gp = o.grantPayload || {
        itemType: o.itemType, itemId: o.itemId, itemTitle: o.itemTitle,
        coinAmt: Number(o.coinAmt) || 0, planCode: '1m', planLabel: '1 Month', days: 30
      };
      let summary = '';
      if (gp.itemType === 'premium') {
        state.user.premiumAccess = true;
        state.user.isPremium = true;
        state.user.premiumPlanCode = gp.planCode || '1m';
        state.user.premiumDurationLabel = gp.planLabel || '1 Month';
        if (gp.pct != null) state.user.discountPct = gp.pct;
        state.user.premiumExpiresAt = gp.days === null ? 'LIFETIME' : new Date(Date.now() + (gp.days || 30) * 86400000).toISOString();
        state.user.membershipExpiry = state.user.premiumExpiresAt;
        state.user.membership = 'Premium (' + (gp.planLabel || '1 Month') + ')';
        state.user.avatarFrame = 'premium';
        state.user.assignedFrameId = 'premium';
        state.user.adminFrameChoice = 'premium';
        state.user.selectedFrame = 'premium';
        state.user.purchasedAt = new Date().toISOString();
        state.role = 'paid';
        const bonusC = Number(gp.coinAmt) || 60;
        state.user.coins = (Number(state.user.coins) || 0) + bonusC;
        summary = `🎉 Premium (${gp.planLabel || '1 Month'}) Approved! Premium Frame + ${bonusC} Gold Coins ထည့်ပေးလိုက်ပါပြီ။`;
      } else if (gp.itemType === 'coins') {
        const addC = Number(gp.coinAmt || o.coinAmt) || 0;
        state.user.coins = (Number(state.user.coins) || 0) + addC;
        summary = `💰 +${addC.toLocaleString()} Gold Coins သင့်အကောင့်ထဲသို့ ထည့်သွင်းပေးလိုက်ပါပြီ!`;
      } else if (gp.itemType === 'course') {
        if (!state.unlockedCourses) state.unlockedCourses = {};
        state.unlockedCourses[gp.itemId] = true;
        summary = `✅ Course Unlocked: ${gp.itemTitle || gp.itemId}`;
      } else if (gp.itemType === 'consultation') {
        state.consultationBalanceMMK = (Number(state.consultationBalanceMMK) || 0) + 15000;
        summary = `✅ Consultation Balance credited!`;
      } else if (gp.itemType === 'news') {
        if (!state.unlockedNews) state.unlockedNews = {};
        state.unlockedNews[gp.itemId] = true;
        summary = `✅ Unlocked: ${gp.itemTitle || gp.itemId}`;
      }
      claimed.add(String(o.id));
      changed = true;
      if (summary) {
        addUserNotif(gp.itemType === 'premium' ? '🎉 Premium Approved!' : '💰 Gold Coins Added!', summary);
        playAlertChime();
        notify(summary, 'success');
        pushDesktopAlert('RadMate Order Approved!', summary);
      }
    });
    if (changed) {
      saveClaimedSet(claimed);
      if (typeof saveState === 'function') saveState(true);
      if (typeof saveRegisteredUser === 'function') try { saveRegisteredUser(state.user); } catch (_) {}
      if (typeof renderApp === 'function') renderApp();
    }
  }


  let lastProfileSyncSig = '';
  async function syncMyProfileToFirestore() {
    const d = getDb();
    const u = currentFbUser();
    if (!d || !u || typeof state === 'undefined' || !state.user || state.role === 'guest') return;
    // IMPORTANT: Never include restricted keys (role, isAdmin, isPremium, premiumUntil, banned) for non-admins!
    const safeDoc = {
      uid: u.uid,
      name: state.user.name || u.displayName || (u.email || '').split('@')[0] || 'RadMate User',
      email: String(u.email || state.user.email || '').toLowerCase(),
      phone: state.user.phone || '',
      coins: Number(state.user.coins) || 0,
      membership: state.user.membership || 'Free',
      membershipExpiry: state.user.membershipExpiry || '',
      assignedFrameId: state.user.assignedFrameId || 'default',
      adminFrameChoice: state.user.adminFrameChoice || (state.user.premiumAccess ? 'premium' : ''),
      defaultAvatarId: state.user.defaultAvatarId || 'default',
      verified: Boolean(u.emailVerified || state.user.verified),
      lastActiveAt: new Date().toISOString(),
      updatedAtMs: Date.now()
    };
    const sig = `${safeDoc.uid}|${safeDoc.name}|${safeDoc.email}|${safeDoc.coins}|${safeDoc.membership}|${safeDoc.assignedFrameId}|${safeDoc.adminFrameChoice}|${safeDoc.defaultAvatarId}`;
    if (sig === lastProfileSyncSig) return;
    lastProfileSyncSig = sig;
    try {
      await d.collection('users').doc(u.uid).set(safeDoc, { merge: true });
    } catch (err) {
      console.warn('[RadMate Sync] profile upsert error:', err && err.message ? err.message : err);
    }
  }
  window.rmSyncUserDocAsAdmin = async function (userObj) {
    if (!isFounderAdmin() || !userObj) return;
    const d = getDb();
    if (!d) return;
    let uid = userObj.uid || userObj.id || '';
    try {
      if (!uid && userObj.email) {
        const em = String(userObj.email).trim().toLowerCase();
        const q = await d.collection('users').where('email', '==', em).limit(1).get();
        if (!q.empty) uid = q.docs[0].id;
      }
      if (!uid) return;
      await d.collection('users').doc(String(uid)).set({ ...userObj, uid: String(uid), updatedAtMs: Date.now() }, { merge: true });
    } catch (err) {
      console.warn('[RadMate Sync] admin user update error:', err && err.message ? err.message : err);
    }
  };

  function startListeners() {
    const d = getDb();
    const u = currentFbUser();
    if (!d || !u) return;
    const admin = isFounderAdmin();
    if (startedForUid === u.uid && startedAsAdmin === admin) return;
    startedForUid = u.uid;
    startedAsAdmin = admin;
    if (unsubOrders) { try { unsubOrders(); } catch (_) {} unsubOrders = null; }
    if (unsubBugQa) { try { unsubBugQa(); } catch (_) {} unsubBugQa = null; }
    if (unsubUser) { try { unsubUser(); } catch (_) {} unsubUser = null; }
    if (unsubSec) { try { unsubSec(); } catch (_) {} unsubSec = null; }
    const ordRef = admin ? d.collection('radmate_orders') : d.collection('radmate_orders').where('userUid', '==', u.uid);
    const bugRef = admin ? d.collection('radmate_bug_qa') : d.collection('radmate_bug_qa').where('userUid', '==', u.uid);

    unsubOrders = ordRef.onSnapshot(snap => {
      const remote = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const curIds = new Set(remote.map(x => x.id));
      if (admin && lastOrderIds !== null) {
        for (const r of remote) {
          if (!lastOrderIds.has(r.id)) {
            playAlertChime();
            notify(`🔔 New Order / Slip: ${r.userName || 'User'} (${r.itemTitle || ''})`, 'info');
            pushDesktopAlert('RadMate New Order / Payment Slip', `${r.userName || 'User'} — ${r.itemTitle || ''}`);
            break;
          }
        }
      }
      lastOrderIds = curIds;
      if (typeof state !== 'undefined') {
        state.orders = mergeById(state.orders || [], remote).slice(0, 120);
        safeSetLS('radmate_orders_v1', state.orders);
      }
      applyApprovedGrantsForBuyer(remote);
      const pending = remote.filter(o => o.status === 'Pending' || o.status === 'Draft').length;
      const openBugs = (() => { try { return JSON.parse(localStorage.getItem('radmate_bug_qa_threads_v1') || '[]').filter(t => t.status === 'Open').length; } catch (_) { return 0; } })();
      updateAdminNavBadge(pending + openBugs);
    }, err => console.warn('[RadMate Sync] orders listen error:', err && err.message));

    unsubBugQa = bugRef.onSnapshot(snap => {
      const remote = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const curIds = new Set(remote.map(x => x.id));
      if (admin && lastBugIds !== null) {
        for (const r of remote) {
          if (!lastBugIds.has(r.id)) {
            playAlertChime();
            notify(`🔔 New Bug / Q&A from ${r.userName || 'User'}`, 'info');
            pushDesktopAlert('RadMate New Support Message', `${r.userName || 'User'}: ${(r.message || '').slice(0, 80)}`);
            break;
          }
        }
      }
      lastBugIds = curIds;
      let local = [];
      try { local = JSON.parse(localStorage.getItem('radmate_bug_qa_threads_v1') || '[]'); } catch (_) {}
      const merged = mergeById(local, remote).slice(0, 120);
      safeSetLS('radmate_bug_qa_threads_v1', merged);
      if (typeof window.renderUserBugQaHistory === 'function') window.renderUserBugQaHistory();
      const openBugs = remote.filter(t => t.status === 'Open').length;
      const pending = (typeof state !== 'undefined' && Array.isArray(state.orders)) ? state.orders.filter(o => o.status === 'Pending' || o.status === 'Draft').length : 0;
      updateAdminNavBadge(pending + openBugs);
    }, err => console.warn('[RadMate Sync] bugqa listen error:', err && err.message));
    if (admin) {
      unsubSec = d.collection('radmate_security_logs').orderBy('createdAtMs', 'desc').limit(80).onSnapshot(snap => {
        const remote = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const curIds = new Set(remote.map(x => x.id));
        if (lastSecIds !== null) {
          for (const r of remote) {
            if (!lastSecIds.has(r.id)) {
              playAlertChime();
              notify(`🛡️ Security Alert (${r.type || 'ALERT'}): ${r.userEmail || 'guest'}`, 'error');
              pushDesktopAlert('RadMate Security Alert', `${r.type}: ${r.userEmail || 'guest'} — ${r.detail || ''}`);
              break;
            }
          }
        }
        lastSecIds = curIds;
        safeSetLS(SEC_LOGS_KEY, remote.slice(0, 80));
        const seenMs = Number(localStorage.getItem(SEC_SEEN_KEY) || '0') || 0;
        const secUnread = remote.filter(x => (x.createdAtMs || 0) > seenMs).length;
        const pending = (typeof state !== 'undefined' && Array.isArray(state.orders)) ? state.orders.filter(o => o.status === 'Pending' || o.status === 'Draft').length : 0;
        const openBugs = (() => { try { return JSON.parse(localStorage.getItem('radmate_bug_qa_threads_v1') || '[]').filter(t => t.status === 'Open').length; } catch (_) { return 0; } })();
        updateAdminNavBadge(pending + openBugs + secUnread);
      }, err => console.warn('[RadMate Sync] sec logs listen error:', err && err.message));
    }
    if (!admin) {
      unsubUser = d.collection('users').doc(u.uid).onSnapshot(docSnap => {
        if (!docSnap.exists || typeof state === 'undefined' || !state.user) return;
        const data = docSnap.data() || {};
        let ch = false;
        if (data.assignedFrameId && state.user.assignedFrameId !== data.assignedFrameId) {
          state.user.assignedFrameId = data.assignedFrameId;
          if (['admin','honorable','premium','free'].includes(data.assignedFrameId)) {
            state.user.adminFrameChoice = data.assignedFrameId;
          }
          ch = true;
        }
        if (data.adminFrameChoice && ['admin','honorable','premium','free'].includes(data.adminFrameChoice) && state.user.adminFrameChoice !== data.adminFrameChoice) {
          state.user.adminFrameChoice = data.adminFrameChoice; ch = true;
        }
        if (data.defaultAvatarId && state.user.defaultAvatarId !== data.defaultAvatarId) {
          state.user.defaultAvatarId = data.defaultAvatarId; ch = true;
        }
        if (data.premiumAccess === true && !state.user.premiumAccess) {
          state.user.premiumAccess = true; state.role = 'paid'; ch = true;
        }
        if (typeof data.coins === 'number' && Number.isFinite(data.coins) && data.coins !== Number(state.user.coins) && data.updatedAtMs && data.updatedAtMs > (Number(state.user.lastLocalCoinSyncMs) || 0)) {
          state.user.coins = data.coins;
          state.user.lastLocalCoinSyncMs = data.updatedAtMs;
          ch = true;
        }
        if (data.name && typeof data.name === 'string' && state.user.name !== data.name) {
          state.user.name = data.name; ch = true;
        }
        if (data.membership && typeof data.membership === 'string' && state.user.membership !== data.membership && data.membership !== 'Free') {
          state.user.membership = data.membership; ch = true;
        }
        if (data.membershipExpiry && state.user.membershipExpiry !== data.membershipExpiry) {
          state.user.membershipExpiry = data.membershipExpiry; ch = true;
        }
        if (data.verified === true && !state.user.verified) {
          state.user.verified = true; ch = true;
        }
        if ((state.user.premiumAccess || state.role === 'paid') && (!state.user.adminFrameChoice || state.user.adminFrameChoice === 'free')) {
          state.user.adminFrameChoice = 'premium'; ch = true;
        }
        if (ch) {
          if (typeof saveState === 'function') saveState(true);
          if (typeof renderApp === 'function') renderApp();
        }
      }, () => {});
    }
  }

  window.openAdminLiveInboxModal = openAdminLiveInboxModal;
  window.openAdminBotSettingsModal = openAdminBotSettingsModal;
  setInterval(() => {
    wrapLocalWriters();
    startListeners();
    syncMyProfileToFirestore();
  }, 1500);
})();

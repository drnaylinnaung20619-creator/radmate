// RadMate v6.2.1 — Secure Firestore Protected Content Loader (LOCKDOWN MODE)
// Fetches protected MCQs, Notes & Clinical data ONLY for verified authenticated users.
// Uses IndexedDB caching so repeat visits cost only 1 Firestore read (_manifest).
(function () {
  const PROTECTED_FILES = [
    'data/medical_articles.js',
    'data/rad_dictionary_cases.js',
    'data/rad_calculators_pro.js',
    'data/procedure_protocols.js',
    'data/reporting_templates.js',
    'data/ddx_data.js',
    'data/scores_classifiers.js',
    'data/scores_docx_missing.js',
    'data/normal_variants.js',
    'data/grainger_mcqs.js',
    'data/dacie_mcqs.js',
    'data/extra_book_mcqs.js',
    'data/frcr2a_lindsay_sbas.js',
    'data/sba_modern_notes.js',
    'data/radiography_techniques.js',
    'data/bontrager_data.js',
    'data/tnm_staging.js',
    'data/anatomy_msq.js',
    'data/procedures_data.js',
    'data/usg_measurements.js',
    'data/signs_chest_abdomen.js',
    'data/pocket_atlas_anatomy.js'
  ];

  const IDB_NAME = 'radmate_secure_content_v1';
  const IDB_STORE = 'files';
  let _loadedOnce = false;
  let _loadingNow = false;

  function safeDocId(path) {
    return path.replace(/[^a-zA-Z0-9_-]/g, '_');
  }

  function openCacheDb() {
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: 'docId' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function idbGet(db, docId) {
    if (!db) return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(docId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function idbPut(db, record) {
    if (!db) return Promise.resolve();
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (_) {
        resolve();
      }
    });
  }

  function showPill(text, bg) {
    let el = document.getElementById('rm-fs-load-pill');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rm-fs-load-pill';
      el.style.cssText = 'position:fixed;bottom:14px;right:14px;z-index:2147482500;padding:8px 14px;border-radius:999px;font-family:system-ui,sans-serif;font-size:12px;font-weight:700;color:#fff;box-shadow:0 8px 24px rgba(15,23,42,0.28);transition:opacity 0.3s;';
      document.body.appendChild(el);
    }
    el.style.background = bg || '#0f766e';
    el.style.opacity = '1';
    el.textContent = text;
    return el;
  }

  function hidePillDelayed(ms) {
    setTimeout(() => {
      const el = document.getElementById('rm-fs-load-pill');
      if (el) {
        el.style.opacity = '0';
        setTimeout(() => { if (el.parentNode) el.remove(); }, 350);
      }
    }, ms || 2200);
  }

  function execGlobalScript(relPath, code) {
    try {
      const s = document.createElement('script');
      s.setAttribute('data-rm-protected', relPath);
      s.textContent = code;
      (document.head || document.documentElement).appendChild(s);
    } catch (e) {
      console.error('Error executing protected module:', relPath, e);
    }
  }

  function isStudyOverlayActive() {
    return !!(document.getElementById('rm-sec-anat-modal') || document.getElementById('rm-auto-quiz-overlay'));
  }

  function triggerAppHooks() {
    try { if (typeof mergeDdxQuizIntoQuestions === 'function') mergeDdxQuizIntoQuestions(); } catch (_) {}
    try { if (typeof window.mergeTextbookMcqs === 'function') window.mergeTextbookMcqs(); } catch (_) {}
    try { if (typeof window._rmInstallRadsFigoHooks === 'function') window._rmInstallRadsFigoHooks(); } catch (_) {}
    if (isStudyOverlayActive()) return;
    try { if (typeof refreshWorkmatePreserveFocus === 'function' && typeof state !== 'undefined' && state.activeTab === 'workmate') refreshWorkmatePreserveFocus(); } catch (_) {}
    try { if (typeof renderTabContent === 'function' && typeof state !== 'undefined' && state.activeTab) renderTabContent(); } catch (_) {}
    try { if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons(); } catch (_) {}
  }

  async function loadProtectedContentFromFirestore(force) {
    if (!force && _loadedOnce) return;
    if (_loadingNow) return;
    _loadingNow = true;
    try {
      const db = firebase.firestore();
      const cacheDb = await openCacheDb();

      showPill('🔐 Loading protected study data...', '#0f766e');
      const manifestSnap = await db.collection('radmate_content').doc('_manifest').get();
      if (!manifestSnap.exists) {
        window.__RM_PROTECTED_STATUS__ = { ok: false, code: 'manifest-missing', message: 'Firestore radmate_content/_manifest not uploaded yet.' };
        showPill('⚠️ Firestore data manifest missing — run Uploader', '#b45309');
        hidePillDelayed(4000);
        return;
      }
      const manifest = manifestSnap.data() || {};
      const manifestVersion = manifest.updatedAt || 'v1';
      const entryMap = {};
      (manifest.files || []).forEach(f => { entryMap[f.file] = f; });

      let loadedCount = 0;
      let fromCache = 0;

      for (const relPath of PROTECTED_FILES) {
        // v6.5.4j: Do not overwrite freshly bundled local data files with older Firestore copies
        if (relPath === 'data/signs_chest_abdomen.js' && Array.isArray(window.RADMATE_SIGNS_CHEST_ABDOMEN) && window.RADMATE_SIGNS_CHEST_ABDOMEN.length > 0) continue;
        if (relPath === 'data/pocket_atlas_anatomy.js' && Array.isArray(window.RADMATE_POCKET_ATLAS_ANATOMY) && window.RADMATE_POCKET_ATLAS_ANATOMY.length > 0) continue;
        const meta = entryMap[relPath];
        if (!meta) continue;
        const docId = meta.docId || safeDocId(relPath);
        const totalChunks = meta.totalChunks || 1;

        let cached = await idbGet(cacheDb, docId);
        let code = '';
        const fileVer = meta.updatedAt || manifestVersion;
        if (cached && cached.manifestVersion === manifestVersion && cached.fileVer === fileVer && cached.code) {
          code = cached.code;
          fromCache++;
        } else {
          const parts = [];
          for (let c = 0; c < totalChunks; c++) {
            const cSnap = await db.collection('radmate_content').doc(`${docId}_c${c}`).get();
            if (cSnap.exists) {
              const cd = cSnap.data() || {};
              parts.push(cd.code || '');
            }
          }
          code = parts.join('');
          if (code) {
            await idbPut(cacheDb, { docId, file: relPath, manifestVersion, fileVer, code });
          }
        }

        if (code) {
          execGlobalScript(relPath, code);
          loadedCount++;
          // Incremental UI refresh so key tools appear immediately instead of waiting for all 22 modules
          if (/(usg_measurements|rad_calculators_pro|radiography_techniques|bontrager_data|normal_variants|ddx_data|rad_dictionary_cases|frcr2a_lindsay_sbas|anatomy_msq|medical_articles|signs_chest_abdomen|pocket_atlas_anatomy)/.test(relPath)) {
            triggerAppHooks();
          }
        }
        if (loadedCount % 4 === 0) {
          showPill(`🔐 Loading protected data (${loadedCount}/${PROTECTED_FILES.length})...`, '#0f766e');
        }
      }

      _loadedOnce = true;
      window.__RADMATE_PROTECTED_LOADED__ = true;
      window.__RM_PROTECTED_STATUS__ = { ok: true, loadedCount, fromCache, total: PROTECTED_FILES.length };
      triggerAppHooks();
      showPill(
        fromCache === loadedCount
          ? `🔒 Secure data ready (${loadedCount} modules, cached)`
          : `🔒 Secure data loaded (${loadedCount} modules)`,
        '#047857'
      );
      hidePillDelayed(2500);
    } catch (err) {
      const code = (err && err.code) ? String(err.code) : '';
      window.__RM_PROTECTED_STATUS__ = { ok: false, code, message: (err && err.message) || String(err) };
      console.error('Firestore protected content load error:', code, err);
      if (code === 'permission-denied') {
        showPill('⚠️ Firestore Rules blocked radmate_content — check Rules!', '#be123c');
        hidePillDelayed(10000);
      } else {
        showPill('⚠️ Could not load protected data (' + (code || 'network') + ') — tap to retry', '#be123c');
        const pill = document.getElementById('rm-fs-load-pill');
        if (pill) { pill.style.cursor = 'pointer'; pill.onclick = () => loadProtectedContentFromFirestore(); }
        hidePillDelayed(8000);
      }
    } finally {
      _loadingNow = false;
    }
  }

  function watchAuth() {
    if (typeof firebase === 'undefined' || !firebase.auth) {
      setTimeout(watchAuth, 250);
      return;
    }
    try {
      const cu = firebase.auth().currentUser;
      if (cu && cu.emailVerified) loadProtectedContentFromFirestore();
    } catch (_) {}
    firebase.auth().onAuthStateChanged((user) => {
      if (user && user.emailVerified) {
        loadProtectedContentFromFirestore();
      } else if (user && !user.emailVerified) {
        window.__RM_PROTECTED_STATUS__ = { ok: false, code: 'email-unverified', message: 'Verify your email to load study data.' };
      }
    });
  }

  window.RADMATE_PROTECTED_FILES = PROTECTED_FILES;
  window.reloadProtectedFirestoreData = loadProtectedContentFromFirestore;
  window.checkFirestoreMigrationStatus = async function () {
    const db = firebase.firestore();
    const snap = await db.collection('radmate_content').doc('_manifest').get();
    return snap.exists ? { ok: true, ...(snap.data() || {}) } : { ok: false };
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', watchAuth);
  } else {
    watchAuth();
  }
})();

// RadMate v6.5.2 — Interactive Sectional & Radiographic Anatomy Studio (Upgraded Big Cropped Viewer)
// Includes full Pocket Atlas of Radiographic Anatomy (Moeller & Reif, 3rd Ed.) — 174 tightly cropped views, 2,159 labels
(function () {
  const STORE_KEY = 'rm_sectional_anatomy_atlas_v1';
  const PA_PINS_KEY = 'rm_pocket_atlas_custom_pins_v1';
  const ADMIN_EMAIL = 'dr.naylinnaung20619@gmail.com';
  const IMG_CACHE_V = '?v=654n';

  const MODALITIES = ['XR', 'Special XR', 'USG', 'Color Doppler', 'Mammogram', 'CT', 'MRI', 'Normal Anatomy'];
  const PLANES = ['All', 'AP', 'PA', 'Lateral', 'Oblique', 'Axial', 'Coronal', 'Sagittal'];
  const LAYERS = [
    { id: 'all', label: 'All', color: '#e2e8f0' },
    { id: 'bone', label: 'Bone', color: '#facc15' },
    { id: 'muscle', label: 'Muscle', color: '#fb7185' },
    { id: 'vessels', label: 'Vessels', color: '#38bdf8' },
    { id: 'nerve', label: 'Nerve', color: '#4ade80' },
    { id: 'soft', label: 'Soft Tissue', color: '#c084fc' },
    { id: 'air', label: 'Sinus / Air', color: '#22d3ee' }
  ];

  const DEMO_SVG_URL = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 480">
      <rect width="600" height="480" fill="#090d16"/>
      <text x="300" y="28" fill="#4ade80" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle">A</text>
      <text x="300" y="466" fill="#4ade80" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle">P</text>
      <text x="24" y="245" fill="#4ade80" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle">R</text>
      <text x="576" y="245" fill="#4ade80" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle">L</text>
      <ellipse cx="300" cy="240" rx="185" ry="175" fill="#111827" stroke="#facc15" stroke-width="5"/>
      <path d="M 210 115 Q 300 62 390 115 Q 355 155 300 148 Q 245 155 210 115 Z" fill="rgba(250,204,21,0.22)" stroke="#facc15" stroke-width="2.5"/>
      <polygon points="188,162 252,148 258,220 198,215" fill="rgba(34,211,238,0.22)" stroke="#22d3ee" stroke-width="2"/>
      <polygon points="412,162 348,148 342,220 402,215" fill="rgba(34,211,238,0.22)" stroke="#22d3ee" stroke-width="2"/>
      <rect x="272" y="140" width="56" height="86" rx="14" fill="rgba(34,211,238,0.14)" stroke="#67e8f9" stroke-width="2"/>
      <line x1="300" y1="140" x2="300" y2="226" stroke="#facc15" stroke-width="2"/>
      <ellipse cx="300" cy="260" rx="52" ry="26" fill="rgba(192,132,252,0.2)" stroke="#c084fc" stroke-width="2"/>
      <rect x="142" y="210" width="22" height="58" rx="8" fill="rgba(251,113,133,0.28)" stroke="#fb7185" stroke-width="2"/>
      <rect x="436" y="210" width="22" height="58" rx="8" fill="rgba(251,113,133,0.28)" stroke="#fb7185" stroke-width="2"/>
      <circle cx="222" cy="285" r="13" fill="rgba(56,189,248,0.35)" stroke="#38bdf8" stroke-width="2"/>
      <circle cx="378" cy="285" r="13" fill="rgba(56,189,248,0.35)" stroke="#38bdf8" stroke-width="2"/>
      <ellipse cx="300" cy="340" rx="48" ry="28" fill="rgba(250,204,21,0.25)" stroke="#facc15" stroke-width="2.5"/>
      <circle cx="300" cy="340" r="12" fill="rgba(74,222,128,0.35)" stroke="#4ade80" stroke-width="2"/>
      <path d="M 225 385 Q 300 412 375 385 Q 345 368 300 370 Q 255 368 225 385 Z" fill="rgba(192,132,252,0.28)" stroke="#c084fc" stroke-width="2"/>
      <text x="300" y="438" fill="#64748b" font-family="sans-serif" font-size="11" text-anchor="middle">Schematic Demo Slice — Upload real anonymized scans in Admin Editor</text>
    </svg>`
  );

  const DEFAULT_SLICES = [
    {
      id: 'demo_ct_axial_sinus',
      modality: 'CT',
      plane: 'Axial',
      section: 'Skull & Sinuses',
      title: 'Demo: Paranasal Sinuses & Skull Base (Axial CT)',
      image: DEMO_SVG_URL,
      pins: [
        { x: 50, y: 23, layer: 'bone', en: 'Maxilla (Anterior Arch)', mm: 'အပေါ်မေးရိုး (Maxilla)', note: 'Forms the upper jaw and anterior hard palate.' },
        { x: 37, y: 39, layer: 'air', en: 'Right Maxillary Sinus', mm: 'ညာဘက် Maxillary Sinus', note: 'Largest paranasal sinus; check fluid level or mucosal thickening.' },
        { x: 50, y: 38, layer: 'air', en: 'Nasal Cavity & Septum', mm: 'နှာခေါင်းပေါက်နှင့် အလယ်ကန့်', note: 'Evaluate septal deviation, polyps, or turbinate hypertrophy.' },
        { x: 50, y: 54, layer: 'soft', en: 'Nasopharynx', mm: 'နှာခေါင်းနောက်ပိုင်း လည်ချောင်း', note: 'Check symmetry of Fossa of Rosenmüller.' },
        { x: 25.5, y: 50, layer: 'muscle', en: 'Right Mandibular Ramus / Pterygoids', mm: 'ညာဘက် မေးရိုးနှင့် ကြွက်သား', note: 'Adjacent to masticator space.' },
        { x: 37, y: 59, layer: 'vessels', en: 'Right Carotid Sheath Vessels', mm: 'ညာဘက် Carotid သွေးကြော', note: 'ICA and IJV traverse the carotid space.' },
        { x: 50, y: 71, layer: 'nerve', en: 'Cervical Spinal Cord / Canal (C1)', mm: 'ကျောရိုးနာ့ဗ်ကြောမကြီး (C1)', note: 'Central neural canal at the level of Atlas.' },
        { x: 50, y: 80, layer: 'soft', en: 'Occipital Bone / Posterior Fossa', mm: 'ဦးခေါင်းနောက်ရိုး (Occipital)', note: 'Posterior boundary of the cranial vault.' }
      ]
    }
  ];

  function layerColor(id) {
    const found = LAYERS.find(l => l.id === id);
    return found ? found.color : '#e2e8f0';
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function isVerifiedAdmin() {
    try {
      const u = (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth().currentUser : null;
      return !!(typeof state !== 'undefined' && state.role === 'admin' && u && u.emailVerified && String(u.email || '').toLowerCase() === ADMIN_EMAIL);
    } catch (_) { return false; }
  }

  function loadCustomAtlas() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return DEFAULT_SLICES.slice();
  }

  function saveCustomAtlas(list) {
    localStorage.setItem(STORE_KEY, JSON.stringify(list));
  }

  function loadPaPins() {
    try {
      return JSON.parse(localStorage.getItem(PA_PINS_KEY) || '{}') || {};
    } catch (_) { return {}; }
  }

  function savePaPins(obj) {
    try { localStorage.setItem(PA_PINS_KEY, JSON.stringify(obj)); } catch (_) {}
  }

  function getCombinedAtlas() {
    const custom = loadCustomAtlas();
    const secMods = Array.isArray(window.SECTIONAL_ANATOMY_MODULES) ? window.SECTIONAL_ANATOMY_MODULES : [];
    const pa = Array.isArray(window.RADMATE_POCKET_ATLAS_ANATOMY) ? window.RADMATE_POCKET_ATLAS_ANATOMY : [];
    const paMapped = [...secMods, ...pa].map(v => ({
      id: v.id,
      modality: v.modality || 'XR',
      plane: v.plane || 'Standard',
      section: v.section || 'Pocket Atlas',
      title: v.title,
      isSectionalModule: !!v.isSectionalModule,
      bookPage: v.bookPage,
      source: v.source || 'Pocket Atlas of Radiographic Anatomy (Moeller & Reif, 3rd Ed.)',
      image: (v.imageLbl || v.imageRx || '') + ((v.imageLbl || v.imageRx) ? IMG_CACHE_V : ''),
      imageRx: v.imageRx ? (v.imageRx + IMG_CACHE_V) : '',
      imageLbl: v.imageLbl ? (v.imageLbl + IMG_CACHE_V) : '',
      isPocketAtlas: true,
      hasVerifiedPins: !!v.hasVerifiedPins,
      labels: Array.isArray(v.labels) ? v.labels : [],
      pins: []
    }));
    return [...paMapped, ...custom];
  }

  function openSectionalAnatomyStudio(initialMod) {
    let customAtlas = loadCustomAtlas();
    let paPins = loadPaPins();
    let selMod = initialMod || 'XR';
    let selPlane = 'All';
    let selSection = 'All';
    let selLayer = 'all';
    let searchQ = '';
    let onlyPinned = false;
    let sliceIdx = 0;
    let mode = 'dual'; // 'radiograph' | 'schematic' | 'dual' | 'quiz' | 'tap' | 'labels' | 'edit'
    let zoom = 1;
    let activePinIdx = -1;
    let activeLabelNum = null;
    let tapMarker = null; // { x, y, side }
    let revealedNums = new Set();

    let ov = document.getElementById('rm-sec-anat-modal');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'rm-sec-anat-modal';
    ov.setAttribute('data-rm-study-lock', '1');
    ov.addEventListener('click', (e) => { if (e.target === ov) { e.stopPropagation(); } });
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483450;background:rgba(2,6,23,0.95);display:flex;align-items:center;justify-content:center;padding:6px;font-family:system-ui,sans-serif;color:#f8fafc;';
    document.body.appendChild(ov);
    if (!document.getElementById('rm-sa-arrow-css')) {
      const st = document.createElement('style');
      st.id = 'rm-sa-arrow-css';
      st.textContent = '@keyframes rmPulseRing{0%{transform:translate(-50%,-50%) scale(0.8);opacity:1}70%{transform:translate(-50%,-50%) scale(1.65);opacity:0.25}100%{transform:translate(-50%,-50%) scale(0.8);opacity:1}}@keyframes rmArrowBob{0%,100%{filter:drop-shadow(0 0 6px currentColor)}50%{filter:drop-shadow(0 0 14px currentColor)}}';
      document.head.appendChild(st);
    }

    function currentPool() {
      const all = getCombinedAtlas();
      const ql = searchQ.trim().toLowerCase();
      return all.filter(s => {
        if (selMod && s.modality !== selMod) return false;
        if (selPlane !== 'All' && s.plane !== selPlane) return false;
        if (selSection !== 'All' && (s.section || '') !== selSection) return false;
        if (onlyPinned && !s.hasVerifiedPins) return false;
        if (ql) {
          const hay = (s.title + ' ' + (s.section || '') + ' ' + (s.labels || []).map(l => l.name).join(' ')).toLowerCase();
          if (!hay.includes(ql)) return false;
        }
        return true;
      });
    }

    function sectionsForMod() {
      const all = getCombinedAtlas().filter(s => s.modality === selMod);
      return ['All', ...Array.from(new Set(all.map(s => s.section).filter(Boolean)))];
    }

    function render() {
      const _prevCard = document.getElementById('sa-modal-card');
      const _prevScrollTop = _prevCard ? _prevCard.scrollTop : 0;
      const _prevImgWrap = ov.querySelector('.sa-img-scroll-wrap') || ov.querySelector('[data-sa-img-wrap]');
      const _prevImgScrollLeft = _prevImgWrap ? _prevImgWrap.scrollLeft : 0;
      const _prevImgScrollTop = _prevImgWrap ? _prevImgWrap.scrollTop : 0;
      const pool = currentPool();
      if (sliceIdx >= pool.length) sliceIdx = Math.max(0, pool.length - 1);
      const slice = pool[sliceIdx] || null;
      if (slice && slice.isPocketAtlas && activeLabelNum == null && Array.isArray(slice.labels) && slice.labels.length > 0) {
        const firstPinned = slice.labels.find(lb => lb.rxX != null && lb.lblX != null);
        activeLabelNum = firstPinned ? firstPinned.num : slice.labels[0].num;
      }
      const isAdmin = isVerifiedAdmin();
      const sections = sectionsForMod();
      const allCount = getCombinedAtlas().filter(s => s.modality === selMod).length;
      const paLoaded = Array.isArray(window.RADMATE_POCKET_ATLAS_ANATOMY) ? window.RADMATE_POCKET_ATLAS_ANATOMY.length : 0;

      const modBtns = MODALITIES.map(m => {
        const cnt = getCombinedAtlas().filter(s => s.modality === m).length;
        return `<button data-mod="${m}" class="sa-mod" style="padding:4px 10px;border-radius:999px;border:1px solid ${selMod===m?'#22d3ee':'#334155'};background:${selMod===m?'#0891b2':'#0f172a'};color:#fff;font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap;">${m}${cnt ? ` (${cnt})` : ''}</button>`;
      }).join('');

      const planeOpts = PLANES.map(p => `<option value="${p}" ${selPlane===p?'selected':''}>Plane: ${p}</option>`).join('');
      const secOpts = sections.map(sec => `<option value="${escHtml(sec)}" ${selSection===sec?'selected':''}>${sec === 'All' ? `All Sections (${allCount})` : escHtml(sec)}</option>`).join('');
      const layerBtns = LAYERS.map(l => `<button data-layer="${l.id}" class="sa-layer" style="padding:3px 9px;border-radius:999px;border:1px solid ${selLayer===l.id?l.color:'#334155'};background:${selLayer===l.id?l.color+'33':'#0f172a'};color:${selLayer===l.id?l.color:'#cbd5e1'};font-size:10px;font-weight:800;cursor:pointer;">● ${l.label}</button>`).join('');

      let stageHtml = '';
      if (!slice) {
        stageHtml = `<div style="padding:40px 20px;text-align:center;border:1px dashed #334155;border-radius:18px;background:#0f172a;">
          <div style="font-size:28px;margin-bottom:6px;">🩻</div>
          <div style="font-size:13px;font-weight:800;color:#e2e8f0;">No ${escHtml(selMod)} views match this filter</div>
          <div style="font-size:11px;color:#94a3b8;margin-top:4px;">${isAdmin ? 'Click <strong>➕ Upload Slice</strong> below to add an anonymized image &amp; tap-to-label pins.' : 'Select XR or Special XR to browse the Pocket Atlas!'}</div>
        </div>`;
      } else if (slice.isPocketAtlas) {
        if (slice.isSectionalModule && mode === 'dual') mode = 'schematic';
        if (!slice.isSectionalModule && (mode === 'radiograph' || mode === 'quiz')) mode = 'dual';
        const showRx = (mode === 'dual');
        const showLbl = (mode === 'schematic' || mode === 'dual');
        const filteredLabels = (slice.labels || []).filter(lb => selLayer === 'all' || lb.layer === selLayer);
        const activeLabel = (activeLabelNum != null) ? (slice.labels || []).find(l => l.num === activeLabelNum) : null;
        const viewPinMap = paPins[slice.id] || {};

        const pinOverlayFor = (side) => {
          const items = [];
          const hasVer = (slice.labels || []).some(lb => lb.rxX != null && lb.lblX != null);

          if (side === 'lbl' && hasVer) {
            // Right-side SCHEMATIC: clickable hotspots directly on printed numbers + Anatomy Name popup beside clicked spot!
            (slice.labels || []).forEach(lb => {
              if (lb.lblX == null || lb.lblY == null) return;
              if (selLayer !== 'all' && lb.layer !== selLayer) return;
              const col = layerColor(lb.layer);
              const isAct = (activeLabelNum === lb.num);
              const popOnLeft = lb.lblX > 55;
              const popStyle = popOnLeft
                ? 'right:calc(100% + 8px);top:50%;transform:translateY(-50%);'
                : 'left:calc(100% + 8px);top:50%;transform:translateY(-50%);';
              items.push(`<div data-pa-pin="${lb.num}" class="sa-pa-pin-dot" title="#${lb.num} ${escHtml(lb.name)}" style="position:absolute;left:${lb.lblX}%;top:${lb.lblY}%;transform:translate(-50%,-50%);z-index:${isAct?35:20};cursor:pointer;">
                <div style="width:${isAct?24:19}px;height:${isAct?24:19}px;border-radius:999px;background:${isAct?col:'rgba(15,23,42,0.82)'};color:${isAct?'#0f172a':'#fff'};font-weight:900;font-size:${isAct?11.5:9.5}px;border:2px solid ${isAct?'#fff':col};display:flex;align-items:center;justify-content:center;box-shadow:0 0 ${isAct?16:6}px ${col};transition:all 0.15s ease;">${lb.num}</div>
                ${isAct ? `<div style="position:absolute;${popStyle}background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none;border:none;color:#ffffff;font-size:12px;font-weight:900;padding:2px 4px;border-radius:6px;max-width:210px;min-width:96px;white-space:normal;line-height:1.22;text-shadow:0 0 3px #000,0 0 6px #000,0 0 10px #000,1px 1px 2px #000,-1px -1px 2px #000,1px -1px 2px #000,-1px 1px 2px #000;box-shadow:none;pointer-events:none;z-index:40;">#${lb.num} ${escHtml(lb.name)}</div>` : ''}
              </div>`);
            });
          } else if (side === 'rx' && hasVer && activeLabel && activeLabel.rxX != null && activeLabel.rxY != null) {
            // Left-side RADIOGRAPH: pulsing pointer ring only (arrow removed for unobstructed XR view)
            const col = layerColor(activeLabel.layer);
            const tx = activeLabel.rxX;
            const ty = activeLabel.rxY;
            items.push(`<div style="position:absolute;left:${tx}%;top:${ty}%;transform:translate(-50%,-50%);width:28px;height:28px;border-radius:999px;border:3px solid ${col};background:${col}33;box-shadow:0 0 18px ${col},0 0 6px rgba(0,0,0,0.8);pointer-events:none;z-index:31;animation:rmPulseRing 1.35s ease-out infinite;"></div>
            <div style="position:absolute;left:${tx}%;top:${ty}%;transform:translate(-50%,-50%);width:8px;height:8px;border-radius:999px;background:#fff;border:2px solid ${col};box-shadow:0 0 8px #000;pointer-events:none;z-index:33;"></div>`);
          } else {
            // Custom user-dropped pins fallback
            Object.entries(viewPinMap).forEach(([numStr, pos]) => {
              const num = Number(numStr);
              const lb = (slice.labels || []).find(x => x.num === num);
              if (!lb) return;
              const col = layerColor(lb.layer);
              const isAct = (activeLabelNum === num);
              items.push(`<div data-pa-pin="${num}" class="sa-pa-pin-dot" style="position:absolute;left:${pos.x}%;top:${pos.y}%;transform:translate(-50%,-50%);z-index:${isAct?30:18};cursor:pointer;">
                <div style="width:${isAct?26:20}px;height:${isAct?26:20}px;border-radius:999px;background:${col};color:#0f172a;font-weight:900;font-size:${isAct?12:10}px;border:2px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 ${isAct?18:8}px ${col};">${num}</div>
                ${isAct ? `<div style="position:absolute;left:50%;top:-28px;transform:translateX(-50%);background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none;border:none;color:#ffffff;font-size:11.5px;font-weight:900;padding:1px 4px;white-space:nowrap;text-shadow:0 0 3px #000,0 0 6px #000,1px 1px 2px #000,-1px -1px 2px #000,1px -1px 2px #000,-1px 1px 2px #000;box-shadow:none;pointer-events:none;">#${num} ${escHtml(lb.name)}</div>` : ''}
              </div>`);
            });
          }
          if (tapMarker && !hasVer) {
            items.push(`<div style="position:absolute;left:${tapMarker.x}%;top:${tapMarker.y}%;transform:translate(-50%,-50%);z-index:28;pointer-events:none;">
              <div style="width:26px;height:26px;border-radius:999px;border:3px solid #22d3ee;background:rgba(34,211,238,0.28);box-shadow:0 0 18px #22d3ee;"></div>
              <div style="position:absolute;left:50%;top:50%;width:6px;height:6px;border-radius:999px;background:#fff;transform:translate(-50%,-50%);"></div>
            </div>`);
          }
          return items.join('');
        };

        const activeBannerHtml = activeLabel
          ? `<div style="margin-bottom:8px;padding:8px 12px;border-radius:12px;background:rgba(15,23,42,0.96);border:2px solid ${layerColor(activeLabel.layer)};display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
              <div style="display:flex;align-items:center;gap:9px;">
                <span style="min-width:28px;height:28px;border-radius:999px;background:${layerColor(activeLabel.layer)};color:#0f172a;font-weight:900;font-size:13px;display:inline-flex;align-items:center;justify-content:center;">${activeLabel.num}</span>
                <div style="flex:1;min-width:200px;">
                  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                    <span style="font-size:14px;font-weight:900;color:#fff;">${escHtml(activeLabel.name)}</span>
                    <span style="padding:2px 8px;border-radius:999px;background:${layerColor(activeLabel.layer)}28;border:1px solid ${layerColor(activeLabel.layer)};color:${layerColor(activeLabel.layer)};font-size:9.5px;font-weight:900;text-transform:uppercase;">${escHtml(activeLabel.layer)}</span>
                  </div>
                  ${activeLabel.pearl ? `<div style="margin-top:6px;padding:7px 10px;border-radius:10px;background:linear-gradient(90deg,rgba(15,118,110,0.38),rgba(8,47,73,0.55));border-left:3.5px solid ${layerColor(activeLabel.layer)};font-size:11.5px;color:#ecfeff;line-height:1.4;"><strong style="color:#fde047;">💡 Radiology / Anatomy Pearl:</strong> ${escHtml(activeLabel.pearl)}</div>` : ''}
                  <div style="margin-top:4px;font-size:10px;color:#94a3b8;">${activeLabel.rxX != null ? '🎯 Verified Pointer Ring active on Radiograph (left) + Label on Schematic (right)!' : (viewPinMap[activeLabel.num] ? '✅ Synced pin shown on both Radiograph & Schematic!' : '📍 Tap that spot on the Schematic or XR image to drop a synced pin!')}</div>
                </div>
              </div>
              <div style="display:flex;gap:5px;">
                <button id="sa-lbl-prev" style="border:none;background:#1e293b;color:#fff;border-radius:8px;padding:5px 9px;font-size:11px;font-weight:800;cursor:pointer;">‹ Prev</button>
                <button id="sa-lbl-next" style="border:none;background:#0891b2;color:#fff;border-radius:8px;padding:5px 9px;font-size:11px;font-weight:800;cursor:pointer;">Next ›</button>
              </div>
            </div>`
          : (tapMarker
            ? `<div style="margin-bottom:8px;padding:7px 12px;border-radius:12px;background:#082f49;border:1.5px solid #22d3ee;font-size:11.5px;color:#e0f2fe;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
                <span>📍 <strong>Synced on XR & Schematic:</strong> (${tapMarker.x}%, ${tapMarker.y}%) — Tap any numbered label below to bind it & show its Anatomy Pearl!</span>
                <button id="sa-clear-tap" style="border:none;background:#1e293b;color:#fff;border-radius:7px;padding:3px 8px;font-size:10px;font-weight:800;cursor:pointer;">Clear</button>
              </div>`
            : `<div style="margin-bottom:6px;font-size:10.5px;color:#94a3b8;text-align:center;">💡 Tap any number on the Schematic to reveal its label, Pearl & XR Pointer ring.</div>`);

        const imgGridStyle = (mode === 'dual')
          ? 'display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px;'
          : 'display:flex;justify-content:center;';

        const imgZoomStyle = `transform:scale(${zoom});transform-origin:center center;transition:transform 0.18s ease;`;
        const maxImgH = (mode === 'dual') ? '78vh' : '84vh';

        const rxImgHtml = (showRx && slice.imageRx)
          ? `<div style="background:#000;border-radius:14px;border:1.5px solid #334155;padding:6px;overflow:auto;width:100%;">
              <div style="font-size:10px;font-weight:800;color:#94a3b8;text-align:center;margin-bottom:4px;">📷 Radiograph (Image Only)</div>
              <div style="display:flex;justify-content:center;align-items:center;min-height:300px;">
                <div class="sa-tap-stage" data-side="rx" style="position:relative;display:inline-block;cursor:crosshair;${imgZoomStyle}">
                  <img src="${slice.imageRx}" alt="${escHtml(slice.title)} Radiograph" style="max-height:${maxImgH};width:100%;max-width:100%;height:auto;object-fit:contain;border-radius:8px;display:block;" />
                  ${pinOverlayFor('rx')}
                </div>
              </div>
            </div>` : '';

        const lblImgHtml = (showLbl && slice.imageLbl)
          ? `<div style="background:#fff;border-radius:14px;border:2px solid #38bdf8;padding:6px;overflow:auto;width:100%;">
              <div style="font-size:10px;font-weight:800;color:#0f172a;text-align:center;margin-bottom:4px;">🗺️ Schematic Diagram (Tap any number to reveal)</div>
              <div style="display:flex;justify-content:center;align-items:center;min-height:300px;">
                <div class="sa-tap-stage" data-side="lbl" style="position:relative;display:inline-block;cursor:crosshair;${imgZoomStyle}">
                  <img src="${slice.imageLbl}" alt="${escHtml(slice.title)} Schematic" style="max-height:${maxImgH};width:100%;max-width:100%;height:auto;object-fit:contain;border-radius:8px;display:block;" />
                  ${pinOverlayFor('lbl')}
                </div>
              </div>
            </div>` : '';

        const labelsHtml = filteredLabels.map(lb => {
          const col = layerColor(lb.layer);
          const hiddenInQuiz = (mode === 'quiz' && !revealedNums.has(lb.num));
          const isAct = (activeLabelNum === lb.num);
          const isPinned = !!viewPinMap[lb.num];
          return `<button type="button" data-pa-num="${lb.num}" class="sa-pa-lbl" style="display:flex;align-items:center;gap:8px;text-align:left;padding:7px 10px;border-radius:10px;border:${isAct?'2px solid '+col:'1px solid '+(hiddenInQuiz?'#475569':col+'77')};background:${isAct?col+'28':(hiddenInQuiz?'#1e293b':'#0f172a')};color:#f8fafc;cursor:pointer;font-size:11.5px;box-shadow:${isAct?'0 0 12px '+col+'55':'none'};">
            <span style="min-width:24px;height:24px;border-radius:999px;background:${col};color:#0f172a;font-weight:900;font-size:11px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${lb.num}</span>
            <span style="font-weight:${isAct?'900':'700'};line-height:1.25;flex:1;">${hiddenInQuiz ? 'Tap to reveal #' + lb.num : escHtml(lb.name)}</span>
            ${isPinned ? '<span title="Pinned on image" style="font-size:10px;">📍</span>' : ''}
          </button>`;
        }).join('');

        stageHtml = `
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
            <div>
              <div style="font-size:14px;font-weight:900;color:#67e8f9;">${escHtml(slice.title)}</div>
              <div style="font-size:10.5px;color:#94a3b8;">${escHtml(slice.section)} • ${escHtml(slice.plane)} • Book p.${slice.bookPage} • ${slice.labels.length} structures</div>
            </div>
            <div style="display:flex;align-items:center;gap:5px;">
              ${[1, 1.5, 2].map(z => `<button data-zoom="${z}" class="sa-zoom-btn" style="padding:3px 8px;border-radius:7px;border:1px solid ${zoom===z?'#22d3ee':'#334155'};background:${zoom===z?'#0891b2':'#1e293b'};color:#fff;font-size:10px;font-weight:800;cursor:pointer;">${z}×</button>`).join('')}
              <span style="padding:3px 9px;border-radius:999px;background:#1e293b;color:#38bdf8;font-size:10.5px;font-weight:800;">${sliceIdx + 1} / ${pool.length}</span>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;">
            <button data-mode="schematic" class="sa-mode" style="padding:5px 10px;border-radius:8px;border:none;background:${mode==='schematic'?'#22d3ee':'#1e293b'};color:${mode==='schematic'?'#0f172a':'#e2e8f0'};font-size:10.5px;font-weight:900;cursor:pointer;">🗺️ Schematic Only</button>
            <button data-mode="dual" class="sa-mode" style="padding:5px 10px;border-radius:8px;border:none;background:${mode==='dual'?'#22d3ee':'#1e293b'};color:${mode==='dual'?'#0f172a':'#e2e8f0'};font-size:10.5px;font-weight:900;cursor:pointer;">🌓 Side-by-Side</button>
          </div>
          ${activeBannerHtml}
          <div style="${imgGridStyle}">${rxImgHtml}${lblImgHtml}</div>
          ${pool.length > 1 ? `<div style="margin-top:10px;padding:8px 10px;border-radius:12px;background:#0f172a;border:1px solid #1e293b;display:grid;gap:7px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button id="sa-prev" style="border:none;background:#1e293b;color:#fff;border-radius:999px;width:32px;height:32px;font-size:16px;font-weight:900;cursor:pointer;">‹</button>
              <select id="sa-jump-sel" style="flex:1;min-width:180px;padding:6px 10px;border-radius:9px;border:1px solid #334155;background:#020617;color:#67e8f9;font-size:11.5px;font-weight:800;">
                ${pool.map((v, i) => `<option value="${i}" ${i===sliceIdx?'selected':''}>${v.hasVerifiedPins?'🎯 ':''}${i+1}. ${escHtml(v.title)}${v.bookPage?' (p.'+v.bookPage+')':''}</option>`).join('')}
              </select>
              <button id="sa-next" style="border:none;background:#0891b2;color:#fff;border-radius:999px;width:32px;height:32px;font-size:16px;font-weight:900;cursor:pointer;">›</button>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-size:10.5px;font-weight:800;color:#94a3b8;min-width:34px;">1</span>
              <input id="sa-slider" type="range" min="0" max="${pool.length-1}" value="${sliceIdx}" style="flex:1;height:8px;accent-color:#22d3ee;cursor:pointer;" />
              <span style="font-size:10.5px;font-weight:800;color:#94a3b8;min-width:34px;text-align:right;">${pool.length}</span>
            </div>
            <div id="sa-thumb-strip" style="display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;">
              ${pool.map((v, i) => `<button type="button" data-ti="${i}" class="sa-thumb-btn" style="flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px;border-radius:9px;border:2px solid ${i===sliceIdx?'#22d3ee':'#1e293b'};background:${i===sliceIdx?'#082f49':'#020617'};color:${i===sliceIdx?'#fff':'#94a3b8'};cursor:pointer;width:72px;">
                ${v.imageRx ? `<img src="${v.imageRx}" loading="lazy" style="width:62px;height:46px;object-fit:cover;border-radius:5px;background:#000;" />` : `<div style="width:62px;height:46px;border-radius:5px;background:#1e293b;display:flex;align-items:center;justify-content:center;font-size:10px;">#${i+1}</div>`}
                <span style="font-size:9px;font-weight:800;max-width:64px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${i+1}. p.${v.bookPage||''}</span>
              </button>`).join('')}
            </div>
          </div>` : ''}
          ${mode === 'quiz' ? `<div style="margin-top:8px;text-align:right;"><button id="sa-reveal-all" style="border:none;background:#0f766e;color:#fff;border-radius:8px;padding:5px 12px;font-size:11px;font-weight:800;cursor:pointer;">Reveal All Labels</button></div>` : ''}
          ${filteredLabels.length > 0 ? `<div style="margin-top:10px;padding:10px;border-radius:12px;background:#020617;border:1px solid #1e293b;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <span style="font-size:11.5px;font-weight:900;color:#67e8f9;">🔢 Numbered Anatomy Labels (${filteredLabels.length})</span>
              <span style="font-size:10px;color:#94a3b8;">Tap any number to highlight &amp; view Pearl</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;">
              ${labelsHtml}
            </div>
          </div>` : ''}
          <div style="font-size:10px;color:#64748b;margin-top:6px;">Source: ${escHtml(slice.source)}</div>
        `;
      } else {
        // CUSTOM / DEMO PIN-BASED SECTIONAL SLICE
        const visiblePins = (slice.pins || []).map((p, i) => ({ ...p, _i: i })).filter(p => selLayer === 'all' || p.layer === selLayer);
        const pinsHtml = visiblePins.map(p => {
          const col = layerColor(p.layer);
          const isAct = p._i === activePinIdx;
          const showLabel = (mode === 'labels') || (isAct && mode !== 'quiz');
          return `<div data-pi="${p._i}" class="sa-pin" style="position:absolute;left:${p.x}%;top:${p.y}%;transform:translate(-50%,-50%);cursor:pointer;z-index:${isAct?20:10};">
            <div style="width:${isAct?18:14}px;height:${isAct?18:14}px;border-radius:999px;background:${col};border:2px solid #fff;box-shadow:0 0 10px ${col};"></div>
            ${showLabel ? `<div style="position:absolute;left:50%;top:-26px;transform:translateX(-50%);background:rgba(15,23,42,0.92);border:1px solid ${col};color:#fff;font-size:10px;font-weight:800;padding:2px 6px;border-radius:6px;white-space:nowrap;pointer-events:none;">${escHtml(p.en)}</div>` : ''}
          </div>`;
        }).join('');

        stageHtml = `
          <div style="font-size:12px;font-weight:800;color:#67e8f9;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">
            <span>${escHtml(slice.title)}</span>
            <span style="color:#94a3b8;font-size:11px;">Slice ${sliceIdx + 1} / ${pool.length}</span>
          </div>
          <div style="display:flex;gap:5px;margin-bottom:8px;">
            <button data-mode="tap" class="sa-mode" style="padding:5px 9px;border-radius:8px;border:none;background:${mode==='tap'?'#22d3ee':'#1e293b'};color:${mode==='tap'?'#0f172a':'#e2e8f0'};font-size:10px;font-weight:900;cursor:pointer;">👆 Tap</button>
            <button data-mode="labels" class="sa-mode" style="padding:5px 9px;border-radius:8px;border:none;background:${mode==='labels'?'#22d3ee':'#1e293b'};color:${mode==='labels'?'#0f172a':'#e2e8f0'};font-size:10px;font-weight:900;cursor:pointer;">🏷️ All Labels</button>
            ${isAdmin ? `<button data-mode="edit" class="sa-mode" style="padding:5px 9px;border-radius:8px;border:none;background:${mode==='edit'?'#22d3ee':'#1e293b'};color:${mode==='edit'?'#0f172a':'#e2e8f0'};font-size:10px;font-weight:900;cursor:pointer;">✏️ Edit</button>` : ''}
          </div>
          <div id="sa-canvas-wrap" style="position:relative;border-radius:16px;overflow:hidden;border:2px solid #1e293b;background:#000;max-height:60vh;display:flex;align-items:center;justify-content:center;">
            <img id="sa-slice-img" src="${slice.image}" alt="${escHtml(slice.title)}" style="width:100%;max-height:60vh;object-fit:contain;display:block;${mode==='edit'?'cursor:crosshair;':''}" />
            ${pinsHtml}
          </div>
          ${pool.length > 1 ? `<div style="display:flex;align-items:center;gap:8px;margin-top:8px;">
            <button id="sa-prev" style="border:none;background:#1e293b;color:#fff;border-radius:999px;width:28px;height:28px;font-weight:900;cursor:pointer;">‹</button>
            <input id="sa-slider" type="range" min="0" max="${pool.length-1}" value="${sliceIdx}" style="flex:1;accent-color:#22d3ee;" />
            <button id="sa-next" style="border:none;background:#1e293b;color:#fff;border-radius:999px;width:28px;height:28px;font-weight:900;cursor:pointer;">›</button>
          </div>` : ''}
        `;

        if (activePinIdx >= 0 && slice.pins[activePinIdx]) {
          const ap = slice.pins[activePinIdx];
          const col = layerColor(ap.layer);
          stageHtml += `<div style="margin-top:8px;padding:10px 12px;border-radius:14px;background:#0f172a;border:1.5px solid ${col};">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <span style="font-size:10px;font-weight:900;color:${col};text-transform:uppercase;">${escHtml(ap.layer)}</span>
                <div style="font-size:14px;font-weight:900;color:#fff;">${escHtml(ap.en)}</div>
                ${ap.mm ? `<div style="font-size:12px;color:#cbd5e1;">${escHtml(ap.mm)}</div>` : ''}
              </div>
              ${isAdmin && mode==='edit' ? `<button id="sa-del-pin" style="border:none;background:#be123c;color:#fff;border-radius:8px;padding:5px 9px;font-size:10px;font-weight:800;cursor:pointer;">Delete Pin</button>` : ''}
            </div>
            ${ap.note ? `<div style="font-size:11px;color:#94a3b8;margin-top:4px;">${escHtml(ap.note)}</div>` : ''}
          </div>`;
        } else if (mode === 'edit') {
          stageHtml += `<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:#172554;border:1px solid #38bdf8;font-size:11px;color:#bae6fd;text-align:center;">
            ✏️ <strong>Edit Mode:</strong> Tap directly anywhere on the image to add a new Anatomy label pin!
          </div>`;
        }
      }

      ov.innerHTML = `
        <div id="sa-modal-card" style="background:linear-gradient(170deg,#020617,#0f172a);border:2px solid #1e293b;border-radius:20px;max-width:1360px;width:99vw;max-height:97vh;overflow-y:auto;padding:10px 12px;box-shadow:0 24px 64px rgba(0,0,0,0.75);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
            <div>
              <h3 style="margin:0;font-size:15.5px;font-weight:900;color:#67e8f9;">🧠 Interactive Anatomy Studio</h3>
              <div style="font-size:10px;color:#94a3b8;">Cropped Image-Only Viewer • Pocket Atlas (${paLoaded} views, 2,159 labels) • Zoom &amp; Tap-to-Pin</div>
            </div>
            <button id="sa-close" style="border:none;background:#1e293b;color:#fff;border-radius:10px;padding:6px 11px;font-weight:900;cursor:pointer;">✕</button>
          </div>
          <div style="display:flex;gap:5px;overflow-x:auto;padding-bottom:5px;">${modBtns}</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px;">
            <button type="button" data-sec-jump="sec_bp_segments" class="sa-sec-jump" style="padding:4px 9px;border-radius:8px;border:1px solid #0ea5e9;background:#082f49;color:#bae6fd;font-size:10.5px;font-weight:800;cursor:pointer;">🫁 BP Segments</button>
            <button type="button" data-sec-jump="sec_liver_couinaud" class="sa-sec-jump" style="padding:4px 9px;border-radius:8px;border:1px solid #14b8a6;background:#042f2e;color:#99f6e4;font-size:10.5px;font-weight:800;cursor:pointer;">🫀 Liver Segments</button>
            <button type="button" data-sec-jump="sec_lymph_nodes" class="sa-sec-jump" style="padding:4px 9px;border-radius:8px;border:1px solid #a855f7;background:#2e1065;color:#e9d5ff;font-size:10.5px;font-weight:800;cursor:pointer;">🟣 Lymph Nodes</button>
            <button type="button" data-sec-jump="sec_cns_blood" class="sa-sec-jump" style="padding:4px 9px;border-radius:8px;border:1px solid #f59e0b;background:#451a03;color:#fde68a;font-size:10.5px;font-weight:800;cursor:pointer;">🧠 CNS Blood Supply</button>
            <button type="button" data-sec-jump="sec_prostate_zones" class="sa-sec-jump" style="padding:4px 9px;border-radius:8px;border:1px solid #06b6d4;background:#083344;color:#a5f3fc;font-size:10.5px;font-weight:800;cursor:pointer;">🫁 Prostate Zones</button>
            <button type="button" data-sec-jump="sec_axillary_nodes" class="sa-sec-jump" style="padding:4px 9px;border-radius:8px;border:1px solid #ec4899;background:#500724;color:#fbcfe8;font-size:10.5px;font-weight:800;cursor:pointer;">🎀 Axillary Nodes</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
            <select id="sa-section-sel" style="padding:4px 9px;border-radius:9px;border:1px solid #334155;background:#0f172a;color:#f8fafc;font-size:11px;font-weight:700;">${secOpts}</select>
            <select id="sa-plane-sel" style="padding:4px 9px;border-radius:9px;border:1px solid #334155;background:#0f172a;color:#f8fafc;font-size:11px;font-weight:700;">${planeOpts}</select>
            <input id="sa-search" type="text" value="${escHtml(searchQ)}" placeholder="Search view or structure..." style="flex:1;min-width:140px;padding:4px 10px;border-radius:9px;border:1px solid #334155;background:#0f172a;color:#f8fafc;font-size:11px;" />
            <button id="sa-pinned-only" type="button" style="padding:4px 10px;border-radius:9px;border:1px solid ${onlyPinned?'#22c55e':'#334155'};background:${onlyPinned?'#15803d':'#0f172a'};color:#fff;font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap;">🎯 Arrow-Pinned (${getCombinedAtlas().filter(x => x.hasVerifiedPins).length})</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;">${layerBtns}</div>
          ${stageHtml}
          ${isAdmin ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px solid #1e293b;">
            <label style="padding:6px 11px;border-radius:10px;background:#0f766e;color:#fff;font-size:11px;font-weight:800;cursor:pointer;">
              ➕ Upload Custom Slice (${escHtml(selMod)})
              <input id="sa-upload-file" type="file" accept="image/*" style="display:none;" />
            </label>
            <button id="sa-export" style="padding:6px 11px;border-radius:10px;background:#334155;color:#fff;border:none;font-size:11px;font-weight:800;cursor:pointer;">⬇️ Export Custom JSON</button>
          </div>` : ''}
        </div>
      `;

      document.getElementById('sa-close').onclick = (e) => { e.stopPropagation(); ov.remove(); };
      ov.querySelectorAll('.sa-sec-jump').forEach(btn => {
        btn.onclick = () => {
          const tid = btn.dataset.secJump;
          const target = getCombinedAtlas().find(x => x.id === tid);
          if (target) {
            selMod = target.modality || 'CT';
            selSection = target.section || 'All';
            selPlane = 'All';
            searchQ = '';
            onlyPinned = false;
            mode = 'schematic';
            sliceIdx = 0;
            activeLabelNum = null;
            tapMarker = null;
            revealedNums = new Set();
            render();
          }
        };
      });
      const pinOnlyBtn = document.getElementById('sa-pinned-only');
      if (pinOnlyBtn) pinOnlyBtn.onclick = () => {
        onlyPinned = !onlyPinned;
        if (onlyPinned) { selMod = 'XR'; selSection = 'All'; selPlane = 'All'; }
        sliceIdx = 0; activeLabelNum = null; tapMarker = null; revealedNums = new Set();
        render();
      };
      ov.querySelectorAll('.sa-mod').forEach(b => b.onclick = () => {
        selMod = b.dataset.mod; selSection = 'All'; selPlane = 'All'; sliceIdx = 0;
        activePinIdx = -1; activeLabelNum = null; tapMarker = null; zoom = 1; revealedNums = new Set();
        render();
      });
      ov.querySelectorAll('.sa-layer').forEach(b => b.onclick = () => { selLayer = b.dataset.layer; activePinIdx = -1; render(); });
      ov.querySelectorAll('.sa-mode').forEach(b => b.onclick = () => { mode = b.dataset.mode; zoom = 1; render(); });
      ov.querySelectorAll('.sa-zoom-btn').forEach(b => b.onclick = () => { zoom = Number(b.dataset.zoom) || 1; render(); });

      const secSel = document.getElementById('sa-section-sel');
      if (secSel) secSel.onchange = () => { selSection = secSel.value; sliceIdx = 0; activeLabelNum = null; tapMarker = null; revealedNums = new Set(); render(); };
      const plSel = document.getElementById('sa-plane-sel');
      if (plSel) plSel.onchange = () => { selPlane = plSel.value; sliceIdx = 0; activeLabelNum = null; tapMarker = null; revealedNums = new Set(); render(); };
      const sInp = document.getElementById('sa-search');
      if (sInp) sInp.oninput = () => {
        searchQ = sInp.value; sliceIdx = 0; activeLabelNum = null; tapMarker = null; revealedNums = new Set();
        const pos = sInp.selectionStart;
        render();
        const nextInp = document.getElementById('sa-search');
        if (nextInp) { nextInp.focus(); try { nextInp.setSelectionRange(pos, pos); } catch (_) {} }
      };

      // Pocket Atlas: Tap anywhere on image -> crosshair pin
      ov.querySelectorAll('.sa-tap-stage').forEach(stage => {
        stage.onclick = (e) => {
          if (e.target.closest('.sa-pa-pin-dot')) return;
          const rect = stage.getBoundingClientRect();
          const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
          const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
          tapMarker = { x, y, side: stage.dataset.side || 'lbl' };
          // If a label is currently selected, pin that label at the tapped spot!
          const _hasVerPins = slice && slice.isPocketAtlas && (slice.labels || []).some(l => l.rxX != null);
          if (_hasVerPins) return;
          if (slice && slice.isPocketAtlas && activeLabelNum != null) {
            if (!paPins[slice.id]) paPins[slice.id] = {};
            paPins[slice.id][activeLabelNum] = { x, y };
            savePaPins(paPins);
            tapMarker = null;
          }
          render();
        };
      });

      const clrTap = document.getElementById('sa-clear-tap');
      if (clrTap) clrTap.onclick = () => { tapMarker = null; render(); };

      // Pocket Atlas: Tap numbered pin dot on image
      ov.querySelectorAll('.sa-pa-pin-dot').forEach(dot => {
        dot.onclick = (e) => {
          e.stopPropagation();
          const num = Number(dot.dataset.paPin);
          activeLabelNum = num;
          if (mode === 'quiz') revealedNums.add(num);
          render();
        };
      });

      // Pocket Atlas: Tap numbered label below -> highlight & bind to tapped spot if active
      ov.querySelectorAll('.sa-pa-lbl').forEach(btn => {
        btn.onclick = () => {
          const num = Number(btn.dataset.paNum);
          if (mode === 'quiz') revealedNums.add(num);
          activeLabelNum = num;
          if (tapMarker && slice && slice.isPocketAtlas) {
            if (!paPins[slice.id]) paPins[slice.id] = {};
            paPins[slice.id][num] = { x: tapMarker.x, y: tapMarker.y };
            savePaPins(paPins);
            tapMarker = null;
          }
          render();
        };
      });

      const lblPrev = document.getElementById('sa-lbl-prev');
      const lblNext = document.getElementById('sa-lbl-next');
      if (lblPrev && slice && slice.labels && activeLabelNum != null) {
        lblPrev.onclick = () => {
          const ci = slice.labels.findIndex(l => l.num === activeLabelNum);
          const ni = (ci - 1 + slice.labels.length) % slice.labels.length;
          activeLabelNum = slice.labels[ni].num;
          render();
        };
      }
      if (lblNext && slice && slice.labels && activeLabelNum != null) {
        lblNext.onclick = () => {
          const ci = slice.labels.findIndex(l => l.num === activeLabelNum);
          const ni = (ci + 1) % slice.labels.length;
          activeLabelNum = slice.labels[ni].num;
          render();
        };
      }

      const revAll = document.getElementById('sa-reveal-all');
      if (revAll && slice && slice.labels) {
        revAll.onclick = () => { slice.labels.forEach(l => revealedNums.add(l.num)); render(); };
      }

      ov.querySelectorAll('.sa-pin').forEach(pinEl => {
        pinEl.onclick = (ev) => {
          ev.stopPropagation();
          activePinIdx = Number(pinEl.dataset.pi);
          if (mode === 'quiz') mode = 'tap';
          render();
        };
      });

      const prevBtn = document.getElementById('sa-prev');
      const nextBtn = document.getElementById('sa-next');
      const slider = document.getElementById('sa-slider');
      if (prevBtn) prevBtn.onclick = () => { sliceIdx = Math.max(0, sliceIdx - 1); activePinIdx = -1; activeLabelNum = null; tapMarker = null; revealedNums = new Set(); render(); };
      if (nextBtn) nextBtn.onclick = () => { sliceIdx = Math.min(pool.length - 1, sliceIdx + 1); activePinIdx = -1; activeLabelNum = null; tapMarker = null; revealedNums = new Set(); render(); };
      if (slider) slider.oninput = (e) => { sliceIdx = Number(e.target.value); activePinIdx = -1; activeLabelNum = null; tapMarker = null; revealedNums = new Set(); render(); };
      const jumpSel = document.getElementById('sa-jump-sel');
      if (jumpSel) jumpSel.onchange = () => { sliceIdx = Number(jumpSel.value) || 0; activePinIdx = -1; activeLabelNum = null; tapMarker = null; revealedNums = new Set(); render(); };
      ov.querySelectorAll('.sa-thumb-btn').forEach(tb => {
        tb.onclick = () => { sliceIdx = Number(tb.dataset.ti) || 0; activePinIdx = -1; activeLabelNum = null; tapMarker = null; revealedNums = new Set(); render(); };
      });
      const actThumb = ov.querySelector('.sa-thumb-btn[data-ti="' + sliceIdx + '"]');
      if (actThumb && actThumb.parentElement) {
        try {
          const strip = actThumb.parentElement;
          strip.scrollLeft = Math.max(0, actThumb.offsetLeft - strip.clientWidth / 2 + actThumb.offsetWidth / 2);
        } catch (_) {}
      }
      const _nextCard = document.getElementById('sa-modal-card');
      if (_nextCard && _prevScrollTop > 0) {
        _nextCard.scrollTop = _prevScrollTop;
        requestAnimationFrame(() => { if (document.getElementById('sa-modal-card')) document.getElementById('sa-modal-card').scrollTop = _prevScrollTop; });
      }
      const _nextImgWrap = ov.querySelector('.sa-img-scroll-wrap') || ov.querySelector('[data-sa-img-wrap]');
      if (_nextImgWrap) {
        if (_prevImgScrollLeft > 0) _nextImgWrap.scrollLeft = _prevImgScrollLeft;
        if (_prevImgScrollTop > 0) _nextImgWrap.scrollTop = _prevImgScrollTop;
      }

      const delPinBtn = document.getElementById('sa-del-pin');
      if (delPinBtn && slice && !slice.isPocketAtlas) {
        delPinBtn.onclick = () => { slice.pins.splice(activePinIdx, 1); activePinIdx = -1; saveCustomAtlas(customAtlas); render(); };
      }

      const imgEl = document.getElementById('sa-slice-img');
      if (imgEl && isAdmin && mode === 'edit' && slice && !slice.isPocketAtlas) {
        imgEl.onclick = (e) => {
          const rect = imgEl.getBoundingClientRect();
          const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
          const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
          const en = prompt('Structure Name (EN):');
          if (!en) return;
          const mm = prompt('Myanmar Name (optional):') || '';
          const layerInput = (prompt('Layer: bone / muscle / vessels / nerve / soft / air', 'bone') || 'bone').toLowerCase().trim();
          const validLayer = LAYERS.some(l => l.id === layerInput && l.id !== 'all') ? layerInput : 'soft';
          const note = prompt('Clinical note / pearl (optional):') || '';
          slice.pins.push({ x, y, layer: validLayer, en: en.trim(), mm: mm.trim(), note: note.trim() });
          activePinIdx = slice.pins.length - 1;
          saveCustomAtlas(customAtlas);
          render();
        };
      }

      const upFile = document.getElementById('sa-upload-file');
      if (upFile) {
        upFile.onchange = (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const pl = selPlane === 'All' ? 'Axial' : selPlane;
          const title = prompt(`Slice Title for ${selMod} (${pl}):`, `${selMod} ${pl} Slice`) || `${selMod} ${pl} Slice`;
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => {
              const c = document.createElement('canvas');
              const maxW = 900;
              const scale = Math.min(1, maxW / img.width);
              c.width = Math.round(img.width * scale);
              c.height = Math.round(img.height * scale);
              c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
              const dataUrl = c.toDataURL('image/jpeg', 0.82);
              customAtlas.push({ id: 'sa_' + Date.now(), modality: selMod, plane: pl, section: 'Custom Uploads', title, image: dataUrl, pins: [] });
              saveCustomAtlas(customAtlas);
              sliceIdx = currentPool().length - 1;
              mode = 'edit';
              render();
            };
            img.src = reader.result;
          };
          reader.readAsDataURL(file);
        };
      }

      const expBtn = document.getElementById('sa-export');
      if (expBtn) {
        expBtn.onclick = () => {
          const blob = new Blob([JSON.stringify(customAtlas, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'RadMate_Sectional_Anatomy_Custom.json';
          a.click();
        };
      }
    }

    render();
  }

  function ensureAnatomyStudioFab() {
    const id = 'rm-sec-anat-fab';
    const existing = document.getElementById(id);
    const inAnat = (typeof state !== 'undefined' && state.authScreen === 'app' && state.activeTab === 'workmate' && state.workmateTool === 'anatomy');
    if (!inAnat) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    const btn = document.createElement('button');
    btn.id = id;
    btn.type = 'button';
    btn.innerHTML = '🧠 Interactive Anatomy Studio';
    btn.style.cssText = 'position:fixed;right:16px;bottom:76px;z-index:2147481500;background:linear-gradient(90deg,#0891b2,#7c3aed);color:#fff;border:2px solid #67e8f9;border-radius:999px;padding:10px 16px;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 10px 28px rgba(8,145,178,0.45);';
    btn.onclick = () => openSectionalAnatomyStudio('XR');
    document.body.appendChild(btn);
  }

  window.openSectionalAnatomyStudio = openSectionalAnatomyStudio;
  setInterval(ensureAnatomyStudioFab, 1500);
})();

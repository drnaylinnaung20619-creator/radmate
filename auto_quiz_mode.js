// RadMate v6.4.1 — Video-Style Auto Answer Mode (Near-Fullscreen + Extended Timers + All 7 Categories + Full MCQ T/F)
(function () {
  let _timerId = null;
  let _paused = false;
  let _soundOn = true;
  let _audioCtx = null;

  function playTone(freq, dur, vol) {
    if (!_soundOn) return;
    try {
      if (!_audioCtx) _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = _audioCtx.createOscillator();
      const gain = _audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = vol || 0.08;
      osc.connect(gain);
      gain.connect(_audioCtx.destination);
      osc.start();
      osc.stop(_audioCtx.currentTime + (dur || 0.12));
    } catch (_) {}
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function pushMcqObject(out, q, kindLabel) {
    if (!q || typeof q !== 'object') return;
    const text = q.stem || q.question || q.title || q.prompt || '';
    if (!text) return;
    const exp = q.explanation || q.why || q.answerText || q.note || '';
    const img = q.image || q.img || q.imageUrl || q.src || '';

    // True/False Multi-stem MCQ (shows ALL stems with TRUE/FALSE badges)
    if (Array.isArray(q.stems) && q.stems.length > 0) {
      const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
      const stems = q.stems.slice(0, 6).map((s, si) => ({
        letter: s.letter || letters[si] || String(si + 1),
        text: String(s.text || s.stem || s.statement || '').trim(),
        isTrue: (typeof s.isTrue === 'boolean') ? s.isTrue : (typeof s.answer === 'boolean' ? s.answer : String(s.answer || '').toLowerCase() === 'true'),
        exp: String(s.explanation || s.why || '')
      })).filter(s => s.text);
      if (stems.length > 0) {
        out.push({
          mode: 'mcq_tf',
          kind: kindLabel || 'MCQ',
          text: String(text),
          stems,
          exp: String(exp),
          img: String(img)
        });
        return;
      }
    }

    // Standard single-best-answer (SBA / options array)
    if (Array.isArray(q.options) && q.options.length > 0) {
      const opts = q.options.slice(0, 5).map(o => typeof o === 'string' ? o : (o.text || o.label || JSON.stringify(o)));
      let ansIdx = 0;
      if (typeof q.correct === 'number') ansIdx = q.correct;
      else if (typeof q.answerIndex === 'number') ansIdx = q.answerIndex;
      else if (typeof q.answer === 'number') ansIdx = q.answer;
      else if (typeof q.answer === 'string' && q.answer.trim().length === 1) {
        const c = q.answer.trim().toUpperCase().charCodeAt(0) - 65;
        ansIdx = (c >= 0 && c < opts.length) ? c : 0;
      } else if (typeof q.correctAnswer === 'string' && q.correctAnswer.trim().length === 1) {
        const c = q.correctAnswer.trim().toUpperCase().charCodeAt(0) - 65;
        ansIdx = (c >= 0 && c < opts.length) ? c : 0;
      }
      out.push({
        mode: 'sba',
        kind: kindLabel || 'SBA',
        text: String(text),
        opts,
        ansIdx,
        exp: String(exp),
        img: String(img)
      });
      return;
    }

    // Direct boolean T/F question
    if (typeof q.answer === 'boolean' || typeof q.isTrue === 'boolean') {
      const truth = (typeof q.answer === 'boolean') ? q.answer : q.isTrue;
      out.push({
        mode: 'tf_single',
        kind: kindLabel || 'True / False',
        text: String(text),
        opts: ['TRUE — Statement is correct', 'FALSE — Statement is incorrect'],
        ansIdx: truth ? 0 : 1,
        exp: String(exp),
        img: String(img)
      });
    }
  }

  function getAllSigns() {
    const baseSigns = Array.isArray(window.RADMATE_SIGNS_DATA) ? window.RADMATE_SIGNS_DATA : [];
    const extraSigns = Array.isArray(window.RADMATE_SIGNS_CHEST_ABDOMEN) ? window.RADMATE_SIGNS_CHEST_ABDOMEN : [];
    const seen = new Set(baseSigns.map(x => x && x.id).filter(Boolean));
    return [...baseSigns, ...extraSigns.filter(x => x && x.id && !seen.has(x.id))];
  }

  function matchSignModality(s, mod) {
    if (!mod || mod === 'All') return true;
    if (Array.isArray(s.modalities) && s.modalities.includes(mod)) return true;
    const m = String(s.modality || '').toLowerCase();
    const ml = mod.toLowerCase();
    if (ml === 'xr') return m.includes('xr') || m.includes('x-ray') || m.includes('radiograph');
    if (ml === 'special xr') return m.includes('special') || m.includes('barium') || m.includes('ivu') || m.includes('fluoroscop') || m.includes('hsg') || m.includes('angiog');
    if (ml === 'usg') return m.includes('usg') || m.includes('ultrasound') || m.includes('sonograph') || m === 'us';
    if (ml === 'color doppler') return m.includes('doppler');
    if (ml === 'mammogram') return m.includes('mammo');
    return m.includes(ml);
  }

  function _rmNormTxt(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function _rmMcqContentKey(q) {
    const stem = _rmNormTxt(q.stem || q.question || q.title || '').slice(0, 140);
    const s0 = (Array.isArray(q.stems) && q.stems[0]) ? _rmNormTxt(q.stems[0].text || q.stems[0]) .slice(0, 80) : '';
    const s1 = (Array.isArray(q.stems) && q.stems[1]) ? _rmNormTxt(q.stems[1].text || q.stems[1]) .slice(0, 80) : '';
    return stem ? (stem + '|' + s0 + '|' + s1) : '';
  }

  function _rmSbaContentKey(q) {
    const stem = _rmNormTxt(q.stem || q.question || q.title || '').slice(0, 160);
    const o0 = (Array.isArray(q.options) && q.options[0]) ? _rmNormTxt(typeof q.options[0] === 'string' ? q.options[0] : (q.options[0].text || q.options[0].label || '')).slice(0, 80) : '';
    return stem ? (stem + '|' + o0) : '';
  }

  function collectUniqueMcqs(filterKey) {
    const seenIds = new Set();
    const seenContent = new Set();
    const result = [];
    const addPool = (arr) => {
      if (!Array.isArray(arr)) return;
      for (const q of arr) {
        if (!q || typeof q !== 'object') continue;
        const isMcq = (q.type === 'MCQ') || (Array.isArray(q.stems) && q.stems.length > 0);
        if (!isMcq) continue;
        const id = String(q.id || '');
        const cat = String(q.category || '');
        // Skip duplicate gr_* / dc_* external copies when UNIFIED_MCQS already has ga_* / aq_*
        if (id.startsWith('gr_') || id.startsWith('dc_')) continue;

        let match = true;
        if (filterKey === 'grainger') {
          match = id.startsWith('ga_') || cat === 'Grainger MCQs';
        } else if (filterKey === 'dacie') {
          match = id.startsWith('aq_') || cat === 'Dacie MCQs';
        } else if (filterKey === 'physics') {
          match = id.startsWith('phys_') || cat === 'Medical Physics MCQs';
        } else if (filterKey === 'entrance') {
          match = id.startsWith('msc_') || cat === 'MSC Entrance MCQs';
        }
        if (!match) continue;

        if (id && seenIds.has(id)) continue;
        const ckey = _rmMcqContentKey(q);
        if (ckey && seenContent.has(ckey)) continue;

        if (id) seenIds.add(id);
        if (ckey) seenContent.add(ckey);
        result.push(q);
      }
    };
    if (typeof QUESTIONS !== 'undefined' && Array.isArray(QUESTIONS)) addPool(QUESTIONS);
    if (typeof UNIFIED_MCQS !== 'undefined' && Array.isArray(UNIFIED_MCQS)) addPool(UNIFIED_MCQS);
    addPool(window.EXTRA_BOOK_MCQS);
    // Fallback only if UNIFIED_MCQS had no Grainger/Dacie items
    const hasGa = result.some(q => String(q.id || '').startsWith('ga_'));
    const hasAq = result.some(q => String(q.id || '').startsWith('aq_'));
    if (!hasGa && (filterKey === 'all' || filterKey === 'grainger') && Array.isArray(window.GRAINGER_MCQS)) {
      window.GRAINGER_MCQS.forEach(q => {
        if (!q || typeof q !== 'object') return;
        const ckey = _rmMcqContentKey(q);
        if (ckey && seenContent.has(ckey)) return;
        if (ckey) seenContent.add(ckey);
        result.push(q);
      });
    }
    if (!hasAq && (filterKey === 'all' || filterKey === 'dacie') && Array.isArray(window.DACIE_MCQS)) {
      window.DACIE_MCQS.forEach(q => {
        if (!q || typeof q !== 'object') return;
        const ckey = _rmMcqContentKey(q);
        if (ckey && seenContent.has(ckey)) return;
        if (ckey) seenContent.add(ckey);
        result.push(q);
      });
    }
    return result;
  }

  function collectUniqueSbas() {
    const seenIds = new Set();
    const seenContent = new Set();
    const result = [];
    const addPool = (arr) => {
      if (!Array.isArray(arr)) return;
      for (const q of arr) {
        if (!q || typeof q !== 'object') continue;
        const isSba = (q.type === 'SBA' || q.qType === 'SBA' || (Array.isArray(q.options) && q.options.length >= 2 && !Array.isArray(q.stems)));
        if (!isSba) continue;
        const id = String(q.id || '');
        if (id && seenIds.has(id)) continue;
        const ckey = _rmSbaContentKey(q);
        if (ckey && seenContent.has(ckey)) continue;
        if (id) seenIds.add(id);
        if (ckey) seenContent.add(ckey);
        result.push(q);
      }
    };
    if (typeof QUESTIONS !== 'undefined' && Array.isArray(QUESTIONS)) addPool(QUESTIONS);
    if (typeof SBA_QUESTIONS !== 'undefined' && Array.isArray(SBA_QUESTIONS)) addPool(SBA_QUESTIONS);
    addPool(window.FRCR2A_LINDSAY_SBAS);
    return result;
  }

  function getMcqLabel(q, fallback) {
    const id = String((q && q.id) || '');
    const cat = String((q && q.category) || '');
    if (id.startsWith('ga_') || cat === 'Grainger MCQs') return 'Grainger MCQ';
    if (id.startsWith('aq_') || cat === 'Dacie MCQs') return 'Dacie MCQ';
    if (id.startsWith('phys_') || cat === 'Medical Physics MCQs') return 'Physics MCQ';
    if (id.startsWith('msc_') || cat === 'MSC Entrance MCQs') return 'Entrance MCQ';
    return fallback || 'MCQ';
  }

  function firstCleanSentence(txt) {
    const s = String(txt || '').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    const m = s.match(/^(.{12,180}?[.!?])(\s|$)/);
    return m ? m[1].trim() : s.slice(0, 160).trim();
  }

  function gatherQuestions(source, opts) {
    const out = [];
    const wantAll = (source === 'all');
    const signSystem = (opts && opts.signSystem) || 'All';
    const signModality = (opts && opts.signModality) || 'All';
    const pathSystem = (opts && opts.pathSystem) || 'All';

    // 1. MCQs (All / Grainger / Dacie / Physics / Entrance)
    if (wantAll || source === 'mcq' || source === 'mcq_grainger' || source === 'mcq_dacie' || source === 'mcq_physics' || source === 'mcq_entrance') {
      const fKey = source === 'mcq_grainger' ? 'grainger'
        : source === 'mcq_dacie' ? 'dacie'
        : source === 'mcq_physics' ? 'physics'
        : source === 'mcq_entrance' ? 'entrance'
        : 'all';
      collectUniqueMcqs(fKey).forEach(q => pushMcqObject(out, q, getMcqLabel(q, 'MCQ')));
    }

    // 2. SBAs
    if (wantAll || source === 'sba') {
      collectUniqueSbas().forEach(q => pushMcqObject(out, q, 'SBA'));
    }

    // 3. True / False (individual statements WITH visible TRUE / FALSE choices!)
    if (source === 'tf') {
      const mcqs = collectUniqueMcqs('all');
      for (const q of mcqs) {
        if (!q || !Array.isArray(q.stems)) continue;
        const parentCtx = String(q.stem || q.question || q.title || '').trim();
        const label = getMcqLabel(q, 'True / False');
        for (const s of q.stems) {
          if (!s || !s.text) continue;
          const truth = (typeof s.isTrue === 'boolean') ? s.isTrue : (typeof s.answer === 'boolean' ? s.answer : String(s.answer || '').toLowerCase() === 'true');
          out.push({
            mode: 'tf_single',
            kind: `True / False • ${label}`,
            text: parentCtx ? `${parentCtx}\n\n→ Statement: ${String(s.text).trim()}` : String(s.text).trim(),
            opts: ['TRUE — Statement is correct', 'FALSE — Statement is incorrect'],
            ansIdx: truth ? 0 : 1,
            exp: String(s.explanation || q.explanation || ''),
            img: String(q.image || q.img || '')
          });
          if (out.length >= 1200) break;
        }
        if (out.length >= 1200) break;
      }
      if (Array.isArray(window.ANATOMY_MSQ)) {
        window.ANATOMY_MSQ.forEach(item => {
          if (!item || typeof item !== 'object') return;
          if (item.title && item.content) {
            out.push({
              mode: 'reveal_card',
              kind: 'Anatomy Notes',
              text: String(item.title),
              answerLines: [String(item.section || 'Anatomy')],
              exp: String(item.content).slice(0, 500),
              img: ''
            });
          }
        });
      }
    }

    // 4. Picture Tests (window.PIC_TEST_CASES)
    if (wantAll || source === 'picture') {
      const picArr = window.PIC_TEST_CASES;
      if (Array.isArray(picArr)) {
        for (const p of picArr) {
          if (!p || typeof p !== 'object') continue;
          const items = Array.isArray(p.items) ? p.items : [];
          const labelLines = items.map(it => ({
            letter: it.label || '?',
            prompt: String(it.prompt || `Identify structure ${it.label || ''}`).trim(),
            answer: String(it.answer || '').trim(),
            exp: String(it.explanation || '').trim()
          }));
          if (!p.caption && labelLines.length === 0) continue;
          out.push({
            mode: 'pic_test',
            kind: `Picture Test${p.modality ? ' • ' + p.modality : ''}`,
            text: String(p.caption || 'Identify the labeled structures'),
            items: labelLines,
            exp: p.system ? `System: ${p.system}${p.source ? ' • Source: ' + p.source : ''}` : '',
            img: String(p.img || p.image || p.imageUrl || '')
          });
        }
      }
    }

    // 4b. Pathology Picture Test (window.RADMATE_PATHOLOGY_PIC_CASES — Spot Diagnosis, 5 choices, 1 correct)
    if (wantAll || source === 'path_pic') {
      const pathArr = Array.isArray(window.RADMATE_PATHOLOGY_PIC_CASES) ? window.RADMATE_PATHOLOGY_PIC_CASES : [];
      const filteredPath = (source === 'path_pic' && pathSystem !== 'All')
        ? pathArr.filter(c => c && c.system === pathSystem)
        : pathArr;
      for (const c of filteredPath) {
        if (!c || typeof c !== 'object' || !Array.isArray(c.options) || c.options.length === 0) continue;
        out.push({
          mode: 'sba',
          kind: `Pathology Picture Test • ${c.system || 'Spot Diagnosis'}`,
          text: 'What is the most likely Spot Diagnosis?',
          opts: c.options.slice(0, 5).map(o => String(o)),
          ansIdx: (typeof c.answerIdx === 'number') ? c.answerIdx : 0,
          exp: c.explanation ? String(c.explanation) : `Correct Spot Diagnosis: ${c.diagnosis || ''}`,
          img: String(c.image || '')
        });
      }
    }

    // 5. Radiology Signs (with optional System & Modality filter matching original UI)
    if (wantAll || source === 'signs') {
      const allSigns = getAllSigns();
      const imgsMap = window.RADMATE_SIGNS_IMAGES || {};
      const filtered = (source === 'signs')
        ? allSigns.filter(s => s && (signSystem === 'All' || s.system === signSystem) && matchSignModality(s, signModality))
        : allSigns;
      for (const s of filtered) {
        if (!s || typeof s !== 'object' || !s.name) continue;
        const img = imgsMap[s.id] || s.img || s.image || (/^yudin_(chest|abdomen)_\d+$/.test(s.id) ? ('images/signs_ca/' + s.id + '.jpg?v=652r5') : '');
        const rawDiag = Array.isArray(s.diagnoses) ? s.diagnoses : (s.diagnosis ? [s.diagnosis] : []);
        const cleanDiag = rawDiag
          .map(d => String(d || '').trim())
          .filter(d => d && !/^see clinical discussion$/i.test(d));
        const diag = cleanDiag.length ? cleanDiag.join(', ') : firstCleanSentence(s.discussion || s.findings);
        const safeFindings = (s.findings || '').trim();
        let maskedFindings = safeFindings;
        if (maskedFindings && s.name) {
          try {
            const baseName = String(s.name).replace(/\s*sign\s*$/i, '').trim();
            if (baseName.length >= 4) {
              const escN = baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              maskedFindings = maskedFindings.replace(new RegExp('\\b' + escN + '\\b', 'gi'), 'this');
            }
          } catch (_) {}
        }
        const prompt = maskedFindings
          ? `Identify this Radiology Sign:\n${maskedFindings}`
          : `What Radiology Sign is shown? (${s.modality || 'Imaging'} • ${s.system || ''})`;
        out.push({
          mode: 'reveal_card',
          kind: `Radiology Sign${s.modality ? ' • ' + s.modality : ''}${s.system ? ' • ' + s.system : ''}`,
          text: prompt,
          answerLines: [
            `Sign: ${s.name}`,
            diag ? `Diagnosis: ${diag}` : ''
          ].filter(Boolean),
          exp: String(s.discussion || ''),
          img: String(img || '')
        });
      }
    }

    // 6. Differential Diagnosis (DDx)
    if (wantAll || source === 'ddx') {
      if (Array.isArray(window.RADMATE_DDX_QUIZ)) {
        window.RADMATE_DDX_QUIZ.forEach(q => pushMcqObject(out, q, 'DDx Quiz'));
      }
      if (Array.isArray(window.RADMATE_DDX_TOPICS)) {
        for (const t of window.RADMATE_DDX_TOPICS) {
          if (!t || typeof t !== 'object') continue;
          const title = t.title || t.topic || t.name || t.finding || '';
          if (!title) continue;
          let ddxList = [];
          if (Array.isArray(t.items)) ddxList = t.items.map(x => {
            if (typeof x === 'string') return x;
            const ent = String(x.entity || x.name || x.dx || x.title || '').trim();
            const feat = String(x.feature || x.description || x.note || '').trim();
            return ent ? (feat ? `${ent} — ${feat}` : ent) : feat;
          });
          else if (Array.isArray(t.diagnoses)) ddxList = t.diagnoses;
          else if (Array.isArray(t.list)) ddxList = t.list;
          else if (typeof t.ddx === 'string') ddxList = t.ddx.split(/[,;\n]+/);
          ddxList = ddxList.map(x => String(x || '').trim()).filter(x => x && !/^see clinical discussion$/i.test(x));
          const fallbackAns = String(t.answer || t.summary || t.pearl || t.note || t.description || '').trim();
          if (!ddxList.length && !fallbackAns) continue;
          out.push({
            mode: 'reveal_card',
            kind: `DDx${t.system ? ' • ' + t.system : ''}`,
            text: `Differential Diagnosis for:\n${title}`,
            answerLines: ddxList.length ? ddxList.slice(0, 10) : [fallbackAns],
            exp: String(t.note || t.explanation || t.pearl || t.description || ''),
            img: String(t.img || t.image || '')
          });
        }
      }
    }

    // 7. Cases (window.RADMATE_CASES)
    if (wantAll || source === 'cases') {
      if (Array.isArray(window.RADMATE_CASES)) {
        for (const c of window.RADMATE_CASES) {
          if (!c || typeof c !== 'object') continue;
          const parts = [];
          if (c.title) parts.push(c.title);
          if (c.historyEn) parts.push(`History: ${c.historyEn}`);
          if (c.findingsEn) parts.push(`Findings: ${c.findingsEn}`);
          const fallbackDiag = firstCleanSentence(c.pearlEn || c.pearlMm || c.findingsEn || c.title);
          out.push({
            mode: 'reveal_card',
            kind: `Case${c.mod ? ' • ' + c.mod : ''}`,
            text: parts.join('\n') || 'Radiology Case',
            answerLines: [c.diagnosis ? `Diagnosis: ${c.diagnosis}` : `Key Finding: ${fallbackDiag}`],
            exp: String(c.pearlEn || c.pearlMm || ''),
            img: String(c.img || c.image || '')
          });
        }
      }
    }

    return out;
  }

  function shuffleArr(a) {
    const arr = a.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function stopAutoQuiz() {
    if (_timerId) { clearInterval(_timerId); _timerId = null; }
    const overlay = document.getElementById('rm-auto-quiz-overlay');
    if (overlay) overlay.remove();
  }

  function buildTimerOptions(values, selectedVal) {
    return values.map(v => `<option value="${v}" ${v === selectedVal ? 'selected' : ''}>${v} seconds</option>`).join('');
  }

  function injectAutoQuizWatermark(overlay) {
    if (!overlay || overlay.querySelector('.rm-auto-watermark')) return;
    const email = (window.radmateGetUserEmail ? window.radmateGetUserEmail() : ((typeof state !== 'undefined' && state && state.user && state.user.email) || 'radmate-user'));
    const wm = document.createElement('div');
    wm.className = 'rm-auto-watermark';
    wm.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483530;overflow:hidden;opacity:0.09;display:grid;grid-template-columns:repeat(2,1fr);gap:48px 20px;align-content:space-around;justify-items:center;transform:rotate(-22deg) scale(1.25);';
    let tiles = '';
    for (let i = 0; i < 18; i++) {
      tiles += `<span style="font-size:13.5px;font-weight:900;color:#ffffff;text-shadow:0 1px 2px rgba(0,0,0,0.32);white-space:nowrap;user-select:none;">${escHtml(email)}</span>`;
    }
    wm.innerHTML = tiles;
    overlay.appendChild(wm);
  }

  function _openAutoQuizSetupUnlocked() {
    stopAutoQuiz();
    const isMm = (typeof state !== 'undefined' && state.lang === 'mm');
    const qTimers = [3, 5, 7, 10, 15, 20, 30, 45, 60, 90];
    const aTimers = [2, 3, 5, 7, 10, 15, 20, 30, 45, 60, 90];

    const cAllMcq = collectUniqueMcqs('all').length;
    const cGrainger = collectUniqueMcqs('grainger').length;
    const cDacie = collectUniqueMcqs('dacie').length;
    const cPhysics = collectUniqueMcqs('physics').length;
    const cEntrance = collectUniqueMcqs('entrance').length;
    const cSba = collectUniqueSbas().length;
    const allPathPics = Array.isArray(window.RADMATE_PATHOLOGY_PIC_CASES) ? window.RADMATE_PATHOLOGY_PIC_CASES : [];
    const pathSystems = ['All', 'MSK', 'Chest', 'CVS', 'GI & HB', 'GU', 'OB/GYN & Breast', 'Head & Neck / Neuro', 'Scrotum'].filter(s => s === 'All' || allPathPics.some(x => x && x.system === s));
    const allSigns = getAllSigns();
    const signSystems = ['All', ...Array.from(new Set(allSigns.map(s => s && s.system).filter(Boolean)))];
    const signMods = ['All', 'XR', 'Special XR', 'CT', 'MR', 'USG', 'Color Doppler', 'Mammogram'];

    const overlay = document.createElement('div');
    overlay.id = 'rm-auto-quiz-overlay';
    overlay.setAttribute('data-rm-study-lock', '1');
    overlay.addEventListener('click', (e) => { if (e.target === overlay) e.stopPropagation(); });
    overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,0.88);display:flex;align-items:center;justify-content:center;padding:12px;font-family:system-ui,sans-serif;';
    overlay.innerHTML = `
      <div style="background:linear-gradient(160deg,#0f172a,#0e3a46,#0f172a);color:#fff;border:2px solid #22d3ee;border-radius:26px;max-width:560px;width:95vw;padding:26px;box-shadow:0 24px 64px rgba(0,0,0,0.55);max-height:92vh;overflow-y:auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="margin:0;font-size:21px;font-weight:900;color:#67e8f9;">🎬 Auto Answer Mode</h3>
          <button id="aq-close" style="background:rgba(255,255,255,0.14);border:none;color:#fff;border-radius:10px;padding:7px 12px;font-weight:800;cursor:pointer;">✕</button>
        </div>
        <p style="font-size:13px;color:#cbd5e1;margin:0 0 16px;line-height:1.55;">
          ${isMm ? 'Video ထဲကလို မေးခွန်းတစ်ပုဒ်ချင်း အလိုအလျောက် Countdown ရေတွက်ပြီး အဖြေအပြည့်အစုံ (MCQ အမှန်/အမှားအားလုံး၊ T/F ရွေးချယ်စရာ၊ Picture Labels၊ Sign Diagnosis) + ရှင်းလင်းချက် ပြကာ နောက်တစ်ပုဒ် အလိုအလျောက် ပြောင်းပေးပါမယ်။' : 'Hands-free video-style quiz: automatic countdown timer, full answer reveal (all MCQ True/False stems, T/F options, Picture Test labels, Sign diagnoses), WHY explanation, and auto-advance.'}
        </p>
        <div style="display:grid;gap:12px;font-size:13px;">
          <label style="display:grid;gap:5px;">
            <span style="font-weight:800;color:#a5f3fc;">Category / Source</span>
            <select id="aq-source" style="padding:11px 12px;border-radius:12px;border:1px solid #334155;background:#1e293b;color:#fff;font-weight:700;font-size:13px;">
              <option value="all">🌟 All Mixed (MCQs, SBAs, Pics, Signs, DDx, Cases)</option>
              <option value="mcq">📘 All MCQs — All True/False stems A–E (${cAllMcq})</option>
              <option value="mcq_grainger">📗 Grainger MCQs (${cGrainger})</option>
              <option value="mcq_dacie">📙 Dacie MCQs (${cDacie})</option>
              <option value="mcq_physics">⚛️ Medical Physics MCQs (${cPhysics})</option>
              <option value="mcq_entrance">🎓 Entrance MCQs (${cEntrance})</option>
              <option value="sba">🎯 SBA — Single Best Answer (${cSba})</option>
              <option value="tf">✅ True / False Statements</option>
              <option value="picture">🖼️ Picture Tests (${(window.PIC_TEST_CASES || []).length})</option>
              <option value="path_pic">🧪 Pathology Picture Test — Spot Diagnosis (${allPathPics.length})</option>
              <option value="signs">🔍 Radiology Signs (${allSigns.length})</option>
              <option value="ddx">🧠 Differential Diagnosis (DDx)</option>
              <option value="cases">📂 Cases (${(window.RADMATE_CASES || []).length})</option>
            </select>
          </label>
          <div id="aq-sign-filters" style="display:none;grid-template-columns:1fr 1fr;gap:12px;padding:10px 12px;border-radius:12px;background:rgba(14,116,144,0.22);border:1px solid rgba(34,211,238,0.45);">
            <label style="display:grid;gap:5px;">
              <span style="font-weight:800;color:#67e8f9;font-size:12px;">Signs System / Chapter</span>
              <select id="aq-sign-system" style="padding:9px 10px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-weight:700;font-size:12.5px;">
                ${signSystems.map(s => `<option value="${escHtml(s)}">${escHtml(s)}</option>`).join('')}
              </select>
            </label>
            <label style="display:grid;gap:5px;">
              <span style="font-weight:800;color:#67e8f9;font-size:12px;">Signs Modality</span>
              <select id="aq-sign-modality" style="padding:9px 10px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-weight:700;font-size:12.5px;">
                ${signMods.map(m => `<option value="${escHtml(m)}">${escHtml(m)}</option>`).join('')}
              </select>
            </label>
          </div>
          <div id="aq-path-filters" style="display:none;padding:10px 12px;border-radius:12px;background:rgba(159,18,57,0.22);border:1px solid rgba(251,113,133,0.45);">
            <label style="display:grid;gap:5px;">
              <span style="font-weight:800;color:#fda4af;font-size:12px;">Pathology System Filter</span>
              <select id="aq-path-system" style="padding:9px 10px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-weight:700;font-size:12.5px;">
                ${pathSystems.map(s => `<option value="${escHtml(s)}">${escHtml(s)}</option>`).join('')}
              </select>
            </label>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <label style="display:grid;gap:5px;">
              <span style="font-weight:800;color:#a5f3fc;">Question Timer</span>
              <select id="aq-qtime" style="padding:11px 12px;border-radius:12px;border:1px solid #334155;background:#1e293b;color:#fff;font-weight:700;font-size:13px;">
                ${buildTimerOptions(qTimers, 5)}
              </select>
            </label>
            <label style="display:grid;gap:5px;">
              <span style="font-weight:800;color:#86efac;">Answer Show Timer</span>
              <select id="aq-atime" style="padding:11px 12px;border-radius:12px;border:1px solid #334155;background:#1e293b;color:#fff;font-weight:700;font-size:13px;">
                ${buildTimerOptions(aTimers, 5)}
              </select>
            </label>
          </div>
          <div style="display:flex;gap:16px;padding-top:4px;font-size:13px;">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="aq-shuffle" checked /> Shuffle order</label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="aq-sound" checked /> Sound (Beep &amp; Ding)</label>
          </div>
          <button id="aq-start" style="margin-top:8px;padding:14px;border:none;border-radius:14px;background:linear-gradient(90deg,#06b6d4,#10b981);color:#0f172a;font-size:15px;font-weight:900;cursor:pointer;">▶ Start Auto Answer Mode</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    injectAutoQuizWatermark(overlay);

    const srcEl = document.getElementById('aq-source');
    const signBox = document.getElementById('aq-sign-filters');
    const pathBox = document.getElementById('aq-path-filters');
    const syncSignBox = () => {
      signBox.style.display = (srcEl.value === 'signs') ? 'grid' : 'none';
      if (pathBox) pathBox.style.display = (srcEl.value === 'path_pic') ? 'block' : 'none';
    };
    srcEl.onchange = syncSignBox;
    syncSignBox();

    document.getElementById('aq-close').onclick = stopAutoQuiz;
    document.getElementById('aq-start').onclick = () => {
      const src = srcEl.value;
      const qSec = Number(document.getElementById('aq-qtime').value) || 5;
      const aSec = Number(document.getElementById('aq-atime').value) || 5;
      const doShuffle = document.getElementById('aq-shuffle').checked;
      const signSystem = document.getElementById('aq-sign-system').value || 'All';
      const signModality = document.getElementById('aq-sign-modality').value || 'All';
      const pathSystemEl = document.getElementById('aq-path-system');
      const pathSystem = (pathSystemEl && pathSystemEl.value) || 'All';
      _soundOn = document.getElementById('aq-sound').checked;
      let list = gatherQuestions(src, { signSystem, signModality, pathSystem });
      if (list.length === 0) {
        alert(src === 'signs'
          ? 'No Radiology Signs match that System / Modality filter. Try selecting "All".'
          : 'This category is still loading from secure storage. Please wait a few seconds and try again.');
        return;
      }
      if (doShuffle) list = shuffleArr(list);
      runAutoQuizPlayer(list, qSec, aSec);
    };
  }

  function runAutoQuizPlayer(list, qSec, aSec) {
    _paused = false;
    let idx = 0;
    let phase = 'question';
    let remaining = qSec;

    const overlay = document.getElementById('rm-auto-quiz-overlay');
    if (!overlay) return;

    function renderFrame() {
      const item = list[idx % list.length];
      const maxSec = phase === 'question' ? qSec : aSec;
      const pct = Math.max(0, Math.min(100, (remaining / maxSec) * 100));
      const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

      let bodyHtml = '';

      if (item.mode === 'mcq_tf') {
        bodyHtml = item.stems.map(st => {
          const isAns = (phase === 'answer');
          const bg = isAns
            ? (st.isTrue ? 'background:rgba(22,163,74,0.28);border-color:#4ade80;' : 'background:rgba(225,29,72,0.26);border-color:#fb7185;')
            : 'background:rgba(15,23,42,0.62);border-color:#334155;';
          const badge = isAns
            ? (st.isTrue
                ? '<span style="padding:3px 10px;border-radius:999px;background:#22c55e;color:#052e16;font-size:11px;font-weight:900;shrink:0;white-space:nowrap;">✓ TRUE</span>'
                : '<span style="padding:3px 10px;border-radius:999px;background:#f43f5e;color:#fff;font-size:11px;font-weight:900;shrink:0;white-space:nowrap;">✕ FALSE</span>')
            : '<span style="padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.1);color:#94a3b8;font-size:11px;font-weight:800;white-space:nowrap;">T / F ?</span>';
          const stemExp = (isAns && st.exp)
            ? `<div style="font-size:11.5px;color:#cbd5e1;margin-top:4px;line-height:1.4;">${escHtml(st.exp).slice(0, 220)}</div>`
            : '';
          return `<div style="padding:12px 14px;border-radius:14px;border:2px solid;${bg}transition:all 0.2s;">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
              <div style="display:flex;align-items:flex-start;gap:10px;min-width:0;">
                <span style="width:28px;height:28px;border-radius:999px;background:rgba(255,255,255,0.14);color:#67e8f9;display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:13px;flex-shrink:0;">${escHtml(st.letter)}</span>
                <span style="font-size:13px;font-weight:700;line-height:1.35;color:#f8fafc;">${escHtml(st.text)}</span>
              </div>
              ${badge}
            </div>
            ${stemExp}
          </div>`;
        }).join('');
      } else if (item.mode === 'pic_test') {
        bodyHtml = (item.items || []).map(it => {
          const isAns = (phase === 'answer');
          const bg = isAns ? 'background:rgba(22,163,74,0.28);border-color:#4ade80;' : 'background:rgba(15,23,42,0.62);border-color:#334155;';
          return `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;border-radius:14px;border:2px solid;${bg}">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <span style="width:28px;height:28px;border-radius:999px;background:${isAns ? '#22c55e' : 'rgba(255,255,255,0.14)'};color:${isAns ? '#052e16' : '#67e8f9'};display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:13px;flex-shrink:0;">${escHtml(it.letter)}</span>
              <span style="font-size:14px;font-weight:700;color:#e2e8f0;">${escHtml(it.prompt)}</span>
            </div>
            <span style="font-size:14px;font-weight:900;color:${isAns ? '#86efac' : '#64748b'};text-align:right;">${isAns ? escHtml(it.answer) : '•••'}</span>
          </div>`;
        }).join('');
      } else if (item.mode === 'reveal_card') {
        if (phase === 'answer') {
          bodyHtml = `<div style="padding:14px 16px;border-radius:16px;border:2px solid #4ade80;background:rgba(22,163,74,0.28);display:grid;gap:6px;">
            <div style="font-size:11px;font-weight:900;letter-spacing:0.06em;color:#86efac;">✅ ANSWER</div>
            ${(item.answerLines || []).map(line => `<div style="font-size:14px;font-weight:800;color:#fff;line-height:1.35;">• ${escHtml(line)}</div>`).join('')}
          </div>`;
        } else {
          bodyHtml = `<div style="padding:18px;border-radius:16px;border:2px dashed #334155;background:rgba(15,23,42,0.5);text-align:center;color:#94a3b8;font-size:14px;font-weight:700;">Think about your answer... revealing soon!</div>`;
        }
      } else {
        // SBA or single True/False
        bodyHtml = (item.opts || []).map((opt, oi) => {
          const isCorrect = (phase === 'answer' && oi === item.ansIdx);
          const isWrong = (phase === 'answer' && oi !== item.ansIdx && item.mode === 'tf_single');
          const bg = isCorrect
            ? 'background:linear-gradient(90deg,#16a34a,#22c55e);border-color:#86efac;color:#fff;'
            : (isWrong ? 'background:rgba(15,23,42,0.35);border-color:#334155;color:#64748b;' : 'background:rgba(15,23,42,0.62);border-color:#334155;color:#e2e8f0;');
          return `<div style="display:flex;align-items:center;gap:12px;padding:13px 15px;border-radius:14px;border:2px solid;${bg}transition:all 0.2s;">
            <span style="width:28px;height:28px;border-radius:999px;background:${isCorrect ? '#fff' : 'rgba(255,255,255,0.12)'};color:${isCorrect ? '#15803d' : '#67e8f9'};display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:13px;flex-shrink:0;">${isCorrect ? '✓' : (letters[oi] || oi + 1)}</span>
            <span style="font-size:13.5px;font-weight:700;line-height:1.35;">${escHtml(opt)}</span>
          </div>`;
        }).join('');
      }

      const whyHtml = (phase === 'answer' && item.exp)
        ? `<div style="margin-top:12px;padding:11px 14px;border-radius:12px;background:rgba(15,118,110,0.38);border:1px solid #5eead4;color:#ecfeff;font-size:12.5px;line-height:1.52;word-break:break-word;overflow-wrap:anywhere;">
            <strong style="color:#67e8f9;display:block;margin-bottom:4px;font-size:12px;letter-spacing:0.04em;">💡 WHY / EXPLANATION</strong>
            <div style="margin:0;line-height:1.52;">${escHtml(item.exp)}</div>
          </div>`
        : '';

      const imgHtml = item.img
        ? `<div style="display:flex;align-items:center;justify-content:center;width:100%;margin:0 auto 10px;background:#000;border-radius:16px;padding:10px;border:1.5px solid #22d3ee;box-sizing:border-box;"><img src="${item.img}" alt="Case" style="display:block;margin:0 auto;max-height:48vh;max-width:100%;width:auto;border-radius:10px;object-fit:contain;" /></div>`
        : '';

      overlay.innerHTML = `
        <div style="background:linear-gradient(160deg,#082f49,#0f172a,#064e3b);color:#fff;border:2px solid #22d3ee;border-radius:26px;max-width:1180px;width:97vw;min-height:82vh;max-height:95vh;display:flex;flex-direction:column;justify-content:space-between;overflow-y:auto;padding:18px 20px;box-sizing:border-box;box-shadow:0 24px 64px rgba(0,0,0,0.6);">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
              <span style="background:rgba(34,211,238,0.18);border:1px solid #22d3ee;color:#a5f3fc;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:900;">${escHtml(item.kind)} • ${idx + 1} / ${list.length}</span>
              <div style="display:flex;gap:8px;">
                <button id="aq-mute" style="background:rgba(255,255,255,0.12);border:none;color:#fff;border-radius:10px;padding:7px 11px;font-size:13px;cursor:pointer;">${_soundOn ? '🔊' : '🔇'}</button>
                <button id="aq-pause" style="background:rgba(255,255,255,0.12);border:none;color:#fff;border-radius:10px;padding:7px 12px;font-size:12px;font-weight:800;cursor:pointer;">${_paused ? '▶ Resume' : '⏸ Pause'}</button>
                <button id="aq-next" style="background:rgba(34,211,238,0.24);border:none;color:#fff;border-radius:10px;padding:7px 12px;font-size:12px;font-weight:800;cursor:pointer;">⏭ Next</button>
                <button id="aq-exit" style="background:rgba(244,63,94,0.34);border:none;color:#fff;border-radius:10px;padding:7px 12px;font-size:12px;font-weight:800;cursor:pointer;">✕</button>
              </div>
            </div>
            ${imgHtml}
            <div style="background:linear-gradient(90deg,#22d3ee,#06b6d4);color:#0f172a;padding:12px 15px;border-radius:14px;font-size:14px;font-weight:800;line-height:1.5;margin-bottom:10px;word-break:break-word;overflow-wrap:anywhere;">
              ${(() => {
                const raw = String(item.text || '');
                const parts = raw.split('\n');
                if (parts.length > 1) {
                  return `<div style="font-weight:900;margin-bottom:4px;line-height:1.4;">${idx + 1}. ${escHtml(parts[0])}</div><div style="font-weight:700;font-size:13.2px;line-height:1.52;">${escHtml(parts.slice(1).join(' '))}</div>`;
                }
                return `${idx + 1}. ${escHtml(raw)}`;
              })()}
            </div>
            <div style="display:grid;gap:9px;">${bodyHtml}</div>
            ${whyHtml}
          </div>
          <div style="margin-top:12px;padding-top:6px;">
            <div style="width:100%;height:8px;background:rgba(255,255,255,0.16);border-radius:999px;overflow:hidden;">
              <div id="aq-progress-bar" style="width:${pct}%;height:100%;background:${phase === 'question' ? '#22d3ee' : '#22c55e'};transition:width 0.85s linear;"></div>
            </div>
            <div id="aq-countdown-text" style="text-align:center;margin-top:6px;font-size:22px;font-weight:900;color:${phase === 'question' ? '#fde047' : '#86efac'};">
              ${phase === 'question' ? `⏱️ ${remaining}s` : `✅ Answer Shown (${remaining}s)`}
            </div>
          </div>
        </div>
      `;

      document.getElementById('aq-mute').onclick = () => { _soundOn = !_soundOn; renderFrame(); };
      document.getElementById('aq-pause').onclick = () => { _paused = !_paused; renderFrame(); };
      document.getElementById('aq-next').onclick = () => {
        idx = (idx + 1) % list.length;
        phase = 'question';
        remaining = qSec;
        renderFrame();
      };
      document.getElementById('aq-exit').onclick = stopAutoQuiz;
      injectAutoQuizWatermark(overlay);
    }

    function updateTimerUIOnly() {
      const maxSec = phase === 'question' ? qSec : aSec;
      const pct = Math.max(0, Math.min(100, (remaining / maxSec) * 100));
      const bar = document.getElementById('aq-progress-bar');
      const txt = document.getElementById('aq-countdown-text');
      if (bar) {
        bar.style.width = pct + '%';
        bar.style.background = phase === 'question' ? '#22d3ee' : '#22c55e';
      }
      if (txt) {
        txt.style.color = phase === 'question' ? '#fde047' : '#86efac';
        txt.textContent = phase === 'question' ? `⏱️ ${remaining}s` : `✅ Answer Shown (${remaining}s)`;
      }
    }

    renderFrame();
    _timerId = setInterval(() => {
      if (_paused) return;
      remaining -= 1;
      if (phase === 'question' && remaining > 0 && remaining <= 3) playTone(880, 0.08, 0.07);
      if (remaining <= 0) {
        if (phase === 'question') {
          phase = 'answer';
          remaining = aSec;
          playTone(1320, 0.25, 0.11);
        } else {
          idx = (idx + 1) % list.length;
          phase = 'question';
          remaining = qSec;
        }
        renderFrame(); // ONLY redraw whole card when phase/question changes!
      } else {
        updateTimerUIOnly(); // Zero flicker during countdown!
      }
    }, 1000);
  }

  function ensureAutoQuizFab() {
    const id = 'rm-auto-quiz-fab';
    const existing = document.getElementById(id);
    const inLearning = (typeof state !== 'undefined' && state.authScreen === 'app' && state.activeTab === 'learning');
    if (!inLearning) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    const btn = document.createElement('button');
    btn.id = id;
    btn.type = 'button';
    btn.innerHTML = '🎬 Auto Answer Mode';
    btn.style.cssText = 'position:fixed;right:16px;bottom:76px;z-index:2147481500;background:linear-gradient(90deg,#0891b2,#059669);color:#fff;border:2px solid #67e8f9;border-radius:999px;padding:11px 18px;font-size:12.5px;font-weight:900;cursor:pointer;box-shadow:0 10px 28px rgba(8,145,178,0.45);';
    btn.onclick = openAutoQuizSetup;
    document.body.appendChild(btn);
  }

  function openAutoQuizSetup() {
    const isVIP = (window.isUserPremiumOrAdmin && window.isUserPremiumOrAdmin()) || (typeof state !== 'undefined' && state && (state.role === 'paid' || state.role === 'admin'));
    if (!isVIP && typeof window.openAutoAnswerUnlockModal === 'function') {
      window.openAutoAnswerUnlockModal(
        () => _openAutoQuizSetupUnlocked(),
        () => stopAutoQuiz()
      );
      return;
    }
    _openAutoQuizSetupUnlocked();
  }

  window.openAutoAnswerMode = openAutoQuizSetup;
  setInterval(ensureAutoQuizFab, 1500);

  window.openAutoQuizForPathology = function(sys) {
    if (typeof window.openAutoQuizSetup === 'function') window.openAutoQuizSetup();
    else _openAutoQuizSetupUnlocked();
    setTimeout(() => {
      const srcEl = document.getElementById('aq-source');
      if (srcEl) { srcEl.value = 'path_pic'; if (typeof srcEl.onchange === 'function') srcEl.onchange(); }
      const psEl = document.getElementById('aq-path-system');
      if (psEl && sys) psEl.value = sys;
    }, 30);
  };
})();

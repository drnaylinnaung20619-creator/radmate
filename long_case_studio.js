/* RadMate FRCR 2B Long Case Module (Practice Mode & Timed Exam Mode)
 * Loaded from ./data/frcr_long_cases.js (42 cases, Exams 1-7)
 */
(function () {
  'use strict';

  const DONE_KEY = 'rm_long_case_done_v1';
  const DRAFT_KEY = 'rm_long_case_drafts_v1';

  const st = {
    mode: 'practice', // 'practice' | 'exam'
    examFilter: 'all', // 'all' | '1'..'7'
    activeIdx: 0,
    searchQ: '',
    revealed: false,
    zoomImg: null,
    examActive: false,
    examSubmitted: false,
    examSetNum: 1,
    examCaseIdx: 0,
    examSecondsLeft: 75 * 60,
    timerId: null,
    drafts: loadJson(DRAFT_KEY, {}),
    done: loadJson(DONE_KEY, {}),
  };

  function loadJson(k, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(k) || 'null');
      return v && typeof v === 'object' ? v : fallback;
    } catch (_) {
      return fallback;
    }
  }
  function saveJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getCases() {
    return Array.isArray(window.RADMATE_LONG_CASES) ? window.RADMATE_LONG_CASES : [];
  }

  function filteredPracticeCases() {
    const q = st.searchQ.trim().toLowerCase();
    return getCases().filter(c => {
      if (st.examFilter !== 'all' && String(c.exam) !== String(st.examFilter)) return false;
      if (!q) return true;
      return (c.title + ' ' + c.clinicalDetails + ' ' + c.principalDiagnosis + ' ' + (c.observations || []).join(' ')).toLowerCase().includes(q);
    });
  }

  function examCases(examNum) {
    return getCases().filter(c => String(c.exam) === String(examNum));
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function stopTimer() {
    if (st.timerId) {
      clearInterval(st.timerId);
      st.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    st.timerId = setInterval(() => {
      if (!st.examActive || st.examSubmitted) { stopTimer(); return; }
      st.examSecondsLeft = Math.max(0, st.examSecondsLeft - 1);
      const el = document.getElementById('lc-timer-val');
      if (el) {
        el.textContent = fmtTime(st.examSecondsLeft);
        if (st.examSecondsLeft < 300) el.style.color = '#f87171';
      }
      if (st.examSecondsLeft === 0) {
        st.examSubmitted = true;
        stopTimer();
        rerender();
      }
    }, 1000);
  }

  function draftFor(caseId) {
    return st.drafts[caseId] || { obs: '', dx: '', ddx: '', mgmt: '' };
  }

  function setDraftField(caseId, field, val) {
    if (!st.drafts[caseId]) st.drafts[caseId] = { obs: '', dx: '', ddx: '', mgmt: '' };
    st.drafts[caseId][field] = val;
    saveJson(DRAFT_KEY, st.drafts);
  }

  function renderModelAnswer(c) {
    const bullets = (arr) => (arr && arr.length)
      ? `<ul class="list-disc pl-4 space-y-1 text-xs leading-relaxed">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
      : '<p class="text-xs opacity-70">None listed.</p>';

    return `
      <div class="rounded-2xl border border-emerald-500/40 bg-emerald-950/20 p-3.5 space-y-3 mt-3">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <h5 class="font-extrabold text-sm text-emerald-700 dark:text-emerald-300">✅ Model Answer — ${esc(c.title)}</h5>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white">FRCR 2B</span>
        </div>
        <div class="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-emerald-200 dark:border-emerald-700/50">
          <div class="text-[11px] font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Principal Diagnosis</div>
          <div class="text-xs sm:text-sm font-bold mt-0.5">${esc(c.principalDiagnosis)}</div>
        </div>
        <div>
          <div class="text-[11px] font-extrabold uppercase tracking-wide text-sky-700 dark:text-sky-300 mb-1">Observations &amp; Interpretations</div>
          ${bullets(c.observations)}
        </div>
        ${(c.differentialDiagnosis && c.differentialDiagnosis.length) ? `
        <div>
          <div class="text-[11px] font-extrabold uppercase tracking-wide text-amber-700 dark:text-amber-300 mb-1">Differential Diagnosis</div>
          ${bullets(c.differentialDiagnosis)}
        </div>` : ''}
        ${(c.furtherManagement && c.furtherManagement.length) ? `
        <div>
          <div class="text-[11px] font-extrabold uppercase tracking-wide text-violet-700 dark:text-violet-300 mb-1">Further Management</div>
          ${bullets(c.furtherManagement)}
        </div>` : ''}
        ${(c.keyPoints && c.keyPoints.length) ? `
        <div class="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/40">
          <div class="text-[11px] font-extrabold uppercase tracking-wide text-amber-800 dark:text-amber-300 mb-1">💡 Key Points</div>
          ${bullets(c.keyPoints)}
        </div>` : ''}
        ${(c.references && c.references.length) ? `
        <div class="text-[10px] opacity-75">
          <span class="font-bold">References:</span> ${esc(c.references.join(' • '))}
        </div>` : ''}
        <div class="text-[10px] opacity-60 italic">Source: ${esc(c.source || 'Long Cases for the Final FRCR 2B')}</div>
      </div>
    `;
  }

  function renderImageGallery(c) {
    const imgs = c.images || [];
    if (!imgs.length) return '';
    return `
      <div class="space-y-2">
        <div class="grid grid-cols-1 ${imgs.length > 1 ? 'md:grid-cols-2' : ''} gap-2">
          ${imgs.map((src, i) => `
            <div class="rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-white cursor-zoom-in relative" onclick="window._lcZoomImg('${esc(src)}')">
              <img src="${esc(src)}" alt="${esc(c.title)} image ${i+1}" loading="lazy" class="w-full h-auto block" />
              <span class="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-bold">🔍 Tap to Zoom</span>
            </div>
          `).join('')}
        </div>
        ${(c.imagingCaptions && c.imagingCaptions.length) ? `
          <div class="text-[11px] p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-0.5">
            ${c.imagingCaptions.map(cap => `<div>• ${esc(cap)}</div>`).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderDraftInputs(caseId, readOnly) {
    const d = draftFor(caseId);
    const dis = readOnly ? 'readonly' : '';
    return `
      <div class="space-y-2 mt-3">
        <div>
          <label class="block text-[11px] font-extrabold mb-0.5">Observations &amp; Findings</label>
          <textarea data-lc-field="obs" data-lc-cid="${esc(caseId)}" rows="3" ${dis} placeholder="Describe key radiological findings across each figure..." class="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs">${esc(d.obs)}</textarea>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label class="block text-[11px] font-extrabold mb-0.5">Principal Diagnosis</label>
            <textarea data-lc-field="dx" data-lc-cid="${esc(caseId)}" rows="2" ${dis} placeholder="Most likely diagnosis..." class="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs">${esc(d.dx)}</textarea>
          </div>
          <div>
            <label class="block text-[11px] font-extrabold mb-0.5">Differential Diagnosis</label>
            <textarea data-lc-field="ddx" data-lc-cid="${esc(caseId)}" rows="2" ${dis} placeholder="List differentials in order..." class="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs">${esc(d.ddx)}</textarea>
          </div>
        </div>
        <div>
          <label class="block text-[11px] font-extrabold mb-0.5">Further Management</label>
          <textarea data-lc-field="mgmt" data-lc-cid="${esc(caseId)}" rows="2" ${dis} placeholder="Next imaging, referral, biopsy, or urgent action..." class="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs">${esc(d.mgmt)}</textarea>
        </div>
      </div>
    `;
  }

  function renderPractice() {
    const pool = filteredPracticeCases();
    if (st.activeIdx >= pool.length) st.activeIdx = 0;
    const c = pool[st.activeIdx] || null;
    const doneCount = getCases().filter(x => st.done[x.id]).length;

    const filterHtml = `
      <div class="flex flex-wrap items-center gap-1.5 mb-2">
        ${['all', '1', '2', '3', '4', '5', '6', '7'].map(ex => `
          <button type="button" onclick="window._lcSetExamFilter('${ex}')" class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold border ${String(st.examFilter) === ex ? 'bg-teal-600 text-white border-teal-700' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600'}">${ex === 'all' ? 'All (42)' : 'Exam ' + ex}</button>
        `).join('')}
        <span class="ml-auto text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">Done: ${doneCount}/${getCases().length}</span>
      </div>
      <div class="flex flex-wrap items-center gap-2 mb-3">
        <input id="lc-search-input" type="text" value="${esc(st.searchQ)}" placeholder="Search case, symptom, or diagnosis..." oninput="window._lcSetSearch(this.value)" class="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 text-xs" />
        <select onchange="window._lcJumpIdx(this.value)" class="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-bold max-w-[220px]">
          ${pool.map((x, i) => `<option value="${i}" ${i === st.activeIdx ? 'selected' : ''}>${st.done[x.id] ? '✅ ' : ''}${esc(x.title)} — ${esc(x.clinicalDetails.slice(0, 32))}</option>`).join('')}
        </select>
      </div>
    `;

    if (!c) {
      return `${filterHtml}<div class="p-6 text-center text-xs rounded-2xl border border-dashed border-slate-300">No cases match your search.</div>`;
    }

    return `
      ${filterHtml}
      <div class="rounded-2xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <div>
            <span class="px-2 py-0.5 rounded-md bg-teal-600 text-white text-[10px] font-extrabold">Exam ${c.exam}</span>
            <span class="font-extrabold text-base ml-1.5">${esc(c.title)}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" onclick="window._lcNav(-1)" ${st.activeIdx <= 0 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold disabled:opacity-40">← Prev</button>
            <span class="text-[11px] font-bold">${st.activeIdx + 1}/${pool.length}</span>
            <button type="button" onclick="window._lcNav(1)" ${st.activeIdx >= pool.length - 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold disabled:opacity-40">Next →</button>
          </div>
        </div>
        <div class="p-2.5 rounded-xl bg-sky-50/80 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-700/50 text-xs sm:text-sm">
          <span class="font-extrabold text-sky-800 dark:text-sky-300">Clinical Details:</span> ${esc(c.clinicalDetails)}
        </div>
        ${renderImageGallery(c)}
        ${renderDraftInputs(c.id, false)}
        <div class="flex flex-wrap gap-2 pt-2">
          <button type="button" onclick="window._lcToggleReveal()" class="px-4 py-2 rounded-xl ${st.revealed ? 'bg-slate-600' : 'bg-emerald-600 hover:bg-emerald-700'} text-white text-xs font-extrabold shadow-sm">${st.revealed ? '🙈 Hide Model Answer' : '👁️ Show Model Answer'}</button>
          <button type="button" onclick="window._lcToggleDone('${esc(c.id)}')" class="px-3.5 py-2 rounded-xl ${st.done[c.id] ? 'bg-amber-600' : 'bg-sky-600'} text-white text-xs font-extrabold">${st.done[c.id] ? '✅ Marked Completed' : '☑️ Mark Completed'}</button>
          <button type="button" onclick="window._lcClearDraft('${esc(c.id)}')" class="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-xs font-bold">↺ Reset Notes</button>
        </div>
        ${st.revealed ? renderModelAnswer(c) : ''}
      </div>
    `;
  }

  function renderExam() {
    if (!st.examActive) {
      return `
        <div class="rounded-2xl border border-indigo-200 dark:border-indigo-700/60 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 space-y-3">
          <div>
            <h4 class="font-extrabold text-sm sm:text-base">⏱️ FRCR 2B Timed Long Case Exam Mode</h4>
            <p class="text-xs opacity-80 mt-0.5">6 Long Cases per Exam • 75 minutes • Model answers stay hidden until you submit the exam.</p>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            ${[1, 2, 3, 4, 5, 6, 7].map(n => `
              <button type="button" onclick="window._lcStartExam(${n})" class="p-3 rounded-xl border border-indigo-300 dark:border-indigo-600 bg-white dark:bg-slate-800 hover:bg-indigo-600 hover:text-white transition text-left space-y-0.5">
                <div class="font-extrabold text-xs">📝 Exam ${n}</div>
                <div class="text-[10px] opacity-75">6 Cases • 75 min</div>
              </button>
            `).join('')}
          </div>
        </div>
      `;
    }

    const set = examCases(st.examSetNum);
    if (st.examSubmitted) {
      return `
        <div class="space-y-3">
          <div class="p-3.5 rounded-2xl bg-emerald-600 text-white flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="font-extrabold text-sm">📊 Exam ${st.examSetNum} Submitted — Review Mode</div>
              <div class="text-[11px] opacity-90">Time remaining: ${fmtTime(st.examSecondsLeft)} • Compare your reports with the model answers below.</div>
            </div>
            <button type="button" onclick="window._lcExitExam()" class="px-3 py-1.5 rounded-lg bg-white text-emerald-800 text-xs font-extrabold">← Back to Exams</button>
          </div>
          ${set.map(c => `
            <div class="rounded-2xl border border-slate-300 dark:border-slate-700 p-3.5 space-y-2">
              <h4 class="font-extrabold text-sm">${esc(c.title)} — ${esc(c.clinicalDetails)}</h4>
              ${renderImageGallery(c)}
              <div class="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs space-y-1">
                <div class="font-extrabold text-[11px] uppercase opacity-75">Your Submitted Report</div>
                <div><strong>Observations:</strong> ${esc((draftFor(c.id).obs) || '(blank)')}</div>
                <div><strong>Principal Dx:</strong> ${esc((draftFor(c.id).dx) || '(blank)')}</div>
                <div><strong>Differentials:</strong> ${esc((draftFor(c.id).ddx) || '(blank)')}</div>
                <div><strong>Management:</strong> ${esc((draftFor(c.id).mgmt) || '(blank)')}</div>
              </div>
              ${renderModelAnswer(c)}
            </div>
          `).join('')}
        </div>
      `;
    }

    const c = set[st.examCaseIdx] || set[0];
    return `
      <div class="space-y-3">
        <div class="p-2.5 rounded-xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="font-extrabold text-xs">📝 Exam ${st.examSetNum}</span>
            <span id="lc-timer-val" class="px-2.5 py-0.5 rounded-md bg-slate-800 font-mono text-xs font-extrabold text-amber-300">${fmtTime(st.examSecondsLeft)}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" onclick="window._lcSubmitExam()" class="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold">Submit &amp; Check Answers</button>
            <button type="button" onclick="window._lcExitExam()" class="px-2.5 py-1 rounded-lg bg-slate-700 text-white text-[11px] font-bold">Exit</button>
          </div>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${set.map((item, i) => `
            <button type="button" onclick="window._lcExamJump(${i})" class="px-3 py-1 rounded-lg text-xs font-extrabold border ${i === st.examCaseIdx ? 'bg-indigo-600 text-white border-indigo-700' : (draftFor(item.id).dx ? 'bg-emerald-100 text-emerald-800 border-emerald-400' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600')}">${esc(item.title)}${draftFor(item.id).dx ? ' ✓' : ''}</button>
          `).join('')}
        </div>
        <div class="rounded-2xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
          <div class="p-2.5 rounded-xl bg-sky-50/80 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-700/50 text-xs sm:text-sm">
            <span class="font-extrabold text-sky-800 dark:text-sky-300">${esc(c.title)} Clinical Details:</span> ${esc(c.clinicalDetails)}
          </div>
          ${renderImageGallery(c)}
          ${renderDraftInputs(c.id, false)}
          <div class="flex justify-between pt-2">
            <button type="button" onclick="window._lcExamJump(${st.examCaseIdx - 1})" ${st.examCaseIdx <= 0 ? 'disabled' : ''} class="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-xs font-bold disabled:opacity-40">← Previous Case</button>
            ${st.examCaseIdx < set.length - 1
              ? `<button type="button" onclick="window._lcExamJump(${st.examCaseIdx + 1})" class="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-extrabold">Next Case →</button>`
              : `<button type="button" onclick="window._lcSubmitExam()" class="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">Finish &amp; Submit Exam</button>`}
          </div>
        </div>
      </div>
    `;
  }

  function wireInputs() {
    document.querySelectorAll('textarea[data-lc-cid]').forEach(ta => {
      ta.oninput = () => setDraftField(ta.dataset.lcCid, ta.dataset.lcField, ta.value);
    });
  }

  function rerender() {
    const mount = document.getElementById('rm-long-case-root');
    if (mount) {
      mount.innerHTML = buildInnerHtml();
      wireInputs();
    } else if (typeof window.renderTabContent === 'function') {
      window.renderTabContent();
    }
  }

  function buildInnerHtml() {
    return `
      <div class="glass-card rounded-2xl p-3 sm:p-4 border border-slate-200 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-extrabold text-base text-navy-900">📋 FRCR 2B Long Case</h3>
            <p class="text-[11px] text-slate-600">42 Official-style Long Cases (Exams 1–7) • Images, Questions, Model Answers &amp; Key Points</p>
          </div>
          <div class="flex gap-1.5">
            <button type="button" onclick="window._lcSetMode('practice')" class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold border ${st.mode === 'practice' ? 'bg-teal-600 text-white border-teal-700 shadow-sm' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600'}">📘 Practice Mode</button>
            <button type="button" onclick="window._lcSetMode('exam')" class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold border ${st.mode === 'exam' ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600'}">⏱️ Exam Mode</button>
          </div>
        </div>
        ${st.mode === 'practice' ? renderPractice() : renderExam()}
      </div>
    `;
  }

  window._renderLongCaseModule = function () {
    setTimeout(wireInputs, 20);
    return `<div id="rm-long-case-root">${buildInnerHtml()}</div>`;
  };

  window._lcSetMode = (m) => { st.mode = m; if (m === 'practice') stopTimer(); rerender(); };
  window._lcSetExamFilter = (ex) => { st.examFilter = ex; st.activeIdx = 0; st.revealed = false; rerender(); };
  window._lcSetSearch = (q) => {
    st.searchQ = q; st.activeIdx = 0; st.revealed = false;
    const prev = document.getElementById('lc-search-input');
    const pos = prev ? prev.selectionStart : q.length;
    rerender();
    const next = document.getElementById('lc-search-input');
    if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (_) {} }
  };
  window._lcJumpIdx = (i) => { st.activeIdx = Number(i) || 0; st.revealed = false; rerender(); };
  window._lcNav = (d) => {
    const pool = filteredPracticeCases();
    st.activeIdx = Math.max(0, Math.min(pool.length - 1, st.activeIdx + d));
    st.revealed = false;
    rerender();
  };
  window._lcToggleReveal = () => { st.revealed = !st.revealed; rerender(); };
  window._lcToggleDone = (id) => { st.done[id] = !st.done[id]; saveJson(DONE_KEY, st.done); rerender(); };
  window._lcClearDraft = (id) => { delete st.drafts[id]; saveJson(DRAFT_KEY, st.drafts); rerender(); };
  window._lcStartExam = (n) => {
    st.examSetNum = n;
    st.examActive = true;
    st.examSubmitted = false;
    st.examCaseIdx = 0;
    st.examSecondsLeft = 75 * 60;
    startTimer();
    rerender();
  };
  window._lcExamJump = (i) => {
    const set = examCases(st.examSetNum);
    st.examCaseIdx = Math.max(0, Math.min(set.length - 1, i));
    rerender();
  };
  window._lcSubmitExam = () => {
    if (!confirm('Submit Exam ' + st.examSetNum + ' and reveal all 6 model answers?')) return;
    st.examSubmitted = true;
    stopTimer();
    rerender();
  };
  window._lcExitExam = () => {
    stopTimer();
    st.examActive = false;
    st.examSubmitted = false;
    rerender();
  };
  window._lcZoomImg = (src) => {
    const old = document.getElementById('lc-zoom-ov');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'lc-zoom-ov';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483500;background:rgba(2,6,23,0.96);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px;';
    ov.innerHTML = `
      <div style="width:100%;max-width:1100px;display:flex;justify-content:flex-end;margin-bottom:6px;">
        <button type="button" onclick="document.getElementById('lc-zoom-ov').remove()" style="padding:7px 14px;border-radius:10px;border:none;background:#e11d48;color:#fff;font-weight:900;cursor:pointer;">✕ Close</button>
      </div>
      <div style="flex:1;width:100%;max-width:1100px;overflow:auto;display:flex;align-items:flex-start;justify-content:center;background:#fff;border-radius:12px;padding:6px;">
        <img src="${esc(src)}" style="width:100%;max-width:1000px;height:auto;display:block;" />
      </div>
    `;
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    document.body.appendChild(ov);
  };
})();

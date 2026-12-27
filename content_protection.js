// RadMate v6.1.17 — Smart User-Email Watermark, Print Block & DevTools/Copy Deterrence
// Safe for inputs, textareas, searches, calculators, and explicit "Copy" buttons.
(function () {
  const WM_ID = 'rm-email-watermark';
  const STYLE_ID = 'rm-protect-style';

  function isEditableTarget(el) {
    if (!el) return false;
    const node = el.nodeType === 1 ? el : el.parentElement;
    if (!node) return false;
    return !!node.closest('input, textarea, select, [contenteditable="true"], .allow-select');
  }

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      body {
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
      }
      input, textarea, select, [contenteditable="true"], .allow-select {
        -webkit-user-select: text !important;
        user-select: text !important;
        -webkit-touch-callout: default !important;
      }
      img {
        -webkit-user-drag: none;
        user-drag: none;
      }
      #${WM_ID} {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        pointer-events: none !important;
        z-index: 2147483640 !important;
        overflow: hidden !important;
        opacity: 1 !important;
        display: block !important;
        background-repeat: repeat !important;
      }
      @media print {
        body * {
          display: none !important;
          visibility: hidden !important;
        }
        body::before {
          content: "Printing & PDF export are disabled to protect RadMate educational content.";
          display: block !important;
          visibility: visible !important;
          font-family: system-ui, sans-serif;
          font-size: 18px;
          font-weight: 700;
          color: #0f172a;
          text-align: center;
          padding: 80px 24px;
        }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function getWatermarkLabel() {
    try {
      const email = (typeof state !== 'undefined' && state.user && state.user.email)
        ? String(state.user.email).trim()
        : '';
      if (email) return email;
    } catch (_) {}
    return '';
  }

  function buildWatermarkSvgDataUrl(text) {
    const safe = String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200">` +
      `<text x="50%" y="50%" fill="rgba(148, 163, 184, 0.14)" stroke="rgba(15, 23, 42, 0.06)" stroke-width="0.4" font-family="sans-serif" font-size="13" font-weight="700" ` +
      `text-anchor="middle" dominant-baseline="middle" transform="rotate(-24 160 100)">${safe}</text>` +
      `</svg>`;
    return 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")';
  }

  let lastText = null;
  function ensureWatermark() {
    if (!document.body) return;
    const text = getWatermarkLabel();
    let el = document.getElementById(WM_ID);
    if (!text) {
      if (el) el.remove();
      lastText = '';
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = WM_ID;
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
      lastText = null;
    }
    if (lastText !== text || !el.style.backgroundImage) {
      el.style.backgroundImage = buildWatermarkSvgDataUrl(text);
      el.style.setProperty('display', 'block', 'important');
      el.style.setProperty('opacity', '1', 'important');
      lastText = text;
    }
  }

  function init() {
    injectStyle();
    ensureWatermark();
    setInterval(ensureWatermark, 1500);

    // Re-inject watermark immediately if removed or altered in DOM
    try {
      const obs = new MutationObserver(() => {
        if (lastText && !document.getElementById(WM_ID)) {
          try { if (typeof window.rmLogSecurityEvent === 'function') window.rmLogSecurityEvent('WATERMARK_TAMPER', 'Watermark element was removed from DOM'); } catch (_) {}
        }
        ensureWatermark();
      });
      obs.observe(document.body, { childList: true, subtree: false });
    } catch (_) {}

    // Block right-click / long-press context menu on non-editable content
    document.addEventListener('contextmenu', (e) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    }, false);

    // Block manual text copy/cut/selection outside input fields (explicit Copy buttons still work!)
    document.addEventListener('copy', (e) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    }, false);
    document.addEventListener('cut', (e) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    }, false);
    document.addEventListener('selectstart', (e) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    }, false);

    // Deter dragging images
    document.addEventListener('dragstart', (e) => {
      if (e.target && e.target.tagName === 'IMG') e.preventDefault();
    }, false);

    // Keyboard deterrence: F12, Ctrl+Shift+I/J/C, Ctrl+U/S/C/P (outside editable fields)
    document.addEventListener('keydown', (e) => {
      const k = String(e.key || '').toLowerCase();
      if (k === 'f12') {
        e.preventDefault();
        try { if (typeof window.rmLogSecurityEvent === 'function') window.rmLogSecurityEvent('DEVTOOLS_ATTEMPT', 'Pressed F12'); } catch (_) {}
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) {
        e.preventDefault();
        try { if (typeof window.rmLogSecurityEvent === 'function') window.rmLogSecurityEvent('DEVTOOLS_ATTEMPT', 'Pressed Ctrl/Cmd+Shift+' + k.toUpperCase()); } catch (_) {}
        return;
      }
      if (isEditableTarget(e.target)) return;
      if ((e.ctrlKey || e.metaKey) && (k === 'u' || k === 's' || k === 'c' || k === 'p')) {
        e.preventDefault();
        if (k === 'p') {
          try { if (typeof window.rmLogSecurityEvent === 'function') window.rmLogSecurityEvent('PRINT_ATTEMPT', 'Pressed Ctrl/Cmd+P'); } catch (_) {}
        } else if (k === 'u' || k === 's') {
          try { if (typeof window.rmLogSecurityEvent === 'function') window.rmLogSecurityEvent('SOURCE_OR_SAVE_ATTEMPT', 'Pressed Ctrl/Cmd+' + k.toUpperCase()); } catch (_) {}
        }
      }
    }, false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

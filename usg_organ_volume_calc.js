// RadMate v6.5.4l — Comprehensive USG Organ Volume & Reference Calculator
// Covers Adult & Pediatric, Male & Female: Liver (R/L lobe AP & CC), Spleen, Thyroid (R/L lobe + Isthmus),
// Kidneys (R/L), Testis (R/L), Ovary (R/L), Prostate (+ PSAD), Uterus (+ ET), Gallbladder/Pancreas.
(function () {
  'use strict';

  const ORGANS = [
    { id: 'liver', label: '🫁 Liver', short: 'Liver' },
    { id: 'spleen', label: '🩸 Spleen', short: 'Spleen' },
    { id: 'thyroid', label: '🦋 Thyroid', short: 'Thyroid' },
    { id: 'renal', label: '🫘 Kidneys (R/L)', short: 'Kidneys' },
    { id: 'testis', label: '⚪ Testis (R/L)', short: 'Testis', sex: 'male' },
    { id: 'ovary', label: '🌸 Ovary (R/L)', short: 'Ovary', sex: 'female' },
    { id: 'prostate', label: '🔷 Prostate', short: 'Prostate', sex: 'male' },
    { id: 'uterus', label: '🌷 Uterus', short: 'Uterus', sex: 'female' },
    { id: 'gb_panc', label: '🧪 GB & Pancreas', short: 'GB / Pancreas' }
  ];

  const st = {
    organ: 'liver',
    ageGroup: 'adult', // 'adult' | 'peds'
    ageYr: 8,
    sex: 'male',       // 'male' | 'female'
    unit: 'cm',        // 'cm' | 'mm'
    vals: {}
  };

  function toCm(raw) {
    const n = parseFloat(raw);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return st.unit === 'mm' ? n / 10 : n;
  }

  function ellipsoid(a, b, c, factor) {
    if (!(a > 0 && b > 0 && c > 0)) return 0;
    return (factor || 0.5236) * a * b * c;
  }

  function gradeBadge(label, level) {
    const styles = {
      normal:   'background:#dcfce7;color:#166534;border:1px solid #86efac;',
      small:    'background:#e0f2fe;color:#075985;border:1px solid #7dd3fc;',
      mild:     'background:#fef9c3;color:#854d0e;border:1px solid #fde047;',
      moderate: 'background:#ffedd5;color:#9a3412;border:1px solid #fdba74;',
      marked:   'background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;',
      massive:  'background:#7f1d1d;color:#fff;border:1px solid #450a0a;',
      info:     'background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;'
    };
    return `<span style="display:inline-block;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:900;${styles[level] || styles.info}">${label}</span>`;
  }

  function gradeByThresholds(val, smallLt, normalMax, mildMax, modMax, markedMax) {
    if (!(val > 0)) return null;
    if (smallLt != null && val < smallLt) return { label: 'Small / Atrophic', level: 'small' };
    if (val <= normalMax) return { label: 'Normal', level: 'normal' };
    if (val <= mildMax) return { label: 'Mild Enlargement', level: 'mild' };
    if (val <= modMax) return { label: 'Moderate Enlargement', level: 'moderate' };
    if (val <= markedMax) return { label: 'Marked Enlargement', level: 'marked' };
    return { label: 'Massive Enlargement', level: 'massive' };
  }

  // Pediatric expected length (cm) by age (years) — standard Konuş / Rosenbaum approximations
  function pedsLiverMax(age) {
    // Upper limit of normal MCL craniocaudal length
    if (age < 1) return 8.5;
    if (age <= 2) return 10.5;
    if (age <= 5) return 11.5;
    if (age <= 10) return 13.0;
    if (age <= 15) return 14.5;
    return 15.5;
  }

  function pedsSpleenMax(age) {
    if (age < 1) return 6.5;
    if (age <= 2) return 7.5;
    if (age <= 5) return 8.5;
    if (age <= 10) return 10.5;
    if (age <= 15) return 12.0;
    return 13.0;
  }

  function pedsKidneyRange(age) {
    // Rosenbaum formula for >= 1 yr: 6.79 + 0.22 * age (mean); range ±1.0 cm roughly
    const mean = age < 1 ? 5.2 + 0.9 * age : 6.79 + 0.22 * age;
    return { min: +(mean - 1.0).toFixed(1), max: +(mean + 1.0).toFixed(1), mean: +mean.toFixed(1) };
  }

  function field(id, label, placeholder) {
    const v = st.vals[id] || '';
    return `<label style="display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:700;color:#475569;">
      <span>${label} (${st.unit})</span>
      <input type="number" step="any" min="0" data-ov-inp="${id}" value="${v}" placeholder="${placeholder}"
        style="padding:7px 9px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:13px;font-weight:700;width:100%;box-sizing:border-box;" />
    </label>`;
  }

  function getOrganSpec() {
    const isPeds = st.ageGroup === 'peds';
    const age = Math.max(0, Math.min(18, parseFloat(st.ageYr) || 8));
    const isMale = st.sex === 'male';

    if (st.organ === 'liver') {
      const rCC = toCm(st.vals.lv_rcc);
      const rAP = toCm(st.vals.lv_rap);
      const lCC = toCm(st.vals.lv_lcc);
      const lAP = toCm(st.vals.lv_lap);
      const tr = toCm(st.vals.lv_tr);
      const volR = ellipsoid(rAP, tr || rCC * 0.72, rCC);
      const maxMCL = isPeds ? pedsLiverMax(age) : 15.5;
      const gR = gradeByThresholds(rCC, null, maxMCL, maxMCL + 2.0, maxMCL + 4.5, maxMCL + 7.0);
      const gL = gradeByThresholds(lCC, null, isPeds ? maxMCL * 0.65 : 10.0, (isPeds ? maxMCL * 0.65 : 10.0) + 1.5, (isPeds ? maxMCL * 0.65 : 10.0) + 3.0, (isPeds ? maxMCL * 0.65 : 10.0) + 5.0);
      const lines = [];
      if (rCC > 0) lines.push(`Right Lobe MCL CC: <b>${rCC.toFixed(1)} cm</b> ${gR ? gradeBadge(gR.label, gR.level) : ''}${rAP > 0 ? ` • AP: <b>${rAP.toFixed(1)} cm</b>` : ''}`);
      if (lCC > 0 || lAP > 0) lines.push(`Left Lobe CC: <b>${lCC > 0 ? lCC.toFixed(1) + ' cm' : '—'}</b> ${gL ? gradeBadge(gL.label, gL.level) : ''} • AP: <b>${lAP > 0 ? lAP.toFixed(1) + ' cm' : '—'}</b> ${!isPeds && lAP > 7 ? gradeBadge('Left Lobe Enlarged', 'mild') : ''}`);
      if (rCC > 0 && rAP > 0 && tr > 0) lines.push(`Estimated Ellipsoid Volume (using R lobe): <b>${volR.toFixed(0)} mL</b>`);
      else if (rCC > 0 && rAP > 0) lines.push(`Estimated Volume (approx TR): <b>${volR.toFixed(0)} mL</b> <span style="color:#64748b;font-size:10px;">(enter TR for exact ellipsoid)</span>`);
      return {
        inputsHtml: `
          <div style="grid-column:1/-1;font-size:11px;font-weight:900;color:#0f766e;">Right Lobe (Midclavicular Line)</div>
          ${field('lv_rcc', 'R Lobe CC', isPeds ? 'e.g. 10.5' : 'e.g. 14.5')}
          ${field('lv_rap', 'R Lobe AP', isPeds ? 'e.g. 7.0' : 'e.g. 10.5')}
          ${field('lv_tr', 'Transverse (opt.)', isPeds ? 'e.g. 10.0' : 'e.g. 15.0')}
          <div style="grid-column:1/-1;font-size:11px;font-weight:900;color:#0369a1;margin-top:4px;">Left Lobe (Midline Sagittal)</div>
          ${field('lv_lcc', 'L Lobe CC', isPeds ? 'e.g. 6.0' : 'e.g. 8.5')}
          ${field('lv_lap', 'L Lobe AP', isPeds ? 'e.g. 4.0' : 'e.g. 5.5')}
        `,
        refText: isPeds
          ? `Pediatric (age ${age}y) ULN Right Lobe MCL CC: ≤ ${maxMCL.toFixed(1)} cm; Left lobe CC ≤ ${(maxMCL * 0.65).toFixed(1)} cm.`
          : `Adult Right Lobe MCL CC: ≤ 15.5–16.0 cm (16–17.5 mild, 17.5–20 moderate, 20–22.5 marked, >22.5 massive). Left lobe AP ≤ 6–7 cm, CC ≤ 10 cm. Adult liver vol ≈ 1,200–1,600 mL.`,
        facts: [
          'Measure right lobe CC length at the midclavicular line from the right hemidiaphragm to the inferior hepatic tip (excluding Riedel lobe).',
          'Rounded inferior margin and extension beyond the lower pole of the right kidney support hepatomegaly; Riedel lobe is a normal downward tongue-like variant.',
          'Early cirrhosis often shows relative hypertrophy of the caudate & left lobes with right lobe atrophy (caudate/right lobe ratio > 0.65).'
        ],
        results: lines,
        reportText: rCC > 0 ? `Liver measures ${rCC.toFixed(1)} cm (R lobe CC MCL)${rAP > 0 ? `, AP ${rAP.toFixed(1)} cm` : ''}${lCC > 0 ? `; L lobe CC ${lCC.toFixed(1)} cm` : ''}${lAP > 0 ? `, AP ${lAP.toFixed(1)} cm` : ''}${gR ? ` — ${gR.label}` : ''}.` : ''
      };
    }

    if (st.organ === 'spleen') {
      const cc = toCm(st.vals.sp_cc);
      const ap = toCm(st.vals.sp_ap);
      const tr = toCm(st.vals.sp_tr);
      const vol = ellipsoid(cc, ap, tr);
      const idx = (cc > 0 && tr > 0) ? (cc * tr) : (cc > 0 && ap > 0 ? cc * ap : 0);
      const maxL = isPeds ? pedsSpleenMax(age) : 13.0;
      const gL = gradeByThresholds(cc, 6.0, maxL, maxL + 2.0, maxL + 4.5, maxL + 7.0);
      const gV = !isPeds && vol > 0 ? gradeByThresholds(vol, 80, 315, 500, 800, 1200) : null;
      const lines = [];
      if (cc > 0) lines.push(`Craniocaudal Length: <b>${cc.toFixed(1)} cm</b> ${gL ? gradeBadge(gL.label, gL.level) : ''}`);
      if (vol > 0) lines.push(`Splenic Volume (0.5236 × CC × AP × TR): <b>${vol.toFixed(0)} mL</b> ${gV ? gradeBadge(gV.label, gV.level) : ''}`);
      if (idx > 0) lines.push(`Splenic Index: <b>${idx.toFixed(1)} cm²</b> ${!isPeds && idx > 60 ? gradeBadge('Elevated (>60)', 'mild') : (!isPeds ? gradeBadge('Normal (≤60)', 'normal') : '')}`);
      return {
        inputsHtml: `${field('sp_cc', 'CC (Length)', isPeds ? 'e.g. 9.0' : 'e.g. 11.2')}${field('sp_ap', 'AP (Thickness)', isPeds ? 'e.g. 3.5' : 'e.g. 4.8')}${field('sp_tr', 'TR (Width)', isPeds ? 'e.g. 5.5' : 'e.g. 7.0')}`,
        refText: isPeds
          ? `Pediatric (age ${age}y) ULN length: ≤ ${maxL.toFixed(1)} cm.`
          : `Adult length: ≤ 12–13 cm (13–15 mild, 15–17.5 moderate, 17.5–20 marked, >20 massive). Normal volume: ~110–315 mL.`,
        facts: [
          'Always measure splenic length on a coronal oblique plane passing through the splenic hilum to the most distant pole.',
          'Massive splenomegaly (>20 cm): CML, myelofibrosis, hairy cell leukemia, malaria, kala-azar, Gaucher disease.',
          'Small/atrophic spleen (autosplenectomy): sickle cell disease, celiac disease, splenic infarction.'
        ],
        results: lines,
        reportText: cc > 0 ? `Spleen measures ${cc.toFixed(1)} cm${ap > 0 && tr > 0 ? ` × ${ap.toFixed(1)} cm × ${tr.toFixed(1)} cm (vol ~${vol.toFixed(0)} mL)` : ''}${gL ? ` — ${gL.label}` : ''}.` : ''
      };
    }

    if (st.organ === 'thyroid') {
      const rAP = toCm(st.vals.th_rap), rTR = toCm(st.vals.th_rtr), rCC = toCm(st.vals.th_rcc);
      const lAP = toCm(st.vals.th_lap), lTR = toCm(st.vals.th_ltr), lCC = toCm(st.vals.th_lcc);
      const isth = toCm(st.vals.th_isth);
      // Brunn factor 0.479 is the classic USG thyroid standard
      const vR = ellipsoid(rAP, rTR, rCC, 0.479);
      const vL = ellipsoid(lAP, lTR, lCC, 0.479);
      const total = vR + vL;
      const ul = isPeds ? (age < 5 ? 4.0 : age < 10 ? 7.5 : age < 14 ? 12.0 : 16.0) : (isMale ? 25.0 : 18.0);
      const gTot = gradeByThresholds(total, null, ul, ul * 1.4, ul * 2.0, ul * 3.0);
      const lines = [];
      if (vR > 0) lines.push(`Right Lobe Volume (0.479 factor): <b>${vR.toFixed(2)} mL</b>`);
      if (vL > 0) lines.push(`Left Lobe Volume (0.479 factor): <b>${vL.toFixed(2)} mL</b>`);
      if (total > 0) lines.push(`Total Thyroid Volume (R + L): <b>${total.toFixed(2)} mL</b> ${gTot ? gradeBadge(gTot.label, gTot.level) : ''}`);
      if (isth > 0) lines.push(`Isthmus AP: <b>${(isth * 10).toFixed(1)} mm</b> ${isth * 10 > 4.0 ? gradeBadge('Thickened (>4 mm)', 'mild') : gradeBadge('Normal (≤4 mm)', 'normal')}`);
      return {
        inputsHtml: `
          <div style="grid-column:1/-1;font-size:11px;font-weight:900;color:#0f766e;">Right Lobe</div>
          ${field('th_rap', 'R AP', 'e.g. 1.6')}${field('th_rtr', 'R TR', 'e.g. 1.7')}${field('th_rcc', 'R CC', 'e.g. 4.8')}
          <div style="grid-column:1/-1;font-size:11px;font-weight:900;color:#0369a1;margin-top:4px;">Left Lobe</div>
          ${field('th_lap', 'L AP', 'e.g. 1.5')}${field('th_ltr', 'L TR', 'e.g. 1.6')}${field('th_lcc', 'L CC', 'e.g. 4.6')}
          <div style="grid-column:1/-1;font-size:11px;font-weight:900;color:#6d28d9;margin-top:4px;">Isthmus</div>
          ${field('th_isth', 'Isthmus AP', st.unit === 'mm' ? 'e.g. 3.0' : 'e.g. 0.3')}
        `,
        refText: isPeds
          ? `Pediatric (age ${age}y) ULN total volume: ≤ ${ul.toFixed(1)} mL; Isthmus AP ≤ 3–4 mm.`
          : `Adult (${isMale ? 'Male' : 'Female'}) ULN total volume: ≤ ${ul.toFixed(0)} mL (Brunn 0.479). Isthmus AP: 2–4 mm (≤ 4 mm normal).`,
        facts: [
          'WHO/Brunn ultrasound standard uses 0.479 × AP × TR × CC per lobe (slightly lower than generic 0.5236 ellipsoid factor).',
          'Diffuse thyroid enlargement with hypervascularity ("thyroid inferno") on Color Doppler suggests Graves disease.',
          'Always evaluate focal nodules separately with ACR TI-RADS (composition, echogenicity, shape, margin, echogenic foci).'
        ],
        results: lines,
        reportText: total > 0 ? `Thyroid volume: R ${vR.toFixed(1)} mL, L ${vL.toFixed(1)} mL, total ${total.toFixed(1)} mL${isth > 0 ? `, isthmus ${(isth * 10).toFixed(1)} mm` : ''}${gTot ? ` — ${gTot.label}` : ''}.` : ''
      };
    }

    if (st.organ === 'renal') {
      const rCC = toCm(st.vals.rk_cc), rAP = toCm(st.vals.rk_ap), rTR = toCm(st.vals.rk_tr);
      const lCC = toCm(st.vals.lk_cc), lAP = toCm(st.vals.lk_ap), lTR = toCm(st.vals.lk_tr);
      const vR = ellipsoid(rCC, rAP, rTR);
      const vL = ellipsoid(lCC, lAP, lTR);
      const pr = isPeds ? pedsKidneyRange(age) : { min: 9.0, max: 12.5, mean: 10.8 };
      const gR = gradeByThresholds(rCC, pr.min, pr.max, pr.max + 1.5, pr.max + 3.0, pr.max + 4.5);
      const gL = gradeByThresholds(lCC, pr.min, pr.max, pr.max + 1.5, pr.max + 3.0, pr.max + 4.5);
      const diff = (rCC > 0 && lCC > 0) ? Math.abs(rCC - lCC) : 0;
      const lines = [];
      if (rCC > 0) lines.push(`Right Kidney: <b>${rCC.toFixed(1)} cm</b> ${gR ? gradeBadge(gR.label, gR.level) : ''}${vR > 0 ? ` • Vol: <b>${vR.toFixed(0)} mL</b>` : ''}`);
      if (lCC > 0) lines.push(`Left Kidney: <b>${lCC.toFixed(1)} cm</b> ${gL ? gradeBadge(gL.label, gL.level) : ''}${vL > 0 ? ` • Vol: <b>${vL.toFixed(0)} mL</b>` : ''}`);
      if (diff > 0) lines.push(`Bilateral Length Difference: <b>${diff.toFixed(1)} cm</b> ${diff >= 2.0 ? gradeBadge('Significant Asymmetry (≥2 cm)', 'marked') : (diff >= 1.5 ? gradeBadge('Borderline (1.5–2 cm)', 'mild') : gradeBadge('Symmetric', 'normal'))}`);
      return {
        inputsHtml: `
          <div style="grid-column:1/-1;font-size:11px;font-weight:900;color:#0f766e;">Right Kidney</div>
          ${field('rk_cc', 'R CC (Length)', isPeds ? 'e.g. 8.5' : 'e.g. 10.8')}${field('rk_ap', 'R AP', isPeds ? 'e.g. 3.8' : 'e.g. 4.8')}${field('rk_tr', 'R TR', isPeds ? 'e.g. 4.2' : 'e.g. 5.5')}
          <div style="grid-column:1/-1;font-size:11px;font-weight:900;color:#0369a1;margin-top:4px;">Left Kidney</div>
          ${field('lk_cc', 'L CC (Length)', isPeds ? 'e.g. 8.7' : 'e.g. 11.2')}${field('lk_ap', 'L AP', isPeds ? 'e.g. 3.9' : 'e.g. 5.0')}${field('lk_tr', 'L TR', isPeds ? 'e.g. 4.3' : 'e.g. 5.6')}
        `,
        refText: isPeds
          ? `Pediatric (age ${age}y) expected length: ~${pr.min}–${pr.max} cm (mean ${pr.mean} cm, Rosenbaum formula).`
          : `Adult normal length: 9.0–12.5 cm (Left kidney normally slightly larger than Right). Normal volume: ~110–190 mL/kidney. Cortical thickness: ≥ 0.7–1.0 cm.`,
        facts: [
          'Length discrepancy > 1.5–2.0 cm should prompt evaluation for renal artery stenosis, chronic pyelonephritis, reflux nephropathy, or duplicated system.',
          'Bilateral enlarged echogenic kidneys: ADPKD, diabetic nephropathy (early), HIVAN, amyloidosis, acute glomerulonephritis.',
          'Always document cortical thickness and loss of corticomedullary differentiation when assessing CKD.'
        ],
        results: lines,
        reportText: (rCC > 0 || lCC > 0) ? `Kidneys: R ${rCC ? rCC.toFixed(1) + ' cm' : '—'}${vR ? ` (${vR.toFixed(0)} mL)` : ''}, L ${lCC ? lCC.toFixed(1) + ' cm' : '—'}${vL ? ` (${vL.toFixed(0)} mL)` : ''}.` : ''
      };
    }

    if (st.organ === 'testis') {
      const rL = toCm(st.vals.rt_l), rW = toCm(st.vals.rt_w), rH = toCm(st.vals.rt_h);
      const lL = toCm(st.vals.lt_l), lW = toCm(st.vals.lt_w), lH = toCm(st.vals.lt_h);
      const vR = ellipsoid(rL, rW, rH, 0.5236), vRLam = ellipsoid(rL, rW, rH, 0.71);
      const vL = ellipsoid(lL, lW, lH, 0.5236), vLLam = ellipsoid(lL, lW, lH, 0.71);
      const maxN = isPeds ? (age < 10 ? 2.5 : 8.0) : 20.0;
      const minN = isPeds ? 0.5 : 12.0;
      const lines = [];
      if (vR > 0) lines.push(`Right Testis: Ellipsoid <b>${vR.toFixed(1)} mL</b> • Lambert (0.71) <b>${vRLam.toFixed(1)} mL</b> ${gradeBadge(gradeByThresholds(vR, minN, maxN, maxN * 1.4, maxN * 1.9, maxN * 2.5).label, gradeByThresholds(vR, minN, maxN, maxN * 1.4, maxN * 1.9, maxN * 2.5).level)}`);
      if (vL > 0) lines.push(`Left Testis: Ellipsoid <b>${vL.toFixed(1)} mL</b> • Lambert (0.71) <b>${vLLam.toFixed(1)} mL</b> ${gradeBadge(gradeByThresholds(vL, minN, maxN, maxN * 1.4, maxN * 1.9, maxN * 2.5).label, gradeByThresholds(vL, minN, maxN, maxN * 1.4, maxN * 1.9, maxN * 2.5).level)}`);
      return {
        inputsHtml: `
          <div style="grid-column:1/-1;font-size:11px;font-weight:900;color:#0f766e;">Right Testis</div>
          ${field('rt_l', 'R Length', isPeds ? 'e.g. 1.6' : 'e.g. 4.5')}${field('rt_w', 'R Width', isPeds ? 'e.g. 1.0' : 'e.g. 3.0')}${field('rt_h', 'R AP', isPeds ? 'e.g. 0.8' : 'e.g. 2.2')}
          <div style="grid-column:1/-1;font-size:11px;font-weight:900;color:#0369a1;margin-top:4px;">Left Testis</div>
          ${field('lt_l', 'L Length', isPeds ? 'e.g. 1.6' : 'e.g. 4.5')}${field('lt_w', 'L Width', isPeds ? 'e.g. 1.0' : 'e.g. 3.0')}${field('lt_h', 'L AP', isPeds ? 'e.g. 0.8' : 'e.g. 2.2')}
        `,
        refText: isPeds ? `Prepubertal pediatric testis is typically 1–2 mL (increases rapidly after age 10–12y).` : `Adult normal: 12–20 mL (approx 4–5 × 2.5–3 × 2–2.5 cm). Lambert factor (0.71) closely matches true orchidometer volume.`,
        facts: [
          'Always compare bilateral testicular echotexture and Color Doppler flow side-by-side in the transverse dual view.',
          'Volume asymmetry > 20% in adolescents with varicocele indicates testicular growth arrest and can be an indication for intervention.',
          'Normal epididymal head measures ≤ 10–12 mm.'
        ],
        results: lines,
        reportText: (vR > 0 || vL > 0) ? `Testes volume (ellipsoid): R ${vR ? vR.toFixed(1) + ' mL' : '—'}, L ${vL ? vL.toFixed(1) + ' mL' : '—'}.` : ''
      };
    }

    if (st.organ === 'ovary') {
      const rL = toCm(st.vals.ro_l), rW = toCm(st.vals.ro_w), rH = toCm(st.vals.ro_h);
      const lL = toCm(st.vals.lo_l), lW = toCm(st.vals.lo_w), lH = toCm(st.vals.lo_h);
      const vR = ellipsoid(rL, rW, rH);
      const vL = ellipsoid(lL, lW, lH);
      const maxN = isPeds ? 3.5 : 10.0;
      const lines = [];
      if (vR > 0) lines.push(`Right Ovary Volume: <b>${vR.toFixed(1)} mL</b> ${vR >= 10 && !isPeds ? gradeBadge('≥10 mL (Enlarged / PCOS cutoff)', 'mild') : (vR <= maxN ? gradeBadge('Normal', 'normal') : gradeBadge('Enlarged', 'mild'))}`);
      if (vL > 0) lines.push(`Left Ovary Volume: <b>${vL.toFixed(1)} mL</b> ${vL >= 10 && !isPeds ? gradeBadge('≥10 mL (Enlarged / PCOS cutoff)', 'mild') : (vL <= maxN ? gradeBadge('Normal', 'normal') : gradeBadge('Enlarged', 'mild'))}`);
      return {
        inputsHtml: `
          <div style="grid-column:1/-1;font-size:11px;font-weight:900;color:#be185d;">Right Ovary</div>
          ${field('ro_l', 'R Length', 'e.g. 3.2')}${field('ro_w', 'R Width', 'e.g. 2.1')}${field('ro_h', 'R AP', 'e.g. 1.8')}
          <div style="grid-column:1/-1;font-size:11px;font-weight:900;color:#7e22ce;margin-top:4px;">Left Ovary</div>
          ${field('lo_l', 'L Length', 'e.g. 3.0')}${field('lo_w', 'L Width', 'e.g. 2.0')}${field('lo_h', 'L AP', 'e.g. 1.7')}
        `,
        refText: isPeds ? `Prepubertal ovary: typically 1–3 mL.` : `Reproductive adult ovary: 3–10 mL (≥ 10 mL meets Rotterdam volume criterion for PCOM). Postmenopausal: < 3–5 mL.`,
        facts: [
          'Enlarged asymmetric ovary (>4 cm or >20 mL) with peripheral follicles and free fluid in acute pelvic pain strongly suggests ovarian torsion.',
          'Presence of spectral arterial flow does NOT completely exclude ovarian torsion due to dual blood supply (ovarian + uterine arteries).',
          'For simple cysts in premenopausal women: ≤ 3 cm is physiologic; > 5–7 cm requires follow-up or MRI per O-RADS.'
        ],
        results: lines,
        reportText: (vR > 0 || vL > 0) ? `Ovaries: R ${vR ? vR.toFixed(1) + ' mL' : '—'}, L ${vL ? vL.toFixed(1) + ' mL' : '—'}.` : ''
      };
    }

    if (st.organ === 'prostate') {
      const ap = toCm(st.vals.pr_ap), tr = toCm(st.vals.pr_tr), cc = toCm(st.vals.pr_cc);
      const psa = parseFloat(st.vals.pr_psa) || 0;
      const vol = ellipsoid(ap, tr, cc);
      const gV = gradeByThresholds(vol, null, 30, 50, 80, 120);
      const psad = (vol > 0 && psa > 0) ? psa / vol : 0;
      const lines = [];
      if (vol > 0) lines.push(`Prostate Volume: <b>${vol.toFixed(1)} mL</b> ${gV ? gradeBadge(gV.label, gV.level) : ''}`);
      if (psad > 0) lines.push(`PSA Density (PSAD): <b>${psad.toFixed(3)} ng/mL²</b> ${psad >= 0.15 ? gradeBadge('Elevated (≥0.15)', 'marked') : gradeBadge('Normal (<0.15)', 'normal')}`);
      return {
        inputsHtml: `${field('pr_ap', 'AP', 'e.g. 3.5')}${field('pr_tr', 'TR', 'e.g. 4.2')}${field('pr_cc', 'CC', 'e.g. 3.6')}
          <label style="display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:700;color:#475569;">
            <span>PSA (ng/mL, opt.)</span>
            <input type="number" step="any" min="0" data-ov-inp="pr_psa" value="${st.vals.pr_psa || ''}" placeholder="e.g. 4.2"
              style="padding:7px 9px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:13px;font-weight:700;width:100%;box-sizing:border-box;" />
          </label>`,
        refText: `Adult normal: ≤ 25–30 mL (31–50 mild, 51–80 moderate, 81–120 marked, >120 massive prostatomegaly). PSAD < 0.15 ng/mL² favors benign BPH.`,
        facts: [
          'Evaluate intravesical prostatic protrusion (IPP): Grade 1 (<5 mm), Grade 2 (5–10 mm), Grade 3 (>10 mm — higher bladder outlet obstruction risk).',
          'Always measure post-void residual (PVR) urine volume: normal < 50 mL; > 100–200 mL suggests clinically significant retention.',
          'Peripheral zone harbors ~70% of prostate carcinomas; transition zone accounts for BPH.'
        ],
        results: lines,
        reportText: vol > 0 ? `Prostate measures ${ap.toFixed(1)} × ${tr.toFixed(1)} × ${cc.toFixed(1)} cm (volume ${vol.toFixed(1)} mL)${gV ? ` — ${gV.label}` : ''}${psad > 0 ? `, PSAD ${psad.toFixed(3)} ng/mL²` : ''}.` : ''
      };
    }

    if (st.organ === 'uterus') {
      const l = toCm(st.vals.ut_l), ap = toCm(st.vals.ut_ap), tr = toCm(st.vals.ut_tr);
      const et = parseFloat(st.vals.ut_et) || 0;
      const vol = ellipsoid(l, ap, tr);
      const gV = gradeByThresholds(vol, isPeds ? null : 20, isPeds ? 12 : 90, 140, 220, 350);
      const lines = [];
      if (vol > 0) lines.push(`Uterine Volume: <b>${vol.toFixed(1)} mL</b> ${gV ? gradeBadge(gV.label, gV.level) : ''}`);
      if (et > 0) lines.push(`Endometrial Thickness: <b>${et.toFixed(1)} mm</b> ${et > 14 ? gradeBadge('Thickened', 'mild') : gradeBadge('Normal (reproductive)', 'normal')}`);
      return {
        inputsHtml: `${field('ut_l', 'Length', isPeds ? 'e.g. 3.2' : 'e.g. 8.0')}${field('ut_ap', 'AP', isPeds ? 'e.g. 1.2' : 'e.g. 4.2')}${field('ut_tr', 'TR', isPeds ? 'e.g. 1.8' : 'e.g. 5.0')}
          <label style="display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:700;color:#475569;">
            <span>Endometrial Thickness (mm, opt.)</span>
            <input type="number" step="any" min="0" data-ov-inp="ut_et" value="${st.vals.ut_et || ''}" placeholder="e.g. 8.0"
              style="padding:7px 9px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:13px;font-weight:700;width:100%;box-sizing:border-box;" />
          </label>`,
        refText: isPeds ? `Prepubertal uterus: tubular shape, length 2.5–4.0 cm, AP ≤ 1.0–1.5 cm (cervix > fundus).` : `Nulliparous adult: ~6–8.5 × 3–4 × 4–5 cm (vol 30–80 mL). Multiparous up to ~10–12 cm. Postmenopausal ET: ≤ 4–5 mm with bleeding.`,
        facts: [
          'Always measure endometrial thickness double-layer in the midsagittal plane, excluding intracavitary fluid.',
          'Postmenopausal vaginal bleeding with ET > 4 mm requires endometrial sampling/evaluation.',
          'Globular asymmetric uterus with myometrial heterogeneity, echogenic striations ("Venetian blind"), and subendometrial cysts suggests adenomyosis.'
        ],
        results: lines,
        reportText: vol > 0 ? `Uterus measures ${l.toFixed(1)} × ${ap.toFixed(1)} × ${tr.toFixed(1)} cm (volume ${vol.toFixed(1)} mL)${et > 0 ? `, ET ${et.toFixed(1)} mm` : ''}.` : ''
      };
    }

    // Gallbladder & Pancreas
    const gbWall = parseFloat(st.vals.gb_wall) || 0;
    const cbd = parseFloat(st.vals.gb_cbd) || 0;
    const pHead = parseFloat(st.vals.pa_head) || 0;
    const pBody = parseFloat(st.vals.pa_body) || 0;
    const pTail = parseFloat(st.vals.pa_tail) || 0;
    const lines = [];
    if (gbWall > 0) lines.push(`GB Wall Thickness: <b>${gbWall.toFixed(1)} mm</b> ${gbWall > 3.0 ? gradeBadge('Thickened (>3 mm)', 'marked') : gradeBadge('Normal (≤3 mm)', 'normal')}`);
    if (cbd > 0) lines.push(`CBD Diameter: <b>${cbd.toFixed(1)} mm</b> ${cbd > 7.0 ? gradeBadge('Dilated (>7 mm)', 'marked') : gradeBadge('Normal (≤6–7 mm)', 'normal')}`);
    if (pHead > 0) lines.push(`Pancreatic Head AP: <b>${pHead.toFixed(1)} mm</b> ${pHead > 30 ? gradeBadge('Enlarged (>30 mm)', 'mild') : gradeBadge('Normal (≤30 mm)', 'normal')}`);
    if (pBody > 0) lines.push(`Pancreatic Body AP: <b>${pBody.toFixed(1)} mm</b> ${pBody > 25 ? gradeBadge('Enlarged (>25 mm)', 'mild') : gradeBadge('Normal (≤25 mm)', 'normal')}`);
    if (pTail > 0) lines.push(`Pancreatic Tail AP: <b>${pTail.toFixed(1)} mm</b> ${pTail > 20 ? gradeBadge('Enlarged (>20 mm)', 'mild') : gradeBadge('Normal (≤20 mm)', 'normal')}`);
    return {
      inputsHtml: `
        <label style="display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:700;color:#475569;"><span>GB Wall (mm)</span><input type="number" step="any" min="0" data-ov-inp="gb_wall" value="${st.vals.gb_wall || ''}" placeholder="e.g. 2.2" style="padding:7px 9px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:13px;font-weight:700;" /></label>
        <label style="display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:700;color:#475569;"><span>CBD (mm)</span><input type="number" step="any" min="0" data-ov-inp="gb_cbd" value="${st.vals.gb_cbd || ''}" placeholder="e.g. 4.0" style="padding:7px 9px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:13px;font-weight:700;" /></label>
        <label style="display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:700;color:#475569;"><span>Panc Head (mm)</span><input type="number" step="any" min="0" data-ov-inp="pa_head" value="${st.vals.pa_head || ''}" placeholder="e.g. 22" style="padding:7px 9px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:13px;font-weight:700;" /></label>
        <label style="display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:700;color:#475569;"><span>Panc Body (mm)</span><input type="number" step="any" min="0" data-ov-inp="pa_body" value="${st.vals.pa_body || ''}" placeholder="e.g. 16" style="padding:7px 9px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:13px;font-weight:700;" /></label>
        <label style="display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:700;color:#475569;"><span>Panc Tail (mm)</span><input type="number" step="any" min="0" data-ov-inp="pa_tail" value="${st.vals.pa_tail || ''}" placeholder="e.g. 15" style="padding:7px 9px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:13px;font-weight:700;" /></label>
      `,
      refText: `GB wall ≤ 3 mm (distended). CBD ≤ 6–7 mm (post-cholecystectomy / elderly may reach 8–10 mm). Pancreas AP: Head ≤ 30 mm, Body ≤ 25 mm, Tail ≤ 20 mm; MPD ≤ 3 mm.`,
      facts: [
        'GB wall thickening > 3 mm is NOT specific for cholecystitis — also seen in CHF, cirrhosis/ascites, hypoalbuminemia, hepatitis, and postprandial contraction.',
        'Measure CBD at the porta hepatis anterior to the main portal vein (inner-to-inner wall).',
        'Simultaneous dilatation of CBD + pancreatic duct = Double Duct Sign (periampullary / pancreatic head mass until proven otherwise).'
      ],
      results: lines,
      reportText: lines.length ? lines.map(l => l.replace(/<[^>]+>/g, '')).join('; ') + '.' : ''
    };
  }

  function renderOrganVolumeCalc() {
    const root = document.getElementById('rm-organ-vol-calc-root');
    if (!root) return;
    const spec = getOrganSpec();
    const activeTabs = ORGANS.filter(o => !o.sex || o.sex === st.sex);
    if (!activeTabs.some(o => o.id === st.organ)) st.organ = 'liver';

    root.innerHTML = `
      <div style="padding:16px;border-radius:20px;background:linear-gradient(145deg,#f0fdfa,#ffffff,#eff6ff);border:1.5px solid #99f6e4;box-shadow:0 4px 16px rgba(15,118,110,0.08);margin-bottom:14px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
          <div>
            <h3 style="margin:0;font-size:15px;font-weight:900;color:#0f172a;">📏 Organ Volume &amp; Reference Calculator (USG)</h3>
            <p style="margin:2px 0 0;font-size:11px;color:#475569;">Adult / Pediatric • Male / Female • Organomegaly Grading &amp; Radiology Facts</p>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
              <button type="button" id="ov-btn-reset" style="padding:4px 10px;border-radius:9px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:11px;font-weight:800;cursor:pointer;">↺ Reset</button>
              <button type="button" id="ov-btn-full" style="padding:4px 10px;border-radius:9px;border:none;background:#0d9488;color:#fff;font-size:11px;font-weight:800;cursor:pointer;">⛶ Full Screen</button>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            <select id="ov-age-group" style="padding:5px 8px;border-radius:9px;border:1px solid #cbd5e1;font-size:11.5px;font-weight:800;background:#fff;color:#0f172a;">
              <option value="adult" ${st.ageGroup === 'adult' ? 'selected' : ''}>Adult</option>
              <option value="peds" ${st.ageGroup === 'peds' ? 'selected' : ''}>Pediatric</option>
            </select>
            ${st.ageGroup === 'peds' ? `<input id="ov-age-yr" type="number" min="0" max="18" step="0.5" value="${st.ageYr}" title="Age in years" style="width:62px;padding:5px 7px;border-radius:9px;border:1px solid #cbd5e1;font-size:11.5px;font-weight:800;background:#fff;color:#0f172a;" /><span style="font-size:10.5px;color:#475569;font-weight:700;">yrs</span>` : ''}
            <select id="ov-sex" style="padding:5px 8px;border-radius:9px;border:1px solid #cbd5e1;font-size:11.5px;font-weight:800;background:#fff;color:#0f172a;">
              <option value="male" ${st.sex === 'male' ? 'selected' : ''}>Male</option>
              <option value="female" ${st.sex === 'female' ? 'selected' : ''}>Female</option>
            </select>
            <select id="ov-unit" style="padding:5px 8px;border-radius:9px;border:1px solid #0d9488;font-size:11.5px;font-weight:800;background:#f0fdfa;color:#0f766e;">
              <option value="cm" ${st.unit === 'cm' ? 'selected' : ''}>cm</option>
              <option value="mm" ${st.unit === 'mm' ? 'selected' : ''}>mm</option>
            </select>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:12px;">
          ${activeTabs.map(o => `<button type="button" data-ov-tab="${o.id}" style="padding:5px 10px;border-radius:999px;font-size:11px;font-weight:800;cursor:pointer;border:1px solid ${st.organ === o.id ? '#0f766e' : '#cbd5e1'};background:${st.organ === o.id ? '#0f766e' : '#fff'};color:${st.organ === o.id ? '#fff' : '#334155'};">${o.label}</button>`).join('')}
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-bottom:10px;">
          ${spec.inputsHtml}
        </div>

        <div id="ov-results-box" style="padding:10px 12px;border-radius:12px;background:#fff;border:1px solid #99f6e4;font-size:12px;color:#0f172a;margin-bottom:10px;">
          ${spec.results.length ? spec.results.map(l => `<div style="margin:3px 0;line-height:1.45;">${l}</div>`).join('') : '<span style="color:#64748b;font-size:11.5px;">Enter measurements above to calculate volume &amp; organomegaly grade.</span>'}
          ${spec.reportText ? `<div style="margin-top:8px;"><button type="button" id="ov-copy-btn" style="padding:4px 10px;border-radius:8px;border:1px solid #0d9488;background:#ccfbf1;color:#115e59;font-size:11px;font-weight:800;cursor:pointer;">📋 Copy Report Line</button></div>` : ''}
        </div>

        <div style="padding:9px 11px;border-radius:11px;background:#f8fafc;border:1px solid #e2e8f0;font-size:11.2px;color:#334155;margin-bottom:8px;line-height:1.45;">
          <strong style="color:#0f766e;">📌 Reference Values:</strong> ${spec.refText}
        </div>

        <div style="padding:9px 11px;border-radius:11px;background:#eff6ff;border:1px solid #bfdbfe;font-size:11.2px;color:#1e3a8a;line-height:1.45;">
          <strong style="color:#1d4ed8;">💡 Radiology Facts &amp; Pearls:</strong>
          <ul style="margin:4px 0 0;padding-left:18px;">
            ${spec.facts.map(f => `<li style="margin:2px 0;">${f}</li>`).join('')}
          </ul>
        </div>
      </div>
    `;

    root.querySelector('#ov-age-group').onchange = (e) => { st.ageGroup = e.target.value; renderOrganVolumeCalc(); };
    const ageInp = root.querySelector('#ov-age-yr');
    if (ageInp) ageInp.oninput = (e) => { st.ageYr = e.target.value; renderOrganVolumeCalc(); };
    root.querySelector('#ov-sex').onchange = (e) => {
      st.sex = e.target.value;
      const valid = ORGANS.filter(o => !o.sex || o.sex === st.sex);
      if (!valid.some(o => o.id === st.organ)) st.organ = 'liver';
      renderOrganVolumeCalc();
    };
    root.querySelector('#ov-unit').onchange = (e) => { st.unit = e.target.value; renderOrganVolumeCalc(); };
    root.querySelectorAll('[data-ov-tab]').forEach(btn => {
      btn.onclick = () => { st.organ = btn.dataset.ovTab; renderOrganVolumeCalc(); };
    });
    root.querySelectorAll('[data-ov-inp]').forEach(inp => {
      inp.oninput = (e) => {
        const key = e.target.dataset.ovInp;
        st.vals[key] = e.target.value;
        // Update results live without losing input focus!
        const next = getOrganSpec();
        const box = document.getElementById('ov-results-box');
        if (box) {
          box.innerHTML = (next.results.length ? next.results.map(l => `<div style="margin:3px 0;line-height:1.45;">${l}</div>`).join('') : '<span style="color:#64748b;font-size:11.5px;">Enter measurements above to calculate volume &amp; organomegaly grade.</span>')
            + (next.reportText ? `<div style="margin-top:8px;"><button type="button" id="ov-copy-btn" style="padding:4px 10px;border-radius:8px;border:1px solid #0d9488;background:#ccfbf1;color:#115e59;font-size:11px;font-weight:800;cursor:pointer;">📋 Copy Report Line</button></div>` : '');
          const cb = document.getElementById('ov-copy-btn');
          if (cb) cb.onclick = () => copyText(next.reportText);
        }
      };
    });
    const cb = root.querySelector('#ov-copy-btn');
    if (cb) cb.onclick = () => copyText(spec.reportText);
    const rb = root.querySelector('#ov-btn-reset');
    if (rb) rb.onclick = () => {
      st.vals = {};
      renderOrganVolumeCalc();
      if (typeof showToast === 'function') showToast('↺ Organ Volume values reset!', 'info');
    };
    const fb = root.querySelector('#ov-btn-full');
    if (fb) fb.onclick = () => {
      if (typeof window.rmOpenCalcFullscreen === 'function') {
        window.rmOpenCalcFullscreen('rm-organ-vol-calc-root', 'Organ Volume & Reference Calculator (USG)', () => {
          st.vals = {};
          renderOrganVolumeCalc();
        });
      }
    };
  }

  function copyText(t) {
    if (!t) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(() => {
        if (typeof showToast === 'function') showToast('📋 Copied report line!', 'success');
      }).catch(() => {});
    } else if (typeof showToast === 'function') {
      showToast(t, 'info');
    }
  }

  window.renderUsgOrganVolumeCalculator = renderOrganVolumeCalc;
})();

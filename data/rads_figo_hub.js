/* RadMate v6.1.1 (Beta) — Unified RADS Suite (dropdown picker), Interactive FIGO Staging Hub (top placement!), A–Z Classification Sorting & Universal Search */
(function () {
  'use strict';

  const RADS_SYSTEMS = [
    {
      id: 'birads',
      name: 'ACR BI-RADS® (Breast)',
      shortName: 'BI-RADS — Breast (Mammography / USG / MRI)',
      modality: 'Mammography / USG / MRI',
      color: 'pink',
      version: '5th Ed.',
      summary: 'Standardized breast imaging assessment & management categories.',
      categories: [
        ['0', 'Incomplete', 'Need additional imaging evaluation and/or prior mammograms for comparison.'],
        ['1', 'Negative', 'Routine screening. Malignancy risk ~0%.'],
        ['2', 'Benign', 'Definitively benign finding (e.g. simple cyst, calcified fibroadenoma). Routine screening.'],
        ['3', 'Probably Benign', '≤2% malignancy risk. Short-interval follow-up (6 months).'],
        ['4A / 4B / 4C', 'Suspicious', '4A: low (>2–≤10%), 4B: moderate (>10–≤50%), 4C: high (>50–<95%). Tissue diagnosis (biopsy).'],
        ['5', 'Highly Suggestive', '≥95% malignancy probability. Tissue diagnosis (biopsy).'],
        ['6', 'Known Biopsy-Proven', 'Confirmed malignancy prior to definitive therapy.']
      ]
    },
    {
      id: 'bosniak',
      name: 'Bosniak Classification (Renal Cysts)',
      shortName: 'Bosniak v2019 — Renal Cysts (CT / MRI)',
      modality: 'CT / MRI',
      color: 'cyan',
      version: 'v2019',
      summary: 'Malignancy risk stratification of cystic renal masses.',
      categories: [
        ['I', 'Simple Cyst (~0%)', 'Thin smooth wall (≤2 mm), water density, no septa/calcification/enhancement. No follow-up.'],
        ['II', 'Minimally Complex (~0%)', '1–3 thin septa or thin calcification; homogeneous hyperdense ≤3 cm (non-enhancing). No follow-up.'],
        ['IIF', 'Follow-Up (~5%)', 'Multiple thin septa or smooth minimal thickening (3 mm). Follow-up imaging (6, 12 mo then annually).'],
        ['III', 'Indeterminate (~50%)', 'Thickened/irregular enhancing wall/septa (≥4 mm). Surgery or active surveillance.'],
        ['IV', 'Clearly Malignant (~90%+)', 'Enhancing soft-tissue nodules (≥4 mm convex protrusions). Surgical resection.']
      ]
    },
    {
      id: 'cadrads',
      name: 'CAD-RADS™ 2.0 (Coronary CTA)',
      shortName: 'CAD-RADS 2.0 — Coronary CTA',
      modality: 'Cardiac CT Angiography',
      color: 'violet',
      version: '2.0 (2022)',
      summary: 'Standardized reporting of maximal coronary stenosis + plaque burden (P1–P4).',
      categories: [
        ['0', '0% Stenosis', 'No CAD. Reassurance.'],
        ['1 / 2', '1–24% / 25–49%', 'Minimal / Mild non-obstructive CAD. Preventive therapy.'],
        ['3', '50–69%', 'Moderate stenosis. Consider functional ischemia testing.'],
        ['4A / 4B', '70–99% / LM ≥50% or 3-vessel', 'Severe stenosis. Functional testing or ICA (4B: ICA recommended).'],
        ['5', '100% Occlusion', 'Total occlusion. ICA and/or viability assessment.']
      ]
    },
    {
      id: 'crads',
      name: 'C-RADS (CT Colonography)',
      shortName: 'C-RADS — CT Colonography',
      modality: 'CT Colonography',
      color: 'emerald',
      version: 'ACR 2023',
      summary: 'Standardized colonic (C0–C4) and extracolonic (E1–E4) reporting.',
      categories: [
        ['C0 / C1', 'Inadequate / Normal', 'C1: No polyps ≥6 mm. Routine 5-year screening.'],
        ['C2', 'Intermediate Polyp', '1–2 polyps 6–9 mm. Surveillance CTC in 3 yrs or colonoscopy.'],
        ['C3', 'Polyp Possibly Advanced', 'Polyp ≥10 mm or ≥3 polyps 6–9 mm. Optical colonoscopy recommended.'],
        ['C4', 'Colonic Mass', 'Likely malignant mass with narrowing/invasion. Surgical/oncology consult.']
      ]
    },
    {
      id: 'lirads',
      name: 'ACR LI-RADS (Liver)',
      shortName: 'LI-RADS v2018 — Liver (CT / MRI / CEUS)',
      modality: 'CT / MRI / CEUS',
      color: 'amber',
      version: 'v2018 (CT/MRI)',
      summary: 'HCC risk stratification in cirrhosis, chronic HBV, or prior HCC (not for age <18 or vascular cirrhosis).',
      categories: [
        ['LR-1 / LR-2', 'Definitely / Probably Benign', 'Return to routine 6-month surveillance.'],
        ['LR-3', 'Intermediate Probability', 'Repeat/alternative diagnostic imaging in 3–6 months.'],
        ['LR-4', 'Probably HCC', 'Multidisciplinary discussion; biopsy or close follow-up.'],
        ['LR-5', 'Definitely HCC', 'Diagnostic of HCC — treat without biopsy (major features: APHE, non-peripheral washout, enhancing capsule, threshold growth).'],
        ['LR-M', 'Probable Malignancy (not HCC-specific)', 'Targetoid appearance — biopsy typically recommended (e.g. ICC, cHCC-CCA).'],
        ['LR-TIV', 'Tumor in Vein', 'Definite enhancing soft tissue in vein.']
      ]
    },
    {
      id: 'lungrads',
      name: 'ACR Lung-RADS® (Lung Screening)',
      shortName: 'Lung-RADS v2022 — Lung Screening LDCT',
      modality: 'Low-Dose Chest CT',
      color: 'teal',
      version: 'v2022',
      summary: 'Standardized follow-up for baseline & annual lung cancer screening LDCT nodules.',
      categories: [
        ['1 / 2', 'Negative / Benign', 'Solid <6 mm (baseline) or <4 mm (new). Continue annual LDCT in 12 months.'],
        ['3', 'Probably Benign', 'Solid 6–<8 mm (baseline) or part-solid ≥6 mm (solid <6 mm). 6-month LDCT.'],
        ['4A', 'Suspicious (5–15%)', 'Solid 8–<15 mm (baseline) or growing <8 mm. 3-month LDCT or PET/CT.'],
        ['4B / 4X', 'Very Suspicious (>15%)', 'Solid ≥15 mm or suspicious morphology/growth. Diagnostic CT, PET/CT, and/or biopsy.']
      ]
    },
    {
      id: 'orads',
      name: 'ACR O-RADS™ (Ovarian-Adnexal)',
      shortName: 'O-RADS — Ovarian / Adnexal (USG & MRI)',
      modality: 'Ultrasound & MRI',
      color: 'rose',
      version: 'v2022 (US) / v2021 (MRI)',
      summary: 'Risk stratification for adnexal masses to guide surveillance vs gynecologic oncology referral.',
      categories: [
        ['O-RADS 1', 'Normal Ovary', 'Follicle ≤3 cm or corpus luteum ≤3 cm (premenopausal). No follow-up.'],
        ['O-RADS 2', 'Almost Certainly Benign (<1%)', 'Simple cyst ≤10 cm, classic dermoid/endometrioma/hemorrhagic cyst. Routine/selective US follow-up.'],
        ['O-RADS 3', 'Low Risk (1–<10%)', 'Unilocular >10 cm, multilocular <10 cm smooth wall, CS 1–3. Gynecology management.'],
        ['O-RADS 4', 'Intermediate Risk (10–<50%)', 'Solid smooth ≥1–<4 papillary projections or multilocular ≥10 cm / CS 3–4. MRI or Gyn-Onc consult.'],
        ['O-RADS 5', 'High Risk (≥50%)', 'Solid irregular, ≥4 papillary projections, ascites/peritoneal nodules. Gyn-Onc referral.']
      ]
    },
    {
      id: 'pirads',
      name: 'PI-RADS® v2.1 (Prostate)',
      shortName: 'PI-RADS v2.1 — Prostate MRI',
      modality: 'Multiparametric MRI',
      color: 'indigo',
      version: 'v2.1 (2019)',
      summary: 'Prostate MRI scoring (TZ: T2W dominant; PZ: DWI dominant; DCE modifies PZ score 3→4).',
      categories: [
        ['PI-RADS 1', 'Very Low', 'Clinically significant cancer very unlikely.'],
        ['PI-RADS 2', 'Low', 'Clinically significant cancer unlikely.'],
        ['PI-RADS 3', 'Intermediate', 'Equivocal presence of clinically significant cancer (consider PSA density & clinical risk).'],
        ['PI-RADS 4', 'High', 'Clinically significant cancer likely — targeted biopsy recommended.'],
        ['PI-RADS 5', 'Very High', 'Clinically significant cancer very likely (>1.5 cm or definite EPE) — targeted biopsy.']
      ]
    },
    {
      id: 'tirads',
      name: 'ACR TI-RADS (Thyroid)',
      shortName: 'TI-RADS (ACR 2017) — Thyroid USG',
      modality: 'Ultrasound',
      color: 'sky',
      version: 'ACR 2017',
      summary: 'Point-based thyroid nodule scoring: Composition + Echogenicity + Shape + Margin + Echogenic Foci.',
      categories: [
        ['TR1 (0 pts)', 'Benign', 'No FNA or follow-up.'],
        ['TR2 (2 pts)', 'Not Suspicious', 'No FNA or follow-up.'],
        ['TR3 (3 pts)', 'Mildly Suspicious', 'FNA if ≥2.5 cm; follow if ≥1.5 cm (1, 3, 5 yr).'],
        ['TR4 (4–6 pts)', 'Moderately Suspicious', 'FNA if ≥1.5 cm; follow if ≥1.0 cm (1, 2, 3, 5 yr).'],
        ['TR5 (≥7 pts)', 'Highly Suspicious', 'FNA if ≥1.0 cm; follow if ≥0.5 cm (annually ×5 yr).']
      ]
    }
  ].sort((a, b) => a.shortName.localeCompare(b.shortName));

  const FIGO_SITES = [
    {
      id: 'cervix',
      name: 'Cervical Cancer',
      badge: 'FIGO 2018',
      icon: '💜',
      imaging: 'Pelvic MRI (T2W oblique axial perpendicular to cervix) + CT/PET-CT for nodes & distant disease',
      fields: [
        {
          id: 'cx_extent',
          label: 'Primary Tumor Extent & Nodal / Distant Status',
          options: [
            { v: 'IA', t: 'IA — Microscopic only (≤5 mm depth)' },
            { v: 'IB1', t: 'IB1 — Macroscopic invasive, ≤2 cm greatest dimension' },
            { v: 'IB2', t: 'IB2 — >2 cm and ≤4 cm' },
            { v: 'IB3', t: 'IB3 — >4 cm (bulky cervical tumor)' },
            { v: 'IIA1', t: 'IIA1 — Upper 2/3 vagina, NO parametrial invasion, ≤4 cm' },
            { v: 'IIA2', t: 'IIA2 — Upper 2/3 vagina, NO parametrial invasion, >4 cm' },
            { v: 'IIB', t: 'IIB — Parametrial invasion (not to pelvic wall)' },
            { v: 'IIIA', t: 'IIIA — Lower 1/3 vagina (not to pelvic wall)' },
            { v: 'IIIB', t: 'IIIB — Pelvic sidewall invasion and/or hydronephrosis/non-functioning kidney' },
            { v: 'IIIC1', t: 'IIIC1 — Pelvic lymph node metastasis only (imaging "r" or path "p")' },
            { v: 'IIIC2', t: 'IIIC2 — Para-aortic lymph node metastasis' },
            { v: 'IVA', t: 'IVA — Spread to adjacent pelvic organs (bladder/rectal mucosa)' },
            { v: 'IVB', t: 'IVB — Distant metastasis (lungs, liver, bone, non-regional nodes)' }
          ]
        }
      ],
      calc(vals) {
        const s = vals.cx_extent || 'IB1';
        return { stage: `Stage ${s}r`, summary: 'Imaging-assigned ("r") FIGO 2018 cervical cancer stage — MRI best assesses parametrial/stromal ring integrity.' };
      }
    },
    {
      id: 'ovary',
      name: 'Ovary / Fallopian Tube / Primary Peritoneal',
      badge: 'FIGO 2014 / 2021',
      icon: '🎗️',
      imaging: 'Contrast CT Chest/Abd/Pelvis + Pelvic MRI (O-RADS / peritoneal disease mapping)',
      fields: [
        {
          id: 'ov_extent',
          label: 'Primary Tumor Extent & Spread',
          options: [
            { v: 'IA', t: 'IA — Limited to 1 ovary/tube, capsule intact, no surface tumor, negative washings' },
            { v: 'IB', t: 'IB — Limited to both ovaries/tubes, capsule intact, no surface tumor, negative washings' },
            { v: 'IC1', t: 'IC1 — Surgical spill' },
            { v: 'IC2', t: 'IC2 — Capsule ruptured before surgery or tumor on ovarian/tube surface' },
            { v: 'IC3', t: 'IC3 — Malignant cells in ascites or peritoneal washings' },
            { v: 'IIA', t: 'IIA — Extension/implants on uterus and/or fallopian tubes/ovaries' },
            { v: 'IIB', t: 'IIB — Extension to other pelvic intraperitoneal tissues' },
            { v: 'IIIA2', t: 'IIIA2 — Microscopic extrapelvic peritoneal involvement (± retroperitoneal nodes)' },
            { v: 'IIIB', t: 'IIIB — Macroscopic peritoneal metastasis beyond pelvis ≤2 cm (± retroperitoneal nodes)' },
            { v: 'IIIC', t: 'IIIC — Macroscopic peritoneal metastasis beyond pelvis >2 cm (± liver/spleen capsule)' },
            { v: 'IVA', t: 'IVA — Pleural effusion with positive cytology' },
            { v: 'IVB', t: 'IVB — Parenchymal liver/splenic metastases, extra-abdominal organs, or inguinal/supraclavicular nodes' }
          ]
        },
        {
          id: 'ov_nodes',
          label: 'Retroperitoneal Lymph Nodes (Pelvic / Para-aortic)',
          options: [
            { v: 'N0', t: 'Negative / Not suspicious' },
            { v: 'N1a', t: 'Positive retroperitoneal nodes ≤10 mm (Stage IIIA1i)' },
            { v: 'N1b', t: 'Positive retroperitoneal nodes >10 mm (Stage IIIA1ii)' }
          ]
        }
      ],
      calc(vals) {
        const ext = vals.ov_extent || 'IA';
        const n = vals.ov_nodes || 'N0';
        if (ext === 'IVA' || ext === 'IVB') return { stage: `Stage ${ext}`, summary: ext === 'IVA' ? 'Distant disease: malignant pleural effusion.' : 'Distant parenchymal or extra-abdominal metastasis.' };
        if (ext === 'IIIB' || ext === 'IIIC') return { stage: `Stage ${ext}`, summary: 'Macroscopic extrapelvic peritoneal metastasis (check hepatorenal pouch, lesser sac, porta hepatis, bowel mesentery).' };
        if (ext === 'IIIA2') return { stage: 'Stage IIIA2', summary: 'Microscopic extrapelvic peritoneal spread.' };
        if (n === 'N1a') return { stage: 'Stage IIIA1(i)', summary: 'Retroperitoneal lymph node metastasis ≤10 mm (upstages Stage I/II disease).' };
        if (n === 'N1b') return { stage: 'Stage IIIA1(ii)', summary: 'Retroperitoneal lymph node metastasis >10 mm (upstages Stage I/II disease).' };
        return { stage: `Stage ${ext}`, summary: ext.startsWith('I') && !ext.startsWith('II') ? 'Confined to ovary/fallopian tube (Stage I).' : 'Pelvic extension below the pelvic brim (Stage II).' };
      }
    },
    {
      id: 'uterus',
      name: 'Uterus / Endometrial Carcinoma',
      badge: 'FIGO 2023',
      icon: '🩷',
      imaging: 'Pelvic MRI (T2W oblique axial + DWI + DCE) + CT Chest/Abd/Pelvis for high-risk disease',
      fields: [
        {
          id: 'ut_extent',
          label: 'Local Myometrial / Cervical / Distant Extent',
          options: [
            { v: 'IA1', t: 'IA1 — Non-aggressive type limited to polyp or confined to endometrium' },
            { v: 'IA2', t: 'IA2 — Non-aggressive type invading <50% myometrium, no/focal LVSI' },
            { v: 'IB', t: 'IB — Non-aggressive type invading ≥50% myometrium, no/focal LVSI' },
            { v: 'IIA', t: 'IIA — Invasion of cervical stroma (non-aggressive type)' },
            { v: 'IIB', t: 'IIB — Substantial LVSI (non-aggressive type)' },
            { v: 'IIC', t: 'IIC — Aggressive histological type with ANY myometrial involvement' },
            { v: 'IIIA', t: 'IIIA — Invasion of uterine serosa and/or adnexa' },
            { v: 'IIIB', t: 'IIIB — Vaginal and/or parametrial involvement (or pelvic peritoneum)' },
            { v: 'IIIC1', t: 'IIIC1 — Pelvic lymph node metastasis' },
            { v: 'IIIC2', t: 'IIIC2 — Para-aortic lymph node metastasis (± pelvic nodes)' },
            { v: 'IVA', t: 'IVA — Invasion of bladder and/or bowel mucosa' },
            { v: 'IVB', t: 'IVB — Abdominal peritoneal metastasis beyond pelvis' },
            { v: 'IVC', t: 'IVC — Distant metastasis (lungs, liver, bone, extra-abdominal nodes)' }
          ]
        }
      ],
      calc(vals) {
        const s = vals.ut_extent || 'IA2';
        return { stage: `Stage ${s}`, summary: 'FIGO 2023 endometrial staging (molecular class POLEmut/p53abn may shift IA/IIC substage).' };
      }
    },
    {
      id: 'vagina',
      name: 'Vaginal Cancer',
      badge: 'FIGO 2009',
      icon: '🌺',
      imaging: 'Pelvic MRI + CT Chest/Abd/Pelvis',
      fields: [
        {
          id: 'va_extent',
          label: 'Tumor Extent',
          options: [
            { v: 'I', t: 'I — Limited to vaginal wall' },
            { v: 'II', t: 'II — Subvaginal tissue involved, not extending to pelvic wall' },
            { v: 'III', t: 'III — Extends to pelvic wall' },
            { v: 'IVA', t: 'IVA — Bladder/rectal mucosa or beyond true pelvis' },
            { v: 'IVB', t: 'IVB — Distant metastasis' }
          ]
        }
      ],
      calc(vals) {
        const s = vals.va_extent || 'I';
        return { stage: `Stage ${s}`, summary: 'FIGO vaginal carcinoma stage (exclude primary cervical/vulvar origin).' };
      }
    },
    {
      id: 'vulva',
      name: 'Vulvar Cancer',
      badge: 'FIGO 2021',
      icon: '🌸',
      imaging: 'Pelvic MRI + CT/PET-CT for inguinofemoral & pelvic nodal staging',
      fields: [
        {
          id: 'vu_extent',
          label: 'Primary / Nodal / Distant Status',
          options: [
            { v: 'IA', t: 'IA — ≤2 cm, stromal invasion ≤1 mm, negative nodes' },
            { v: 'IB', t: 'IB — >2 cm OR stromal invasion >1 mm, negative nodes' },
            { v: 'II', t: 'II — Lower 1/3 urethra, lower 1/3 vagina, or anus; negative nodes' },
            { v: 'IIIA', t: 'IIIA — Upper 2/3 urethra/vagina, bladder/rectal mucosa OR inguinofemoral node ≤5 mm' },
            { v: 'IIIB', t: 'IIIB — Inguinofemoral node metastasis >5 mm' },
            { v: 'IIIC', t: 'IIIC — Positive inguinofemoral nodes with extracapsular spread' },
            { v: 'IVA', t: 'IVA — Fixed to pelvic bone OR fixed/ulcerated inguinofemoral nodes' },
            { v: 'IVB', t: 'IVB — Any distant metastasis (incl. pelvic lymph nodes)' }
          ]
        }
      ],
      calc(vals) {
        const s = vals.vu_extent || 'IB';
        return { stage: `Stage ${s}`, summary: 'FIGO 2021 vulvar carcinoma stage (MRI assesses urethral/vaginal/anal sphincter involvement).' };
      }
    }
  ].sort((a, b) => a.name.localeCompare(b.name));

  // Sort Classifications & Extra Scores alphabetically (A–Z) for fast lookup
  function _sortScoresAlphabetically() {
    if (Array.isArray(window.RADMATE_EXTRA_SCORES)) {
      window.RADMATE_EXTRA_SCORES.sort((a, b) => String(a.title || a.name || '').localeCompare(String(b.title || b.name || ''), undefined, { sensitivity: 'base' }));
    }
    if (Array.isArray(window.RADMATE_DOCX_SCORES)) {
      window.RADMATE_DOCX_SCORES.sort((a, b) => String(a.title || a.name || '').localeCompare(String(b.title || b.name || ''), undefined, { sensitivity: 'base' }));
    }
  }

  let _figoSite = 'ovary';
  let _figoVals = { ov_extent: 'IA', ov_nodes: 'N0', ut_extent: 'IA2', cx_extent: 'IB1', vu_extent: 'IB', va_extent: 'I' };
  let _radsFilter = 'birads';

  window._rmSetFigoSite = function (id) {
    _figoSite = id;
    if (typeof window.renderExtraRadiologyCalculators === 'function') window.renderExtraRadiologyCalculators();
  };
  window._rmSetFigoVal = function (k, v) {
    _figoVals[k] = v;
    if (typeof window.renderExtraRadiologyCalculators === 'function') window.renderExtraRadiologyCalculators();
  };
  window._rmSetRadsFilter = function (id) {
    _radsFilter = id;
    if (typeof window.renderExtraRadiologyCalculators === 'function') window.renderExtraRadiologyCalculators();
  };

  window.renderRadsHub = function () {
    const q = (document.getElementById('rm-calc-search')?.value || '').trim().toLowerCase();
    const list = RADS_SYSTEMS.filter(r => {
      if (_radsFilter !== 'all' && r.id !== _radsFilter) return false;
      if (!q) return true;
      return (r.name + ' ' + r.modality + ' ' + r.summary + ' ' + r.categories.map(c => c.join(' ')).join(' ')).toLowerCase().includes(q);
    });
    return `
      <div class="space-y-3">
        <div class="rounded-2xl bg-white border-2 border-indigo-200 p-4 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 class="font-extrabold text-sm sm:text-base text-navy-900">📊 Unified RADS Reporting Suite (A–Z)</h4>
              <p class="text-[11px] text-slate-500">Dropdown မှ လိုချင်သော RADS တစ်ခုချင်းစီ (သို့မဟုတ် အားလုံး) ကို ရွေးချယ်ကြည့်ရှုနိုင်ပါသည်</p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">${RADS_SYSTEMS.length} Systems</span>
          </div>
          <div>
            <label class="block text-[11px] font-bold text-slate-600 mb-1">Select RADS System</label>
            <select onchange="window._rmSetRadsFilter(this.value)" class="w-full px-3.5 py-2.5 rounded-xl border-2 border-indigo-300 bg-indigo-50/40 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="all" ${_radsFilter === 'all' ? 'selected' : ''}>📋 Show All RADS Systems (A–Z, ${RADS_SYSTEMS.length})</option>
              ${RADS_SYSTEMS.map(r => `<option value="${r.id}" ${_radsFilter === r.id ? 'selected' : ''}>${r.shortName}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="grid grid-cols-1 ${list.length === 1 ? '' : 'md:grid-cols-2'} gap-3">
          ${list.map(r => `
            <div class="rounded-2xl border-2 border-${r.color}-300 bg-white p-4 shadow-sm space-y-2.5">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <h5 class="font-extrabold text-sm sm:text-base text-slate-900">${r.name}</h5>
                  <div class="text-[11px] text-slate-500">${r.modality} • ${r.version}</div>
                </div>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-${r.color}-50 text-${r.color}-700 border border-${r.color}-300 shrink-0">${r.id.toUpperCase()}</span>
              </div>
              <p class="text-xs text-slate-600">${r.summary}</p>
              <div class="space-y-1.5">
                ${r.categories.map(([cat, title, desc]) => `
                  <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs leading-snug">
                    <span class="font-extrabold text-${r.color}-700">${cat}</span>
                    <span class="font-bold text-slate-800"> — ${title}:</span>
                    <span class="text-slate-600"> ${desc}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          `).join('') || '<div class="text-xs text-slate-500 p-4 bg-white rounded-xl border border-slate-200">No matching RADS system found.</div>'}
        </div>
      </div>`;
  };

  window.renderFigoHub = function () {
    const site = FIGO_SITES.find(s => s.id === _figoSite) || FIGO_SITES[0];
    const res = site.calc(_figoVals);
    const reportSnippet = `${site.name} (${site.badge}): ${res.stage}. ${res.summary}`;
    return `
      <div class="space-y-3">
        <div class="rounded-2xl bg-white border-2 border-pink-200 p-4 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 class="font-extrabold text-sm sm:text-base text-navy-900">🎗️ FIGO Gynecologic Staging Calculator (A–Z)</h4>
              <p class="text-[11px] text-slate-500">Cervix, Ovary / Fallopian Tube, Uterus / Endometrial, Vagina, Vulva</p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[10px] font-black bg-pink-50 text-pink-700 border border-pink-200">${site.badge}</span>
          </div>
          <div>
            <label class="block text-[11px] font-bold text-slate-600 mb-1">Select Gynecologic Primary Site</label>
            <select onchange="window._rmSetFigoSite(this.value)" class="w-full px-3.5 py-2.5 rounded-xl border-2 border-pink-300 bg-pink-50/40 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-pink-500">
              ${FIGO_SITES.map(s => `<option value="${s.id}" ${_figoSite === s.id ? 'selected' : ''}>${s.icon} ${s.name} (${s.badge})</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="rounded-2xl border-2 border-pink-300 bg-white p-4 sm:p-5 shadow-sm space-y-4">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h4 class="font-black text-base text-slate-900">${site.icon} ${site.name}</h4>
              <p class="text-[11px] text-slate-500"><strong>Recommended Staging Imaging:</strong> ${site.imaging}</p>
            </div>
          </div>
          <div class="space-y-3">
            ${site.fields.map(f => `
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">${f.label}</label>
                <select onchange="window._rmSetFigoVal('${f.id}', this.value)" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-pink-400">
                  ${f.options.map(o => `<option value="${o.v}" ${_figoVals[f.id] === o.v ? 'selected' : ''}>${o.t}</option>`).join('')}
                </select>
              </div>
            `).join('')}
          </div>
          <div class="p-4 rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 text-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-[10px] uppercase tracking-wider font-bold text-pink-100">Calculated FIGO Stage</div>
              <div class="text-2xl font-black tracking-tight">${res.stage}</div>
              <div class="text-xs text-pink-50 mt-0.5">${res.summary}</div>
            </div>
            <button type="button" onclick="navigator.clipboard && navigator.clipboard.writeText('${reportSnippet.replace(/'/g, "\\'")}'); if(typeof showToast==='function') showToast('FIGO Stage copied!');" class="px-3.5 py-2 rounded-xl bg-white text-pink-700 hover:bg-pink-50 text-xs font-extrabold shadow-sm">📋 Copy Report</button>
          </div>
        </div>
      </div>`;
  };

  function _renderUniversalSearchResults(qRaw) {
    const q = String(qRaw || '').trim().toLowerCase();
    if (!q) return '';
    const hits = [];

    RADS_SYSTEMS.forEach(r => {
      if ((r.name + ' ' + r.modality + ' ' + r.summary).toLowerCase().includes(q)) {
        hits.push({ tag: 'RADS', title: r.name, sub: r.modality + ' • ' + r.version, action: `window._rmSetHubTab('rads'); window._rmSetRadsFilter('${r.id}');` });
      }
    });
    FIGO_SITES.forEach(f => {
      if ((f.name + ' ' + f.badge + ' figo ' + f.imaging).toLowerCase().includes(q)) {
        hits.push({ tag: 'FIGO', title: f.name, sub: f.badge, action: `window._rmSetHubTab('figo'); window._rmSetFigoSite('${f.id}');` });
      }
    });
    (window.RADMATE_EXTRA_SCORES || []).forEach(s => {
      const hay = ((s.title || s.name || '') + ' ' + (s.category || '') + ' ' + (s.summary || '')).toLowerCase();
      if (hay.includes(q)) {
        hits.push({ tag: 'SCORE', title: s.title || s.name || 'Score', sub: s.category || 'Classification', action: `window._rmSetHubTab('all');` });
      }
    });
    (window.RADMATE_DOCX_SCORES || []).forEach(s => {
      const hay = ((s.title || s.name || '') + ' ' + (s.category || '') + ' ' + (s.summary || '')).toLowerCase();
      if (hay.includes(q)) {
        hits.push({ tag: 'CLASS', title: s.title || s.name || 'Classification', sub: s.category || 'Reference', action: `window._rmSetHubTab('all');` });
      }
    });

    hits.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
    if (!hits.length) return '';
    return `
      <div id="rm-universal-search-hits" class="p-3 rounded-2xl bg-indigo-50/80 border-2 border-indigo-200 space-y-2">
        <div class="text-[11px] font-extrabold text-indigo-800">🔎 Quick Matches (${hits.length}, A–Z) — RADS, FIGO, Scores &amp; Classifications</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
          ${hits.slice(0, 24).map(h => `
            <button type="button" onclick="${h.action}" class="p-2 rounded-xl bg-white border border-indigo-200 hover:border-indigo-500 text-left transition shadow-sm">
              <div class="flex items-center gap-1.5">
                <span class="px-1.5 py-0.5 rounded text-[9px] font-black ${h.tag === 'RADS' ? 'bg-indigo-100 text-indigo-700' : h.tag === 'FIGO' ? 'bg-pink-100 text-pink-700' : 'bg-emerald-100 text-emerald-700'}">${h.tag}</span>
                <span class="text-xs font-bold text-slate-800 truncate">${h.title}</span>
              </div>
              <div class="text-[10px] text-slate-500 truncate mt-0.5">${h.sub}</div>
            </button>
          `).join('')}
        </div>
      </div>`;
  }

  function _installHooks() {
    _sortScoresAlphabetically();
    if (window._rmRadsFigoInstalled) return;
    const origRender = window.renderExtraRadiologyCalculators;
    if (typeof origRender !== 'function') return;
    window._rmRadsFigoInstalled = true;

    let _customTab = null; // null | 'rads' | 'figo'
    const origSetHubTab = window._rmSetHubTab;
    window._rmSetHubTab = function (tab) {
      if (tab === 'rads' || tab === 'figo') {
        _customTab = tab;
        window.renderExtraRadiologyCalculators();
        // Ensure view sits right at the top of the calculator area
        const el = document.getElementById('rm-class-staging-hub-root') || document.getElementById('rm-extra-calcs-root');
        if (el) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 76), behavior: 'smooth' });
        return;
      }
      _customTab = null;
      if (typeof origSetHubTab === 'function') origSetHubTab(tab);
      else window.renderExtraRadiologyCalculators();
    };

    window.renderExtraRadiologyCalculators = function () {
      _sortScoresAlphabetically();
      origRender();
      const root = document.getElementById('rm-class-staging-hub-root') || document.getElementById('rm-extra-calcs-root');
      if (!root) return;

      // The inner wrapper is `<div class="space-y-3">${heroHeader}...</div>`
      const outerWrap = root.firstElementChild;
      const heroEl = outerWrap ? outerWrap.firstElementChild : null;

      // Inject RADS & FIGO buttons right beside TNM Staging & Lymph Node Maps inside the top bar
      const btnBar = root.querySelector('button[onclick*="_rmSetHubTab(\'ln\')"]')?.parentElement;
      if (btnBar && !btnBar.querySelector('[data-rm-rads-btn]')) {
        const radsBtn = document.createElement('button');
        radsBtn.type = 'button';
        radsBtn.setAttribute('data-rm-rads-btn', '1');
        radsBtn.onclick = () => window._rmSetHubTab('rads');
        radsBtn.className = `px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${_customTab === 'rads' ? 'bg-indigo-400 text-navy-900 shadow-sm' : 'bg-white/10 text-slate-200 hover:bg-white/20'}`;
        radsBtn.textContent = '📊 RADS Suite';

        const figoBtn = document.createElement('button');
        figoBtn.type = 'button';
        figoBtn.setAttribute('data-rm-figo-btn', '1');
        figoBtn.onclick = () => window._rmSetHubTab('figo');
        figoBtn.className = `px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${_customTab === 'figo' ? 'bg-pink-400 text-navy-900 shadow-sm' : 'bg-white/10 text-slate-200 hover:bg-white/20'}`;
        figoBtn.textContent = '🎗️ FIGO Staging';

        btnBar.appendChild(radsBtn);
        btnBar.appendChild(figoBtn);
      }

      // Highlight active state cleanly & render custom view IMMEDIATELY BELOW heroEl (top of page!)
      if (_customTab === 'rads' || _customTab === 'figo') {
        if (btnBar) {
          btnBar.querySelectorAll('button').forEach(b => {
            const oc = b.getAttribute('onclick') || '';
            const isRads = b.hasAttribute('data-rm-rads-btn');
            const isFigo = b.hasAttribute('data-rm-figo-btn');
            if (isRads) {
              b.className = `px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${_customTab === 'rads' ? 'bg-indigo-400 text-navy-900 shadow-sm' : 'bg-white/10 text-slate-200 hover:bg-white/20'}`;
            } else if (isFigo) {
              b.className = `px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${_customTab === 'figo' ? 'bg-pink-400 text-navy-900 shadow-sm' : 'bg-white/10 text-slate-200 hover:bg-white/20'}`;
            } else if (oc.includes("'all'") || oc.includes("'tnm'") || oc.includes("'ln'")) {
              b.className = 'px-3 py-1.5 rounded-xl text-xs font-extrabold transition bg-white/10 text-slate-200 hover:bg-white/20';
            }
          });
        }
        if (outerWrap && heroEl) {
          // Remove everything AFTER heroEl inside outerWrap, then place RADS/FIGO directly under heroEl!
          while (outerWrap.children.length > 1) {
            outerWrap.removeChild(outerWrap.lastElementChild);
          }
          const viewWrap = document.createElement('div');
          viewWrap.innerHTML = _customTab === 'rads' ? window.renderRadsHub() : window.renderFigoHub();
          outerWrap.appendChild(viewWrap);
        }
      }

      // Inject universal quick search matches directly beneath heroEl at the top
      const searchVal = document.getElementById('rm-calc-search')?.value || '';
      const existingHits = document.getElementById('rm-universal-search-hits');
      if (existingHits) existingHits.remove();
      const hitsHtml = _renderUniversalSearchResults(searchVal);
      if (hitsHtml && outerWrap && heroEl) {
        const holder = document.createElement('div');
        holder.innerHTML = hitsHtml;
        outerWrap.insertBefore(holder.firstElementChild, heroEl.nextSibling);
      }
    };
  }

  window._rmInstallRadsFigoHooks = _installHooks;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _installHooks);
  } else {
    _installHooks();
  }
  // Retry until Firestore loads rad_calculators_pro.js defining renderExtraRadiologyCalculators
  let _rfTries = 0;
  const _rfTimer = setInterval(() => {
    _rfTries++;
    _installHooks();
    if (window._rmRadsFigoInstalled || _rfTries >= 60) clearInterval(_rfTimer);
  }, 500);
  window._rmRadsSystems = RADS_SYSTEMS;
  window._rmFigoSites = FIGO_SITES;
})();

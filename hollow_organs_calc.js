// RadMate v6.5.4n — Hollow Organs, Ducts & Vessels Diameter Calculator
// Covers: GIT (bowel/wall/pylorus/appendix), Respiratory tract, Biliary & Pancreatic ducts, Arteries & Veins
// Includes Live Interpretation, Radiology Pearls, Copy Report Line, Reset button, Full-Screen support & References.
(function () {
  const ROOT_ID = 'rm-hollow-organs-calc-root';

  const CATEGORIES = [
    {
      id: 'ducts',
      label: 'Ducts (Biliary / PD)',
      icon: '🧪',
      items: [
        {
          id: 'cbd',
          name: 'Common Bile Duct (CBD)',
          unit: 'mm',
          placeholder: 'e.g. 5.5',
          normalAdult: '≤ 6–7 mm (post-cholecystectomy ≤ 10 mm; +1 mm/decade > 60 y)',
          normalPed: '≤ 3.3–4.0 mm',
          pearl: 'Always measure CBD inner-to-inner at the level of the porta hepatis anterior to the main portal vein. Mild prominence up to 10 mm can be physiologic post-cholecystectomy or in older adults.',
          ref: 'RadioGyan (2026); Radiology Assistant Pediatric US',
          evalFn: (v, ctx) => {
            if (ctx.pop === 'ped') {
              if (v <= 3.3) return { status: 'Normal', tone: 'green', msg: `Normal pediatric CBD (${v} mm ≤ 3.3–4 mm).` };
              if (v <= 4.0) return { status: 'Borderline', tone: 'amber', msg: `Upper limit / borderline pediatric CBD (${v} mm; cutoff 3.3–4.0 mm). Correlate with LFTs.` };
              return { status: 'Dilated', tone: 'red', msg: `Dilated pediatric CBD (${v} mm > 4 mm) — evaluate for choledochal cyst, obstructing stone, or biliary atresia/stricture.` };
            }
            const extraAge = Math.max(0, Math.floor(((Number(ctx.age) || 40) - 60) / 10));
            const upper = ctx.postChole ? 10 : Math.min(10, 6 + extraAge);
            if (v <= upper) return { status: 'Normal', tone: 'green', msg: `Normal CBD (${v} mm ≤ ${upper} mm${ctx.postChole ? ' post-cholecystectomy' : extraAge > 0 ? ', age-adjusted' : ''}).` };
            if (v <= upper + 2) return { status: 'Mildly Dilated', tone: 'amber', msg: `Mildly dilated CBD (${v} mm vs limit ${upper} mm). Correlate with bilirubin/ALP and MRCP if symptomatic.` };
            return { status: 'Dilated', tone: 'red', msg: `Significantly dilated CBD (${v} mm > ${upper + 2} mm) — exclude choledocholithiasis, periampullary mass, or stricture.` };
          }
        },
        {
          id: 'chd',
          name: 'Common Hepatic Duct (CHD)',
          unit: 'mm',
          placeholder: 'e.g. 4.0',
          normalAdult: '< 5 mm',
          normalPed: '≤ 3 mm',
          pearl: 'CHD lies anterior to the right hepatic artery/portal vein before cystic duct insertion; tapering smoothly distally suggests benign/functional ectasia rather than distal obstruction.',
          ref: 'RadioGyan (2026)',
          evalFn: (v, ctx) => {
            const lim = ctx.pop === 'ped' ? 3 : 5;
            if (v < lim) return { status: 'Normal', tone: 'green', msg: `Normal CHD (${v} mm < ${lim} mm).` };
            if (v <= lim + 2) return { status: 'Borderline / Mild', tone: 'amber', msg: `Borderline/mildly prominent CHD (${v} mm; normal < ${lim} mm).` };
            return { status: 'Dilated', tone: 'red', msg: `Dilated CHD (${v} mm) — look for intrahepatic ductal dilation and distal transition point.` };
          }
        },
        {
          id: 'ihd',
          name: 'Intrahepatic Bile Ducts (IHD)',
          unit: 'mm',
          placeholder: 'e.g. 1.5',
          normalAdult: '< 2 mm (or < 40% of adjacent portal vein)',
          normalPed: '< 1.5–2 mm',
          pearl: 'Parallel channel ("shotgun" or "double barrel") sign on ultrasound confirms intrahepatic biliary dilation alongside the portal triad.',
          ref: 'RadioGyan (2026)',
          evalFn: (v) => {
            if (v < 2) return { status: 'Normal', tone: 'green', msg: `Normal IHD (${v} mm < 2 mm).` };
            if (v <= 3) return { status: 'Borderline / Mild', tone: 'amber', msg: `Mildly prominent IHD (${v} mm; normal < 2 mm). Compare with adjacent portal vein (< 40%).` };
            return { status: 'Dilated (IHBRD)', tone: 'red', msg: `Intrahepatic biliary radical dilation (${v} mm > 3 mm) — assess for Klatskin tumor, stone, or PSC.` };
          }
        },
        {
          id: 'cystic',
          name: 'Cystic Duct',
          unit: 'mm',
          placeholder: 'e.g. 3.0',
          normalAdult: '≤ 5 mm',
          normalPed: '≤ 3 mm',
          pearl: 'Normally tortuous with spiral valves of Heister. Dilation > 5 mm may accompany distal biliary obstruction or retained stone.',
          ref: 'RadioGyan (2026)',
          evalFn: (v, ctx) => {
            const lim = ctx.pop === 'ped' ? 3 : 5;
            if (v <= lim) return { status: 'Normal', tone: 'green', msg: `Normal cystic duct (${v} mm ≤ ${lim} mm).` };
            return { status: 'Dilated', tone: 'red', msg: `Prominent/dilated cystic duct (${v} mm > ${lim} mm). Evaluate gallbladder & CBD.` };
          }
        },
        {
          id: 'mpd',
          name: 'Main Pancreatic Duct (MPD / Wirsung)',
          unit: 'mm',
          placeholder: 'e.g. 2.0',
          normalAdult: '≤ 3 mm (head/body; slightly smaller in tail)',
          normalPed: '≤ 1.9–2.0 mm',
          pearl: 'Double duct sign (simultaneous CBD + MPD dilation) is classic for pancreatic head or periampullary adenocarcinoma, though chronic pancreatitis can mimic it.',
          ref: 'RadioGyan (2026); OHSU Pediatric Normal Values',
          evalFn: (v, ctx) => {
            const lim = ctx.pop === 'ped' ? 2.0 : 3.0;
            if (v <= lim) return { status: 'Normal', tone: 'green', msg: `Normal MPD (${v} mm ≤ ${lim} mm).` };
            if (v <= lim + 1.5) return { status: 'Borderline / Mild', tone: 'amber', msg: `Borderline/mildly dilated MPD (${v} mm vs ${lim} mm). Correlate with CBD and parenchymal mass.` };
            return { status: 'Dilated', tone: 'red', msg: `Dilated MPD (${v} mm) — evaluate for pancreatic head mass (Double Duct sign), IPMN, or chronic pancreatitis.` };
          }
        },
        {
          id: 'gbwall',
          name: 'Gallbladder Wall Thickness',
          unit: 'mm',
          placeholder: 'e.g. 2.2',
          normalAdult: '≤ 3 mm (distended)',
          normalPed: '≤ 3 mm',
          pearl: 'Thickened GB wall > 3 mm is nonspecific unless correlated with fasting state, Murphy sign, stones, CHF, cirrhosis, hypoalbuminemia, or acute hepatitis.',
          ref: 'RadioGyan (2026)',
          evalFn: (v) => {
            if (v <= 3) return { status: 'Normal', tone: 'green', msg: `Normal GB wall (${v} mm ≤ 3 mm).` };
            if (v <= 4) return { status: 'Borderline / Mild', tone: 'amber', msg: `Mildly thickened GB wall (${v} mm). Confirm fasting/distension and assess pericholecystic fluid.` };
            return { status: 'Thickened', tone: 'red', msg: `Thickened GB wall (${v} mm > 4 mm) — acute cholecystitis vs systemic edema/hepatitis/CHF.` };
          }
        }
      ]
    },
    {
      id: 'vessels',
      label: 'Vessels (Aorta / IVC / SMA)',
      icon: '🫀',
      items: [
        {
          id: 'asc_aorta',
          name: 'Ascending Thoracic Aorta',
          unit: 'mm',
          placeholder: 'e.g. 32',
          normalAdult: '< 40 mm (sex/BSA-dependent)',
          normalPed: 'Indexed to BSA (Z-score)',
          pearl: 'Measure perpendicular to the long axis (double-oblique on CTA) at mid-ascending level (level of main pulmonary artery bifurcation).',
          ref: 'RadioGyan (2026)',
          evalFn: (v) => {
            if (v < 40) return { status: 'Normal', tone: 'green', msg: `Normal ascending aorta (${v} mm < 40 mm).` };
            if (v < 45) return { status: 'Ectatic / Borderline', tone: 'amber', msg: `Dilated/ectatic ascending aorta (${v} mm; 40–44 mm). Surveillance CTA/Echo recommended.` };
            return { status: 'Aneurysmal', tone: 'red', msg: `Ascending aortic aneurysm (${v} mm ≥ 45 mm). Surgical threshold typically ≥ 55 mm (lower in Marfan/bicuspid valve).` };
          }
        },
        {
          id: 'desc_aorta',
          name: 'Descending Thoracic Aorta',
          unit: 'mm',
          placeholder: 'e.g. 24',
          normalAdult: '< 30 mm',
          normalPed: 'Indexed to BSA',
          pearl: 'Normal thoracic aorta smoothly tapers from aortic arch to diaphragmatic hiatus; evaluate for intramural hematoma, dissection flap, or ulcerated plaque.',
          ref: 'RadioGyan (2026)',
          evalFn: (v) => {
            if (v < 30) return { status: 'Normal', tone: 'green', msg: `Normal descending thoracic aorta (${v} mm < 30 mm).` };
            if (v < 35) return { status: 'Ectatic / Borderline', tone: 'amber', msg: `Borderline/ectatic descending aorta (${v} mm).` };
            return { status: 'Aneurysmal', tone: 'red', msg: `Descending thoracic aortic aneurysm (${v} mm ≥ 35 mm).` };
          }
        },
        {
          id: 'abd_aorta',
          name: 'Abdominal Aorta (Infrarenal)',
          unit: 'mm',
          placeholder: 'e.g. 19',
          normalAdult: '< 30 mm (< 3.0 cm); ≥ 30 mm = AAA',
          normalPed: 'Tapers distally (compare to proximal segment)',
          pearl: 'Measure outer-to-outer wall in transverse plane. AAA ≥ 3.0 cm; surgical repair typically considered at ≥ 5.5 cm (men) / ≥ 5.0 cm (women) or rapid growth > 5 mm/6 mo.',
          ref: 'RadioGyan (2026); Taming the SRU Aorta',
          evalFn: (v) => {
            if (v < 25) return { status: 'Normal', tone: 'green', msg: `Normal abdominal aorta (${v} mm < 25 mm).` };
            if (v < 30) return { status: 'Ectatic', tone: 'amber', msg: `Aortic ectasia (${v} mm; 25–29 mm). Consider follow-up surveillance.` };
            if (v < 50) return { status: 'AAA (Small-Mod)', tone: 'red', msg: `Abdominal Aortic Aneurysm (${v} mm ≥ 30 mm). Close surveillance recommended.` };
            return { status: 'AAA (Large!)', tone: 'red', msg: `Large AAA (${v} mm ≥ 50 mm) — urgent vascular surgery consultation; high rupture risk.` };
          }
        },
        {
          id: 'iliac',
          name: 'Common Iliac Artery',
          unit: 'mm',
          placeholder: 'e.g. 11',
          normalAdult: '< 15 mm (< 1.5 cm)',
          normalPed: 'Age/BSA-dependent',
          pearl: 'Measure both right and left common iliac arteries distal to aortic bifurcation; diameter ≥ 15 mm defines common iliac artery aneurysm.',
          ref: 'Taming the SRU Aorta',
          evalFn: (v) => {
            if (v < 15) return { status: 'Normal', tone: 'green', msg: `Normal common iliac artery (${v} mm < 15 mm).` };
            return { status: 'Aneurysmal', tone: 'red', msg: `Common iliac artery aneurysm (${v} mm ≥ 15 mm).` };
          }
        },
        {
          id: 'celiac',
          name: 'Celiac Trunk',
          unit: 'mm',
          placeholder: 'e.g. 7.5',
          normalAdult: '6–12 mm (mean ~7.1–8.2 mm)',
          normalPed: 'Proportional to aorta',
          pearl: 'Arises anteriorly from aorta at T12 as the "seagull sign" (common hepatic + splenic arteries). Check for median arcuate ligament compression (MALS) in expiration.',
          ref: 'Cleveland Clinic; MDPI CTA Study (2024)',
          evalFn: (v) => {
            if (v >= 5 && v <= 12) return { status: 'Normal', tone: 'green', msg: `Normal celiac trunk diameter (${v} mm; typical 6–12 mm).` };
            if (v < 5) return { status: 'Narrowed', tone: 'amber', msg: `Small/narrowed celiac trunk (${v} mm) — consider MALS, atherosclerosis, or hypoplasia.` };
            return { status: 'Dilated / Aneurysm', tone: 'red', msg: `Dilated celiac trunk (${v} mm > 12 mm) — exclude visceral aneurysm or post-stenotic dilatation.` };
          }
        },
        {
          id: 'sma',
          name: 'Superior Mesenteric Artery (SMA)',
          unit: 'mm',
          placeholder: 'e.g. 7.0',
          normalAdult: '6–9 mm (fasting high-resistance RI > 0.8)',
          normalPed: 'Proportional to aorta',
          pearl: 'Runs anterior to the left renal vein (aortomesenteric angle ~25°–65°; < 22°–25° with distance < 8–10 mm raises concern for Nutcracker/SMA syndrome).',
          ref: 'RadioGyan (2026); Taming the SRU',
          evalFn: (v) => {
            if (v >= 5 && v <= 10) return { status: 'Normal', tone: 'green', msg: `Normal SMA diameter (${v} mm; fasting Doppler RI should be > 0.8).` };
            if (v < 5) return { status: 'Narrowed', tone: 'amber', msg: `Small/narrowed SMA (${v} mm) — evaluate for stenosis or mesenteric ischemia.` };
            return { status: 'Dilated', tone: 'red', msg: `Dilated SMA (${v} mm > 10 mm) — exclude aneurysm or dissection.` };
          }
        },
        {
          id: 'mpa',
          name: 'Main Pulmonary Artery (MPA)',
          unit: 'mm',
          placeholder: 'e.g. 25',
          normalAdult: '≤ 29 mm (MPA/Ascending Aorta ratio < 1)',
          normalPed: 'MPA ≤ ascending aorta',
          pearl: 'Measure perpendicular to MPA axis at level of bifurcation. MPA > 29 mm (or MPA > adjacent ascending aorta) strongly suggests pulmonary hypertension.',
          ref: 'RadioGyan (2026)',
          evalFn: (v) => {
            if (v <= 29) return { status: 'Normal', tone: 'green', msg: `Normal MPA (${v} mm ≤ 29 mm).` };
            if (v <= 33) return { status: 'Mildly Enlarged', tone: 'amber', msg: `Mildly enlarged MPA (${v} mm > 29 mm) — suggests possible pulmonary hypertension.` };
            return { status: 'Enlarged (PH)', tone: 'red', msg: `Significantly enlarged MPA (${v} mm) — strongly correlates with pulmonary hypertension.` };
          }
        },
        {
          id: 'ivc',
          name: 'Inferior Vena Cava (IVC max AP)',
          unit: 'mm',
          placeholder: 'e.g. 18',
          normalAdult: '≤ 21 mm (ASE; up to 25 mm upper ref)',
          normalPed: 'Collapses > 50% with inspiration',
          pearl: 'IVC ≤ 21 mm with > 50% inspiratory collapse implies normal right atrial pressure (~3 mmHg); IVC > 21 mm with < 50% collapse suggests elevated RA pressure (~15 mmHg).',
          ref: 'RadioGyan (2026) / ASE Guidelines',
          evalFn: (v) => {
            if (v <= 21) return { status: 'Normal', tone: 'green', msg: `Normal IVC AP diameter (${v} mm ≤ 21 mm). Check >50% sniff collapse.` };
            if (v <= 25) return { status: 'Borderline', tone: 'amber', msg: `Borderline IVC (${v} mm; 21–25 mm) — assess inspiratory collapse & volume status.` };
            return { status: 'Dilated / Plethoric', tone: 'red', msg: `Plethoric IVC (${v} mm > 25 mm) — elevated RA pressure / right heart failure / fluid overload.` };
          }
        },
        {
          id: 'mpv',
          name: 'Main Portal Vein (MPV)',
          unit: 'mm',
          placeholder: 'e.g. 11',
          normalAdult: '≤ 13 mm (hepatopetal flow 16–40 cm/s)',
          normalPed: 'Age-dependent (< 10–11 mm)',
          pearl: 'Portal HTN signs: MPV > 13 mm, slow velocity < 16 cm/s, hepatofugal flow, recanalized paraumbilical vein, or portosystemic collaterals.',
          ref: 'RadioGyan (2026)',
          evalFn: (v) => {
            if (v <= 13) return { status: 'Normal', tone: 'green', msg: `Normal main portal vein (${v} mm ≤ 13 mm). Confirm hepatopetal flow.` };
            if (v <= 15) return { status: 'Borderline / Mild', tone: 'amber', msg: `Mildly dilated portal vein (${v} mm > 13 mm) — correlate with velocity (<16 cm/s) & spleen size.` };
            return { status: 'Dilated (Portal HTN)', tone: 'red', msg: `Dilated main portal vein (${v} mm) — strongly suggestive of portal hypertension.` };
          }
        },
        {
          id: 'splenic_v',
          name: 'Splenic Vein / SMV / Hepatic Veins',
          unit: 'mm',
          placeholder: 'e.g. 8.0',
          normalAdult: '≤ 10 mm each',
          normalPed: '≤ 7–8 mm',
          pearl: 'Loss of respiratory variation in SMV/splenic vein supports portal hypertension; loss of normal triphasic hepatic vein waveform occurs in cirrhosis/Budd-Chiari.',
          ref: 'RadioGyan (2026)',
          evalFn: (v) => {
            if (v <= 10) return { status: 'Normal', tone: 'green', msg: `Normal venous diameter (${v} mm ≤ 10 mm).` };
            return { status: 'Dilated', tone: 'red', msg: `Dilated vein (${v} mm > 10 mm) — correlate for portal hypertension or venous congestion.` };
          }
        }
      ]
    },
    {
      id: 'git',
      label: 'GIT (3-6-9 Rule & Wall)',
      icon: '🫄',
      items: [
        {
          id: 'small_bowel',
          name: 'Small Bowel Lumen (3-6-9 Rule)',
          unit: 'cm',
          placeholder: 'e.g. 2.4',
          normalAdult: '< 3.0 cm',
          normalPed: 'Smaller than vertebral body width',
          pearl: 'Central location, valvulae conniventes crossing full width of lumen. > 3 cm suggests small bowel obstruction (SBO) or ileus.',
          ref: 'Radiology Masterclass; EPOS/ESR (2024)',
          evalFn: (v) => {
            if (v < 3) return { status: 'Normal', tone: 'green', msg: `Normal small bowel caliber (${v} cm < 3.0 cm).` };
            if (v < 4) return { status: 'Mildly Dilated', tone: 'amber', msg: `Dilated small bowel (${v} cm ≥ 3.0 cm) — evaluate for early/partial SBO or ileus.` };
            return { status: 'Obstructed / Marked', tone: 'red', msg: `Markedly dilated small bowel (${v} cm) — look for transition point, closed-loop, or ischemia.` };
          }
        },
        {
          id: 'colon',
          name: 'Colon Lumen (Excluding Cecum)',
          unit: 'cm',
          placeholder: 'e.g. 4.8',
          normalAdult: '< 6.0 cm',
          normalPed: 'Variable (age-dependent)',
          pearl: 'Peripheral location with haustral folds. Transverse colon > 6 cm with mucosal thumbprinting/systemic toxicity raises concern for toxic megacolon.',
          ref: 'Radiology Masterclass; RadioGyan (2026)',
          evalFn: (v) => {
            if (v < 6) return { status: 'Normal', tone: 'green', msg: `Normal colonic caliber (${v} cm < 6.0 cm).` };
            if (v < 8) return { status: 'Dilated', tone: 'amber', msg: `Dilated colon (${v} cm ≥ 6.0 cm) — large bowel obstruction vs toxic megacolon / ileus.` };
            return { status: 'Marked (Perforation Risk)', tone: 'red', msg: `Marked colonic dilation (${v} cm) — urgent assessment for volvulus/LBO/toxic megacolon.` };
          }
        },
        {
          id: 'cecum',
          name: 'Cecum Lumen',
          unit: 'cm',
          placeholder: 'e.g. 7.0',
          normalAdult: '< 9.0 cm',
          normalPed: 'Proportional to colon',
          pearl: 'Per Laplace’s law, the cecum has the widest radius and highest wall tension—diameter ≥ 9–10 cm (especially ≥ 12 cm) carries high perforation risk.',
          ref: 'Radiology Masterclass; RadioGyan (2026)',
          evalFn: (v) => {
            if (v < 9) return { status: 'Normal', tone: 'green', msg: `Normal cecal diameter (${v} cm < 9.0 cm).` };
            if (v < 12) return { status: 'Dilated', tone: 'amber', msg: `Dilated cecum (${v} cm ≥ 9.0 cm) — monitor closely for impending ischemia/perforation.` };
            return { status: 'CRITICAL (≥12 cm)', tone: 'red', msg: `Critical cecal dilation (${v} cm ≥ 12 cm) — high perforation risk! Urgent surgical review.` };
          }
        },
        {
          id: 'appendix',
          name: 'Appendix (Outer-to-Outer Diameter)',
          unit: 'mm',
          placeholder: 'e.g. 5.0',
          normalAdult: '≤ 6 mm (compressible on USG)',
          normalPed: '≤ 6 mm',
          pearl: 'Non-compressible blind-ending tubular structure > 6 mm with periappendiceal fat stranding or appendicolith supports acute appendicitis.',
          ref: 'RadioGyan (2026)',
          evalFn: (v) => {
            if (v <= 6) return { status: 'Normal', tone: 'green', msg: `Normal appendix diameter (${v} mm ≤ 6 mm).` };
            if (v <= 7) return { status: 'Equivocal', tone: 'amber', msg: `Equivocal appendix (${v} mm; 6.1–7 mm) — look for wall hyperemia, non-compressibility, & fat stranding.` };
            return { status: 'Appendicitis Likely', tone: 'red', msg: `Enlarged appendix (${v} mm > 7 mm) — consistent with acute appendicitis in appropriate clinical context.` };
          }
        },
        {
          id: 'bowel_wall',
          name: 'Bowel Wall Thickness (Distended)',
          unit: 'mm',
          placeholder: 'e.g. 2.0',
          normalAdult: '< 3 mm (distended)',
          normalPed: '< 2–3 mm',
          pearl: 'Uniform symmetric thickening suggests inflammatory/ischemic/infectious process; asymmetric focal marked thickening (>10–15 mm) raises concern for neoplasm.',
          ref: 'RadioGyan (2026)',
          evalFn: (v) => {
            if (v < 3) return { status: 'Normal', tone: 'green', msg: `Normal distended bowel wall (${v} mm < 3 mm).` };
            if (v <= 5) return { status: 'Mild Thickening', tone: 'amber', msg: `Mild bowel wall thickening (${v} mm) — confirm adequate luminal distension.` };
            return { status: 'Thickened', tone: 'red', msg: `Thickened bowel wall (${v} mm > 5 mm) — assess symmetry, stratification, enhancement & fat stranding.` };
          }
        },
        {
          id: 'esoph_wall',
          name: 'Esophageal Wall Thickness',
          unit: 'mm',
          placeholder: 'e.g. 3.0',
          normalAdult: '≤ 3 mm (distended) / ≤ 5 mm (non-distended)',
          normalPed: '≤ 3 mm',
          pearl: 'Normal esophagus is ~25 cm (C6 to T11); non-distended GE junction may mimic a pseudomass on CT.',
          ref: 'EPOS/ESR (2012); AJR',
          evalFn: (v) => {
            if (v <= 3) return { status: 'Normal', tone: 'green', msg: `Normal distended esophageal wall (${v} mm ≤ 3 mm).` };
            if (v <= 5) return { status: 'Normal (collapsed) / Borderline', tone: 'amber', msg: `${v} mm — normal if non-distended, borderline if distended.` };
            return { status: 'Thickened', tone: 'red', msg: `Thickened esophageal wall (${v} mm > 5 mm) — esophagitis, varices, or neoplasm.` };
          }
        },
        {
          id: 'pylorus',
          name: 'Pediatric Pyloric Muscle Wall (HPS)',
          unit: 'mm',
          placeholder: 'e.g. 2.5',
          normalAdult: 'N/A (pediatric criterion)',
          normalPed: '≤ 3 mm (channel length ≤ 15–17 mm)',
          pearl: 'Classic "Target/Donut" (transverse) & "Cervix" (longitudinal) signs for Infantile Hypertrophic Pyloric Stenosis (muscle > 3 mm, length > 15–17 mm).',
          ref: 'RadioGyan (2026); Radiology Assistant',
          evalFn: (v) => {
            if (v < 3) return { status: 'Normal', tone: 'green', msg: `Normal pyloric muscle wall (${v} mm < 3 mm).` };
            if (v <= 3.2) return { status: 'Borderline', tone: 'amber', msg: `Borderline pyloric muscle wall (${v} mm) — repeat scan with channel length measurement.` };
            return { status: 'HPS Positive', tone: 'red', msg: `Hypertrophic Pyloric Stenosis likely (${v} mm > 3 mm). Confirm length > 15–17 mm.` };
          }
        }
      ]
    },
    {
      id: 'resp',
      label: 'Respiratory Tract',
      icon: '🫁',
      items: [
        {
          id: 'trachea_tr',
          name: 'Trachea Transverse Diameter',
          unit: 'mm',
          placeholder: 'e.g. 18',
          normalAdult: '13–25 mm (men) / 10–21 mm (women)',
          normalPed: 'Age-dependent',
          pearl: 'Tracheal index = transverse / AP diameter. Ratio < 0.67 indicates "saber-sheath trachea" (strongly associated with COPD).',
          ref: 'RadioGyan (2026)',
          evalFn: (v, ctx) => {
            const hi = ctx.sex === 'F' ? 21 : 25;
            const lo = ctx.sex === 'F' ? 10 : 13;
            if (v >= lo && v <= hi) return { status: 'Normal', tone: 'green', msg: `Normal transverse trachea (${v} mm; ref ${lo}–${hi} mm).` };
            if (v < lo) return { status: 'Narrowed', tone: 'amber', msg: `Narrowed transverse trachea (${v} mm < ${lo} mm) — consider saber-sheath (COPD), stricture, or extrinsic compression.` };
            return { status: 'Tracheomegaly', tone: 'red', msg: `Enlarged trachea (${v} mm > ${hi} mm) — consider Mounier-Kuhn syndrome or pulmonary fibrosis.` };
          }
        },
        {
          id: 'retrotracheal',
          name: 'Retrotracheal Space (Esophageal Stripe)',
          unit: 'mm',
          placeholder: 'e.g. 3.0',
          normalAdult: '≤ 4 mm (posterior tracheal stripe on lateral CXR/CT)',
          normalPed: '≤ 4 mm',
          pearl: 'Thickening of the posterior tracheal stripe (> 4–5 mm) suggests esophageal dilatation, mass, achalasia, or mediastinal hematoma.',
          ref: 'AJR (CT of Esophagus)',
          evalFn: (v) => {
            if (v <= 4) return { status: 'Normal', tone: 'green', msg: `Normal retrotracheal space (${v} mm ≤ 4 mm).` };
            return { status: 'Thickened', tone: 'red', msg: `Thickened retrotracheal stripe (${v} mm > 4 mm) — evaluate esophagus/mediastinum.` };
          }
        },
        {
          id: 'main_bronchus',
          name: 'Main Bronchus Diameter',
          unit: 'mm',
          placeholder: 'e.g. 13',
          normalAdult: 'R: ~12–16 mm | L: ~10–14 mm',
          normalPed: 'Age-dependent',
          pearl: 'Right main bronchus is wider, shorter, and more vertical than left (higher risk of foreign body aspiration).',
          ref: 'Standard Thoracic CT Anatomy',
          evalFn: (v) => {
            if (v >= 9 && v <= 17) return { status: 'Normal', tone: 'green', msg: `Normal main bronchus caliber (${v} mm).` };
            if (v < 9) return { status: 'Narrowed', tone: 'amber', msg: `Narrowed main bronchus (${v} mm) — exclude endobronchial lesion or extrinsic compression.` };
            return { status: 'Dilated', tone: 'red', msg: `Dilated main bronchus (${v} mm > 17 mm) — consider tracheobronchomegaly.` };
          }
        }
      ]
    }
  ];

  let activeCat = 'ducts';
  let ctx = { pop: 'adult', sex: 'M', age: 45, postChole: false };
  let vals = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function toneClasses(tone) {
    if (tone === 'green') return 'bg-emerald-50 border-emerald-200 text-emerald-800';
    if (tone === 'amber') return 'bg-amber-50 border-amber-200 text-amber-800';
    return 'bg-rose-50 border-rose-200 text-rose-800';
  }

  function buildReportSummary() {
    const lines = [];
    CATEGORIES.forEach(c => {
      c.items.forEach(it => {
        const raw = vals[it.id];
        if (raw !== undefined && raw !== '' && !isNaN(Number(raw))) {
          const res = it.evalFn(Number(raw), ctx);
          lines.push(`${it.name}: ${raw} ${it.unit} (${res.status})`);
        }
      });
    });
    return lines.length ? lines.join(' | ') : '';
  }

  function render() {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;
    const cat = CATEGORIES.find(c => c.id === activeCat) || CATEGORIES[0];
    const summary = buildReportSummary();

    root.innerHTML = `
      <div id="rm-hollow-calc-card" class="p-4 rounded-2xl bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/70 border border-sky-200 shadow-sm space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="min-w-0">
            <h3 class="font-extrabold text-navy-900 text-sm flex items-center gap-1.5">
              <span>🩻 Hollow Organs, Ducts &amp; Vessels Calculator</span>
            </h3>
            <p class="text-[11px] text-slate-500">GIT (3-6-9 rule, wall, appendix, pylorus) · Respiratory tract · Biliary &amp; Pancreatic ducts · Aorta, IVC, SMA, Portal vein</p>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" id="ho-btn-reset" class="px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-[11px] font-extrabold">↺ Reset</button>
            <button type="button" id="ho-btn-full" class="px-2.5 py-1.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 text-[11px] font-extrabold">⛶ Full Screen</button>
          </div>
        </div>

        <!-- Patient Context -->
        <div class="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200 text-[11px]">
          <select id="ho-pop" class="px-2 py-1 rounded-lg border border-slate-300 font-bold text-slate-800 bg-white">
            <option value="adult" ${ctx.pop === 'adult' ? 'selected' : ''}>Adult</option>
            <option value="ped" ${ctx.pop === 'ped' ? 'selected' : ''}>Pediatric</option>
          </select>
          <select id="ho-sex" class="px-2 py-1 rounded-lg border border-slate-300 font-bold text-slate-800 bg-white">
            <option value="M" ${ctx.sex === 'M' ? 'selected' : ''}>Male</option>
            <option value="F" ${ctx.sex === 'F' ? 'selected' : ''}>Female</option>
          </select>
          <label class="flex items-center gap-1 font-bold text-slate-600">
            Age <input id="ho-age" type="number" min="0" max="120" value="${ctx.age}" class="w-14 px-2 py-1 rounded-lg border border-slate-300 text-center font-bold bg-white" />
          </label>
          <label class="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer ml-auto">
            <input id="ho-postchole" type="checkbox" ${ctx.postChole ? 'checked' : ''} class="rounded border-slate-300 text-sky-600" />
            Post-cholecystectomy
          </label>
        </div>

        <!-- Category Tabs -->
        <div class="flex flex-wrap gap-1.5">
          ${CATEGORIES.map(c => `
            <button type="button" data-ho-cat="${c.id}" class="px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition ${activeCat === c.id ? 'bg-sky-600 text-white border-sky-600 shadow-sm' : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'}">
              ${c.icon} ${esc(c.label)}
            </button>
          `).join('')}
        </div>

        <!-- Inputs Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          ${cat.items.map(it => {
            const raw = vals[it.id] !== undefined ? vals[it.id] : '';
            const num = raw !== '' && !isNaN(Number(raw)) ? Number(raw) : null;
            const res = num !== null ? it.evalFn(num, ctx) : null;
            return `
              <div class="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <label class="text-xs font-extrabold text-slate-800">${esc(it.name)}</label>
                  <span class="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200">${esc(it.unit)}</span>
                </div>
                <div class="flex items-center gap-2">
                  <input type="number" step="0.1" min="0" data-ho-input="${it.id}" value="${esc(raw)}" placeholder="${esc(it.placeholder)}" class="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-sky-500 bg-white" />
                  <button type="button" data-ho-clear="${it.id}" title="Clear value" class="px-2 py-1.5 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-500 hover:bg-slate-100">✕</button>
                </div>
                <div class="text-[10px] text-slate-500">
                  <strong>Ref (${ctx.pop === 'ped' ? 'Ped' : 'Adult'}):</strong> ${esc(ctx.pop === 'ped' ? it.normalPed : it.normalAdult)}
                </div>
                ${res ? `
                  <div class="px-2.5 py-1.5 rounded-lg border text-[11px] font-bold ${toneClasses(res.tone)}">
                    <span class="uppercase text-[10px] mr-1">[${esc(res.status)}]</span> ${esc(res.msg)}
                  </div>
                ` : ''}
                <div class="text-[10px] text-slate-600 bg-slate-50 border border-slate-100 rounded-lg px-2 py-1.5 leading-snug">
                  <strong class="text-indigo-700">Pearl:</strong> ${esc(it.pearl)}
                  <div class="text-[9.5px] text-slate-400 mt-0.5">Ref: ${esc(it.ref)}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Report Summary Copy -->
        ${summary ? `
          <div class="p-2.5 rounded-xl bg-navy-900 text-white text-[11px] flex flex-wrap items-center justify-between gap-2">
            <span class="flex-1 min-w-[200px] leading-snug"><strong>Report Line:</strong> ${esc(summary)}</span>
            <button type="button" id="ho-btn-copy" class="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-extrabold text-[11px] shrink-0">📋 Copy</button>
          </div>
        ` : ''}

        <!-- References Footer -->
        <div class="text-[10px] text-slate-500 pt-1 border-t border-slate-200 leading-relaxed">
          <strong>References:</strong> RadioGyan Normal Radiology Measurements (2026) · The Radiology Assistant (Pediatric US &amp; Liver/Biliary) · OHSU Pediatric Radiology Normal Measurements · Radiology Masterclass (3-6-9 Rule) · Taming the SRU (Aorta/Iliac) · EPOS/ESR Abdominal &amp; Esophageal CT · AJR Online.
        </div>
      </div>
    `;

    // Wire events
    root.querySelectorAll('[data-ho-cat]').forEach(btn => {
      btn.addEventListener('click', () => { activeCat = btn.dataset.hoCat; render(); });
    });
    root.querySelectorAll('[data-ho-input]').forEach(inp => {
      inp.addEventListener('input', () => {
        vals[inp.dataset.hoInput] = inp.value;
        // Re-render smoothly while keeping focus on active input
        const id = inp.dataset.hoInput;
        const pos = inp.selectionStart;
        render();
        const nextInp = document.querySelector(`[data-ho-input="${id}"]`);
        if (nextInp) {
          nextInp.focus();
          try { if (pos !== null) nextInp.setSelectionRange(pos, pos); } catch (_) {}
        }
      });
    });
    root.querySelectorAll('[data-ho-clear]').forEach(btn => {
      btn.addEventListener('click', () => { delete vals[btn.dataset.hoClear]; render(); });
    });
    const popEl = root.querySelector('#ho-pop');
    if (popEl) popEl.addEventListener('change', () => { ctx.pop = popEl.value; render(); });
    const sexEl = root.querySelector('#ho-sex');
    if (sexEl) sexEl.addEventListener('change', () => { ctx.sex = sexEl.value; render(); });
    const ageEl = root.querySelector('#ho-age');
    if (ageEl) ageEl.addEventListener('change', () => { ctx.age = ageEl.value; render(); });
    const pcEl = root.querySelector('#ho-postchole');
    if (pcEl) pcEl.addEventListener('change', () => { ctx.postChole = pcEl.checked; render(); });

    const resetBtn = root.querySelector('#ho-btn-reset');
    if (resetBtn) resetBtn.addEventListener('click', () => {
      vals = {};
      render();
      if (typeof showToast === 'function') showToast('↺ Hollow Organs Calculator reset!', 'info');
    });
    const fullBtn = root.querySelector('#ho-btn-full');
    if (fullBtn) fullBtn.addEventListener('click', () => {
      if (typeof window.rmOpenCalcFullscreen === 'function') {
        window.rmOpenCalcFullscreen(ROOT_ID, 'Hollow Organs, Ducts & Vessels Calculator', () => { vals = {}; render(); });
      }
    });
    const copyBtn = root.querySelector('#ho-btn-copy');
    if (copyBtn) copyBtn.addEventListener('click', () => {
      const txt = buildReportSummary();
      if (typeof window._rmCopyCalcReport === 'function') window._rmCopyCalcReport(txt);
      else if (navigator.clipboard) navigator.clipboard.writeText(txt);
    });
  }

  window.renderHollowOrgansCalc = render;
  window.resetHollowOrgansCalc = () => { vals = {}; render(); };

  function boot() {
    if (document.getElementById(ROOT_ID)) render();
  }
  const mo = new MutationObserver(() => {
    const el = document.getElementById(ROOT_ID);
    if (el && !el.dataset.hoMounted) {
      el.dataset.hoMounted = '1';
      render();
    }
  });
  if (document.body) mo.observe(document.body, { childList: true, subtree: true });
  else document.addEventListener('DOMContentLoaded', () => mo.observe(document.body, { childList: true, subtree: true }));
  setTimeout(boot, 600);
})();

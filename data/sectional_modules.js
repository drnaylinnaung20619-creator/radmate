// RadMate v6.5.4n — Interactive Sectional Anatomy Modules
// BP Segments, Couinaud Liver Segments, Thoracic (IASLC) & Cervical Lymph Nodes, CNS Arterial Territories
// Bundled offline images in images/sectional/*.jpg — interactive pins with transparent labels + top Pearl note!
window.SECTIONAL_ANATOMY_MODULES = [
  {
    id: 'sec_liver_couinaud',
    isPocketAtlas: true,
    isSectionalModule: true,
    modality: 'CT',
    section: 'Liver Segments (Couinaud)',
    plane: 'Coronal',
    bookPage: 'CT / MRI / USG',
    title: 'Couinaud Liver Segments (I–VIII) — Hepatic & Portal Veins',
    imageRx: 'images/sectional/liver_couinaud.jpg',
    imageLbl: 'images/sectional/liver_couinaud.jpg',
    hasVerifiedPins: true,
    labels: [
      { num: 1, name: 'Segment I (Caudate Lobe)', layer: 'soft', lblX: 48, lblY: 31, rxX: 48, rxY: 31, pearl: 'Posterior between IVC and ligamentum venosum. Has dual portal supply & drains directly into the IVC — often spared/hypertrophied in cirrhosis and Budd-Chiari syndrome.' },
      { num: 2, name: 'Segment II (Left Lateral Superior)', layer: 'soft', lblX: 78, lblY: 30, rxX: 78, rxY: 30, pearl: 'Lateral to the falciform ligament / umbilical fissure and superior to the left portal vein plane.' },
      { num: 3, name: 'Segment III (Left Lateral Inferior)', layer: 'soft', lblX: 75, lblY: 48, rxX: 75, rxY: 48, pearl: 'Lateral to the falciform ligament and inferior to the left portal vein plane. Commonly biopsied/visible on subcostal USG.' },
      { num: 4, name: 'Segment IVa (Left Medial Superior)', layer: 'soft', lblX: 57, lblY: 32, rxX: 57, rxY: 32, pearl: 'Between middle hepatic vein (Cantlie’s line) and falciform ligament / left hepatic vein, superior to left portal vein.' },
      { num: 5, name: 'Segment IVb (Left Medial Inferior)', layer: 'soft', lblX: 57, lblY: 54, rxX: 57, rxY: 54, pearl: 'Quadrate region adjacent to the gallbladder fossa & falciform ligament; inferior to portal vein plane.' },
      { num: 6, name: 'Segment V (Right Anterior Inferior)', layer: 'soft', lblX: 36, lblY: 60, rxX: 36, rxY: 60, pearl: 'Between middle and right hepatic veins, inferior to right portal vein plane; sits directly adjacent to the gallbladder fossa.' },
      { num: 7, name: 'Segment VI (Right Posterior Inferior)', layer: 'soft', lblX: 19, lblY: 67, rxX: 19, rxY: 67, pearl: 'Lateral/posterior to the right hepatic vein, inferior to right portal vein. Closest to right kidney (Hepatorenal / Morison pouch).' },
      { num: 8, name: 'Segment VII (Right Posterior Superior)', layer: 'soft', lblX: 20, lblY: 38, rxX: 20, rxY: 38, pearl: 'Lateral/posterior to right hepatic vein, superior to right portal vein. Hardest to see anteriorly; check posterior subdiaphragmatic zone.' },
      { num: 9, name: 'Segment VIII (Right Anterior Superior)', layer: 'soft', lblX: 36, lblY: 34, rxX: 36, rxY: 34, pearl: 'Between middle and right hepatic veins, superior to right portal vein. Forms the high dome of the right liver lobe.' },
      { num: 10, name: 'IVC & Hepatic Veins (RHV/MHV/LHV)', layer: 'vessels', lblX: 48, lblY: 16, rxX: 48, rxY: 16, pearl: 'Vertical dividing planes! Middle hepatic vein marks Cantlie’s line (gallbladder fossa to IVC), separating functional Right vs Left liver.' },
      { num: 11, name: 'Main Portal Vein Bifurcation', layer: 'vessels', lblX: 54, lblY: 74, rxX: 54, rxY: 74, pearl: 'Horizontal dividing plane! Splits superior segments (II, IVa, VII, VIII) from inferior segments (III, IVb, V, VI). Note: left PV runs slightly higher than right PV.' },
      { num: 12, name: 'Gallbladder Fossa', layer: 'soft', lblX: 37, lblY: 73, rxX: 37, rxY: 73, pearl: 'Key anatomical landmark for Cantlie’s line (mid-GB fossa to IVC) separating Segment IVb (left) from Segment V (right).' }
    ]
  },
  {
    id: 'sec_bp_segments',
    isPocketAtlas: true,
    isSectionalModule: true,
    modality: 'CT',
    section: 'Bronchopulmonary Segments',
    plane: 'Coronal',
    bookPage: 'CT / CXR / SPECT',
    title: 'Bronchopulmonary Segments — Right (10) & Left (8) Lung Zones',
    imageRx: 'images/sectional/bp_segments.jpg',
    imageLbl: 'images/sectional/bp_segments.jpg',
    hasVerifiedPins: true,
    labels: [
      { num: 1, name: 'RUL — 1 Apical (Lateral)', layer: 'air', lblX: 15, lblY: 36, rxX: 15, rxY: 36, pearl: 'Forms the right lung apex above the clavicle on CXR and at the thoracic inlet on axial CT.' },
      { num: 2, name: 'RUL — 2 Posterior (Lateral)', layer: 'air', lblX: 11, lblY: 44, rxX: 11, rxY: 44, pearl: 'Classic site for aspiration pneumonia in supine patients and post-primary reactivation TB.' },
      { num: 3, name: 'RUL — 3 Anterior (Lateral)', layer: 'air', lblX: 18, lblY: 46, rxX: 18, rxY: 46, pearl: 'Borders the minor (horizontal) fissure inferiorly and the right anterior chest wall.' },
      { num: 4, name: 'RML — 4 Lateral', layer: 'air', lblX: 14, lblY: 60, rxX: 14, rxY: 60, pearl: 'Lateral segment of the right middle lobe below the minor fissure.' },
      { num: 5, name: 'RML — 5 Medial', layer: 'air', lblX: 20, lblY: 60, rxX: 20, rxY: 60, pearl: 'Borders the RIGHT heart border on frontal CXR — consolidation here causes the classic Silhouette sign!' },
      { num: 6, name: 'RLL — 6 Superior', layer: 'air', lblX: 9, lblY: 58, rxX: 9, rxY: 58, pearl: 'Superior/apical segment of the lower lobe — extends behind the oblique fissure; classic supine aspiration site.' },
      { num: 7, name: 'RLL — 7 Medial Basal (Medial View)', layer: 'air', lblX: 37, lblY: 62, rxX: 37, rxY: 62, pearl: 'Cardiac/medial basal segment — unique to the right lung (absent as a separate segment on the left).' },
      { num: 8, name: 'RLL — 8 Anterior Basal', layer: 'air', lblX: 18, lblY: 70, rxX: 18, rxY: 70, pearl: 'Anterior basal segment of the right lower lobe abutting the anterior hemidiaphragm.' },
      { num: 9, name: 'RLL — 9 Lateral Basal', layer: 'air', lblX: 12, lblY: 67, rxX: 12, rxY: 67, pearl: 'Projects into the lateral right costophrenic angle on frontal CXR.' },
      { num: 10, name: 'RLL — 10 Posterior Basal', layer: 'air', lblX: 9, lblY: 68, rxX: 9, rxY: 68, pearl: 'Most dependent basal segment on erect/supine imaging; classic site for aspiration and basal atelectasis.' },
      { num: 11, name: 'LUL — 1+2 Apicoposterior', layer: 'air', lblX: 62, lblY: 37, rxX: 62, rxY: 37, pearl: 'On the left, apical (1) and posterior (2) share a common bronchus (LB1+2), forming the left lung apex.' },
      { num: 12, name: 'LUL — 3 Anterior', layer: 'air', lblX: 59, lblY: 47, rxX: 59, rxY: 47, pearl: 'Anterior left upper lobe territory above the superior lingular segment.' },
      { num: 13, name: 'Lingula — 4 Superior Lingular', layer: 'air', lblX: 65, lblY: 46, rxX: 65, rxY: 46, pearl: 'Upper portion of the lingula (left analogue of RML); borders the left heart border.' },
      { num: 14, name: 'Lingula — 5 Inferior Lingular', layer: 'air', lblX: 62, lblY: 60, rxX: 62, rxY: 60, pearl: 'Consolidation silhouettes the LEFT heart border on frontal CXR.' },
      { num: 15, name: 'LLL — 6 Superior', layer: 'air', lblX: 68, lblY: 57, rxX: 68, rxY: 57, pearl: 'Superior segment of the left lower lobe posterior to the major (oblique) fissure.' },
      { num: 16, name: 'LLL — 8 Anterior Basal', layer: 'air', lblX: 57, lblY: 63, rxX: 57, rxY: 63, pearl: 'Also called anteromedial basal (S7+8) since the left lung lacks an independent medial basal segment.' },
      { num: 17, name: 'LLL — 9 Lateral Basal', layer: 'air', lblX: 65, lblY: 67, rxX: 65, rxY: 67, pearl: 'Projects into the lateral left costophrenic recess.' },
      { num: 18, name: 'LLL — 10 Posterior Basal', layer: 'air', lblX: 68, lblY: 69, rxX: 68, rxY: 69, pearl: 'Most posterior and dependent left lower lobe segment.' }
    ]
  },
  {
    id: 'sec_lymph_nodes',
    isPocketAtlas: true,
    isSectionalModule: true,
    modality: 'CT',
    section: 'Lymph Node Regions (IASLC + Neck)',
    plane: 'Coronal',
    bookPage: 'CT / PET-CT / USG',
    title: 'Cervical Levels (I–VI) & Thoracic IASLC Stations (1–14)',
    imageRx: 'images/sectional/lymph_nodes_map.jpg',
    imageLbl: 'images/sectional/lymph_nodes_map.jpg',
    hasVerifiedPins: true,
    labels: [
      { num: 1, name: 'Level I — Submental (Ia) & Submandibular (Ib)', layer: 'soft', lblX: 54, lblY: 16, rxX: 54, rxY: 16, pearl: 'Drains oral cavity, anterior nasal cavity, mid-face & submandibular gland. Ia is midline between anterior bellies of digastric.' },
      { num: 2, name: 'Level II — Upper Jugular Chain', layer: 'soft', lblX: 43, lblY: 22, rxX: 43, rxY: 22, pearl: 'From skull base to inferior border of hyoid bone. Classic site for oropharyngeal, tonsillar, base of tongue & nasopharyngeal metastasis.' },
      { num: 3, name: 'Level III — Mid Jugular Chain', layer: 'soft', lblX: 44, lblY: 30, rxX: 44, rxY: 30, pearl: 'Between inferior border of hyoid bone and inferior border of cricoid cartilage along internal jugular vein.' },
      { num: 4, name: 'Level IV — Lower Jugular / Medial Supraclavicular', layer: 'soft', lblX: 43, lblY: 37, rxX: 43, rxY: 37, pearl: 'From cricoid to clavicle. Drains hypopharynx, larynx, thyroid & cervical esophagus (left IV = Virchow node for GI malignancy!).' },
      { num: 5, name: 'Level V — Posterior Triangle', layer: 'soft', lblX: 60, lblY: 32, rxX: 60, rxY: 32, pearl: 'Posterior to sternocleidomastoid muscle & anterior to trapezius. Strongly associated with nasopharyngeal carcinoma (NPC).' },
      { num: 6, name: 'Level VI — Anterior Central Compartment', layer: 'soft', lblX: 50, lblY: 36, rxX: 50, rxY: 36, pearl: 'Between medial borders of both common carotid arteries (prelaryngeal/Delphian, pretracheal, paratracheal). Key nodal station for thyroid cancer.' },
      { num: 7, name: 'IASLC Station 1 — Low Cervical / Sternal Notch', layer: 'soft', lblX: 37, lblY: 39, rxX: 37, rxY: 39, pearl: 'From lower border of cricoid to clavicles/manubrium. Midline of trachea divides 1R from 1L (N3 if contralateral in lung cancer!).' },
      { num: 8, name: 'IASLC Stations 2/4R — Right Paratracheal', layer: 'soft', lblX: 47, lblY: 52, rxX: 47, rxY: 52, pearl: '2R/4R extend to the LEFT lateral border of the trachea (remember: tracheal midline does NOT separate R/L here—the left tracheal wall does!).' },
      { num: 9, name: 'IASLC Stations 2/4L — Left Paratracheal', layer: 'soft', lblX: 53, lblY: 52, rxX: 53, rxY: 52, pearl: 'Located strictly lateral to the left lateral border of the trachea, from superior border of aortic arch to upper rim of left main PA.' },
      { num: 10, name: 'IASLC Station 5 — Subaortic (AP Window)', layer: 'soft', lblX: 56, lblY: 58, rxX: 56, rxY: 58, pearl: 'Located in the aortopulmonary window lateral to ligamentum arteriosum; enlargement can compress the left recurrent laryngeal nerve (hoarseness).' },
      { num: 11, name: 'IASLC Station 7 — Subcarinal', layer: 'soft', lblX: 50, lblY: 62, rxX: 50, rxY: 62, pearl: 'Directly beneath the tracheal carina. Normal short-axis cutoff < 10 mm on CT (slightly up to 12 mm occasionally in subcarinal location).' },
      { num: 12, name: 'IASLC Stations 10–14 — Hilar & Lobar', layer: 'soft', lblX: 41, lblY: 67, rxX: 41, rxY: 67, pearl: 'Station 10 (hilar), 11 (interlobar), 12 (lobar), 13 (segmental), 14 (subsegmental). Ipsilateral = N1; contralateral = N3.' },
      { num: 13, name: 'IASLC Station 8/9 — Paraesophageal / Pulm Ligament', layer: 'soft', lblX: 53, lblY: 77, rxX: 53, rxY: 77, pearl: 'Below the carina adjacent to the esophagus (8) or within the inferior pulmonary ligaments (9).' }
    ]
  },
  {
    id: 'sec_cns_blood',
    isPocketAtlas: true,
    isSectionalModule: true,
    modality: 'MRI',
    section: 'CNS Blood Supply (Territories)',
    plane: 'Axial',
    bookPage: 'CT / MRI DWI / MRA',
    title: 'CNS Arterial Territories — ACA, MCA, PCA & Deep Perforators',
    imageRx: 'images/sectional/cns_territories.jpg',
    imageLbl: 'images/sectional/cns_territories.jpg',
    hasVerifiedPins: true,
    labels: [
      { num: 1, name: 'Anterior Cerebral Artery (ACA) Territory', layer: 'vessels', lblX: 50, lblY: 18, rxX: 50, rxY: 18, pearl: 'Supplies medial frontal & parietal lobes and anterior corpus callosum. Infarct causes contralateral LOWER limb weakness/sensory loss.' },
      { num: 2, name: 'Middle Cerebral Artery (MCA) Territory (Right)', layer: 'vessels', lblX: 33, lblY: 45, rxX: 33, rxY: 45, pearl: 'Supplies most of lateral cerebral convexity (frontal, parietal, temporal). Infarct causes contralateral face/arm weakness > leg, gaze deviation & neglect.' },
      { num: 3, name: 'Middle Cerebral Artery (MCA) Territory (Left)', layer: 'vessels', lblX: 67, lblY: 45, rxX: 67, rxY: 45, pearl: 'Dominant hemisphere MCA infarct classically produces aphasia (Broca/Wernicke/global) plus contralateral face/arm hemiparesis.' },
      { num: 4, name: 'Deep Perforators (Lenticulostriate / Thalamoperf.)', layer: 'vessels', lblX: 43, lblY: 49, rxX: 43, rxY: 49, pearl: 'Supplies basal ganglia, internal capsule & thalamus. Common site for hypertensive lacunar infarcts & basal ganglia hemorrhage.' },
      { num: 5, name: 'Posterior Cerebral Artery (PCA) Territory', layer: 'vessels', lblX: 50, lblY: 79, rxX: 50, rxY: 79, pearl: 'Supplies occipital lobe, inferomedial temporal lobe & splenium. Infarct causes contralateral homonymous hemianopia (often with macular sparing).' },
      { num: 6, name: 'ACA / MCA Watershed Borderzone', layer: 'nerve', lblX: 39, lblY: 26, rxX: 39, rxY: 26, pearl: 'Cortical borderzone between ACA & MCA — classic site for "string-of-pearls" / watershed infarcts in severe hypotension or carotid stenosis.' },
      { num: 7, name: 'MCA / PCA Watershed Borderzone', layer: 'nerve', lblX: 69, lblY: 66, rxX: 69, rxY: 66, pearl: 'Posterior borderzone vulnerable to global hypoperfusion; can present with visual-spatial deficits & Balint syndrome if bilateral.' },
      { num: 8, name: 'Thalamus & Splenium (PCA Perforators)', layer: 'vessels', lblX: 56, lblY: 54, rxX: 56, rxY: 54, pearl: 'Bilateral thalamic infarcts suggest occlusion of the Artery of Percheron (rare single trunk arising from P1 segment of PCA).' }
    ]
  }
  ,
  {
    id: 'sec_prostate_zones',
    isPocketAtlas: true,
    isSectionalModule: true,
    modality: 'MRI',
    section: 'Prostate Zones (McNeal Anatomy)',
    plane: 'Axial / Sagittal / Coronal',
    bookPage: 'mpMRI PI-RADS',
    title: 'Prostate Zonal Anatomy — PZ, TZ, CZ & AFS',
    imageRx: 'images/sectional/prostate_zones.jpg',
    imageLbl: 'images/sectional/prostate_zones.jpg',
    hasVerifiedPins: true,
    labels: [
      { num: 1, name: 'Peripheral Zone (PZ)', layer: 'soft', lblX: 11, lblY: 50, rxX: 11, rxY: 50, pearl: '70% of prostate volume; normally T2-hyperintense. ~70–75% of prostate cancers arise in PZ. Dominant sequence on PI-RADS v2.1: DWI/ADC.' },
      { num: 2, name: 'Transition Zone (TZ)', layer: 'soft', lblX: 15, lblY: 50, rxX: 15, rxY: 50, pearl: 'Surrounds proximal urethra; site of Benign Prostatic Hyperplasia (BPH) and ~20–25% of cancers. Dominant sequence on PI-RADS v2.1: T2W.' },
      { num: 3, name: 'Central Zone (CZ)', layer: 'soft', lblX: 50, lblY: 60, rxX: 50, rxY: 60, pearl: 'Cone-shaped zone around ejaculatory ducts at prostate base; normally T2-hypointense (beware mimicking cancer). ~5% of prostate cancers.' },
      { num: 4, name: 'Anterior Fibromuscular Stroma (AFS)', layer: 'soft', lblX: 20, lblY: 36, rxX: 20, rxY: 36, pearl: 'Non-glandular smooth muscle/fibrous band anteriorly; uniformly dark on T2W and DWI.' },
      { num: 5, name: 'Prostatic Urethra & Verumontanum', layer: 'soft', lblX: 51, lblY: 54, rxX: 51, rxY: 54, pearl: 'Central landmark separating TZ/PZ from apex to bladder neck; ejaculatory ducts enter at the verumontanum.' }
    ]
  },
  {
    id: 'sec_axillary_nodes',
    isPocketAtlas: true,
    isSectionalModule: true,
    modality: 'CT',
    section: 'Axillary Lymph Node Levels',
    plane: 'Coronal / Anterior',
    bookPage: 'Breast Imaging / CT / USG',
    title: 'Axillary Lymph Node Levels I, II, III & Rotter Nodes',
    imageRx: 'images/sectional/axillary_lymph_nodes.jpg',
    imageLbl: 'images/sectional/axillary_lymph_nodes.jpg',
    hasVerifiedPins: true,
    labels: [
      { num: 1, name: 'Level I — Lateral / Inferior', layer: 'soft', lblX: 40, lblY: 60, rxX: 40, rxY: 60, pearl: 'Located lateral and inferior to the lateral border of pectoralis minor muscle. First station for breast lymphatic drainage (sentinel nodes).' },
      { num: 2, name: 'Level II — Posterior / Deep', layer: 'soft', lblX: 52, lblY: 56, rxX: 52, rxY: 56, pearl: 'Located posterior (deep) to pectoralis minor muscle, including central axillary nodes.' },
      { num: 3, name: 'Level III — Apical / Medial', layer: 'soft', lblX: 53, lblY: 40, rxX: 53, rxY: 40, pearl: 'Located medial and superior to the medial border of pectoralis minor (infraclavicular); poorer prognosis when involved.' },
      { num: 4, name: 'Rotter Nodes (Interpectoral)', layer: 'soft', lblX: 41, lblY: 49, rxX: 41, rxY: 49, pearl: 'Small lymph node group between pectoralis major and pectoralis minor muscles.' },
      { num: 5, name: 'Pectoralis Minor Muscle (Key Landmark)', layer: 'soft', lblX: 47, lblY: 52, rxX: 47, rxY: 52, pearl: 'The single anatomical landmark dividing axillary lymph nodes into Levels I (lateral), II (deep/behind), and III (medial/superior).' }
    ]
  }
];

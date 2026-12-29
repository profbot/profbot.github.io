# Histology

Histology practice by system. Each system has questions, a naming quiz, structures to click on, look-alikes to tell apart and its slides. No build step.

## Before you make it public

Only some images are cleared for public use: the Human Protein Atlas slides (renal), and the pictures with a credit below them on the site (every system except gastrointestinal and perinatal has some). All the others come from lecture slides, handouts and textbooks. Several are marked with a copyright notice, such as Elsevier or Wolters Kluwer. A GitHub Pages site is normally public, so get permission or swap those images for open ones.

To publish only some systems, delete the other lines from `systems/registry.js` **and** delete their folders. A folder left in a public repository can still be seen.

## Put it on GitHub Pages

1. Unzip, then create a new public repository on GitHub.
2. Upload the contents of this folder, so `index.html` is at the top level. The browser takes 100 files at a time, so add one or two system folders per upload, or use GitHub Desktop to add everything at once.
3. Go to Settings, then Pages. Choose "Deploy from a branch", then `main` and `/ (root)`.

To use it on your own computer, open `index.html`.

## Add a system

1. Copy `systems/_template` to `systems/<name>` and fill in `module.js`.
2. Put each image in `img/` and a small copy in `img/t/`, both as `.webp`.
3. Add one line to `systems/registry.js`, ending with the number of questions. Update that number when you add or remove questions.

`tools/labeller.html` makes both image sizes and the code for labels. Rename the small file to match the large one, without `-small`.

## Click on it and Look-alikes

Both are optional lists in `module.js`:

- `finds`: `img`, `name`, `ask`, `note` and `spots`, which must mark **every** place on the slide that is right. Use `maybe` for places that are too unclear to count either way. When a picture has too many cells to mark them all, set `mixed` to true: marked cells of another type are wrong, and unmarked ones do not count (the third unmarked pick shows the answer). Leave `mixed` out when every right cell is marked. List the names of any larger structures the cells sit inside under `within`. `cover` hides printed text, as for the look-alikes.
- `pairs`: two sides, `a` and `b`, each with `img`, `name` and `tell`, plus a `key` that says how to separate them. A side can also have `ask` (the name with "a" or "the", for the question), `mark` (the name of a label to highlight) or `at` (shapes to highlight), `cover` (boxes over printed text) and `sys` (when the picture is in another system).

Shapes are in image pixels: `{"e": [cx, cy, rx, ry, angle]}`, `{"p": [[x, y], ...]}` for an area, or `{"l": [[x, y], ...], "width": n}` for a line.

## Saved progress

Results and unfinished quizzes are kept in the visitor's own browser (localStorage), and are not sent anywhere. Undoing an answer puts the earlier result back. "I was right" in Name it changes a result the checker got wrong. Rewording a question resets its result. Name it results are kept separately: they feed the weak labels list, but do not count towards the stats on the home page. Click on it and Look-alikes work the same way. The Stats page shows all four.

## Why it stays fast

The first page loads only the list of systems and ten small pictures. A system's data loads when you open it, and each image loads when it is needed. Extra systems do not slow the first page.

## Credits

Renal images: [Human Protein Atlas](https://www.proteinatlas.org), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped with highlights added. Uhlén M et al. Science 2015;347:1260419.

Openly licensed renal disease images. All were resized, and the ones marked were also cropped:

- Urinary casts: [Mohsenin V, J Intensive Care 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5603084/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Acute tubular necrosis: [Amadalvarez](https://commons.wikimedia.org/wiki/File:Necrosi_tubular_aguda_renal.IMG_1779.JPG), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- IgA staining: [Karamadoukis et al.](https://commons.wikimedia.org/wiki/File:Henoch-Sch%C3%B6nlein_nephritis_IgA_immunostaining.jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
- Anti-GBM disease, IgG: [Mami et al., Pan Afr Med J 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8498661/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped
- Crescentic glomerulonephritis: [Nephron](https://commons.wikimedia.org/wiki/File:Crescentic_glomerulonephritis_-_very_high_mag.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Focal segmental glomerulosclerosis: [Nephron](https://commons.wikimedia.org/wiki/File:Focal_segmental_glomerulosclerosis_-_high_mag.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), cropped
- Membranoproliferative glomerulonephritis, silver stain: [Luo et al., Front Nephrol 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13826255/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped
- Dense deposit disease, electron microscopy: [Ponticelli et al., Front Med 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10704907/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped
- Papillary necrosis: [Gaudji et al., Biomedicines 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC9855351/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped
- Polycystic kidney disease: [Nephron](https://commons.wikimedia.org/wiki/File:Polycystic_kidney_disease_--_very_low_mag.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

Respiratory images, all resized:

- Respiratory zone, diagram: [OpenStax College](https://commons.wikimedia.org/wiki/File:2309_The_Respiratory_Zone.jpg), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), labels covered
- Alveolus, diagram: [OpenStax College](https://commons.wikimedia.org/wiki/File:2310_Structures_of_the_Respiratory_Zone.jpg), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), cropped, labels covered
- Emphysema: [Nephron](https://commons.wikimedia.org/wiki/File:Emphysema_low_mag.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Bronchiectasis, gross lung: [Yale Rosen](https://commons.wikimedia.org/wiki/File:Bronchiectasis_(3705143401).jpg), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)
- Honeycomb change: [Mutleysmith](https://commons.wikimedia.org/wiki/File:Honeycomb_change.jpg), public domain
- Fibroblast focus: [Mutleysmith](https://commons.wikimedia.org/wiki/File:Fibroblast_focus.jpg), public domain
- Sarcoidosis, lymph node: [Yale Rosen](https://commons.wikimedia.org/wiki/File:Sarcoidosis_-_Lymph_node_-_non-necrotizing_granulomas_(6201134703).jpg), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)
- Asbestos bodies: [Nephron](https://commons.wikimedia.org/wiki/File:Ferruginous_body.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), cropped
- Mesothelioma: [Nephron](https://commons.wikimedia.org/wiki/File:Malignant_epithelioid_mesothelioma_-_intermed_mag.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Large cell carcinoma: [Armed Forces Institute of Pathology](https://commons.wikimedia.org/wiki/File:Large_cell_carcinoma_of_the_lung_.jpg), public domain

Cardiovascular images, all resized:

- Intercalated discs: [S. Girod, A. Becker](https://commons.wikimedia.org/wiki/File:Glanzstreifen.jpg), [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/)
- Purkinje fibres: [A. Scalese, M. Häggström](https://commons.wikimedia.org/wiki/File:Endocardium_and_subendocardium_histology.png), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), labels covered
- Purkinje fibres, unlabelled: [A. Scalese](https://commons.wikimedia.org/wiki/File:Purkinje_fibers_2.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), cropped
- Giant cell arteritis, temporal artery: [Nephron](https://commons.wikimedia.org/wiki/File:Giant_cell_arteritis_--_high_mag.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Aortic stenosis, gross: [CDC, E. P. Ewing Jr](https://commons.wikimedia.org/wiki/File:Aortic_stenosis_rheumatic,_gross_pathology_20G0014_lores.jpg), public domain
- Cardiac amyloidosis, Congo red: [Nephron](https://commons.wikimedia.org/wiki/File:Cardiac_amyloidosis_high_mag.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), cropped

Haematology images, all resized:

- Lymph node: [Ed Uthman](https://commons.wikimedia.org/wiki/File:Normal_Lymph_Node.jpg), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)
- Spleen: [Gleiberg](https://commons.wikimedia.org/wiki/File:Milz_(Mensch).jpg), [CC BY-SA 2.0 de](https://creativecommons.org/licenses/by-sa/2.0/de/), cropped, labels covered
- Thymus: [Gleiberg](https://commons.wikimedia.org/wiki/File:Thymus_(Mensch).jpg), [CC BY-SA 2.0 de](https://creativecommons.org/licenses/by-sa/2.0/de/), labels covered
- Hassall's corpuscle: [Nephron](https://commons.wikimedia.org/wiki/File:Thymic_corpuscle.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), cropped
- Normal bone marrow: [Mikael Häggström](https://commons.wikimedia.org/wiki/File:Trilineage_hematopoiesis_(original).jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- Hypersegmented neutrophil: [Ed Uthman](https://commons.wikimedia.org/wiki/File:Hypersegmented_neutrophil.jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
- Hereditary spherocytosis: [Paulo Henrique Orlandi Mourao](https://commons.wikimedia.org/wiki/File:Hereditary_Spherocytosis_smear_2010-03-17.JPG), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), cropped
- Schistocytes: [Osaro Erhabor](https://commons.wikimedia.org/wiki/File:Schistocytes.jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/), cropped
- Acute lymphoblastic leukaemia: [Animalculist](https://commons.wikimedia.org/wiki/File:Acute_lymphoblastic_leukemia.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Chronic lymphocytic leukaemia: [Mary Ann Thompson](https://commons.wikimedia.org/wiki/File:Chronic_lymphocytic_leukemia.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Smear cells: [Graham Beards](https://commons.wikimedia.org/wiki/File:Smear_cells.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Burkitt lymphoma: [Ed Uthman](https://commons.wikimedia.org/wiki/File:Burkitt_lymphoma,_H%26E.jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
- Follicular lymphoma: [Nephron](https://commons.wikimedia.org/wiki/File:Follicular_lymphoma_--_very_low_mag.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Multiple myeloma, bone marrow film: [Osaro Erhabor](https://commons.wikimedia.org/wiki/File:Plasma_Cells_in_Multiple_Myeloma_patient.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)

Images added for the look-alikes, all resized:

- Chronic pyelonephritis: [علاء](https://commons.wikimedia.org/wiki/File:Chronic_pyelonephritis_slide.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), cropped
- Chromophobe renal cell carcinoma: [Nephron](https://commons.wikimedia.org/wiki/File:Chromophobe_renal_cell_carcinoma_--_high_mag.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Papillary thyroid carcinoma: [Nephron](https://commons.wikimedia.org/wiki/File:Papillary_thyroid_carcinoma_tall_cell_var_high_mag.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Follicular thyroid carcinoma: [Nephron](https://commons.wikimedia.org/wiki/File:Follicular_thyroid_carcinoma_--_intermed_mag.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), cropped
- Adrenal gland, zones: [Jpogi](https://commons.wikimedia.org/wiki/File:Adrenal_gland_(zona_glomerulosa).JPG), public domain
- Adrenal cortical adenoma, microscopy: [S. Gupta, J. Melendez, A. Khanna](https://commons.wikimedia.org/wiki/File:Adrenocortical_adenoma_with_focal_necrosis.jpg), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped
- Iron overload, Perls stain: [Nephron](https://commons.wikimedia.org/wiki/File:Hemosiderosis_high_mag.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Complete hydatidiform mole: [KGH](https://commons.wikimedia.org/wiki/File:Hydatidiform_mole_(1)_complete_type.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Embryonal carcinoma: [Nephron](https://commons.wikimedia.org/wiki/File:Embryonal_carcinoma_high_mag.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Seminal vesicle: [Nephron](https://commons.wikimedia.org/wiki/File:Seminal_vesicle_low_mag.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), cropped
- Epididymis: [Netha Hussain](https://commons.wikimedia.org/wiki/File:Epididymis_histology.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), cropped
- Vas deferens: [Netha Hussain](https://commons.wikimedia.org/wiki/File:Vas_deferens_Histology.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), cropped
- Alveolar duct: [Jpogi](https://commons.wikimedia.org/wiki/File:Alveolar_duct2.JPG), public domain
- Thalassaemia, blood film: [SpicyMilkBoy](https://commons.wikimedia.org/wiki/File:Hemoglobin_H_disease.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Reactive lymph node follicle: [Patho](https://commons.wikimedia.org/wiki/File:Follicular_lymphatic_hyperplasia,_HE.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), cropped

Font: Courier Prime Sans, SIL Open Font License (`assets/fonts/LICENSE.md`).

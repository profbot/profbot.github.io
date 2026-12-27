# Histology

Histology practice by system. Each system has questions, a naming quiz and its slides. No build step.

## Before you make it public

Only some **renal** images are cleared for public use: the Human Protein Atlas slides, and the pictures with a credit below them on the site. The other renal images, and those in the other seven systems, come from lecture slides and textbooks. Several are marked with a copyright notice, such as Elsevier or Wolters Kluwer. A GitHub Pages site is normally public, so get permission or swap those images for open ones.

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

## Saved progress

Results and unfinished quizzes are kept in the visitor's own browser (localStorage), and are not sent anywhere. Rewording a question resets its result. Name it results are kept separately: they feed the weak labels list, but do not count towards the stats on the home page.

## Why it stays fast

The first page loads only the list of systems and eight small pictures. A system's data loads when you open it, and each image loads when it is needed. Extra systems do not slow the first page.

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

Font: Courier Prime Sans, SIL Open Font License (`assets/fonts/LICENSE.md`).

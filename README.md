# Histology

Histology practice by system. Each system has questions, a naming quiz and its slides. No build step.

## Before you make it public

Only the **renal** images are cleared for public use (Human Protein Atlas, CC BY 4.0). The images in the other seven systems come from lecture slides and textbooks. Several are marked with a copyright notice, such as Elsevier or Wolters Kluwer. A GitHub Pages site is normally public, so get permission or swap those images for open ones before you publish them.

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

Results and unfinished quizzes are kept in the visitor's own browser (localStorage), and are not sent anywhere. Rewording a question resets its result. Name it quizzes can be resumed, but do not count towards the stats.

## Why it stays fast

The first page loads only the list of systems and eight small pictures. A system's data loads when you open it, and each image loads when it is needed. Extra systems do not slow the first page.

## Credits

Renal images: [Human Protein Atlas](https://www.proteinatlas.org), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped with highlights added. Uhlén M et al. Science 2015;347:1260419.

Font: Courier Prime Sans, SIL Open Font License (`assets/fonts/LICENSE.md`).

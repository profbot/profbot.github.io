/* Copy this folder to systems/<folder>. Then add a line to systems/registry.js.
   Each image needs two files:  img/<key>.webp  and a small copy  img/t/<key>.webp */
HISTO.add({
  id: "folder-name",
  credit: "Who owns the images, and the licence.",

  // key: size in pixels, and the title shown under Slides
  images: {
    "example": { w: 1000, h: 700, title: "Example slide" }
  },

  // A card with a name is asked in Name it. A card with only a note just appears under Slides.
  // box: [left, top, width, height] in pixels. Get these from tools/labeller.html.
  cards: [
    { img: "example", ask: "What tissue is this?", name: "Answer", also: ["other accepted answer"], note: "How to recognise it." },
    { img: "example", box: [[100, 80, 160, 40]], name: "Labelled structure", also: [], note: "One line." }
  ],

  // answer counts from 0. img and mark (the name of a card to highlight) are optional.
  // cover: [[left, top, width, height]] hides printed text that gives the answer away, until it is answered.
  questions: [
    { img: "example", stem: "Short clinical stem.", lead: "What is the diagnosis?",
      options: ["A", "B", "C", "D", "E"], answer: 0, why: "Why it is right, and why the closest option is wrong." }
  ]
});

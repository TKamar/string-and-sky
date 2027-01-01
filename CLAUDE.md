# Site guide for agents

Hebrew (RTL) course site: music, numbers and the universe. Static Astro site, deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

- Site name, tagline and repo name live only in `src/data/brand.json`. The repo name is also the URL base path. After changing it run `python3 tests/make-images.py`.
- Lessons: `src/content/lessons/*.mdx`. Ids `p1`-`p6` (prep) and `u1`-`u11` (units) are used by saved progress, cards, episodes and links. Never rename them.
- Inside a lesson: `<Try>`, `<Lab ids={["keys"]} />` (one per page), `<Fig name />`, `<Formula tex />`, `<Practice>`, `<Bridge>` with `<Tag k="proven|analogy|belief" />`, `<Check q>`.
- Podcast scripts: `src/content/episodes/*.txt`. `== ` is a chapter, `[[spec | label]]` is a sound example. Specs are defined in `src/lib/sound.js`.
- Sound lab stations: `src/lib/lab.js`, pushed to the array `V`. Flashcards: `src/data/cards.js`. Keep card ids.
- Every claim about research needs a source link. Say plainly when something is an analogy or a belief. No medical promises.
- Text: plain Hebrew, short sentences, explain a term before using it. Start list items with a Hebrew word so they render right to left.
- Fonts: Karantina for display (no digits in it, they fall back to Assistant), Assistant for everything else. Colours: ultramarine `#1d33c9`, yellow `#ffd02e`, ink `#10143a`.
- Progress is stored only in the visitor's browser. No tracking, no accounts.

Check before pushing: `npm run build && npm test`. Full walkthrough: `npx astro preview --port 4321`, then `python3 tests/e2e.py` (needs Python Playwright and Chrome).

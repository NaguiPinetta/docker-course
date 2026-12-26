# Course app

The course as a local app. Each lesson is a deck of cards that carries the full lesson text, with the video
first and exercises between the cards. Runs on your computer: no account, no server, no tracking. Progress
and notes stay in your browser.

## Run it

```bash
cd app
npm install
npm run dev        # http://localhost:5173
```

## Build static files

```bash
npm run build      # writes build/, then host it with any static file server
```

Lesson videos, once they exist, are linked from `../video/l<module>-<lesson>-*/out/final.mp4`. Lessons without
a video simply have no video card.

## Course settings

Everything course-specific (title, tagline, note heading, kit name, lesson count, card help text) is in
`course.config.js`. The other files are the shared engine, copied from the System Design course; keep course
text out of them so they can later move to one engine for all courses.

## How content gets in

- `scripts/sync.mjs` (run by `dev` and `build`): copies the diagrams and the 16 labs into `static/`, links
  the videos, and lists what it found in `src/lib/generated/assets.json`. All of these are gitignored.
- `src/lib/content.js`: reads `../course/` at build time. The contents come from `SUMMARY.md`.
- `src/lib/cards.js`: turns one Markdown page into cards.
  - A `##` section becomes one or more reading cards of about 150 words, cut between paragraphs, list
    items or table rows.
  - "Try it", "Check yourself" and "Design note" get their own card types.
  - Sources go on the recap card. The video script is left out, since the video card replaces it.
- `src/lib/exercises.js`: exercises placed after the card whose text contains `after`. None yet.

## Test

```bash
npm test           # every page keeps every word; no reading card is too long
```

## Online

Every push to `main` builds this app and publishes it on GitHub Pages (`.github/workflows/pages.yml`).
The online copy has no lesson videos, because they are not kept in git. Run the app locally to see them.

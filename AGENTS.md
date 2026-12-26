# Agent notes

- Read `docs/curriculum.md` and `docs/style-guide.md` before writing any page. Copy the shape of the exemplar,
  Lesson 6.4, and its keys file.
- Every change: `docs/implementation/TASK-NN.md` before, `REPORT-NN.md` after. Take the next free number.
- English for all content. Plain language for a mixed team; no prior Docker assumed.
- The outline lives in `tools/curriculum.py`. Change it there and run `python3 tools/curriculum.py`; never edit
  `course/SUMMARY.md` or `docs/outline.md` by hand.
- Every command in a lesson is run for real on the practice service before it is written down. Never push an
  image to a registry, never sign in anywhere (`docker login`), never pull anything beyond the base images a
  lesson names.
- Docker hygiene on the owner's Mac: label everything you create `course=docker`; remove only containers you
  started; never prune, and never touch other projects' images, containers, volumes or ports.
- Practice scripts never delete anything and refuse to overwrite an existing folder.
- Never invent facts about the learner's real service. Text is original; roadmap.sh gave node names only.
- The app engine (`app/`) is a copy of the Git course's; course settings live in `app/course.config.js`. Keep
  course-specific text out of the engine files so it can become a shared engine later. The check component
  (`app/src/lib/check/`) keeps the Git course's layout and interfaces.
- Commits use the owner's GitHub no-reply address (set in this repo's local git config). Before any push the
  publish guard must pass: `bash .github/publish-guard.sh tree`.
- Videos are made later, only after the owner approves. The owner pushes, merges and publishes.
- Check: `cd app && npm test && npm run build`.

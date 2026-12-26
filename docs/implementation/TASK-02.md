# TASK-02 · Wave 1: Modules 0, 1 and 2

**Mode:** Claude coordinates; three writer agents draft one module each, Claude reviews, tests and commits.
**Go-ahead:** the owner, in chat on 2026-12-18: "Yes, resume" (after the pause for the weekly limit).

## Scope
- Module 0 · Orientation and setup (6 lessons), Module 1 · Linux and app basics for containers (6),
  Module 2 · Under the hood (5): 17 lessons in the shape of Lesson 6.4, each with a keys file, a Try it run for
  real on Docker 29.8 (macOS, Docker Desktop, arm64) and a check (local, browser, or both).
- Each module's README with its milestone, and its kit tool page: setup checklist (M0), service profile (M1),
  container-or-host debug card (M2).
- Engine additions first, by Claude, so writers never edit shared files:
  - `docker.js` `collect()`: `files` (answers saved in the practice folder), `probe` (read-only docker commands
    only, enforced) and `runs` (one-shot `--rm --network none` containers of a local image or the built one).
    Exercises without a Dockerfile now work.
  - `lint.js` validators `classify` (sort items into categories), `dockerCommand` (any docker command, with
    required words and options) and `shellScript` (entrypoint scripts: shebang, `set -e`, `exec "$@"`).
  - Unit tests for all of them.
- Practice setup scripts `practice/m00-*.sh`, `m01-*.sh`, `m02-*.sh` and solutions under `practice/solutions/`.

## Rules for writers
- Each writer owns only its module's files (lessons, README, keys, `modules/mNN.js`, its practice scripts and
  solutions, its kit page) and edits nothing shared; wanted engine changes are reported, not made.
- Docker on the owner's Mac: label everything `course=docker`, names prefixed `dk-mNN-`, host ports only in
  the module's range (M0 4410–4419, M1 4420–4429, M2 4430–4439) on 127.0.0.1, remove only what the writer
  started, never prune. Pulls only of official public images the lesson needs (lock row 31's known gap), listed
  in the report with sizes. No registry sign-in, no push.
- No `~/docker-practice` on the owner's Mac: Try it runs happen in the session scratchpad with
  `PRACTICE_ROOT` set.

## Not in scope
Modules 3 onwards, diagrams as images, videos, GitHub repo, push.

## Done when
- 17 lessons and 3 module READMEs and 3 kit pages exist and follow the style guide.
- `cd app && npm test` passes (every new local fixture against real Docker, every browser sample) and
  `npm run build` succeeds.
- One lesson per module reviewed in full by Claude; check cards of at least two lessons clicked in the preview.
- `bash .github/publish-guard.sh tree` passes; commit on `main` with the no-reply address; REPORT-02 written.

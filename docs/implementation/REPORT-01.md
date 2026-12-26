# REPORT-01 · Scaffold, engine, checks and exemplar lesson 6.4

**Status:** done, committed locally on `main`. Not pushed; no GitHub repo created.

## What was built
- **Lock matrix:** row 31 in `{ops-notes}/docs/lock-matrix.md` (repo plus Pages; no image pushed to any
  registry; local Docker use labelled `course=docker`; known gap: `docker build` pulls public base images
  anonymously). The row was first numbered 29, which collided with the API Design course's rows 29 and 30
  written at the same moment, so it was renumbered 31.
- **Outline:** `tools/curriculum.py` writes `course/SUMMARY.md` and `docs/outline.md`: 5 parts, 16 modules,
  87 lessons, a capstone, 16 kit tools. The approved proposal page said 88 lessons; its lesson list adds up to 87.
- **Docs:** `docs/curriculum.md`, `docs/style-guide.md`, `AGENTS.md`, `README.md`, `course/README.md`,
  `practice/README.md`, Module 6 README with its milestone, kit README, service container record (16 sections and
  a capstone), the Dockerfile standard page and its ready files `course/kit/files/Dockerfile` and `.dockerignore`.
- **Practice service** `practice/notes-api/`: Python standard library only. `/health`, `/notes`, `/search`;
  a build-time index step that takes about 5 s (20,000 notes, PBKDF2 on purpose) and needs no network. It stops on
  `SIGTERM` in about 0.15 s. Setup script `practice/m06-caching.sh` via `practice/lib.sh` (never deletes, refuses an
  existing folder). Solution for the tests in `practice/solutions/6.4/`.
- **Lesson 6.4 · Efficient layer caching** with keys file (11 keys), a Check it card and a local check.

## Engine changes (copied from git-github-course)
- `app/course.config.js`: Docker settings (title, tagline, 87 lessons, "Container note", storage prefix `dk`).
- `app/package.json` name; `.github/workflows/pages.yml` media URL.
- `CheckInput.svelte`: `dockerRun` is a one-line input; a card with `prefill: true` starts with its placeholder
  text in the box (the learner edits a Dockerfile instead of retyping it). Both are generic, not Docker-only.
- Check component (`app/src/lib/check/`), same layout and interfaces as the Git course's:
  - `lint.js` (new): dependency-free validators `dockerfile`, `dockerignore`, `dockerRun`. Split out of `text.js`
    so `practice/check.mjs` runs with no `npm install`.
  - `text.js`: re-exports `lint.js` and adds `compose`; keeps `yaml` and `workflow` from the Git course.
  - `docker.js` replaces `repo.js`: build, rebuild after a change in a temp copy, run on `127.0.0.1`, inspect,
    history; never pulls (stops with the `docker pull` to run), builds with `--network=none`, removes only the
    container it started.
  - `index.js` `runLocal` is async and returns `blocked` when a base image is missing.

## Deviation
The local checker is `node practice/check.mjs <lesson>`, not `python3 check.py` as the proposal said, to keep
the shared check component's layout and interfaces (brief rule). The practice service stays Python.

## Evidence (this Mac: Docker 29.8.2 Desktop, arm64, Node 22, base `python:3.15-slim-trixie`)
- `python3 tools/curriculum.py` → `16 modules, 87 lessons`.
- `cd app && npm test` → 23 tests, 23 pass, 0 skipped. That includes the real-Docker tests: the 6.4 good fixture
  passes all four checks, the bad fixture fails at least one, and no container is left behind.
- `npm run build` → "Wrote site to build", done.
- `node practice/check.mjs 6.4`: on the fresh practice state 2 of 4 pass (order and cache fail), exit 1,
  about 13 s; after the fix 4 of 4 pass.
- Lesson 6.4's Try it was run step by step in a fresh practice folder; the outputs in the lesson come from that
  run (index step about 5.4 s; after reordering, `CACHED [5/6] RUN python tools/build_index.py` and only
  `[6/6] COPY app/ app/` runs; `docker history` sizes 16.4 kB and 2.98 MB).
- Kit template Dockerfile: lints clean with `expose: 8080`, builds on notes-api, runs as `uid=10001(app)`,
  reports `healthy`, writes to its volume, and `docker stop` takes 0.16 s.
- App preview (`docker-course` in `{workspace}/.claude/launch.json`, port 4333, serving a copy of the build):
  lesson 6.4 shows 16 cards; the check card fails the starting Dockerfile with "Line 3 copies app/ before the slow
  step on line 4" and passes the reordered one.
- `bash .github/publish-guard.sh tree` → `publish-guard: ok (tree)`.
- Commit identity: `user.email` was set to the GitHub no-reply address before the first commit, so no rewrite
  was needed. `git log --format='%ae %ce' | sort -u` shows only that address.

## Left on this Mac
Images labelled `course=docker`, about 258 MB each but sharing their layers: `notes-api:caching`,
`notes-api:standard`, `dk-check:6.4`, `dk-check:6.4-rebuild`, and the `dk-check-test:6.4-*` images from the
tests. No containers are left. Practice folders are in the session scratchpad only, not in `~/docker-practice`.
Nothing was deleted; the owner can remove the images with
`docker image rm $(docker image ls -q --filter label=course=docker)` when wanted.

## Not verified
- Linux and Windows hosts, and Docker Engine without Desktop. The tests ran only on macOS arm64.
- The GitHub Pages workflow (nothing pushed).
- The other 86 lessons, their checks and the remaining 15 kit tools (TASK-02 onwards).
- Module 6's README links to lessons 6.1–6.3 and 6.5–6.7, which are not written yet.

## Next
TASK-02: Modules 0, 1 and 2, in the shape of lesson 6.4.

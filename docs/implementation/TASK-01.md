# TASK-01 · Scaffold the course, copy the engine, build the checks, write the exemplar lesson

**Mode:** Claude implements directly.

## Why
The owner approved the proposal on 2026-12-14 ("Yes, build it"):
{proposal}. Docker is the course after Git in the owner's university
(code, then CI, then an image, then a running service). The method, app and hosting follow
`{workspace}/system-design-course`; the "use it at work" milestones follow the AI Engineering course's
SPEC-022; the check component and the publish guard follow `{course-hub}/COURSE-BRIEF.md`.

## Scope
- Repo `{workspace}/docker-course` (local git, branch `main`, `user.email` = the owner's GitHub no-reply
  address). Lock-matrix row **31** (GitHub repo and Pages, public, NaguiPinetta) was written first; nothing is
  created on GitHub or pushed until the owner says so. Publish guard installed before any push.
- `tools/curriculum.py`: the outline in one place; writes `course/SUMMARY.md` and `docs/outline.md`.
  16 modules (M0–M15), 87 lessons, a capstone, 16 kit tools plus the service container record.
- `docs/curriculum.md`, `docs/style-guide.md`, `AGENTS.md`, `README.md`, `course/README.md`.
- Engine: copy of the Git course `app/` (already de-coursed into `app/course.config.js`). Course settings
  changed; engine files unchanged except where Docker needs them (listed in the REPORT).
- Check component, same layout and interfaces as the Git course reference (`app/src/lib/check/`):
  - `text.js` browser validators: `dockerfile`, `dockerignore`, `compose`, `dockerRun`, `workflow`, `yaml`;
  - `docker.js` (in place of `repo.js`): facts about a learner's image and container from `docker build`,
    `docker run`, `docker inspect` and `docker history`;
  - `modules/mNN.js` exercises with good and bad fixtures; `practice/check.mjs <lesson>` is the local checker.
    It makes no network calls itself (it refuses to build when the base image is not local), touches only
    images, containers and volumes it labels `course=docker`, and removes only the containers it started.
  - Tests: every validator unit-tested; every browser exercise's sample passes and a wrong answer fails;
    every local exercise's good fixture passes and bad fixture fails against real Docker (skipped, with a
    message, when no Docker daemon is reachable).
  - Deviation from the proposal, decided under the brief's "keep the same file layout and interfaces" rule:
    the local checker is `node practice/check.mjs`, not `python3 check.py`. The practice service stays Python.
- Practice service `practice/notes-api/`: Python standard library only (http.server, sqlite3), `/health`,
  `/notes`, a seed step that builds a search index at image build time (the slow step the caching lesson
  needs, without any network). Setup scripts `practice/mNN-<name>.sh` copy a ready-made state into
  `~/docker-practice/<name>`, never delete, refuse to overwrite.
- Kit skeleton: `course/kit/README.md`, `course/kit/container-record.md` (one section per module).
- Exemplar lesson 6.4 "Efficient layer caching" with its keys file, a browser check card (Dockerfile lint) and
  a local check (`node practice/check.mjs 6.4`), every command run for real on Docker 29.

## Not in scope
Other lessons (TASK-02 onwards, waves of three modules), diagrams as images, interactive labs (the layer-stack
lab comes with Module 6's wave), videos, creating the GitHub repo, pushing.

## Done when
- `python3 tools/curriculum.py` prints 16 modules, 87 lessons.
- `cd app && npm test` passes (including the real-Docker fixture tests on this Mac); `npm run build` succeeds.
- `node practice/check.mjs 6.4` fails on the fresh practice state and passes after the lesson's fix.
- Lesson 6.4 opens in the app as key cards with its check card working.
- `bash .github/publish-guard.sh tree` passes.

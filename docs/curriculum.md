# Curriculum (canonical)

Approved proposal (owner, 2026-12-14, "Yes, build it"): {proposal}.
The lesson list lives in `tools/curriculum.py` (it writes `course/SUMMARY.md` and [outline.md](outline.md)).
If the proposal and this file disagree, ask the owner.

## Shape
- 5 parts, 16 modules, 87 lessons, a capstone. About 20 minutes a lesson.
- Every roadmap.sh "Docker" node is covered (node names only; nothing copied or fetched).
- Each lesson: video (later), the idea, why it matters, Try it on the practice service with an automatic check,
  At work, Check yourself, Container note.
- Each module ends with a milestone that adds one tool to the work kit (`course/kit/`), most of them real files
  that land in the learner's service repository at work.

## The running example
- **Your service at work.** Every "At work" step and every milestone acts on one real service the learner's
  team runs. The course never invents facts about it.
- **The practice service** `notes-api` (`practice/notes-api/`): Python standard library only, `/health`,
  `/notes`, `/search`, and a deliberately slow index step at build time. Setup scripts in `practice/` copy it into
  `~/docker-practice/<name>` with each lesson's starting Dockerfile.
- **The working document** is the [service container record](../course/kit/container-record.md): one section per
  module, filled by the container notes, each answer marked decided, guess (?) or open.

## Checks
- In the browser (`app/src/lib/check/lint.js`, `text.js`): Dockerfile, `.dockerignore`, `docker run`, Compose and
  workflow validators.
- Local: `node practice/check.mjs <lesson>` builds, rebuilds and runs the learner's image with their Docker and
  checks size, user, ports, health, volumes and cache use. It never pulls, builds with `--network=none`, and
  removes only the containers it started.

## Defaults (owner can change any)
1. Learners: the same mixed team, after the Git course; no prior Docker or Linux assumed.
2. 16 modules (kept rather than folding the CLI module into Running containers).
3. Practice service in Python, standard library only. The local checker is Node (`check.mjs`), to keep the
   shared check component's layout across courses (deviation from the proposal's `check.py`, see TASK-01).
4. Language: English. Videos: later, after a separate owner approval; proposed style terminal plus an animated
   layer stack.
5. Hosting: public repo NaguiPinetta/docker-course and GitHub Pages (lock-matrix row 31); nothing pushed until
   the owner says so. Publish guard installed before the first push.

## Production waves
| TASK | Modules |
|---|---|
| 01 | Scaffold, engine, checks, exemplar lesson 6.4 |
| 02 | M0, M1, M2 |
| 03 | M3, M4, M5 |
| 04 | M6, M7, M8 |
| 05 | M9, M10, M11 |
| 06 | M12, M13, M14, M15, capstone |

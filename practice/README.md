# Practice service and checker

Every "Try it" happens in `~/docker-practice/`, a folder only for practice. Breaking things there costs nothing.

## The practice service

[`notes-api/`](notes-api/README.md) is a tiny notes API in Python, standard library only. It needs no package
installs, so once its base image is on your computer every build works offline. Its build has one slow step on
purpose (building a search index), so you can see what the build cache saves.

## Setup scripts

A lesson that needs a ready-made state gives you a script. It copies the service into a new folder with that
lesson's starting Dockerfile:

```bash
bash ~/docker-course/practice/m06-caching.sh
```

- Each script makes `~/docker-practice/<name>` and tells you its path.
- It refuses to run if that folder already exists, so earlier work is never overwritten. Rename the old folder,
  or set another root: `PRACTICE_ROOT=~/docker-practice/round2 bash ~/docker-course/practice/<script>.sh`.
- Scripts never delete anything and never run Docker: you run every docker command yourself.

## Check your work

After a Try it, run the checker for that lesson:

```bash
node ~/docker-course/practice/check.mjs 6.4
node ~/docker-course/practice/check.mjs --list
```

It uses your Docker to build the folder, rebuild it after a small change in a throwaway copy, start a container
and ask it for `/health`, then says which steps are done and what to redo.

- **Offline.** It never downloads an image. When a base image is missing it stops and tells you the one
  `docker pull` to run. Builds run with `--network=none`, except in Lesson 1.3, where the build installs a
  package with `apt-get` and needs the network. Lessons 7.4 (one `pip freeze` step), 7.5 and 7.6 also need
  the network for the Trivy image, its database and `pip`; the checks themselves stay offline.
  Lessons 11.1–11.4 build a dev stage that installs `debugpy` with `pip` once, which needs the network.
- **Tidy.** Images it builds are tagged `dk-check:<lesson>` and labelled `course=docker`. The container it starts
  is removed when it finishes. It removes nothing else.
- **Needs** Node 18 or later and Docker running. Use `--dir <folder>` to check another folder.

## Scripts

| Script | Builds | Used in |
|---|---|---|
| `m00-first-run.sh` | `~/docker-practice/first-run`: notes-api with a first simple Dockerfile (pinned base, `LABEL course=docker`) | Lesson 0.6 |
| `m01-shell.sh` | `~/docker-practice/shell`: a plain copy of notes-api to explore with shell commands | Lesson 1.1 |
| `m01-entrypoint.sh` | `~/docker-practice/entrypoint`: notes-api with an entrypoint script that has no `set -e` and no `exec` | Lesson 1.2 |
| `m01-packages.sh` | `~/docker-practice/packages`: notes-api installing sqlite3 with a separate `apt-get update` and no cleanup | Lesson 1.3 |
| `m01-users.sh` | `~/docker-practice/users`: notes-api with `USER 10001` but no user and no `/data` it may write | Lesson 1.4 |
| `m01-runtime.sh` | `~/docker-practice/runtime`: a plain copy of notes-api to inspect its runtime and imports | Lesson 1.5 |
| `m01-profile.sh` | `~/docker-practice/profile`: notes-api with its Dockerfile and an empty `profile.md` to fill in | Lesson 1.6 |
| `m02-hood.sh` | `~/docker-practice/hood`: notes-api for Module 2's experiments and saved answers, with a Dockerfile that writes a 50 MB file in one RUN and deletes it in the next | Lessons 2.1–2.5 |
| `m03-run.sh` | `~/docker-practice/run`: notes-api with an ordered, non-root Dockerfile, a `.dockerignore` and a one-line `run.sh` that Module 3 grows into the service's documented run command | Lessons 3.1–3.6 |
| `m04-images.sh` | `~/docker-practice/images`: notes-api with `trust.md` and `reading.md` to fill in and `scripts/report.sh`, a script that needs bash 4 or later | Lessons 4.1–4.5 |
| `m05-data.sh` | `~/docker-practice/persist`: notes-api with the Lesson 1.4 Dockerfile (app user 10001 owns `/data`, no `VOLUME`) for Module 5's data experiments and saved answers | Lessons 5.1–5.5 |
| `m06-first.sh` | `~/docker-practice/first`: notes-api with a Dockerfile that has only the base image | Lesson 6.1 |
| `m06-instructions.sh` | `~/docker-practice/instructions`: notes-api with a working Dockerfile without settings, labels or a non-root user, and a small tar file | Lesson 6.2 |
| `m06-context.sh` | `~/docker-practice/context`: notes-api beside a fake `.env`, a 20 MB scratch file and a fake `.git`, with no `.dockerignore` | Lesson 6.3 |
| `m06-caching.sh` | `~/docker-practice/caching`: notes-api with a Dockerfile that copies everything before the slow index step | Lesson 6.4 |
| `m06-stages.sh` | `~/docker-practice/stages`: notes-api with a single-stage Dockerfile that keeps the index builder and seed data | Lesson 6.5 |
| `m06-signals.sh` | `~/docker-practice/signals`: notes-api with a shell-form CMD that ignores `docker stop` | Lesson 6.6 |
| `m06-health.sh` | `~/docker-practice/health`: notes-api with no health check | Lesson 6.7 |
| `m07-size.sh` | `~/docker-practice/size`: notes-api with a 40 MB download deleted in a later layer | Lesson 7.1 |
| `m07-nonroot.sh` | `~/docker-practice/nonroot`: notes-api running as root | Lesson 7.2 |
| `m07-secrets.sh` | `~/docker-practice/secrets`: leaks a fake token (made at run time) through ARG, ENV and a copied `.env` | Lesson 7.3 |
| `m07-pinning.sh` | `~/docker-practice/pinning`: tag-only base and a loose `requirements.txt` | Lesson 7.4 |
| `m07-scan.sh` | `~/docker-practice/scan`: non-root notes-api, ready to scan with Trivy | Lesson 7.5 |
| `m07-sbom.sh` | `~/docker-practice/sbom`: non-root notes-api plus `Dockerfile.tiny`, ready for an SBOM and provenance | Lesson 7.6 |
| `m08-cli.sh` | `~/docker-practice/cli`: notes-api with the Lesson 1.4 Dockerfile, for the CLI experiments and saved output | Lesson 8.1–8.5 |
| `m09-net.sh` | `~/docker-practice/net`: notes-api with the non-root Dockerfile, for the networking experiments | Lessons 9.1–9.4 |
| `m09-debug.sh` | `~/docker-practice/debug`: notes-api with a built-in fault (listens on `127.0.0.1` only) | Lesson 9.5 |
| `m10-compose.sh` | `~/docker-practice/compose`: notes-api with a non-root Dockerfile, `.dockerignore`, `notes.env`, `db.env.example`, `.gitignore` and the Module 3 `run.sh` | Lessons 10.1–10.6 |
| `m11-devloop.sh` | `~/docker-practice/devloop`: notes-api with a dev/test/runtime Dockerfile, `compose.yaml`, `compose.override.yaml`, unit tests and two helper scripts | Lessons 11.1–11.5 |
| `m12-registry.sh` | `~/docker-practice/registry`: notes-api to tag, push to a local registry and pull by digest, plus `Dockerfile.cross` (needs the network) | Lessons 12.1–12.5 |
| `m13-harden.sh` | `~/docker-practice/harden`: notes-api with a non-root Dockerfile (and a setuid test file), `tools/caps.py`, a Compose file with api and db, and `out/` | Lessons 13.1–13.5 |
| `m14-ci.sh` | `~/docker-practice/ci`: notes-api with a Dockerfile, `ci.sh` (the CI steps, run locally), `.github/workflows/` and `out/` | Lessons 14.1–14.5 |
| `m15-deploy.sh` | `~/docker-practice/deploy`: notes-api ready to deploy by digest, replace and describe for other platforms | Lessons 15.1–15.5 |

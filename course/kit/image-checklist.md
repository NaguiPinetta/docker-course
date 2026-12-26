# Image checklist

Is our image small, safe to run and safe to keep? Module 7 builds this checklist. Use it for the image your
service runs in production, and again whenever the base image, the Dockerfile or the release process changes. Keep
the filled checklist with your service's [service container record](container-record.md): its answers fill
section 7.

Fill one copy per image. Every row says how to find out and which lesson explains it. Mark each answer
**decided**, **guess (?)** or **open**, and put a name next to every open one. The example column is the course's
practice service, `notes-api`, as measured on Docker Desktop (Apple silicon) on 2026-12-18; your answers will
differ, and the example's sizes, digests and scan numbers are only true for that day.

**Image:** _name and tag_ · **Used for:** _what it runs_ · **Checked by:** _name, date_

## Part 1 · Base and size (Lesson 7.1)

| # | Question | How to find out | Example: notes-api | Our answer | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 1 | Which base image, and which family (full, slim, Alpine, minimal)? | The first `FROM` line | `python:3.15-slim-trixie`, slim | | |
| 2 | How big is the image today, and how big could it be? | `docker image ls yourservice` (DISK USAGE and CONTENT SIZE) | about 258 MB on disk (compare DISK USAGE only; the base alone is about 256 MB) | | |
| 3 | Which layers are the largest, and can you explain each? | `docker history yourservice:tag` | the base; the index step is about 3 MB | | |
| 4 | Does any `RUN` delete what an earlier `RUN` made? | Read the Dockerfile | no; the download, use and delete share one `RUN` | | |
| 5 | Is the base maintained: publisher, last rebuild, support date of its operating system? | The image's page; the operating system's release page | Docker Official Image; Debian release pages (date to be read on the day) | | |

## Part 2 · User and secrets (Lessons 7.2 and 7.3)

| # | Question | How to find out | Example: notes-api | Our answer | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 6 | Which user does the image run as? | `docker image inspect --format '{{json .Config.User}}' yourservice:tag` | `"10001"` | | |
| 7 | Which folders may that user write, and is the code read-only to it? | `docker run --rm --entrypoint sh yourservice:tag -c 'ls -ld /data /srv/app'` | `/data` owned by `app`; code owned by root | | |
| 8 | Is any secret in `ENV`, `ARG` or a layer? | `docker history --no-trunc` and `docker image inspect --format '{{json .Config.Env}}'` | none | | |
| 9 | Do `.dockerignore` and `COPY` keep `.env`, key files and credentials out? | Read both files | `.env` ignored; only `app/` copied | | |
| 10 | How do the build and the running service get their secrets? | The Dockerfile (`RUN --mount=type=secret`), the run command or Compose file | build secret; `--env-file` at run time (safer ways in Lesson 13.4) | | |

## Part 3 · Pins (Lesson 7.4)

| # | Question | How to find out | Example: notes-api | Our answer | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 11 | Is the base pinned by tag and digest? | The `FROM` line | `python:3.15-slim-trixie@sha256:b70a…` | | |
| 12 | Are dependencies pinned, with a lock file, and does the Dockerfile install from it? | The dependency file; `npm ci`, `pip install -r` | `requirements.txt` with `==` from `pip freeze` | | |
| 13 | Who moves the pins forward, how often, and in what kind of change? | Ask the team; look for an update bot | open | | |

## Part 4 · Scan, SBOM and provenance (Lessons 7.5 and 7.6)

| # | Question | How to find out | Example: notes-api | Our answer | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 14 | Which scanner do we use, which version, and when did we last scan? | Your CI; or Lesson 7.5, step 3 | Trivy 0.77.0, 2026-12-18 | | |
| 15 | How many HIGH and CRITICAL findings, and how many have a fix? | `trivy convert --format table --severity HIGH,CRITICAL scan.json` and `--ignore-unfixed` | 52 and 3 | | |
| 16 | What did we decide for each one: fix, wait or accept? Where is it written, with reason and date? | `.trivyignore` or the team's tracker | one accepted, with reason and review date | | |
| 17 | What blocks a release? | The team's rule; Lesson 14.3 puts it in CI | open | | |
| 18 | Is there an SBOM and provenance for each release, made by which tool, kept where, and does any build argument hold anything private? | `docker buildx build --sbom=true --provenance=mode=max --output type=local,dest=out .` | SPDX from BuildKit (116 packages) and CycloneDX from Trivy (108) | | |

## Part 5 · Verdict

| Question | Our answer | Decided, guess (?) or open |
|---|---|---|
| Do we ship this image, ship it with conditions (which), or fix it first? | | |
| Who checks it again, and when (for example at each base update or release)? | | |

## Done when

The same checks as the [Module 7 milestone](../modules/m07-image-size-and-security/README.md#milestone-use-it-at-work).

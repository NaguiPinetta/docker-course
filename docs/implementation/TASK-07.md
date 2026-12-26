# TASK-07 · Wave 5 (last): Modules 12, 13, 14 and 15

**Mode:** Claude (Opus) plans and reviews; four Sonnet writer agents draft one module each; an independent Opus
review reads the Sonnet work before the commit.
**Go-ahead:** the master session, relaying the owner (limits doubled and reset, "lets go"): "Start Modules 12–15
now, in waves until the course is complete … Pause only if you hit an actual limit error or the card shows weekly
at 95% or more." Usage at start: 5-hour 13%, weekly card 87%.

## Scope
- Module 12 · Container registries: 5 lessons, README, kit `tagging-policy.md` (record section 12).
- Module 13 · Container security at runtime: 5 lessons, README, kit `runtime-baseline.md` with the security keys
  as a ready fragment (e.g. `course/kit/files/compose.security.yaml`).
- Module 14 · Continuous integration: 5 lessons, README, kit `ci-image-workflow.md` with the ready file
  `course/kit/files/.github/workflows/image.yml`.
- Module 15 · Deploying containers: 5 lessons, README, kit `deploy-decision.md` (record section 15).
- 20 lessons in the shape of Lesson 6.4; a local check and a browser card for every Try it.
- After the wave, the course is complete: Claude checks that every kit link in `course/kit/README.md` and every
  module README opens.

## Rules for writers (TASK-06's rules apply in full; read it)
- Own files only; no shared engine edits (wishes go in the report); no `practice/README.md` or `.publish-allow`.
- Names `dk-mNN-`, label `course=docker`, ports on 127.0.0.1 only (M12 4530–4539, M13 4540–4549,
  M14 4550–4559, M15 4560–4569). Remove everything you start. Never an unfiltered prune.
- **Registries:** never sign in to or push to any outside registry (Docker Hub, GHCR, ECR, …) and never run
  `docker login`. Pushing is practised against a local `registry:3` (pinned) container published on 127.0.0.1,
  which the writer removes with its volume. Facts about outside registries (rate limits, auth, retention) are from
  their docs, dated.
- **buildx:** a builder you create is named `dk-mNN-…` and removed (`docker buildx rm`); never change the default
  builder. QEMU/binfmt installs are not allowed; multi-platform builds use what Docker Desktop already provides.
- **Do not change Docker or system settings:** no `docker swarm init`, no enabling Docker Desktop's Kubernetes, no
  rootless install, no daemon.json edits. Swarm, Kubernetes, Nomad and rootless mode are taught from their docs
  (dated) and with file checks (manifests, stack files) rather than by running them here.
- **CI:** workflow files are checked with the `workflow` validator and local checks; nothing is pushed to GitHub and
  no Actions run. Actions referenced are pinned to a full commit SHA or a version tag as the lesson teaches; facts
  about GitHub Actions are from GitHub's docs, dated. No real tokens; secrets appear only as `${{ secrets.NAME }}`.
- Every browser card rejects the mistake its lesson warns about (`wrongs`), and accepts other right forms
  (`alsoOk`). Hint step numbers match the lesson. Figures in prose match the lesson's tables. Sections 1–6 at most
  1,400 words; video scripts 350–550 words (style guide). Test fixtures that need a fake secret build it at run time (gitleaks).

## Done when
- 20 lessons, 4 READMEs, 4 kit pages with ready files; `cd app && npm test` and `npm run build` pass with Docker.
- Independent Opus review, findings fixed; two check cards clicked in the preview; no broken kit or module links.
- No course containers, volumes, networks, builders or registries left; publish guard passes; commit; REPORT-07.

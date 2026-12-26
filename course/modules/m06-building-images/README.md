# Module 6 · Building images

This module turns a folder of code into an image you control: writing a Dockerfile, what each instruction does, keeping the build context small, ordering steps so rebuilds are fast, separating build and run stages, letting `docker stop` stop the service cleanly, and telling Docker how to check that the service is healthy.

| | Page | Time |
|---|---|---|
| 6.1 | [Your first Dockerfile](6-1-your-first-dockerfile.md) | 20 min |
| 6.2 | [The Dockerfile instructions](6-2-the-dockerfile-instructions.md) | 25 min |
| 6.3 | [Build context and .dockerignore](6-3-build-context-and-dockerignore.md) | 20 min |
| 6.4 | [Efficient layer caching](6-4-efficient-layer-caching.md) | 20 min |
| 6.5 | [Multi-stage builds](6-5-multi-stage-builds.md) | 25 min |
| 6.6 | [ENTRYPOINT, CMD and signals](6-6-entrypoint-cmd-and-signals.md) | 20 min |
| 6.7 | [Health checks](6-7-health-checks.md) | 20 min |

**By the end of this module** you can write a Dockerfile for your service from a blank page, keep secrets and junk out of the build with a `.dockerignore`, order the steps so a code change rebuilds in seconds, split build tools from the image that runs, make `docker stop` stop the service cleanly, and add a health check Docker can act on.

**Adds to the work kit:** the [Dockerfile standard and template](../../kit/dockerfile-standard.md).

## Milestone: use it at work

- **At work you can now:** build your service's image from a Dockerfile your team can read, rebuild it quickly, and know it stops and reports its health properly.
- **Tool:** [Dockerfile standard and template](../../kit/dockerfile-standard.md), copied into your service repo as `Dockerfile` and `.dockerignore`, then adapted to your stack.
- **Record section:** 6, which now holds the slowest build step and today's rebuild time, the base image, and which rules of the standard you follow or skip, and why.
- **Done when:**
  - [ ] The service repo has a `Dockerfile` and a `.dockerignore` that follow the standard, or list their exceptions in a comment.
  - [ ] A one-line code change rebuilds without rerunning the dependency install (the build log shows it `CACHED`).
  - [ ] `docker stop -t 10` stops the container at once and it exits with code 0, not 137 (`docker inspect --format '{{.State.ExitCode}}' <container>`).
  - [ ] `docker inspect --format '{{.State.Health.Status}}' <container>` says `healthy` a few seconds after start.
  - [ ] The Dockerfile passes the Check it card of Lesson 6.4, or each warning has an agreed reason.

**Team session (optional, about an hour):** put the service's current Dockerfile on a shared screen and walk it top to bottom against the standard. Time a cold build and a one-line rebuild before and after reordering, and agree which exceptions to keep.

# Module 3 · Running containers

How to start, watch, stop and keep a container running the way you mean to: the everyday options of `docker run`, ports and settings, the three ways a container meets your terminal, logs and `exec`, restart policies and resource limits. The module ends with one documented command that runs your service.

| | Page | Time |
|---|---|---|
| 3.1 | [docker run: the core flags](3-1-docker-run-the-core-flags.md) | 20 min |
| 3.2 | [Ports, environment variables and names](3-2-ports-environment-variables-and-names.md) | 20 min |
| 3.3 | [Foreground, detached and interactive](3-3-foreground-detached-and-interactive.md) | 20 min |
| 3.4 | [Logs, exec and attach](3-4-logs-exec-and-attach.md) | 20 min |
| 3.5 | [Lifecycle and restart policies](3-5-lifecycle-and-restart-policies.md) | 25 min |
| 3.6 | [Resource limits](3-6-resource-limits.md) | 25 min |

**By the end of this module** you can write a `docker run` command with every option in the right place, publish a port on your own computer only and pass settings from an env file, choose between foreground, detached and interactive runs, read a container's log and work inside it without stopping it, pick a restart policy and say how your service stops, and set memory, CPU and process limits from measurements.

**Adds to the work kit:** the [run recipe for your service](../../kit/run-recipe.md).

## Milestone: use it at work

- **At work you can now:** start your service in a container with one documented command that a colleague can run and understand without asking you.
- **Tool:** [Run recipe for your service](../../kit/run-recipe.md), copied into your service repo as `docs/run.md`.
- **Record section:** 3, which now holds the documented run command, the restart policy and why, and the resource limits with the measurements behind them.
- **Done when:**
  - [ ] `docs/run.md` holds one `docker run` command, and every option in it has a line saying what it does and why.
  - [ ] Every published port starts with an address, and the inside port matches the port the service listens on.
  - [ ] Settings come from an env file or `-e`, and no secret value is written in the file or the command.
  - [ ] The restart policy and the memory, CPU and process limits are set, each with the reason or measurement next to it.
  - [ ] A colleague who did not write it starts the service from `docs/run.md` alone, gets an answer from its health address, and removes it again.

**Team session (optional, about an hour):** one person shares a screen and starts the service from the draft `docs/run.md` while the others read along. Stop at every option and ask "why is this here?"; delete what nobody can justify, mark the rest decided, guess or open, and run `docker stats` for a few minutes of real use to agree the limits.

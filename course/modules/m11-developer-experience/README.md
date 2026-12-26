# Module 11 · Developer experience

A container is a good place to run a service. Is it a good place to work on one? This module builds the developer loop on top of the Compose file from Module 10: code changes that arrive in a second, a debugger attached to the running service, tests that run the same way everywhere, a shared dev container, and an honest look at when to leave the host alone.

| | Page | Time |
|---|---|---|
| 11.1 | [Hot reloading with Compose watch](11-1-hot-reloading-with-compose-watch.md) | 20 min |
| 11.2 | [Debuggers in a container](11-2-debuggers-in-a-container.md) | 20 min |
| 11.3 | [Running tests in containers](11-3-running-tests-in-containers.md) | 15 min |
| 11.4 | [Dev containers](11-4-dev-containers.md) | 20 min |
| 11.5 | [When not to containerise the dev loop](11-5-when-not-to-containerise-the-dev-loop.md) | 15 min |

**By the end of this module** you can pick the right Compose watch action for each folder of your service, attach a debugger to a container with its port bound to `127.0.0.1`, run your tests in a container and use the exit code, read and write a small `devcontainer.json`, and decide with a measured number which parts of your dev loop belong in containers.

**Adds to the work kit:** the [dev override and dev container](../../kit/dev-setup.md).

## Milestone: use it at work

- **At work you can now:** start your service for development with one command, with changes arriving by watch, a debugger on a local-only port and a one-command test run, and say which parts of the loop stay on the host.
- **Tool:** [Dev override and dev container](../../kit/dev-setup.md), copied into your service repo as [`compose.override.yaml`](../../kit/files/compose.override.yaml) and [`.devcontainer/devcontainer.json`](../../kit/files/.devcontainer/devcontainer.json).
- **Record section:** 11, which now holds the watch action for each folder, how the team debugs and tests in a container, and which parts of the loop run on the host.
- **Done when:**
  - [ ] `docker compose up --watch` starts the service, and a one-line code change reaches it without a manual rebuild. The seconds it took are written down.
  - [ ] Every published debug or admin port in the Compose files starts with `127.0.0.1`, and the debugger is installed only in the development stage.
  - [ ] One command runs the tests in a container and returns a non-zero exit code when a test fails; the test code is not in the image that ships.
  - [ ] No file in the override or dev container holds a real password or token, and the production `compose.yaml` works without them.

**Team session (optional, about an hour):** pair up, and let one person who has never run the service follow the kit page from a clean clone, with the other watching and taking notes. Count the minutes from clone to a passing test run and to a hit breakpoint. Fix what slowed them down, in the override file, and discuss which parts of the loop the team wants on the host.

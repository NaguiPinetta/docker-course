# Dev override and dev container

How do we work on this service in containers, day to day, without opening anything to the network and without
shipping development tools? Module 11 builds this tool. It lands in your service repository as
`compose.override.yaml` and `.devcontainer/devcontainer.json`, and fills section 11 of the
[service container record](container-record.md).

The ready files are [`files/compose.override.yaml`](files/compose.override.yaml) and
[`files/.devcontainer/devcontainer.json`](files/.devcontainer/devcontainer.json), written for the practice
service (Python, service `api`). Keep the shape and the rules; swap names, paths and commands for your stack.
They expect a Dockerfile with `dev` and `test` stages like the one Lesson 11.2 and Lesson 11.3 use, and the
production `compose.yaml` from [Module 10](../modules/m10-docker-compose/README.md).

## What to change

| # | Change | Where | Lesson |
|---|---|---|---|
| 1 | Rename `api` to your service name from `compose.yaml`. | override file | 10.5 |
| 2 | Set one watch rule per folder: `sync` (reloads itself), `sync+restart` (read at start-up) or `rebuild` (the image builds from it). Dependency files are `rebuild`. | override file | 11.1 |
| 3 | Swap the debug command for your language's debug server, listening on `0.0.0.0` inside, with the port published as `127.0.0.1:<port>:<port>`. | override file | 11.2 |
| 4 | Put the debugger and test tools in `dev` and `test` stages, never in the final stage. | Dockerfile | 11.2, 11.3 |
| 5 | Set the test command of your stack in the `test` stage. | Dockerfile | 11.3 |
| 6 | The folder name comes from `${localWorkspaceFolderBasename}`, so it follows your repository. Change the ports to ones that are free on your team's machines, kept on `127.0.0.1`. | devcontainer.json | 11.4 |
| 7 | Keep `remoteUser` a non-root user that exists in the image, with a home folder in the `dev` stage (`useradd --create-home`, or `mkdir` and `chown`). | devcontainer.json | 11.4 |

## The rules

| # | Rule | Why | Lesson | Our answer: follow, or exception and reason | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 1 | Development settings live in `compose.override.yaml`; production and CI run `compose.yaml` alone. | Production never sees the debugger or the watch rules. | 10.5 | | |
| 2 | Every watch path has an action chosen by what the container does with the file; installed dependencies are never synced. | A wrong action fails quietly. | 11.1 | | |
| 3 | Every published debug or admin port starts with `127.0.0.1`. | The debug port has no password. | 11.2 | | |
| 4 | The debugger and the tests are in their own Dockerfile stages, not in the image that ships. | Smaller image, no door into production. | 11.2, 11.3 | | |
| 5 | One command runs the tests in a container and its exit code decides pass or fail; the command uses `--build`. | CI and laptops agree; changed code is tested. | 11.3 | | |
| 6 | No real password or token is written in the override or the dev container file. | Anyone with the repository can read them. | 7.3 | | |
| 7 | The dev container runs as a non-root user and publishes ports on `127.0.0.1`. | Same rules as for any container. | 11.4 | | |
| 8 | Something builds and starts the real image on every change (CI at least). | The image that ships is tested. | 11.5 | | |

## Check it

- Paste the compose file into the Check it cards of Lessons 11.1 and 11.2: they flag secrets written in the file,
  a debug port without `127.0.0.1` and watch rules that copy what the image builds from.
- `docker compose config --format json` shows every port with its `host_ip`: none of the debug or admin ports may
  lack `127.0.0.1`.
- `docker compose -f compose.yaml run --rm --no-deps <service> python -c "import debugpy"` fails with
  `No module named 'debugpy'`: the shipped stage has no debugger (swap the command for your language).
- `docker compose run --rm --build test; echo $?` prints `0` on a good tree and `1` after you break a test.

## Done when

The same checks as the [Module 11 milestone](../modules/m11-developer-experience/README.md#milestone-use-it-at-work).

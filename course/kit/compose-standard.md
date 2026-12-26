# Compose file for local development

How does our team start a service and its neighbours on a laptop, the same way every time? Module 10 builds this
tool. It lands in your service repository as `compose.yaml` (with an env file kept out of Git and an example
committed), and fills section 10 of the [service container record](container-record.md).

The ready-to-copy file is [`files/compose.yaml`](files/compose.yaml), written for the practice service
(notes-api and a PostgreSQL database), with its settings in [`files/notes.env`](files/notes.env) and
[`files/db.env.example`](files/db.env.example). Keep the shape and the rules; swap the images, ports and
commands for your service. The run recipe of [Module 3](run-recipe.md) turns into the `api` service, and the
[Dockerfile standard](dockerfile-standard.md) builds its image.

## The rules

| # | Rule | Why | Lesson | Our answer: follow, or exception and reason | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 1 | The file is `compose.yaml`, with no `version:` line, and a `name:` for the project. | Same project name on every laptop; no obsolete keys. | 10.1 | | |
| 2 | Every image has a tag that is not `latest`; a service we build also names its image. | The same input gives the same result. | 10.1, 4.2 | | |
| 3 | Every service, volume and network has the team's label (`labels:`). The default network is labelled (`networks: default: labels:`) or replaced by a declared, labelled one. | Cleanup finds exactly our objects and nothing else. | 10.3, 8.5 | | |
| 4 | Every published port starts with `127.0.0.1:` and is written in quotes. | Nothing on the network can reach a laptop's containers. | 10.2 | | |
| 5 | No password, token or key in `compose.yaml`: secrets live in an env file that is in `.gitignore`; `*.env.example` with fake values is committed. | Anyone with the repository can read the Compose file, forever. | 10.2 | | |
| 6 | Settings come from `env_file:` or `${NAME:-default}`, never by editing the file for one machine. | One file works on every laptop. | 10.2 | | |
| 7 | Data that must survive lives in a named volume that is declared at the top level. The database volume is at `/var/lib/postgresql` for the current PostgreSQL image. | `down` keeps the data; the path matches the image. | 10.3, 4.3 | | |
| 8 | Services find each other by service name on a network we declared, with the container port. | No fixed IP addresses or container names. | 10.3 | | |
| 9 | Every service that others wait for has a `healthcheck:` that tests the thing that matters; waiting services use `depends_on` with `condition: service_healthy`. | Ready, not only started. | 10.4, 6.7 | | |
| 10 | `$$` for a dollar sign meant for the container's shell. | Compose does not fill it in from your computer. | 10.4 | | |
| 11 | Optional services (clients, seed jobs, debug tools) have `profiles:`. | They do not run unless asked. | 10.5 | | |
| 12 | The base file holds what is true everywhere. Differences live in an override file, named with `-f` or merged as `compose.override.yaml`; check the result with `docker compose config`. | One base, several set-ups; no surprises. | 10.5 | | |
| 13 | The README says how to start (`docker compose up -d --wait`), look, log and clean up, and what `down -v` deletes. | A new colleague starts without asking. | 10.6 | | |

## Check it

- The cards of Lessons 10.1 to 10.4 check the exercise of their own lesson (for example ports on `127.0.0.1`,
  labels, pinned tags, or a healthy wait), and only what that exercise asks for. They are not a review of your
  whole file: go through the rules above yourself, line by line. What a card cannot judge for your service is
  the part that matters most: your ports, your volume paths and your health check.
- `docker compose config --quiet` prints nothing when the file is valid. Read `docker compose config` once from
  top to bottom, and look for any `host_ip` that is not `127.0.0.1`. Do not paste its output anywhere: it shows
  the values of env files.
- `docker compose up -d --wait`, open the service, then `docker compose down -v`: nothing of the project is left
  (`docker ps -a --filter label=com.docker.compose.project=<name>` prints nothing).

## Done when

The same checks as the [Module 10 milestone](../modules/m10-docker-compose/README.md#milestone-use-it-at-work).

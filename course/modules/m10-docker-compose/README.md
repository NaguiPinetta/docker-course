# Module 10 · Docker Compose

A real service is rarely one container. Compose writes down how the containers, their ports, settings, storage and start order fit together in one file, so everybody starts the same thing with one command.

| | Page | Time |
|---|---|---|
| 10.1 | [The Compose file](10-1-the-compose-file.md) | 20 min |
| 10.2 | [Services, ports and env files](10-2-services-ports-and-env-files.md) | 20 min |
| 10.3 | [Volumes and networks in Compose](10-3-volumes-and-networks-in-compose.md) | 20 min |
| 10.4 | [Start order with health checks](10-4-start-order-with-health-checks.md) | 20 min |
| 10.5 | [Profiles and override files](10-5-profiles-and-override-files.md) | 20 min |
| 10.6 | [docker compose, day to day](10-6-docker-compose-day-to-day.md) | 20 min |

**By the end of this module** you can turn a `docker run` command into a `compose.yaml`; run an application with a database next to it; keep passwords in an env file that stays out of Git; give volumes and a network their own labelled place in the file; make a service wait until its database is healthy; keep optional tools behind a profile and merge a second file on top; and start, change and clean up the whole project with a few commands.

**Adds to the work kit:** the [Compose file for local development](../../kit/compose-standard.md).

## Milestone: use it at work

- **At work you can now:** start your service and what it needs on a laptop with one command, and say what every line of the file does.
- **Tool:** [Compose file for local development](../../kit/compose-standard.md), copied into your service repository as `compose.yaml` (with the ready file [`compose.yaml`](../../kit/files/compose.yaml) as the starting point).
- **Record section:** 10, which now holds the project name, the services and what each needs, the ports on 127.0.0.1, where the secrets live, and what `down -v` deletes.
- **Done when:**
  - [ ] `compose.yaml` is in the repository, has a `name:`, and `docker compose config --quiet` passes on a clean clone.
  - [ ] Every published port starts with `127.0.0.1:`, and no password, token or key is written in the file; the env file with real values is in `.gitignore` and an example with fake values is committed.
  - [ ] Every service, volume and network carries the agreed label, and every image has a tag that is not `latest`.
  - [ ] Every service that others wait for has a health check, and the waiting services use `condition: service_healthy`; `docker compose up -d --wait` succeeds from nothing.
  - [ ] The README says what `docker compose down -v` deletes, and you ran it once on a test copy.

**Team session (optional, about an hour):** on a laptop with a clean clone of your service, follow only the README: copy the example env file, run `docker compose up -d --wait`, open the service, then `docker compose down -v`. Write down every step where someone had to ask a question, and fix the file or the README for each. Then compare `docker compose config` of two laptops: it should be the same, except for paths.

# Run recipe for your service

How do we run our service in a container, and why with exactly those options? Module 3 builds this tool. It
lands in your service repository as `docs/run.md`: one documented `docker run` command with every option
explained, plus how to check, watch, stop and remove it. It fills section 3 of the
[service container record](container-record.md).

The ready-to-copy file is [`files/docs/run.md`](files/docs/run.md), filled in for the practice service,
notes-api, as it stands at the end of Lesson 3.6. Keep its shape; replace every value with your service's own,
and mark each line decided, guess (?) or open.

## Fill in for your service

| # | Option | Question it answers | Lesson | Example: notes-api | Our answer | Decided, guess (?) or open |
|---|---|---|---|---|---|---|
| 1 | Image and tag | Which image, at which tag? Never `latest`. | 3.1, 4.2 | `dockercourse/notes-api:run` | | |
| 2 | `-d`, `--name` | Background, and under which name? | 3.1, 3.3 | `-d --name notes-web` | | |
| 3 | `--label` | Which labels help us find and clean up our containers? | 3.1 | `--label course=docker` | | |
| 4 | `-p` | Which ports, on which address, to which inside port? | 3.2 | `-p 127.0.0.1:4440:9090` | | |
| 5 | `--env-file`, `-e` | Which settings, from which file? Secrets by name only, never by value. | 3.2 | `--env-file notes.env` (`PORT`, `DATA_DIR`) | | |
| 6 | `--restart` | What should happen when the program ends? | 3.5 | `--restart unless-stopped` | | |
| 7 | Stop time | How long does it need to stop cleanly? Is the grace period longer? | 3.5 | stops at once on `SIGTERM` | | |
| 8 | `--memory` | Peak memory measured, and the limit with room? | 3.6 | about 27 MiB measured; `--memory 128m` | | |
| 9 | `--cpus` | Peak CPU measured, and the limit? | 3.6 | well under one CPU; `--cpus 0.5` | | |
| 10 | `--pids-limit` | How many processes and threads does it need? | 3.6 | one process; `--pids-limit 64` | | |
| 11 | Health | Which address or command says it works? | 3.1 | `curl http://127.0.0.1:4440/health` | | |
| 12 | Logs and shell | How do we read its log and get a shell? | 3.3, 3.4 | `docker logs -f --tail 50 notes-web`; `docker exec -it notes-web sh` | | |

Data that must survive (volumes) is added in Module 5, and later the same options move into a Compose file
(Module 10).

## Check it

- Read the command against the table: every option before the image, a value after each option that takes one,
  no `--rm` next to `--restart`, no secret value after `-e`, and an address in front of every `-p`.
- Run it on your own computer, ask the health address, then `docker inspect --format '{{.HostConfig.RestartPolicy.Name}} {{.HostConfig.Memory}} {{.HostConfig.NanoCpus}} {{.HostConfig.PidsLimit}}' <name>`
  and compare with the table.

## Done when

The same checks as the [Module 3 milestone](../modules/m03-running-containers/README.md#milestone-use-it-at-work).

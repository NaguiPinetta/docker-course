# Container-or-host debug card

When something breaks, is it the container, the image, the limits, or the machine it runs on? Module 2 builds
this card. Keep it next to your service's runbook (or print it) and use its answers to fill section 2 of the
[service container record](container-record.md).

## Part 1 · Where is "the host" for our service?

Fill this once, with your team. Mark each answer decided, guess (?) or open.

| Question | Our answer | Decided, guess (?) or open |
|---|---|---|
| Where do the service's containers run (laptops with Docker Desktop, Linux servers, a managed platform)? | | |
| On those machines, where does the Docker daemon run (`docker version`, Server line)? | | |
| Can we run `ps` and read logs on the host itself, or only through Docker or the platform? | | |
| Memory and CPU limits the service runs with today (`docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.NanoCpus}}' <name>`; 0 means none) | | |
| Who can reach the Docker daemon there? | | |

## Part 2 · The card

Work down the table. Each row is one symptom, the command that tells you which side it is on, and what the answer
means. All commands only read.

| Symptom | Ask | Container side if... | Host or Docker side if... | Lesson |
|---|---|---|---|---|
| `Cannot connect to the Docker daemon` | `docker version` | | the Server part is missing: Docker Desktop or `dockerd` is not running, or you cannot reach it | 2.5 |
| The container will not start | `docker events --since 1h --until 0s --filter container=<name>` | `create` and `start` appear, then `die`: the program itself failed, read `docker logs <name>` | no `create`: image missing, name in use, or a port already taken on the host | 2.5 |
| It stopped with no error in the log | `docker inspect --format '{{.State.OOMKilled}} {{.State.ExitCode}}' <name>` | `false` and a code your program uses: read its logs | `true 137`: it hit its memory limit (raise the limit or fix the leak) | 2.3 |
| It is slow | `docker stats --no-stream <name>` and the `cpu.max` file in `/sys/fs/cgroup` | CPU well under the limit: look inside the program | CPU stuck at the limit: the cgroup is throttling it; whole machine busy: the host is short | 2.3 |
| It cannot reach a database or another service | `docker exec <name> cat /etc/hosts`, and the address in the service's settings | the settings say `localhost`: inside a container that is the container itself | the other service runs on the host or elsewhere: it needs a reachable address (Module 9) | 2.2 |
| A file or setting is different from what the image should have | `docker diff <name>` | the change is in the writable layer: someone or something changed it in the running container | no change listed: the image itself has it, rebuild or check the tag | 2.1 |
| The image is much bigger than expected | `docker history <image>` | | one or more fat layers, often a download or cache deleted in a later step | 2.4 |
| A process you expect is not in `ps` | `docker top <name>` | the process is in the container | on a Mac or Windows PC the host's `ps` never shows container processes: they run in Docker Desktop's Linux machine | 2.2 |

## Part 3 · What we write down

After an incident, add one line to section 2 of the record: the symptom, which row of the card found it, and
which side it was on. After a few incidents the record shows where your service's problems usually come from.

## Done when

The same checks as the [Module 2 milestone](../modules/m02-under-the-hood/README.md#milestone-use-it-at-work).

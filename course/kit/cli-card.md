# CLI card and cleanup routine

Which commands do we use every day, and how do we clean up without touching anything that is not ours?
Module 8 builds this card. Fill the label table with your team and keep the answers in section 8 of the
[service container record](container-record.md) (or copy this page next to the record, for example as
`docs/cli-card.md`). Mark every answer **decided**, **guess (?)** or **open**, and put a name next to every open item.

## Part 1 · The label

Cleanup is only as safe as the label. Every object your tools create carries the same label, so a filter finds
yours and nothing else.

| Question | Answer | Decided, guess (?) or open |
|---|---|---|
| The label every object carries (key=value) | _for example `team=notes`_ | |
| Set by: builds (`docker build --label`), runs (`--label`), volumes and networks (`create --label`), Compose (`labels:`) | | |
| A narrower label for one project or branch, if any | _for example `project=notes-api`_ | |
| Objects that cannot carry a label (anonymous volumes, build cache) and how they are handled | _remove containers with `-v`; build cache is a team decision_ | |

A container also inherits the labels of its image (Lesson 8.2), so labelling the image labels its containers.

Labels also pass down: an image inherits the `LABEL` lines of its base image, and a container inherits its image's labels. Pick a label key that no base image you use sets, and read the preview before you remove anything: an object you did not label yourself can still match.

## Part 2 · The card

`LABEL` stands for your filter, for example `--filter label=course=docker`. Add a second `--filter label=...` to
narrow it: an object must match all of them.

| I want to... | Command |
|---|---|
| list my images | `docker image ls --filter LABEL` |
| list images with no name | `docker image ls --filter dangling=true --filter LABEL` |
| add a name to an image | `docker image tag SOURCE TARGET` |
| remove a name (the image goes with its last name) | `docker image rm NAME` |
| list all my containers, with exit codes | `docker container ls -a --filter LABEL --format 'table {{.Names}}\t{{.Status}}'` |
| find containers that failed with code N | `docker container ls -a --filter LABEL --filter exited=N` |
| remove containers by name | `docker container rm NAME NAME` (add `-f` for a running one, `-v` for its anonymous volumes) |
| copy a file out of a container | `docker container cp NAME:/path ./here` |
| CPU and memory once | `docker container stats --no-stream NAME` |
| list my volumes, and the unused ones | `docker volume ls --filter LABEL`, then add `--filter dangling=true` |
| list my networks | `docker network ls --filter LABEL` |
| who is on a network | `docker network inspect --format '{{range .Containers}}{{.Name}} {{end}}' NET` |
| one fact about an object | `docker inspect --format '{{.State.Status}}' NAME` (`index` for label keys, `json` for a whole part) |
| what uses my disk (reads only) | `docker system df` |

## Part 3 · The cleanup routine

Four moves, for every kind of object: **label**, **preview** with the listing and the filters, **remove** with the
prune and the same filters, **look again**.

```bash
# 1. Preview. Removes nothing. Read every row.
LABELS="course=docker" bash cleanup.sh

# 2. Remove stopped containers, dangling images and unused networks that match.
LABELS="course=docker" bash cleanup.sh --yes

# 3. Volumes hold data. Only after reading the volume list, and after a backup (Lesson 5.5):
LABELS="course=docker" bash cleanup.sh --yes --volumes
```

The script is [`files/cleanup.sh`](files/cleanup.sh). Replace `course=docker` with your team's label from Part 1;
list several labels (`LABELS="team=notes project=api"`) to require all of them. It refuses to run without a filter,
never uses `-a` on images and never touches the build cache.

The commands behind it, each with its filters:

```bash
docker container prune --filter label=KEY=VALUE
docker image prune --filter label=KEY=VALUE
docker network prune --filter label=KEY=VALUE
docker volume prune -a --filter label=KEY=VALUE
```

Rules for the record:

- **Never run an unfiltered prune** (`docker system prune`, or any prune without `--filter`) except on a computer
  that is entirely yours and holds nothing you need. Unfiltered, it removes every stopped container, every
  dangling image (every unused image with `-a`), every unused network and the unused build cache, and `--volumes`
  or `docker volume prune` adds unused volumes. It removes other people's, too.
- Docker's confirmation question is not a preview. With a filter it still prints the text of the unfiltered command.
- Machines where no prune runs without asking first (shared servers, CI runners, a colleague's laptop): _fill in_
- Who may add `--volumes`, and what must exist first: _fill in_

## Done when

The same checks as the [Module 8 milestone](../modules/m08-docker-cli-and-housekeeping/README.md#milestone-use-it-at-work).

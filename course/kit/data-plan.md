# Data plan

Where does every piece of your service's state live, who owns it, and how does it come back after a loss?
Module 5 builds this plan. Fill it with your team and keep the answers in section 5 of the
[service container record](container-record.md) (or copy this page next to the record, for example as
`docs/data-plan.md`). Mark every answer **decided**, **guess (?)** or **open**, and put a name next to every open item.

## Part 1 · Every path that holds state

One row per path the service writes. Find them with `docker diff <name>` on a running container, with
`docker inspect --format '{{json .Mounts}}' <name>`, and in the service's settings (Lessons 5.1 to 5.4).

| Path in the container | What it holds | Kept after a restart? | Kind: volume, bind or tmpfs (or none today) | Volume name or host path | Size limit (tmpfs) | Read-only? | Owner UID:GID that must write | Decided, guess (?) or open |
|---|---|---|---|---|---|---|---|---|
| _for example `/data`_ | _SQLite database_ | _yes_ | _volume_ | _`yourservice-data`_ | | _no_ | _10001:10001_ | |
| _for example `/tmp`_ | _scratch files_ | _no_ | _tmpfs_ | | _16m_ | _no_ | _any (mode 1777)_ | |
| | | | | | | | | |
| | | | | | | | | |

Rules of thumb from the module:

- Kept data goes in a **named volume**, not the writable layer and not an anonymous volume (Lessons 5.1 and 5.2).
- **Bind mounts** are for code during development, read-only config files and results you want on your computer;
  production data in a bind mount needs a written reason and an owner (Lesson 5.3).
- Scratch paths go in a **tmpfs with a size**; with those two in place, try `--read-only` (Lesson 5.4).
- The image creates each data folder and gives it to the user the service runs as, so a new volume gets the right
  owner (Lesson 5.2).

## Part 2 · Backup and restore

One row per kept path from Part 1.

| Path or volume | Backup method (throwaway `tar`, database dump tool, platform snapshot) | Writers stopped first, or a consistent dump? | Where the copy lives (not the same machine) | How often, and who notices a failure | Last tested restore: date and how long it took | Owner (person or team) | Decided, guess (?) or open |
|---|---|---|---|---|---|---|---|
| | | | | | | | |
| | | | | | | | |

## Part 3 · The commands

The throwaway-container method of Lesson 5.5, for a volume `<volume>` and a backup folder in the current
folder. A database is better backed up with its own dump tool (Lesson 4.3).

```bash
# 0. Which containers use the volume? Stop the ones that write to it.
docker ps -a --filter volume=<volume>

# 1. Back up: pack the volume, read-only, into backup/<volume>.tar
mkdir -p backup
docker run --rm -v <volume>:/from:ro -v "$PWD/backup":/backup alpine:3.22 tar cf /backup/<volume>.tar -C /from .

# 2. Check: the list must show the files you expect, with their owners
docker run --rm -v "$PWD/backup":/backup:ro alpine:3.22 tar tvf /backup/<volume>.tar

# 3. Restore into a new, empty volume, then start the service on it and check it works
docker volume create <volume>-restored
docker run --rm -v <volume>-restored:/to -v "$PWD/backup":/backup:ro alpine:3.22 tar xf /backup/<volume>.tar -C /to
```

Run these against shared or production data only at a time agreed with your team, and practise on a copy first.

## Done when

The same checks as the [Module 5 milestone](../modules/m05-data-persistence/README.md#milestone-use-it-at-work).

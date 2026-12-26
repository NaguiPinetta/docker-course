# Lesson 8.2 · Working with containers

**Covers:** the `docker container` commands as a set: creating, starting, stopping and removing; finding containers with `docker container ls -a`, `--filter` and `--format`; reading the exit code in the status; `docker container cp`, `stats` and `top`; why a stopped container still holds an image and a name; `docker container prune` and how to make it safe. **Does not cover:** the flags of `docker run` (Lesson [3.1](../m03-running-containers/3-1-docker-run-the-core-flags.md)), logs, exec and attach (Lesson [3.4](../m03-running-containers/3-4-logs-exec-and-attach.md)), restart policies (Lesson [3.5](../m03-running-containers/3-5-lifecycle-and-restart-policies.md)), or reading everything about a container with `docker inspect` (Lesson [8.5](8-5-inspect-format-and-cleaning-up-safely.md)).

## 1 · The idea

Picture the coat check at a theatre. Each coat has a numbered ticket and a name tag. When the show ends, the owner leaves, but the coat stays on its hook until someone clears it. Hooks run out, and nobody knows whose coats are old.

A container is the coat. When its main process ends, the container is **stopped**, not gone: its name, its files, its log and its exit code stay until you remove it. That is useful (you can read why it failed) and it is also how a computer fills up with old containers.

**One command family.** `docker run` is two steps in one: `docker container create` makes the container, `docker container start` starts it. Then there are `stop`, `restart`, `kill` and `rm`. Short forms exist: `docker ps` is `docker container ls`, and `docker rm` is `docker container rm`.

**Finding containers.** `docker container ls` shows running ones only. Add `-a` for all of them. Then narrow:

- `--filter label=course=docker` keeps containers with that label. A container also gets the labels of its image, which this course relies on: you start a container from a labelled image and it is labelled too, even without `--label`. Measured on 2026-12-18.
- `--filter status=exited` keeps stopped ones; `--filter exited=3` keeps those that ended with exit code 3.
- `--format 'table {{.Names}}\t{{.Status}}'` chooses the columns. The `Status` text carries the code: `Exited (0)` ended normally, `Exited (3)` ended with an error, and `Up` is running.

**Removing.** `docker container rm NAME` removes a stopped container. A running one is refused with "stop the container before removing or force remove"; `docker container rm -f` stops it first. Add `-v` to remove its anonymous volumes as well (Lesson 8.3). Give names, not patterns: `docker container rm dk-m08-web dk-m08-once` removes exactly those two.

**An image in use cannot be removed.** A stopped container still refers to its image, so `docker image rm` is refused with a "conflict" error until the container is gone.

**Copying files.** `docker container cp NAME:/path/in/container ./on-your-computer` copies out of a container, running or not; swap the two to copy in. It copies files, not folders' live changes, so it suits one-off reads, not daily use (that is what bind mounts are for, Lesson 5.3).

**Looking at a running container.** `docker container stats --no-stream` prints one line of CPU, memory and process count per container; without `--no-stream` it keeps refreshing. `docker container top NAME` lists the processes inside, with the user each runs as.

The cleanup command for containers is `docker container prune`. It removes **every** stopped container: exited ones, and ones that were created and never started. Docker asks `WARNING! This will remove all stopped containers.` even when you added a filter, so that text does not tell you what a filtered prune will really take. Read the preview instead:

```
docker container ls -a --filter label=course=docker --filter status=exited --filter status=created
docker container prune --filter label=course=docker
```

Remember that a pruned container takes its log with it. If something crashed and you want to know why, read `docker logs` first.

## 2 · Why it matters

- **Exit codes answer "what happened".** `Exited (0)` and `Exited (137)` are very different stories, and one listing shows them all.
- **Old containers hold on to images.** They block `docker image rm` and keep disk space in use.
- **Pruning without a filter is guessing.** On a shared computer a bare prune removes other people's stopped containers, with their logs.

## 3 · Try it

About fifteen minutes. You start three containers, find the one that failed, copy a file out, and see what holds on to an image.

1. Go to the practice folder and make sure version 2 of the image exists (it is cached if you did Lesson 8.1):

```bash
cd ~/docker-practice/cli
docker build --label course=docker --label practice=m08 -t dk-m08-notes:2 .
```

2. Start the service in the background, one container that finishes normally and one that fails. The last one makes your terminal show exit code 3; that is expected:

```bash
docker run -d --label course=docker --label practice=m08 --name dk-m08-web -p 127.0.0.1:4490:8080 dk-m08-notes:2
docker run --label course=docker --label practice=m08 --name dk-m08-once dk-m08-notes:2 python -c 'print("done")'
docker run --label course=docker --label practice=m08 --name dk-m08-failed dk-m08-notes:2 python -c 'raise SystemExit(3)'
```

3. List all three with their status and save the list:

```bash
docker container ls -a --filter label=course=docker --filter label=practice=m08 --format 'table {{.Names}}\t{{.Status}}' | tee containers.txt
```

4. Find only the failed one, by exit code:

```bash
docker container ls -a --filter label=course=docker --filter label=practice=m08 --filter exited=3 --format '{{.Names}}' | tee failed.txt
```

5. Look at the running one:

```bash
curl -s http://127.0.0.1:4490/health
docker container stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.PIDs}}' dk-m08-web
docker container top dk-m08-web
```

6. Copy a file out of the container:

```bash
docker container cp dk-m08-web:/srv/seed/notes.json seed-copy.json
```

7. Stop the service, then try to remove its image. Docker should refuse; save what it says:

```bash
docker container stop dk-m08-web
docker image rm dk-m08-notes:2 2>&1 | tee image-rm.txt
```

8. Remove the three containers by name, then list again:

```bash
docker container rm dk-m08-web dk-m08-once dk-m08-failed
docker container ls -a --filter label=course=docker --filter label=practice=m08 --format 'table {{.Names}}\t{{.Status}}' | tee containers-after.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 8.2`. It reads the five files you saved and checks the three statuses, the exit-code filter, the copied file, Docker's refusal to remove a used image and that your containers are gone.

**What you should see:** (1) A build log, cached, about a second. (2) A container ID for the first, nothing printed for `once` beyond `done`, and nothing for `failed`. (3) `dk-m08-failed  Exited (3) …`, `dk-m08-once  Exited (0) …`, `dk-m08-web  Up …`, one per line (the times differ). (4) `dk-m08-failed` alone. (5) `{"status": "ok"}`; one stats row with a CPU near `0.01%`, about 24MiB of memory and 1 process; one `top` row such as `10001  …  python app/server.py` (the user is the UID the service runs as). (6) No output, and `seed-copy.json` appears, starting with `{` and a `"subjects"` list. (7) `dk-m08-web`, then `Error response from daemon: conflict: unable to delete dk-m08-notes:2 (must be forced) - container … is using its referenced image …`. (8) The three names printed, then only the header `NAMES  STATUS`.

## 4 · At work

Read-only first.

- `docker container ls -a`: how many stopped containers are on your computer, and how old are the oldest?
- `docker container ls -a --filter status=exited --format 'table {{.Names}}\t{{.Status}}\t{{.Image}}'` and look for codes other than 0. `Exited (137)` often means the container was killed (for example for using too much memory).
- Before removing anything that crashed, save its log: `docker logs NAME > NAME.log`.

On a shared server, stopping, removing or pruning containers is a decision to agree with your team first.

Questions to bring to the team:

- Which stopped containers on our machines do we keep on purpose, and which are leftovers?
- Does every container our tools start carry a label, so a cleanup can tell ours from others'?

## 5 · Check yourself

1. A container's process ends. Is the container gone? **No. It is stopped: its name, files, log and exit code stay until you remove it.**
2. What does `Exited (3)` in the status tell you? **The main process ended with exit code 3, an error; 0 means it ended normally.**
3. Why does `docker image rm` refuse to remove an image after you stopped its container? **A stopped container still refers to the image; remove the container first.**
4. What does `docker container prune --filter label=course=docker` remove? **Every stopped container, created or exited, that carries the label; running ones and unlabelled ones stay.**
5. Why read `docker logs` before pruning? **A removed container takes its log with it.**

## 6 · Container note

In section 8 of your service container record, write which containers of your service you expect to see in `docker container ls -a` (names and what each one is for), and the label your tools put on them. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker container ls`, `docker container rm`, `docker container prune`, `docker container cp`, `docker container stats` and `docker container top`, in the CLI reference on docs.docker.com.
- Docker documentation: "Prune unused Docker objects" (the page that lists what each prune removes).
- roadmap.sh, "Docker": topic names "Docker CLI" and "Container Management" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a theatre coat check. When the show is over, the owner leaves, but the coat stays on its hook until somebody clears it.

A stopped container is that coat. Its process has ended, but the name, the files, the log and the exit code are still there. That is useful: you can read what went wrong. It is also how a computer fills up.

Docker container ls shows what is running. Ask for all of them and you see the stopped ones too. Then narrow it down. Filter by label to see only yours. Filter by status to see only the ones that exited. Filter by exit code to find the ones that ended with, say, code three. And format lets you pick the columns.

The status tells the story. Up means running. Exited zero means it finished normally. Any other number means something went wrong.

To remove a container, give its name. A running one has to be stopped first, or forced. Careful: a stopped container still holds on to its image, so docker image rm will refuse until the container is gone.

You can copy a file out of any container, running or not, with docker container cp.

And then there is prune. It removes every stopped container, and its log with it. Docker's warning says "all stopped containers" even if you add a filter, so don't trust the warning to tell you what will go. Run the listing with the same filters first. Read it. Then prune.

Let us try it. We start the service in the background, one container that prints "done" and stops, and one that exits with code three. One list with a label filter shows all three, and the status column tells the story: up, exited zero, exited three. Filter on exit code three, and only the failed one is left.

Then we copy a file out of the running container with docker container cp. We stop the service and try to remove its image. Docker says no: a container still uses it, even a stopped one. Remove the containers by name, and the image can go.

Your turn: list the stopped containers on your computer and look at their exit codes.

</details>

# Lesson 10.6 · docker compose, day to day

**Covers:** the commands you use every day on a Compose project (`up`, `ps`, `logs`, `exec`, `run`, `stop`, `start`, `restart`, `down`, `ls`); which of them apply a changed file and which only restart; rebuilding and replacing one service while the others keep running; how Compose finds its project and how to see all projects; cleaning up a project completely, including its image. **Does not cover:** rebuilding on every save with `watch` (Lesson [11.1](../m11-developer-experience/11-1-hot-reloading-with-compose-watch.md)), running a test suite as a service (Lesson [11.3](../m11-developer-experience/11-3-running-tests-in-containers.md)), the Docker commands for single containers (Lessons [8.1](../m08-docker-cli-and-housekeeping/8-1-working-with-images.md) to [8.5](../m08-docker-cli-and-housekeeping/8-5-inspect-format-and-cleaning-up-safely.md)), or running Compose on a server (Module [15](../m15-deploying-containers/15-1-what-deploying-a-container-means.md)).

## 1 · The idea

Think of the remote control of a home cinema. One press of "movie night" dims the lights, starts the projector and starts the sound. You do not walk to each device. And when the sound is too loud you change the sound, not the lights.

`docker compose` is that remote for your project. The same commands you know from Docker (`logs`, `exec`, `stop`) work on the **whole project**, or on one service when you name it. Compose finds the project from the Compose file in the current folder (or the closest one above it) and its `name:`. From another folder you say which with `-p dk-m10-notes`.

| Command | What it does |
|---|---|
| `docker compose up -d` | Creates what is missing, replaces what changed, starts everything in the background. Safe to run again. |
| `docker compose up -d --build api` | Rebuilds the image of `api`, replaces that container only; `db` is left running. |
| `docker compose ps` (`-a` adds stopped ones) | The project's containers, their status and ports. |
| `docker compose logs -f --tail 50 api` | Follow the last 50 lines of one service. Without a name: all services, mixed and labelled. |
| `docker compose exec api sh` | A shell **inside the running** `api` container. |
| `docker compose run --rm dbclient` | A **new**, one-off container from a service's settings. |
| `docker compose stop` / `start` | Stop or start the existing containers; nothing is removed or recreated. |
| `docker compose restart api` | Restart the container, with the settings it already has. |
| `docker compose down` | Stop and remove containers and networks; keep volumes and images. |
| `docker compose down -v` | The same, and remove the project's volumes: the data is gone. |
| `docker compose ls` | The running Compose projects on this computer, not only yours. `-a` adds the stopped ones. |
| `docker compose config` | The file as Compose reads it, after merging. |

**`exec` or `run`?** `exec` goes into a container that is already running. `run` makes a new one, which is the right tool for a one-off job (a migration, a client) and the wrong one when you want to look at the running service.

**`restart` does not read your file again.** If you changed `compose.yaml`, use `up -d`: Compose compares the file with what is running and replaces only the services that differ. If you changed the code and the image must be rebuilt, `up -d --build api` does both. In the Try it the output shows `db` as `Running` and `api` as `Recreate`: the database never noticed.

**Stop cleanly.** `docker compose stop` sends `SIGTERM` to every container (Lesson 3.5). A service that handles it, like notes-api, exits with `0`; one that does not is killed after the grace period and exits with `137`. If you stop right after a start, before the service finished loading, even a good service can be killed, which is another reason to use `up -d --wait`.

**Cleaning up a project completely.** `down -v` removes containers, networks and volumes. It leaves the image, which can be large, and a one-off container started by `run` without `--rm`. List what is left with the project label and remove it by name:

```bash
docker ps -a --filter label=com.docker.compose.project=dk-m10-notes
docker image rm dockercourse/notes-api:compose
```

Never reach for an unfiltered `docker system prune` (Lesson 8.5) to clean a project.

## 2 · Why it matters

- **Fewer commands, fewer mistakes.** The project is one thing: the same word starts it, shows it and removes it.
- **You can change one part and leave the rest alone.** Replacing `api` while `db` keeps its connections is what makes a day of work pleasant.
- **You know exactly what a command touches.** The difference between `restart`, `up -d` and `down -v` is the difference between a blip and a lost database.

## 3 · Try it

About fifteen minutes, in the folder from Lesson 10.5 (without the override file; it is named `dev.override.yaml` now, so nothing merges by itself).

1. Start the project and list all Compose projects:

```bash
cd ~/docker-practice/compose
docker compose up -d --wait
docker compose ls --filter name=dk-m10-notes > out/6-ls.txt
cat out/6-ls.txt
```

2. Read the log of one service, and run a command inside it. `-T` is for output that goes to a file:

```bash
docker compose logs --tail 3 api > out/6-logs.txt
cat out/6-logs.txt
docker compose exec -T api python --version > out/6-exec.txt
cat out/6-exec.txt
```

3. Change the code and replace only `api`:

```bash
echo "# a small change" >> app/server.py
docker compose up -d --build --wait api > out/6-rebuild.txt 2>&1
grep -E 'Running|Recreate' out/6-rebuild.txt
```

4. Stop everything without removing it, and look at the stopped containers:

```bash
docker compose stop
docker compose ps -a --format '{{.Service}} {{.Status}}' > out/6-stopped.txt
cat out/6-stopped.txt
```

5. Remove the project, count what is left, and remove the image:

```bash
docker compose down -v
docker ps -a -q --filter label=com.docker.compose.project=dk-m10-notes | wc -l | tr -d ' ' > out/6-left.txt
cat out/6-left.txt
docker image rm dockercourse/notes-api:compose
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 10.6`. It reads the six files you saved in `out/`.

**What you should see:** (1) A table with `dk-m10-notes`, `running(2)` and the path of your `compose.yaml`. `ls` shows every project on the computer, so you may see others; the filter keeps yours. (2) `api-1  | notes-api listening on port 8080, data in /data, 20000 indexed notes` and a line `api-1  | GET /health` (the health check); then `Python 3.15.3` or the version of your image. (3) `Container dk-m10-notes-db-1 Running` and `Container dk-m10-notes-api-1 Recreate`: only `api` is replaced. (4) `api Exited (0) ...` and `db Exited (0) ...`: both handled `SIGTERM`. (5) `0`, then the image's `Untagged:` and `Deleted:` lines. Your times and IDs differ.

## 4 · At work

Find out how your team uses Compose every day. These steps only read.

- Run `docker compose ls -a` and look at the projects on your laptop. Are there old ones, with a name you do not recognise, that you could ask about?
- Read your README or `docs/run.md`: which Compose commands does it list? Does it say what `down -v` deletes?
- Check `docker compose ps` of your own project for `exited` or `unhealthy`, and read the log of that service.

Questions to bring to the team:

- Who is allowed to run `docker compose down -v`, and on which machines?
- Do we use `restart` where we need `up -d`, so that a change to the file never takes effect?

## 5 · Check yourself

1. What is the difference between `docker compose exec api sh` and `docker compose run api sh`? **`exec` opens a shell in the running container; `run` starts a new container from the service's settings.**
2. You changed `compose.yaml`. Which command applies it: `restart` or `up -d`? **`up -d`: it compares the file with what runs and replaces the services that differ; `restart` keeps the old settings.**
3. How do you rebuild and replace only `api`? **`docker compose up -d --build api`; the other services keep running.**
4. What does `docker compose down` leave behind that `down -v` removes? **The project's named volumes.**
5. After `down -v`, what can still be on your computer? **The image, and any container started with `run` without `--rm`.**

## 6 · Container note

In section 10 of your service container record, write the five Compose commands a new colleague needs on day one (start, look, log, change one service, clean up) and what `down -v` removes in your service. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: the `docker compose` command reference, with the pages for `up`, `ps`, `logs`, `exec`, `run`, `stop`, `restart`, `down` and `ls`.
- Docker documentation: "Specify a project name" and "How Compose works".
- roadmap.sh, "Docker": topic name "Docker Compose" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of the remote control of a home cinema. One press on movie night dims the lights, starts the projector and the sound. You don't walk to each device. And when the sound is too loud, you change the sound, not the lights.

Docker compose is that remote for your project. The commands you know, logs, exec, stop, work on the whole project, or on one service if you name it. Compose finds the project from the compose file in the current folder.

Let us use it. Docker compose up, with the wait option, starts everything and waits until it is healthy. It is safe to run again: it creates what is missing and replaces what changed. Docker compose ls lists the running compose projects on this computer, not only ours. You can ask for the stopped ones too.

With logs, we read the last three lines of one service. With exec, we run a command inside the running container. And here is the difference people mix up. Exec goes into a container that already runs. Run makes a new one, which is right for one-off jobs, like our database client.

Now we change the code, and run up again, with a build, for the api only. Look at the output: the database says running. The api says recreate. The database never noticed. That is why you name the service.

One more habit. When something looks wrong, run docker compose config first. It shows the file the way Compose reads it, after merging, so you see what will really happen.

A warning. Restart does not read your compose file again. If you changed the file, use up. Restart keeps the old settings.

Docker compose stop stops everything without removing it. Both containers say exited, zero: they handled the stop signal, and nobody was killed. Then docker compose down, with the volumes option, removes containers, network and volumes, and the data in them. We count the containers left with the project's label: zero. The image stays, so we remove it by name.

And never use an unfiltered system prune to clean up a project.

Your turn: list all the Compose projects on your laptop, stopped ones included, and look for ones you forgot about.

</details>

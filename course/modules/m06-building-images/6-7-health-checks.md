# Lesson 6.7 · Health checks

**Covers:** the difference between a container that is running and a service that works; the `HEALTHCHECK` instruction and its timing options; the states `starting`, `healthy` and `unhealthy` and where to read them; why the check must use a tool the image already has; what Docker does, and does not do, when a container is unhealthy. **Does not cover:** waiting for a healthy database before starting a service in Compose (Lesson [10.4](../m10-docker-compose/10-4-start-order-with-health-checks.md)), restart policies (Lesson [3.5](../m03-running-containers/3-5-lifecycle-and-restart-policies.md)), or monitoring and alerting (a later module).

## 1 · The idea

Think of a shop. The lights are on and the door is open, so it looks open. But the till is broken and nobody can pay. "The lights are on" and "the shop works" are different facts. A manager walks to the till every few minutes and tries a sale.

Docker's own idea of "up" is only that the main process has not exited. A service can be running and still useless: stuck, out of memory, or unable to reach its database. A **health check** is the manager at the till: a small command Docker runs inside the container, again and again, to ask "does it really work?".

You add one with `HEALTHCHECK` in the Dockerfile:

```
HEALTHCHECK --interval=5s --timeout=3s --start-period=5s --retries=3 \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/health', timeout=2)"]
```

**The command decides.** Docker runs the command inside the container. If it exits with `0` the check passed; if it exits with `1` it failed. Here Python asks the service's own `/health` address, which answers `200` only when the service can reach its database. A failed request, or a status such as 503, makes Python exit with an error, and the check fails.

**Use a tool the image has.** The slim Python image has no `curl`, so `CMD curl -f http://localhost:8080/health` would fail every time, and the container would report `unhealthy` although the service is fine. Use the language you already ship, or add the tool deliberately (and know it costs size).

**Timing options**: four main ones, each with a default if you leave it out (from the Docker documentation: 30 seconds, 30 seconds, 0 and 3; checked December 2026):

- `--interval` is how often to run the check.
- `--timeout` is how long one run may take before it counts as failed.
- `--start-period` is a grace time after the container starts: failures in it do not count against the container, and the first success ends it. Give it the time your service needs to start.
- `--retries` is how many failures in a row turn the status to `unhealthy`.

A fifth, `--start-interval`, sets how often the check runs during the start period (`--health-start-interval` in `docker run --help`).

**Three states.** A container with a health check starts as `starting`. After a passing check it becomes `healthy`. After `retries` failures in a row it becomes `unhealthy`. A later pass makes it `healthy` again. You read the state in `docker ps` (as `(healthy)` after the uptime) and with `docker inspect --format '{{.State.Health.Status}}' <name>`.

**What Docker does with it.** On its own, plain Docker only reports. An unhealthy container keeps running; it is not restarted, because a restart policy reacts to a process that exits, not to a failed check. The value is in what reads the state: Compose can wait for `healthy` before it starts the next service (Lesson 10.4), and orchestrators can replace an unhealthy container.

**Keep the check honest.** It should test the thing that matters (can the service answer, and reach its database?) without being expensive or changing anything, because it runs every few seconds for the life of the container.

## 2 · Why it matters

- **"Running" is not "working".** Without a check, a hung service looks fine in `docker ps`.
- **Ordering becomes reliable.** A service that depends on another can wait for `healthy`, instead of a guessed delay.
- **Faster diagnosis.** `unhealthy` tells you where to look first, before anyone reports that the site is slow.

## 3 · Try it

About twenty minutes. The checks take a few seconds to show up, so the steps wait.

1. Get the starting point, build it, and see that the image has no `curl`:

```bash
bash ~/docker-course/practice/m06-health.sh
cd ~/docker-practice/health
docker build --label course=docker -t dockercourse/notes-api:health .
docker run --rm --label course=docker dockercourse/notes-api:health sh -c 'which curl || echo "no curl here"'
```

2. Open `Dockerfile` and add the `HEALTHCHECK` shown above, between `EXPOSE` and `CMD`. Build again:

```bash
docker build --label course=docker -t dockercourse/notes-api:health .
```

3. Start two containers from it: a normal one, and one with a read-only file system, so the service cannot write its data folder (Lesson [13.2](../m13-container-security-at-runtime/13-2-read-only-root-filesystem.md)). Look at their status at once, then again after ten seconds:

```bash
docker run -d --label course=docker --name dk-m06-health -p 127.0.0.1:4474:8080 dockercourse/notes-api:health
docker run -d --label course=docker --name dk-m06-unhealthy --read-only -p 127.0.0.1:4475:8080 dockercourse/notes-api:health
docker ps --filter name=dk-m06- --format 'table {{.Names}}\t{{.Status}}'
sleep 10
docker ps --filter name=dk-m06- --format 'table {{.Names}}\t{{.Status}}'
```

4. Ask each service for its health directly:

```bash
curl http://127.0.0.1:4474/health
curl http://127.0.0.1:4475/health
```

5. Wait until the second container has failed three checks in a row (about twenty seconds after it started), then read both states, and save the second one for the check:

```bash
sleep 15
docker inspect --format '{{.Name}} {{.State.Health.Status}} {{.State.Health.FailingStreak}}' dk-m06-health dk-m06-unhealthy
docker inspect --format '{{.State.Health.Status}}' dk-m06-unhealthy > unhealthy.txt
```

6. Remove both containers:

```bash
docker rm -f dk-m06-health dk-m06-unhealthy
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 6.7`. It builds your folder, reads the image's health check (it must use the list form, not `curl`, and run at least every 10 seconds), starts a container and waits until Docker reports `healthy`, and reads `unhealthy.txt`.

**What you should see:** (1) The image builds, and the last command prints `no curl here`. (2) The build succeeds and shows no new numbered step: `HEALTHCHECK` only stores a setting in the image, and the layers are reused (`CACHED`). (3) First both containers show `Up Less than a second (health: starting)`. Ten seconds later `dk-m06-health` shows `Up 9 seconds (healthy)` and `dk-m06-unhealthy` still shows `(health: starting)`. (4) The first curl prints `{"status": "ok"}`. The second prints `curl: (52) Empty reply from server`: the service fails when it tries to write to `/data`, so the check fails too. (5) `/dk-m06-health healthy 0` and `/dk-m06-unhealthy unhealthy 4` (the number of failed checks in a row; yours is about 4). Both containers are still running: Docker only reported. (6) The container names are printed back. Timings shift by a few seconds on your computer.

## 4 · At work

Open your service's Dockerfile and Compose file. Reading changes nothing.

- Is there a `HEALTHCHECK` (or a `healthcheck:` in Compose)? If not, what would be a good test: an address the service answers, a command that reaches its database?
- Does the service have a `/health` or similar address? What does it check, and does it hit the database every time (cheap enough every few seconds)?
- Does the check use a tool that is in the image? Test it: `docker exec <name> which curl`.
- Run `docker ps` on a running test environment and see which containers say `healthy`, which say `unhealthy`, and which show nothing.

Questions to bring to the team:

- What does "healthy" mean for our service: answering requests, or answering requests and reaching everything it needs?
- Which service waits for which today, and is it a fixed delay or a health check?

## 5 · Check yourself

1. Why is a running container not always a working service? **Docker only knows that the main process has not exited; the service can be stuck or unable to reach its database.**
2. How does Docker decide a check passed? **The command inside the container exits with `0`; `1` means failed.**
3. What does `--start-period` do? **Failures during that time after the start do not count, and the first pass ends it, so a slow-starting service is not marked unhealthy too early.**
4. Plain Docker reports an unhealthy container. What else does it do? **Nothing: the container keeps running. Compose or an orchestrator has to act on the state.**
5. Why is `HEALTHCHECK CMD curl -f http://localhost:8080/health` a problem in a slim Python image? **The image has no `curl`, so the check fails every time; use a tool the image has, such as Python itself.**

## 6 · Container note

In section 6 of your service container record, write how your service's health is checked (address, command, interval) and which tool the check uses. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: Dockerfile reference, `HEALTHCHECK` (options and their defaults).
- Docker documentation: `docker inspect` and `docker ps` (the health state and status filter).
- roadmap.sh, "Docker": topic name "Health checks" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a shop. The lights are on, the door is open, it looks open. But the till is broken, and nobody can pay. The lights being on and the shop working are different facts. So a manager walks to the till every few minutes and tries a sale.

Docker's idea of up is only that the main process has not exited. A service can be running and be useless: stuck, short of memory, or cut off from its database. A health check is the manager at the till. It is a small command that Docker runs inside the container, again and again, to ask: does it really work?

You add it with HEALTHCHECK in the Dockerfile. The command decides: exit zero is a pass, exit one is a fail. Ours asks the service's own health address with Python. Why Python? Because the slim image has no curl, and a check with curl would fail every time.

Four main options. Interval: how often. Timeout: how long one run may take. Start period: a grace time after the start, when failures do not count. Retries: how many failures in a row make it unhealthy.

A container with a check goes from starting, to healthy, or to unhealthy.

In the demo we start two containers from the same image. One is normal. The other has a read-only file system, so the service cannot write its data folder. Ten seconds in, the first says healthy. The second is still starting. Ask the second one for its health, and the reply is empty. About twenty seconds in, after three failed checks in a row, it turns unhealthy.

And look: it is still running. Plain Docker only reports. What reads the state matters: Compose can wait for healthy before it starts the next service, and orchestrators can replace an unhealthy container.

A word about what to check. Keep it cheap, because it runs every few seconds for as long as the container lives. Keep it honest: a check that always says yes is worse than none, because people trust it. And keep it read-only: a health check should never change anything. Our service answers with a simple status after it has touched its database, which is exactly the right amount.

Your turn: look at your service. Does it have a health address, and does it have a check?

</details>

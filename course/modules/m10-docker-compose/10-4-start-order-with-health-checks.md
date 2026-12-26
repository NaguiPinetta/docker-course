# Lesson 10.4 · Start order with health checks

**Covers:** why `depends_on` alone only orders the start, not the readiness; the `healthcheck:` key in the Compose file and its timing options; `depends_on` with `condition: service_healthy`; `docker compose up -d --wait`; what Compose does when a dependency never becomes healthy; writing `$$` for a dollar sign that must reach the container. **Does not cover:** the `HEALTHCHECK` instruction in a Dockerfile and what the three states mean (Lesson [6.7](../m06-building-images/6-7-health-checks.md)), restart policies (Lesson [3.5](../m03-running-containers/3-5-lifecycle-and-restart-policies.md)), or retrying connections inside your own code.

## 1 · The idea

Think of a restaurant kitchen. The cook who plates the dishes must not start before the oven is hot. "The oven is switched on" is one fact; "the oven is hot" is another. A good kitchen waits for the second.

`depends_on` is the first kind of order. Write `depends_on: [db]` under `api` and Compose starts `db` first and `api` right after. It does not wait for the database to be ready to accept connections. A database needs a few seconds after its container starts, so the service that needs it starts too early, fails its first connection, and either crashes or limps along. The wait of a few seconds before the first `curl` in Lessons 10.1 to 10.3 was the same problem, felt from outside.

A **health check** tells Compose when a service is ready (Lesson 6.7). Compose reads the one in the image, or one you write in the file, and you can write it for any service:

```yaml
  db:
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}"]
      interval: 2s
      timeout: 3s
      start_period: 5s
      retries: 10
```

`test` is the command Docker runs inside the container; exit code `0` means healthy. `CMD-SHELL` runs the text through the container's shell; `CMD` takes a list and runs it without a shell. `interval`, `timeout`, `start_period` and `retries` mean what `--interval` and the others meant in Lesson 6.7. In the file `$$` stands for one dollar sign: Compose would otherwise fill in `${POSTGRES_USER}` itself, from your computer, and find nothing. With `$$`, the shell in the container reads the variable, which `db.env` set.

The `api` service gets one too, using the Python the image already has:

```yaml
  api:
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/health', timeout=2)"]
      interval: 5s
      timeout: 3s
      start_period: 5s
      retries: 3
```

A check in the Compose file replaces the one in the image. Keep it in only one place, so nobody wonders which one counts.

**Now the order becomes a condition.** Write `depends_on` as a mapping:

```yaml
    depends_on:
      db:
        condition: service_healthy
```

The conditions are `service_started` (what the plain list means), `service_healthy` and `service_completed_successfully` (the other service ran and ended with 0, for example a migration). With `service_healthy`, Compose starts `db`, waits until it is healthy, and only then starts `api`. The output shows it:

```
 Container dk-m10-notes-db-1 Started
 Container dk-m10-notes-db-1 Waiting
 Container dk-m10-notes-db-1 Healthy
 Container dk-m10-notes-api-1 Starting
```

**`--wait` makes `up` wait too.** `docker compose up -d --wait` returns only when every service is running, and healthy where it has a check. Scripts and CI use it; it replaces the three-second guess.

**When the dependency never gets healthy,** Compose stops and tells you. With a check that always fails (a test of `["CMD", "false"]`, `interval: 1s`, `retries: 3`) the output ended after about seven seconds with:

```
 Container dk-m10-brk-db-1 Error dependency db failed to start
dependency failed to start: container dk-m10-brk-db-1 is unhealthy
```

The `api` container was created but never started. That is the right outcome: a clear error at the start, instead of a service that fails later in a way nobody connects to the database.

A note about notes-api: it keeps its notes in a SQLite file and does not talk to PostgreSQL. The database is in the file so you practise the pattern your own service needs; the waiting is real, even though the code ignores the database.

## 2 · Why it matters

- **No more guessed delays.** A `sleep 10` in a script is too short on a slow day and a waste on a fast one; a health check is as long as it needs to be.
- **Failures are loud and early.** An unhealthy database stops `up` with a message that names it.
- **The same pattern scales.** Cache, queue, migration job: each says when it is ready, and the next service waits for it.

## 3 · Try it

About twenty minutes, in the folder from Lesson 10.3.

1. In `compose.yaml` add the `healthcheck:` blocks shown above to `db` and `api`, and under `api` add a plain `depends_on` list:

```yaml
    depends_on:
      - db
```

2. Start the services and, at once, ask for their status. Save both:

```bash
cd ~/docker-practice/compose
docker compose up -d > out/4-plain.txt 2>&1
docker compose ps --format '{{.Service}} {{.Status}}' > out/4-plain-ps.txt
cat out/4-plain-ps.txt
```

3. Remove the containers and the volumes:

```bash
docker compose down -v
```

4. Change `depends_on` to the mapping with `condition: service_healthy`. Start again, this time waiting, and save the output:

```bash
docker compose up -d --wait > out/4-up.txt 2>&1
cat out/4-up.txt
```

5. Save the final status and the resolved file:

```bash
docker compose ps --format '{{.Service}} {{.Status}}' > out/4-ps.txt
cat out/4-ps.txt
docker compose config > out/4-config.txt
```

6. Remove everything:

```bash
docker compose down -v
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 10.4`. It reads the five files you saved in `out/`.

**What you should see:** (2) Two lines, `api Up Less than a second (health: starting)` and `db Up Less than a second (health: starting)`. `api` was started while `db` was not ready, and `out/4-plain.txt` has no line with `Waiting`. (3) The containers, the volumes and the network go. (4) The lines `Container dk-m10-notes-db-1 Waiting` and `Container dk-m10-notes-db-1 Healthy` come before `Container dk-m10-notes-api-1 Starting`, and the output ends with `api-1 Healthy`; the command takes about ten seconds. Compose prints some lines twice. (5) `api Up 5 seconds (healthy)` and `db Up 10 seconds (healthy)`, or close to it. (6) Everything is removed. Your times differ.

## 4 · At work

Read how your service finds out that its dependencies are ready. These steps only read.

- In your Compose file, look at every `depends_on`. Is it a list, or a mapping with `condition`? Does the service it waits for have a `healthcheck`, here or in its image (`docker image inspect --format '{{json .Config.Healthcheck}}' <image>`)?
- Search scripts and the README for `sleep` or "wait for". Each one is a guess that a health check could replace.
- Look at how your service starts when the database is down: does it exit, retry, or hang?

Questions to bring to the team:

- Does every service that others wait for have a health check that tests the thing that matters, and not only that the process runs?
- Should our service retry its database connection itself, even when Compose waits?

## 5 · Check yourself

1. What does `depends_on: [db]` guarantee? **That `db` is started before `api`; not that it is ready.**
2. How do you make Compose wait until the database accepts connections? **Give `db` a `healthcheck` and use `depends_on` with `condition: service_healthy`.**
3. Why write `$${POSTGRES_USER}` in a health check? **`$$` is one dollar sign for the container's shell; with a single `$`, Compose would fill the variable in itself, from your computer.**
4. What does `docker compose up -d --wait` do? **It starts the services in the background and returns only when they are running and, where a check exists, healthy.**
5. What happens when a service it depends on never becomes healthy? **`up` stops with an error that names the dependency, and the waiting service is not started.**

## 6 · Container note

In section 10 of your service container record, write which services in your setup need a health check, the command each check runs, and which service waits for which. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: the Compose file reference for `depends_on` (the long syntax and its conditions) and `healthcheck`; "Control startup and shutdown order in Compose".
- Docker documentation: the `docker compose up` reference, option `--wait`.
- PostgreSQL documentation: the `pg_isready` reference page.
- roadmap.sh, "Docker": topic name "Docker Compose" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a restaurant kitchen. The cook who plates the dishes must not start before the oven is hot. The oven being switched on is one fact. The oven being hot is another. A good kitchen waits for the second.

In Compose, depends on is the first kind of order. It starts the database first and the api right after. It does not wait until the database can take a connection. The database needs a few seconds. So a service that needs it starts too early, and its first connection fails.

Let us see it. Our practice service does not really use this database, but the waiting is real. We add a health check to the database: PostgreSQL's own ready command, every two seconds, with a start period. In that line we write the dollar sign twice, so the shell inside the container reads the variable, not Compose. And we add a health check on the api, with the Python that is already in the image. Then depends on, as a plain list. We start everything and ask for the status right away. Both say their health is still starting. The api started while the database was not ready.

Now we change depends on, and add a condition: the database must be healthy. We start again, this time with the wait option. Look at the output. The database starts. Then: waiting. Then: healthy. Only then does the api start. And the wait option means the command returns only when everything is up and healthy. No sleep, no guessing.

What if the database never gets healthy? We tried it with a check that always fails. After about seven seconds, Compose stops with an error: dependency failed to start, container is unhealthy. The api is never started. That is the right outcome. A clear error at the start is better than a service that fails later in a strange way.

Two things to keep in mind. A health check in the compose file replaces the one in the image, so keep it in one place. And a good check tests the thing that matters, not just that the process exists.

Your turn: look at every depends on in your service's Compose file, and at every sleep in its scripts. Each sleep is a guess.

</details>

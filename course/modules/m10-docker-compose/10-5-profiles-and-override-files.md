# Lesson 10.5 · Profiles and override files

**Covers:** `profiles:`, which keep optional services (a database client, a seed job) out of a plain `docker compose up`; `--profile` and `COMPOSE_PROFILES`; combining several Compose files with `compose.override.yaml` and `-f`; the rules by which Compose merges them (what is replaced, what is merged, what is added); the tags `!override` and `!reset`. **Does not cover:** a dev override for live code reload, debuggers and test runs (Lessons [11.1](../m11-developer-experience/11-1-hot-reloading-with-compose-watch.md) and [11.3](../m11-developer-experience/11-3-running-tests-in-containers.md)), production settings (Module [15](../m15-deploying-containers/15-1-what-deploying-a-container-means.md)), or the runtime hardening keys (Lesson [13.1](../m13-container-security-at-runtime/13-1-least-privilege-capabilities-and-no-new-privileges.md)).

## 1 · The idea

Think of a toolbox in a van. Every job needs the hammer and the tape measure, so they live on top. The pipe cutter is in a drawer: it comes out only for the jobs that need it. And when a customer has special wishes, you do not rebuild the van. You add a sheet of notes, "this house: skip the paint, add a second door", and apply it on top of the standard plan.

Compose has both.

**Profiles are the drawer.** Give a service `profiles: [tools]` and a plain `docker compose up` ignores it:

```yaml
  dbclient:
    image: postgres:19-trixie
    profiles: [tools]
    env_file: db.env
    networks: [backend]
    command: ["sh", "-c", "PGPASSWORD=$$POSTGRES_PASSWORD psql -h db -U $$POSTGRES_USER -d $$POSTGRES_DB -c 'SELECT version()'"]
```

Here is a small client that connects to `db` and asks for its version. It exists in the file, so the team has one tested way to do it, but it does not run all the time. You switch it on with `docker compose --profile tools up` or the environment variable `COMPOSE_PROFILES=tools`. `docker compose --profile tools run --rm dbclient` runs it once. Running a service by its name also works without the flag, because you asked for it. Services without `profiles:` are always on. `docker compose config --profiles` lists the profiles of a file.

**Override files are the sheet of notes.** Compose can read more than one file and merge them, later files on top of earlier ones. Two ways:

- A file named `compose.override.yaml` next to `compose.yaml` is **merged automatically**, with no flag. Convenient, and a trap: a colleague who forgets the file runs something different.
- `docker compose -f compose.yaml -f dev.override.yaml up` names every file. Nothing is hidden, and CI can use another set.

**How the merge works.** It follows the kind of value:

| Kind of value | Example | Result |
|---|---|---|
| A single value | `restart`, `image`, `mem_limit` | The later file **replaces** it. |
| A mapping (`key: value` pairs) | `labels`, `environment` | The pairs are **merged**: new keys are added, the same key takes the later value. |
| A list | `ports`, `volumes`, `command` | `ports` are **added** to, and so are `volumes` (one per path inside the container); a `command` is replaced. |

Here is an override:

```yaml
services:
  api:
    restart: "no"
    labels:
      team: notes
    ports:
      - "127.0.0.1:4513:8080"
    environment:
      LOG_LEVEL: debug
```

Merged with the base file, `api` has `restart: "no"` (replaced; note the quotes, or YAML reads a bare `no` as false), the labels `course: docker` and `team: notes` (merged), the environment `PORT`, `DATA_DIR` and `LOG_LEVEL` (merged), and **two** ports, 4510 and 4513 (added). `LOG_LEVEL` is an example: notes-api ignores it. The two ports surprise people. To replace a list, mark it: `ports: !override [ ... ]` gives only the ports in the override (it printed only 4513 here). `!reset null` removes a key altogether. Always look at the result with `docker compose config` before you start anything.

**Keep the base file honest.** Put in `compose.yaml` what is true everywhere, and in an override only what differs on one machine or in one place. Module 11 uses this for developer settings, such as mounting your code. This lesson is about how merging works.

## 2 · Why it matters

- **Optional things stop being noise.** Seed jobs, admin tools and debug helpers sit in the file but do not start unless asked.
- **One base, several set-ups.** Laptop, CI and a demo differ in a few lines, not in three copies of the whole file.
- **Surprises become visible.** When you know the merge rules, "why are there two ports?" is a ten-second answer.

## 3 · Try it

About twenty minutes, in the folder from Lesson 10.4.

1. Add the `dbclient` service above to `compose.yaml` (it also needs `depends_on` with `condition: service_healthy` on `db`, as in Lesson 10.4). Then ask which services Compose sees with and without the profile:

```bash
cd ~/docker-practice/compose
docker compose config --services > out/5-services-default.txt
docker compose --profile tools config --services > out/5-services-tools.txt
cat out/5-services-default.txt out/5-services-tools.txt
```

2. Start the application, then run the client once. `-T` is for output that goes to a file:

```bash
docker compose up -d --wait
docker compose --profile tools run --rm -T dbclient > out/5-client.txt
cat out/5-client.txt
```

3. Create `compose.override.yaml` with the override above, then see the merged result without any flag:

```bash
docker compose config > out/5-merged.txt
docker compose config | grep -E 'published|restart:|team|LOG_LEVEL'
```

4. Rename the file so it is no longer merged by itself, and count the published ports with and without it:

```bash
mv compose.override.yaml dev.override.yaml
docker compose config | grep -c published > out/5-plain-count.txt
docker compose -f compose.yaml -f dev.override.yaml config | grep -c published > out/5-f-count.txt
cat out/5-plain-count.txt out/5-f-count.txt
```

5. Remove everything:

```bash
docker compose down -v
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 10.5`. It reads the files you saved in `out/` and looks for `dev.override.yaml`.

**What you should see:** (1) `db` and `api` (in any order) for the default; the same two plus `dbclient` with the profile. (2) The application starts as before; the client prints a table with one row, `PostgreSQL 19.0 (Debian ...) on aarch64-unknown-linux-gnu, ...` (your platform may differ). (3) In the merged output `api` shows `published: "4510"` and `published: "4513"`, `restart: 'no'` instead of `unless-stopped`, `team: notes` next to `course: docker`, and `LOG_LEVEL: debug`. (4) `2`, then `3`: the plain file publishes two ports (`api` and `db`), the merged set three. (5) Everything is removed.

## 4 · At work

Look at how your repository uses more than one Compose file. These steps only read.

- List the files: `ls compose*.y*ml docker-compose*.y*ml`. Is there a `compose.override.yaml` (merged without anyone asking)? Is there a `-f` in a script, a `Makefile` or the CI workflow?
- Run `docker compose config --profiles` in the folder. Are there profiles, and does anyone use them?
- Compare `docker compose config` with and without `-f` for a second file, and read what differs.

Questions to bring to the team:

- Which settings differ between a laptop, CI and a shared test system, and which file holds each difference?
- Should the override be merged automatically, or should everyone name their files with `-f`?

## 5 · Check yourself

1. What does a service with `profiles: [tools]` do on a plain `docker compose up`? **Nothing: it is not started unless the `tools` profile is switched on.**
2. Which Compose file is merged without any flag? **`compose.override.yaml` next to `compose.yaml`.**
3. The base file has one port and the override adds another. How many ports does the service get? **Two: lists such as `ports` are added to, not replaced.**
4. How do you replace the whole list instead of adding? **Mark it with `!override` in the later file.**
5. What do you run to see the result of a merge before starting anything? **`docker compose config`, with the same `-f` flags.**

## 6 · Container note

In section 10 of your service container record, write which profiles and override files your service's setup has (or needs), what each changes, and whether the override is merged by itself or named with `-f`. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Using profiles with Compose", "Merge Compose files" and the Compose file reference for `profiles`; the `!reset` and `!override` merge tags.
- Docker documentation: the `docker compose config` and `docker compose run` references.
- roadmap.sh, "Docker": topic name "Docker Compose" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a toolbox in a van. Every job needs the hammer and the tape measure, so they sit on top. The pipe cutter is in a drawer, and comes out only when a job needs it. And when a customer has special wishes, you don't rebuild the van. You add a sheet of notes on top of the standard plan.

Compose has both. Profiles are the drawer. We add a small client service. It connects to the database and prints its version. We put it in a profile called tools. Now a plain docker compose up ignores it. It's in the file, so the team has one tested way to do it, but it doesn't run all the time. Ask Compose for its services, and it lists two. Switch on the tools profile, and it lists three. Run the client once, and we get the database version.

Override files are the sheet of notes. If there is a file named compose override next to your Compose file, it is merged automatically, with no flag. That is handy, and also a trap, because someone may not know it is there. Or you name every file on the command line, and nothing is hidden.

How does the merge work? A single value, like restart, is replaced by the later file. A mapping, like labels or environment, is merged: new keys added, same key takes the later value. And lists like ports are added to.

Our override turns restart off, and adds a label for the team, an extra port, and an environment variable. Docker compose config shows the result. Restart is off. Both labels are there. And two ports on the api, not one. That's the surprise. If you want only the ports from the override, you mark that list with the override tag. A second tag, reset, removes a key altogether.

Then we rename the file, so it's no longer merged by itself. Without it, the project has two published ports, one for the api and one for the database. When we name both files, it has three.

Keep the base file honest. Put in it what is true everywhere. An override holds only what differs. Module 11 uses this for developer settings. Here we just learned how merging works.

Your turn: list the compose files in your service's repository, and run docker compose config to see what they produce together.

</details>

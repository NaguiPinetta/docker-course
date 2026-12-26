# Lesson 4.3 · Running databases

**Covers:** running PostgreSQL from its official image for local work; the environment variables that set it up on first start; a named volume so the data outlives the container; publishing the port on 127.0.0.1 only; a health check with `pg_isready`; connecting with `psql` from the same image; why production databases usually run as a managed service. **Does not cover:** volumes in depth (Lesson [5.2](../m05-data-persistence/5-2-volumes.md)), backing up a volume (Lesson [5.5](../m05-data-persistence/5-5-backing-up-and-restoring-a-volume.md)), connecting your service's container to the database by name (Lesson [9.2](../m09-networking/9-2-user-defined-networks-and-dns-by-name.md)), running both from one Compose file (Lesson [10.3](../m10-docker-compose/10-3-volumes-and-networks-in-compose.md)), or keeping passwords out of commands (Lesson [13.4](../m13-container-security-at-runtime/13-4-secrets-at-runtime.md)).

## 1 · The idea

Think of a hotel room and a storage locker. The room is cleaned and given to someone else when you check out. Anything you want to keep, you put in the locker, which stays yours. Next time, you get a different room and open the same locker.

A database container is the hotel room: you can remove it and start a new one from the same image at any time. The data belongs in the locker, a **named volume**: storage that Docker keeps outside any container until you remove it yourself.

**Installing PostgreSQL on your laptop** means one version for every project, a service that runs all the time, and an uninstall that leaves files behind. **A container** gives each project the exact version it needs, starts in seconds and is gone when you remove it.

**The official image sets itself up from environment variables** the first time it starts on an empty data folder:

- `POSTGRES_PASSWORD`: the password of the main user. The only one that is required.
- `POSTGRES_USER` and `POSTGRES_DB`: the user and database to create (both `postgres` if you leave them out).

On later starts, with data already there, it skips the setup and ignores these variables. Changing the password variable later changes nothing.

**Where the data lives.** In this image the volume goes at `/var/lib/postgresql`; the database files go in a folder per major version below it (`19/docker`). Older guides mount `/var/lib/postgresql/data`. With the image's current versions that is wrong: the container stops with an error that explains the new place.

**Ports: only on your computer.** `-p 127.0.0.1:4450:5432` lets programs on your computer reach the database on port 4450, and nothing on your network. A plain `-p 4450:5432` would also accept connections from other machines.

**Healthy, not just running.** A database takes a few seconds to be ready after the container starts. `pg_isready`, a small program in the image, asks the server whether it accepts connections. The official image defines no health check, so you add one with `--health-cmd`, and `docker ps` then shows `(healthy)`.

**In production, teams often use a managed database** from their cloud provider: backups, upgrades, failover and monitoring are done for them. Running a database in containers in production is possible, but then those jobs are yours. Containers shine for local work, tests and throwaway copies.

## 2 · Why it matters

- **Every developer gets the same database version** as production, with one command and no installer.
- **The volume decides whether data survives.** Without it, removing the container removes the data.
- **A database open to the network is a classic incident.** Publishing on 127.0.0.1 keeps a laptop database private.

## 3 · Try it

About twenty minutes, in the folder from Lesson 4.1, with `postgres:19-trixie` pulled. The `dk-m04-` prefix marks everything this module creates, so it is easy to find and remove. The password is a fake example value; never use it for anything real.

1. Create the volume:

```bash
cd ~/docker-practice/images
docker volume create --label course=docker dk-m04-pgdata
```

2. Start PostgreSQL with the volume, a local-only port and a health check:

```bash
docker run -d --name dk-m04-db --label course=docker \
  -e POSTGRES_USER=notes -e POSTGRES_PASSWORD=example-not-a-secret -e POSTGRES_DB=notes \
  -v dk-m04-pgdata:/var/lib/postgresql -p 127.0.0.1:4450:5432 \
  --health-cmd "pg_isready -U notes -d notes" --health-interval 2s --health-start-period 5s \
  postgres:19-trixie
```

3. Watch it become healthy (run `docker ps` again until it says `healthy`), then save its health:

```bash
docker ps --filter name=dk-m04-db
docker inspect --format '{{.State.Health.Status}}' dk-m04-db > health.txt
```

4. Create a table and a row with `psql`, the PostgreSQL client that comes in the same image:

```bash
docker exec dk-m04-db psql -U notes -d notes -c "CREATE TABLE notes (id serial PRIMARY KEY, text text NOT NULL)"
docker exec dk-m04-db psql -U notes -d notes -c "INSERT INTO notes (text) VALUES ('the team checks the weekly report')"
```

5. Open an interactive session, type `\dt` to list the tables, then `\q` to leave:

```bash
docker exec -it dk-m04-db psql -U notes -d notes
```

6. Save where the port and the data are:

```bash
docker port dk-m04-db > port.txt
docker inspect --format '{{range .Mounts}}{{.Type}} {{.Name}} {{.Destination}}{{println}}{{end}}' dk-m04-db > mounts.txt
```

7. Remove the container and start a new one with the same command as in step 2, on the same volume. Run `docker ps` until it says `healthy` again:

```bash
docker rm -f dk-m04-db
docker run -d --name dk-m04-db --label course=docker \
  -e POSTGRES_USER=notes -e POSTGRES_PASSWORD=example-not-a-secret -e POSTGRES_DB=notes \
  -v dk-m04-pgdata:/var/lib/postgresql -p 127.0.0.1:4450:5432 \
  --health-cmd "pg_isready -U notes -d notes" --health-interval 2s --health-start-period 5s \
  postgres:19-trixie
docker ps --filter name=dk-m04-db
docker logs dk-m04-db
```

8. Read the row from the new container:

```bash
docker exec dk-m04-db psql -U notes -d notes -c "SELECT * FROM notes" > survived.txt
cat survived.txt
```

9. Remove what you created:

```bash
docker rm -f dk-m04-db
docker volume rm dk-m04-pgdata
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 4.3`. It reads the four files you saved and checks the health, the local-only port, the volume's place and that the row survived the new container.

**What you should see:** (1) `dk-m04-pgdata`. (2) A long container ID. (3) First `Up 1 second (health: starting)` with `127.0.0.1:4450->5432/tcp`, a few seconds later `Up 7 seconds (healthy)`. (4) `CREATE TABLE`, then `INSERT 0 1`. (5) A `notes=#` prompt; `\dt` lists one table, `notes`, owned by `notes` (the writer sent the two lines through a pipe instead of typing them). (6) `port.txt` holds `5432/tcp -> 127.0.0.1:4450`, `mounts.txt` holds `volume dk-m04-pgdata /var/lib/postgresql`. (7) The container name, a new ID, `(healthy)` after a few seconds, and a log that starts with `PostgreSQL Database directory appears to contain a database; Skipping initialization`. (8) `1 | the team checks the weekly report` and `(1 row)`. (9) The name of the container, then of the volume. IDs and times on your computer will differ.

## 4 · At work

Find out how your team runs its database for local work. These steps only read.

- Look for a database in the service's Compose file or README: which image and tag, which volume, which port.
- On your laptop, `docker ps --format '{{.Names}} {{.Ports}}'`: does any database listen on `0.0.0.0` instead of `127.0.0.1`?
- Ask which PostgreSQL (or other database) version production runs, and compare it with the local image's tag.

Questions to bring to the team:

- Does the local database match production's major version, and who updates it?
- Where does production's database run: a managed service or containers we look after?

## 5 · Check yourself

1. Why does the database need a named volume? **The data then lives outside the container, so removing or replacing the container keeps it.**
2. You change `POSTGRES_PASSWORD` and start a new container on the old volume. What happens? **Nothing changes: the setup variables are only read on the first start with an empty data folder.**
3. What is the difference between `-p 4450:5432` and `-p 127.0.0.1:4450:5432`? **The first accepts connections from the network too; the second only from your computer.**
4. What does `pg_isready` tell the health check? **Whether the server accepts connections yet, not just whether the container runs.**
5. Why do many teams use a managed database in production? **The provider handles backups, upgrades, failover and monitoring.**

## 6 · Container note

In section 4 of your service container record, write which database image and tag your team uses for local work, where its data lives, and whether its port is published on 127.0.0.1 only. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- The official PostgreSQL image's page on Docker Hub: "Environment Variables", "PGDATA" and "Initialization scripts".
- PostgreSQL documentation: `pg_isready` and `psql` reference pages, and "Upgrading a PostgreSQL Cluster".
- Docker documentation: `docker run` reference, health check options (`--health-cmd` and others), and "Volumes".
- roadmap.sh, "Docker": topic name "Databases" under "Using Third Party Images" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a hotel room and a storage locker. When you check out, the room is cleaned and given to someone else. What you want to keep goes in the locker. Next visit, a different room, the same locker.

A database container is the hotel room. You can remove it and start a fresh one any time. The data goes in the locker: a named volume, which Docker keeps until you remove it yourself.

Why run a database in a container at all? Because each project gets the exact version it needs, it starts in seconds, and it is gone when you remove it. No installer, no service running all the time, no leftovers.

Let's do it with PostgreSQL. First, we create the volume. Then we start the container. Three environment variables set up the database the first time it starts: a user, a database name, and a password. The password here is a fake example value; never use it for anything real. The volume goes at the place this image expects. Older guides give a different folder, one level deeper, and with current versions of the image that stops the container with an error. The port is published on our own computer only, so nothing on the network can reach it. And a health check runs a small program from the image that asks the server whether it accepts connections yet.

At first, Docker says the health is "starting". A few seconds later: healthy.

Now we use the database client that comes in the same image. We create a table and insert one note. Then the real test: we remove the container and start a new one with the same command. The log says the data folder already holds a database, so it skips the setup. And our note is still there.

Two things to remember. The setup variables only work on an empty data folder: changing the password there later does nothing. And in production, many teams use a managed database, where backups, upgrades and failover are done for them.

Last, we clean up: remove the container, then the volume.

Your turn: find out how your team runs its database locally, and check that its port is open to your own computer only.

</details>

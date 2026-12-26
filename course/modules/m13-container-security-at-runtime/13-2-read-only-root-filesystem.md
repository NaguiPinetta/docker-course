# Lesson 13.2 · Read-only root filesystem

**Covers:** why a container that cannot write to its own filesystem is harder to attack; finding what a service writes with `docker diff`; `--read-only` and `read_only: true`; giving back only the folders that need to be writable, as a volume or as a `tmpfs`; what breaks when you forget one (the notes service, a temporary file, a database); testing the result. **Does not cover:** what a tmpfs is and how to size it (Lesson [5.4](../m05-data-persistence/5-4-tmpfs-mounts.md)), volumes (Lesson [5.2](../m05-data-persistence/5-2-volumes.md)), dropping capabilities (Lesson [13.1](13-1-least-privilege-capabilities-and-no-new-privileges.md)), or secrets (Lesson [13.4](13-4-secrets-at-runtime.md)).

## 1 · The idea

Think of a shop at night. You lock it and leave one counter with a slot for post. Whatever a visitor does, the stock stays as you left it.

A container's root filesystem is the shelves: the program, its libraries, its settings. Normally a container can change all of it, because Docker adds a thin writable layer on top (Lesson [2.4](../m02-under-the-hood/2-4-union-filesystems-and-layers.md)). An attacker who gets code running inside can use that layer to replace the program, drop a tool, or edit a settings file. **A read-only root filesystem** takes the layer away: every write outside a few chosen places fails with `Read-only file system`, even for root. The option is `--read-only` in `docker run` and `read_only: true` in Compose.

**The work is finding what the service really writes.** Most programs write in fewer places than you would guess, and you can ask Docker. Run the service normally, use it, then run `docker diff <container>`. It lists every file the container added (`A`), changed (`C`) or deleted (`D`) compared with the image. For the practice service that is:

```
C /data
A /data/notes.db
```

One folder: the database. That is the place to give back, and it should be a **volume**, because the notes must survive. Everything else can stay locked.

**Two kinds of writable place.**

- A **volume** (or bind mount) for data that must be kept: `/data` for the notes, a database's data folder.
- A **tmpfs** for scratch space that can vanish: `/tmp`, a socket folder, a cache. It lives in memory and disappears with the container (Lesson 5.4).

**What you forgot shows up as an error.** The practice service fails its health check because it cannot open its database. A program that makes a temporary file fails because there is no `/tmp`; Python's `tempfile` says "No usable temporary directory". A database often needs two or three more places: PostgreSQL writes its socket and a lock file under `/run/postgresql`, and a scratch folder under `/tmp`. The fix is the same each time: read the error, give back that one folder, try again.

**Two things a read-only root does not do.** It does not protect the volume, which stays writable on purpose: an attacker can still change the notes. It limits what a break-in can leave behind.

In Compose it looks like this:

```yaml
    read_only: true
    tmpfs:
      - /tmp
    volumes:
      - notes-data:/data
```

## 2 · Why it matters

- **Attackers cannot plant things.** A web shell, a replaced binary or a changed settings file all need a write. A read-only root turns them into errors in your log.
- **It tells you what your service does.** The list of writable places is a small, exact description, useful in reviews.
- **It is a short job.** Most services need one volume and one tmpfs, found with `docker diff` in a minute.

## 3 · Try it

About twenty minutes. This builds on `~/docker-practice/harden` from Lesson 13.1 (if it is not there, repeat step 1 of that lesson). The database image is the one from Module 10; nothing new is downloaded. Ports 4540 and 4541 are on this computer only.

1. Run the service normally, use it, and ask Docker what it wrote:

```bash
cd ~/docker-practice/harden
docker run -d --name dk-m13-watch --label course=docker -p 127.0.0.1:4541:8080 dockercourse/notes-api:harden
sleep 2
curl -s -X POST -d '{"text": "watch me"}' http://127.0.0.1:4541/notes
curl -s "http://127.0.0.1:4541/search?q=report" > /dev/null
docker diff dk-m13-watch | tee out/2-diff.txt
docker rm -f dk-m13-watch
```

2. Make the root read-only and give it nothing, then look at the health:

```bash
docker run -d --name dk-m13-ro --label course=docker --read-only -p 127.0.0.1:4541:8080 dockercourse/notes-api:harden
sleep 2
curl -s http://127.0.0.1:4541/health | tee out/2-ro-bare.txt
docker rm -f dk-m13-ro
```

3. See what read-only changes for root, and what a program that wants `/tmp` does:

```bash
docker run --rm --label course=docker --user 0 dockercourse/notes-api:harden sh -c 'echo "# x" >> /srv/app/server.py && echo changed the code' 2>&1 | tee out/2-root-writes.txt
docker run --rm --label course=docker --user 0 --read-only dockercourse/notes-api:harden sh -c 'echo "# x" >> /srv/app/server.py && echo changed the code' 2>&1 | tee -a out/2-root-writes.txt
docker run --rm --label course=docker --read-only dockercourse/notes-api:harden python -c "import tempfile; print(tempfile.mkstemp()[1])" 2>&1 | tail -1 | tee out/2-tmp-denied.txt
docker run --rm --label course=docker --read-only --tmpfs /tmp dockercourse/notes-api:harden python -c "import tempfile; print(tempfile.mkstemp()[1])" | tee out/2-tmp-ok.txt
```

4. In `compose.yaml`, under `api:` (after `env_file: notes.env`), add the read-only root and a tmpfs. The notes volume is already there. Start it, add a note, and ask Docker what the container changed:

```yaml
    read_only: true
    tmpfs:
      - /tmp
```

```bash
docker compose up -d --build --wait api
docker compose config > out/2-config.txt
curl -s -X POST -d '{"text": "read-only root, writable volume"}' http://127.0.0.1:4540/notes | tee out/2-note.txt
docker diff dk-m13-harden-api-1 | tee out/2-diff-ro.txt
curl -s http://127.0.0.1:4540/notes | tee out/2-notes.txt
docker compose down
```

5. Now the database. First make only its root read-only (add `read_only: true` under `db:`, after `env_file: db.env`), start it, read the log, and remove its volume so the next try starts clean:

```bash
docker compose up -d db
sleep 6
docker compose logs db 2>&1 | grep -iE "read-only|could not|FATAL" | head -3 | tee out/2-db-bare.txt
docker compose down -v
```

6. Add the two folders the log asked for, start it again, and ask whether it accepts connections:

```yaml
    read_only: true
    tmpfs:
      - /tmp
      - /run/postgresql
```

```bash
docker compose up -d --wait db
docker compose exec db pg_isready | tee out/2-db-ok.txt
docker compose config > out/2-config.txt
docker compose down -v
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 13.2`. It reads the files in `out/` and your `compose.yaml`: what the service writes, the errors, a read-only api with `/tmp` and the volume, an empty `docker diff`, and the database.

**What you should see:** (1) `C /data` and `A /data/notes.db`: the only things the service wrote. (2) `{"status": "error", "detail": "unable to open database file"}`. (3) `changed the code` for the normal root, then `sh: 1: cannot create /srv/app/server.py: Read-only file system` with `--read-only`; Python says `FileNotFoundError: [Errno 2] No usable temporary directory found in ['/tmp', '/var/tmp', '/usr/tmp', '/srv']`, and with a tmpfs it prints a path like `/tmp/tmpf7r2wt2n` (the name differs on your computer). (4) `{"id": 1, "text": "read-only root, writable volume"}`, an empty `docker diff` (the volume holds the database, so the container's own layer changed nothing), and the notes list with your note; the number depends on how many notes the volume already holds. (5) A few log lines such as `chmod: changing permissions of '/run/postgresql': Read-only file system` and `FATAL:  could not create lock file "/var/run/postgresql/.s.PGSQL.5432.lock": Read-only file system`. (6) `/var/run/postgresql:5432 - accepting connections`. I measured these on Docker Desktop 29.8.2; log lines can differ with the image version.

## 4 · At work

Reading changes nothing. On a laptop copy of your service:

- Run it normally, use it for a few minutes, and read `docker diff <container>`.
- Try `read_only: true` on a copy, read the first error, add one folder, and repeat until it is healthy. A long list may mean the service writes into its own code folder.

Agree with your team before you change a shared file.

Questions to bring to the team:

- Which folders does each of our services write to, and which of them must be kept?
- Where do we keep that list, so a new colleague can see why each tmpfs is there?

## 5 · Check yourself

1. What does `read_only: true` stop? **Writes to the container's root filesystem, even by root; only mounted volumes and tmpfs folders stay writable.**
2. How do you find out what a service writes? **Run it normally, use it, and read `docker diff`: `A` added, `C` changed, `D` deleted.**
3. When do you use a volume and when a tmpfs? **A volume for data that must survive; a tmpfs for scratch files that can disappear with the container.**
4. A read-only container fails with "No usable temporary directory". What now? **Add a tmpfs for `/tmp` and try again.**
5. Does a read-only root protect the data volume? **No: the volume stays writable on purpose, so it needs its own care (Module 5, backups).**

## 6 · Container note

In section 13 of your service container record, list the folders your service must be able to write, and for each one say volume or tmpfs and why. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker run` reference (`--read-only`, `--tmpfs`), `docker container diff`, and the Compose file reference for `read_only` and `tmpfs`, docs.docker.com (read 2026-12-22).
- Docker Official Image `postgres` on Docker Hub: the notes on running with `--read-only` (read 2026-12-22).
- roadmap.sh, "Docker": topic list only.

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a shop at night. You do not leave the shelves open for anyone to rearrange. You lock up and leave one counter with a slot for post. Whatever a visitor does, the stock stays as you left it.

A container's root filesystem is the shelves. Normally Docker puts a thin writable layer on top, so the container can change anything. If someone breaks in, that layer lets them replace the program, drop a tool, edit a settings file.

A read-only root takes that layer away. It is one switch, in the run command and in Compose. Every write outside the places you choose fails, even for root. We show it: as root, the service's code can be edited. With the switch on, the same edit answers read-only file system.

The real work is finding what the service writes. Run it normally, use it, then ask Docker what changed in the container, with its diff command. It lists what was added, changed or deleted. For our notes service, that is one folder: the database. So we give back one volume, because the notes must survive.

Scratch space is different. A tmpfs is a folder kept in memory that disappears with the container. Many programs want the temporary folder. Python's temporary files fail without it, so we add one.

Forget a place, and you get an error right away, not a quiet change. The practice service even fails its health check, because it cannot open its database. A database needs a few more places. With PostgreSQL, the log says it cannot create its lock file in the folder for runtime files. Add that folder as a tmpfs, start again, and it accepts connections.

Keep the list short, and write down why each entry is there. A long list may mean the service writes into its own code.

One honest limit: the volume stays writable. Read-only does not protect your data. It limits what a break-in can leave behind. It also makes your containers more alike: nothing is written into the image layer, so replacing a container loses nothing, and the short list of writable places becomes a description of the service that a reviewer can read in a minute.

Your turn: run your service, use it, and read what the diff command lists.

</details>

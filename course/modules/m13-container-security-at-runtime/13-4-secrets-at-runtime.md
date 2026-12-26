# Lesson 13.4 · Secrets at runtime

**Covers:** the places an environment variable shows up (`docker inspect`, `docker compose config`, a shell inside the container, process listings); giving a container a secret as a file with Compose `secrets:` (a file on your computer, mounted read-only under `/run/secrets`); the `_FILE` convention that many images support; how to check where the secret really appears, who may read it, and what to do about it in Git; what a leaked secret needs. **Does not cover:** keeping secrets out of images at build time (Lesson [7.3](../m07-image-size-and-security/7-3-keeping-secrets-out-of-images.md)), env files and `.gitignore` for settings (Lesson [10.2](../m10-docker-compose/10-2-services-ports-and-env-files.md)), secrets in CI (Lesson [14.1](../m14-continuous-integration/14-1-building-images-in-ci.md)), or secret stores such as Vault or a cloud's manager (Lesson [15.5](../m15-deploying-containers/15-5-choosing-for-your-service.md) names the choice).

## 1 · The idea

Think of a hotel safe versus a note on the room door. A note on the door is read by anyone who walks past: the cleaner, a guest, a visitor. A safe in the room is opened by the guest alone.

The usual way to give a container its database password is an **environment variable**, `POSTGRES_PASSWORD=...`, set with `environment:` or `env_file:`. It works, and it is the note on the door: the token is out of the image (Lesson 7.3) but still in the container's settings. It shows up in these places:

- `docker inspect` prints it in the container's `Config.Env`, for anyone who can run Docker commands on the host.
- `docker compose config` prints it, so a pasted config in a ticket or a chat leaks it.
- A shell in the container (`docker exec ... env`) lists it, and so does `/proc/<pid>/environ`.
- Many programs print their environment when they crash.

**A secret as a file is better, with limits.** Compose has a `secrets:` key. You name a file on your computer, and Compose mounts it into the container as a read-only file at `/run/secrets/<name>`. The program reads the file when it needs the value:

```yaml
services:
  db:
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets:
      - db_password

secrets:
  db_password:
    file: ./secrets/db_password.txt
```

Many official images support a **`_FILE` variable**: `POSTGRES_PASSWORD_FILE` makes the PostgreSQL image read the password from that path. Only the path is in the environment, never the value. In your own service, read `API_TOKEN_FILE`, open the file, and use its content.

**What this does, and does not, protect.** Measured on Docker Desktop: the secret is a file under `/run/secrets`, mounted read-only from your computer's file (a bind mount: not in the image, not a tmpfs). `docker inspect` and `docker compose config` list the path, not the value. The value is gone from the environment and the process list.

It does not hide the secret from root on the host or in the container. It is still **plain text on disk**, so the file stays out of Git (a line `secrets/` in `.gitignore`), and real deployments should take it from a store the platform manages (Lesson 15.5).

**Who may read the file inside the container?** On Linux, a bind-mounted file keeps its owner and mode from the host. If it is owned by you with mode `600`, a container user 10001 cannot read it. Make it readable (`chmod 644`). The long form of `secrets:` has `uid`, `gid` and `mode`, but the Compose specification says `uid`, `gid` and `mode` are not implemented for file secrets, so a `mode` you set is not applied (I saw this on Docker Desktop). Check where the service really runs. Docker Desktop on a Mac makes the file look as if the container's user owns it, which can hide this problem. I did not run the Linux case.

**If a secret leaks, replace it.** Removing the line from Git does not help, the old commit still has it. Treat a secret that appeared in a chat, a log or a commit as burned: change it at its source, update the file, restart the service.

## 2 · Why it matters

- **Fewer places to leak from.** The value is in one file, not in a config dump, a crash report and a process list.
- **It prepares for a real store.** A service that reads a file can later read one from a secret manager.

## 3 · Try it

About twenty minutes. Every secret here is fake: a value starting `example-not-a-secret`, made up by a command. This builds on `~/docker-practice/harden` (Lesson 13.1); nothing is downloaded. Keep your earlier changes to `compose.yaml`.

1. See where a password in an environment file shows up. Start the database with the password in `db.env` and count the places:

```bash
cd ~/docker-practice/harden
cp db.env.example db.env
docker compose up -d --wait db
{ echo "inspect: $(docker inspect --format '{{json .Config.Env}}' dk-m13-harden-db-1 | grep -c 'POSTGRES_PASSWORD=')"
  echo "exec: $(docker compose exec -T db env | grep -c 'POSTGRES_PASSWORD=')"
  echo "config: $(docker compose config | grep -c 'POSTGRES_PASSWORD:')"; } | tee out/4-before.txt
docker compose down -v
```

2. Make the secret files, with values made up now, and take the password out of `db.env`:

```bash
mkdir -p secrets
printf 'example-not-a-secret-%s' "$RANDOM" > secrets/db_password.txt
printf 'example-not-a-secret-%s' "$RANDOM" > secrets/api_token.txt
grep -v POSTGRES_PASSWORD db.env.example > db.env
```

3. Change `compose.yaml`. Under `db:` (before `read_only:` if you have it) add the `_FILE` variable and the secret; under `api:` add a secret; under `dbclient:` use the file instead of the variable; and add the top-level `secrets:` block at the end of the file:

```yaml
    # db:
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets:
      - db_password
    # api:
    secrets:
      - api_token
    # dbclient: secrets: [db_password], and in command replace $$POSTGRES_PASSWORD by $$(cat /run/secrets/db_password)

secrets:
  api_token:
    file: ./secrets/api_token.txt
  db_password:
    file: ./secrets/db_password.txt
```

4. Start the project and look for the password in the same three places:

```bash
docker compose config > out/4-config.txt
docker compose up -d --wait api db
{ echo "inspect: $(docker inspect --format '{{json .Config.Env}}' dk-m13-harden-db-1 | grep -c 'POSTGRES_PASSWORD=')"
  echo "exec: $(docker compose exec -T db env | grep -c 'POSTGRES_PASSWORD=')"
  echo "config: $(docker compose config | grep -c 'POSTGRES_PASSWORD:')"; } | tee out/4-after.txt
```

5. Find the secret inside the container, and what Docker knows about the mount:

```bash
docker compose exec -T db ls -l /run/secrets | tee out/4-ls.txt
docker compose exec -T db grep secrets /proc/mounts | tee out/4-mount.txt
docker inspect --format '{{range .Mounts}}{{.Type}} {{.Destination}} {{.RW}}{{"\n"}}{{end}}' dk-m13-harden-db-1 | grep secrets | tee out/4-inspect-mounts.txt
docker compose exec -T api head -c 20 /run/secrets/api_token | tee out/4-api-secret.txt
```

6. Prove the password works: the client reads the same file and logs in over the network. Then clean up:

```bash
docker compose --profile tools run --rm -T dbclient | tee out/4-client.txt
docker compose --profile tools down -v
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 13.4`. It reads the files in `out/`, your `compose.yaml`, `db.env`, `.gitignore` and the fake secret, and checks that the password left the environment, the secret is a read-only file, and the client could log in. Use the Check it card after this one to write the Compose keys.

**What you should see:** (1) Three lines: `inspect: 1`, `exec: 1`, `config: 1`. (4) `inspect: 0`, `exec: 0`, `config: 0`; the config lists `target: /run/secrets/db_password`,. (5) A listing with one file, `db_password`, of about 26 bytes (`example-not-a-secret-` plus a number of up to five digits); a mount line like `/run/host_mark/private /run/secrets/db_password fakeowner ro,nosuid,nodev,relatime,fakeowner 0 0`; `bind /run/secrets/db_password false` (a bind mount, not writable); and `example-not-a-secret` (the first 20 characters). The owner and mode depend on your computer (I saw `root root` and `-rw-r--r--`). (6) `PostgreSQL 19.0 (Debian ...)`; the numbers depend on the image. Measured on Docker Desktop 29.8.2, Compose 5.5.1.

## 4 · At work

Reading changes nothing.

- Search your Compose files for `PASSWORD`, `TOKEN`, `SECRET` and `KEY` in `environment:` and `env_file:`. Does each image support a `_FILE` form?
- Run `git log -p -S'PASSWORD' -- '*.yaml' '*.env'` to see whether a real value was ever committed. If yes, it is burned: change it at its source.
- Check that `.gitignore` has `secrets/` and that an example file with fake values is committed.

Changing how a deployed service gets its secrets is something to agree with your team first.

Questions to bring to the team:

- Where do our real secrets live today, and who can read them?
- Which of our images support `_FILE`, and which need a code change?

## 5 · Check yourself

1. Name two places where an environment variable secret shows up. **`docker inspect` and `docker compose config`; also `env` in a shell.**
2. Where does a Compose file secret appear inside the container? **As a read-only file under `/run/secrets/`.**
3. What does `POSTGRES_PASSWORD_FILE` do? **It makes the image read the password from that file instead of from `POSTGRES_PASSWORD`.**
4. A secret file works on a Mac but a Linux server says "permission denied". Why? **A bind-mounted file keeps its host owner and mode; the container's user may not be allowed to read it.**
5. A password was committed to Git. Is deleting the line enough? **No: the history keeps it; replace the secret.**

## 6 · Container note

In section 13 of your service container record, list every secret your service uses, where it comes from today (environment or file), and where it should come from. Mark it decided, guess (?) or open. Never write a value there.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Manage secrets securely in Docker Compose" and the Compose file reference for `secrets`, docs.docker.com (read 2026-12-22).
- Docker Official Image `postgres` on Docker Hub: "PostgreSQL environment variables" and the `_FILE` form (read 2026-12-22).
- roadmap.sh, "Docker": topic list only.

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a hotel safe against a note on the room door. A note is read by anyone passing by. A safe opens for the guest alone.

The usual way to give a container its database password is an environment variable. It works, and it is the note on the door. The inspect command prints it. The compose config command prints it, so a pasted config in a ticket leaks it. A shell in the container lists it, and so do the processes. A crash report can print it.

We count the places for the practice database: one in inspect, one in the container's environment, one in the config. Three notes on three doors.

Compose has a better tool: secrets. You name a file on your computer. Compose mounts it read-only inside the container, in a secrets folder under the run folder. The program reads the file when it needs the value.

Many official images understand a variable whose name ends in file. For PostgreSQL, the password variable with that ending points at the file, so only the path is in the environment, never the value. We make the files with a fake value made up on the spot, take the password out of the env file, start again, and count: zero, zero, zero.

Inside the container the secret is one read-only file. Inspect shows the mount and where it comes from, not the value. A client container reads the same file, logs in, and prints the database version. The password works.

Know the limits. Root on the host can still read your file. It is plain text on your disk, so keep it out of Git. And on Linux, a mounted file keeps its owner and mode, so check that the container's user can read it. The Compose specification says that the owner and mode settings are not implemented for file secrets, so do not count on them. A Mac can hide the problem altogether, so check where the service really runs.

If a secret leaks, replace it at its source. Deleting a line from Git does not help, because the history still has it. A password that appeared in a chat or a log counts as leaked too. Change it, update the file, and restart the service.

Your turn: search your Compose files for password and token in environment lines, and ask who could read them today.

</details>

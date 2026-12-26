# Lesson 10.2 · Services, ports and env files

**Covers:** adding a second service (the PostgreSQL image of Lesson 4.3) to the file; how `ports` ties a port on your computer to a port in the container; three ways to give a service its settings (`environment`, `env_file` and `${VARIABLE}` in the file) and the one place each belongs; keeping a password out of `compose.yaml` and out of Git; a one-off container with `docker compose run`. **Does not cover:** volumes and the network between the services (Lesson [10.3](10-3-volumes-and-networks-in-compose.md)), waiting until the database is ready (Lesson [10.4](10-4-start-order-with-health-checks.md)), Docker's own secrets feature (Lesson [13.4](../m13-container-security-at-runtime/13-4-secrets-at-runtime.md)), or choosing a database image (Lesson [4.1](../m04-using-third-party-images/4-1-finding-images-you-can-trust.md)).

## 1 · The idea

Think of a house with two rooms. The shop room faces the street, so it needs a door. The store room behind it does not need a street door; you only need a key so that you, the owner, can walk in. In Compose, each room is a **service**, and a **port** is a door to your computer.

Services sit side by side under `services:`. Add the database from Module 4 next to `api`:

```yaml
  db:
    image: postgres:19-trixie
    labels:
      course: docker
    restart: unless-stopped
    env_file: db.env
    ports:
      - "127.0.0.1:4511:5432"
```

A note about the practice service: notes-api keeps its notes in a SQLite file under `/data` and does not use this database. The PostgreSQL service is here so you practise the pattern a service with a real database needs, which your service at work probably has.

**Ports.** The short form is `"HOST_ADDRESS:HOST_PORT:CONTAINER_PORT"`. The container port is where the program inside listens; the host port is the door on your computer. Leave out the address and Docker opens the door on every address of your computer, so your whole network can knock. For local work write `127.0.0.1:` on every port, the database too. Services reach each other by service name (Lesson 10.3), so the database needs a published port only when you want to open it from your own tools.

**Three places for settings.** They look alike and do different jobs.

- **`environment:`** puts `KEY: value` pairs straight into the container. Fine for harmless values, such as `LOG_LEVEL: debug`.
- **`env_file:`** reads the pairs from a file and puts them into the container. The file is not in the Compose file, so it can stay out of Git. This is where a password goes.
- **`${NAME}` in `compose.yaml`** is filled in by Compose before it does anything else, from your shell or from a file named `.env` next to the Compose file. It changes the *file*, not the container. `${NOTES_PORT:-4510}` means "the value of `NOTES_PORT`, or 4510 if there is none".

The classic mix-up: a file called `.env` fills in `${...}` in the Compose file, but it does **not** go into the containers. For that you need `env_file:`.

**A password in the file is a password in Git.** `POSTGRES_PASSWORD: example-not-a-secret` under `environment:` is readable by everyone who can read the repository, forever, in every old version. Instead keep the real values in `db.env`, add `db.env` to `.gitignore`, and commit only `db.env.example` with fake values, so a colleague knows which keys to fill in. The values in this course are fake; use your team's way of sharing real ones.

**One surprise.** `docker compose config` writes the contents of env files into its output, so the password appears. Treat that output as secret: do not paste it into a chat or a ticket.

**A one-off container.** `docker compose run --rm api` starts a new container from a service's settings, without touching the running one, and `--rm` removes it when it ends. It publishes no ports, unless you ask: `docker compose run --rm -p 127.0.0.1:4512:8080 api` runs a second copy of the service on port 4512. Stop it with Ctrl+C.

## 2 · Why it matters

- **A database door open to the network is a classic incident.** `127.0.0.1:` on the port keeps a laptop database private.
- **Secrets stay out of the repository.** Compose files get reviewed, copied and pasted; env files that are not committed do not.
- **The same file works on every laptop.** `${NOTES_PORT:-4510}` lets one person move a port that is taken, without editing a shared file.

## 3 · Try it

About twenty minutes, in the folder from Lesson 10.1 (if you have not done it, run `bash ~/docker-course/practice/m10-compose.sh` first and copy the file of that lesson). The password in `db.env.example` is a fake example value.

1. Make your own `db.env` and see that Git is told to ignore it:

```bash
cd ~/docker-practice/compose
cp db.env.example db.env
cat .gitignore
```

2. Open `compose.yaml`. Add the `db` service from above under `api`, and change the port of `api` to `"127.0.0.1:${NOTES_PORT:-4510}:8080"`. Then save what Compose understood, with and without a value for the variable:

```bash
docker compose config --quiet
docker compose config > out/2-config.txt
NOTES_PORT=4512 docker compose config | grep published > out/2-port.txt
cat out/2-port.txt
```

3. Start both services, wait about six seconds, and list them:

```bash
docker compose up -d
docker compose ps > out/2-ps.txt
cat out/2-ps.txt
```

4. Ask the database who you are. `-T` turns off the terminal, which you want when the output goes to a file:

```bash
docker compose exec -T db psql -U notes -d notes -At -c 'SELECT current_user, current_database()' > out/2-psql.txt
cat out/2-psql.txt
```

5. Count how often the word PASSWORD appears in your Compose file:

```bash
grep -c PASSWORD compose.yaml > out/2-grep.txt
cat out/2-grep.txt
```

6. Remove the containers:

```bash
docker compose down
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 10.2`. It reads `compose.yaml`, `.gitignore` and the files you saved in `out/`.

**What you should see:** (1) `db.env` and `out/` on two lines. (2) No output from `--quiet`. In `out/2-port.txt` two lines: `published: "4512"` for `api` and `published: "4511"` for `db`. Without the variable, `api` stays on 4510. (3) Compose creates the network and both containers; `ps` shows `api` on `127.0.0.1:4510->8080/tcp` and `db` on `127.0.0.1:4511->5432/tcp`, both `Up`. (4) `notes|notes`: the user and the database that `db.env` told the image to create. (5) `0`: the password is not in the Compose file (`grep` exits with an error code when it finds nothing, which is fine). (6) Both containers and the network are removed. The database has no volume yet, so its data goes too: Lesson 10.3 fixes that.

## 4 · At work

Read your service's setup and look for secrets. These steps only read.

- In your Compose file, search for `PASSWORD`, `SECRET`, `TOKEN` and `KEY`. Is any value written there? Look in `environment:` and in `args:` under `build`.
- Check `.gitignore` and the files in the repository: is there an env file with real values, or an `.env.example` with fake ones?
- Run `docker ps --format '{{.Names}} {{.Ports}}'` on your laptop. Does any port show `0.0.0.0` or no address?

Questions to bring to the team:

- Where do the real values live, and who may read them? How does a new colleague get them?
- Does the Compose file publish any port on every address, and does it have to?

## 5 · Check yourself

1. What does `env_file:` do that `${NAME}` does not? **It puts the values into the container; `${NAME}` only changes the text of the Compose file.**
2. Why put the password in `db.env` and not under `environment:`? **`db.env` stays out of Git, while the Compose file is committed and read by everyone.**
3. What is wrong with `"4511:5432"` for a database on your laptop? **No address means every address, so other computers on the network can reach the database.**
4. What does `${NOTES_PORT:-4510}` mean? **Use the value of `NOTES_PORT` if it is set, otherwise 4510.**
5. Why be careful with the output of `docker compose config`? **It prints the values from env files, passwords included.**

## 6 · Container note

In section 10 of your service container record, write where your service's settings and secrets live (in the Compose file, in an env file, or elsewhere), which of them are secret, and whether every published port has `127.0.0.1:`. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: the Compose file reference for `ports`, `environment` and `env_file`; "Interpolation" and "Environment variables in Compose" (the `.env` file and `${VAR:-default}`).
- Docker documentation: the `docker compose run` and `docker compose config` references.
- The official PostgreSQL image's page on Docker Hub: "Environment Variables".
- roadmap.sh, "Docker": topic name "Docker Compose" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a house with two rooms. The shop faces the street, so it needs a door. The store room behind it needs no street door, only a key for the owner. In Compose, each room is a service, and a port is a door to your computer.

We add the database from Module 4 next to our api. Same shape as before: an image with a pinned tag, a label, a restart policy, and a port. A port has three parts: an address, the port on your computer, and the port in the container. Leave out the address, and Docker opens that door on every address of your computer, so the whole network can knock. So the address that means this computer only goes in front of every port. Even the database. And a note: our practice service does not use this database. It is there so you can practise the pattern.

Now settings. Compose gives you three places, and they look alike. Environment puts key and value straight into the container. Env file reads them from a file and puts them into the container. And the third is a placeholder in the Compose file, which Compose fills in before anything starts, from your terminal or from a file named just dot env. That changes the Compose file, not the container. The values do not go into your containers. That is the classic mix-up.

The password is the important one. If you write it under environment, everyone who can read the repository can read it, in every old version. So it goes in a separate env file for the database, and Git is told to ignore that file. What you commit is an example copy, with fake values, so a colleague knows which keys to fill in.

In the Try it, we copy the example, add the service, and run docker compose config. It shows the file as Compose understood it, with each port and its address. And it also shows the password, from the env file. So never paste that output into a chat.

Then we start both services and ask the database who we are. It answers with the user and the database that our env file told it to create. And when we search the Compose file for the word password, it is not there.

Your turn: search your service's Compose file for passwords, and look at every published port.

</details>

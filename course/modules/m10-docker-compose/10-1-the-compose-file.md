# Lesson 10.1 · The Compose file

**Covers:** why a long `docker run` command is a weak way to keep a service's settings; what Docker Compose is; the file `compose.yaml` and its main keys (`name`, `services`, `build`, `image`, `labels`, `restart`, `env_file`, `ports`); the project and the names Compose gives to what it creates; `docker compose config`, `up`, `ps` and `down`; turning the run recipe of Module 3 into a file. **Does not cover:** a second service, interpolation and secrets in env files (Lesson [10.2](10-2-services-ports-and-env-files.md)), volumes and networks (Lesson [10.3](10-3-volumes-and-networks-in-compose.md)), start order (Lesson [10.4](10-4-start-order-with-health-checks.md)), profiles and override files (Lesson [10.5](10-5-profiles-and-override-files.md)), the other everyday commands (Lesson [10.6](10-6-docker-compose-day-to-day.md)), or rebuilding on every save (Lesson [11.1](../m11-developer-experience/11-1-hot-reloading-with-compose-watch.md)).

## 1 · The idea

Think of a recipe. You can tell a new colleague how to cook the dish out loud, every time: which pan, how hot, how long. Or you can pin a recipe card to the fridge. The card does not change the dish. It means everybody cooks the same one, and a change is one edit to one card.

The run recipe from [Lesson 3.6](../m03-running-containers/3-6-resource-limits.md) is the spoken version: one `docker run` command with ten options, copied from a chat message into a terminal. **Docker Compose** is the card. It is part of Docker (you type `docker compose`, two words) and it reads a text file that describes your containers, then makes them match. That file is the **Compose file**, named `compose.yaml`.

**YAML** is the file format: `key: value` lines, where indentation (spaces, never tabs) shows what belongs to what, and `-` starts a list item.

The recipe from Module 3 becomes this:

```yaml
name: dk-m10-notes

services:
  api:
    build:
      context: .
      labels:
        course: docker
    image: dockercourse/notes-api:compose
    labels:
      course: docker
    restart: unless-stopped
    mem_limit: 128m
    cpus: 0.5
    env_file: notes.env
    ports:
      - "127.0.0.1:4510:8080"
```

Each line is a `docker run` option with a name you can read:

| `docker run` | In the file |
|---|---|
| `docker build -t dockercourse/notes-api:compose .` | `build: context: .` and `image: dockercourse/notes-api:compose` |
| `--label course=docker` | `labels:` (on the service, and on the image under `build`) |
| `--restart unless-stopped` | `restart: unless-stopped` |
| `--memory 128m --cpus 0.5` | `mem_limit: 128m` and `cpus: 0.5` |
| `--env-file notes.env` | `env_file: notes.env` |
| `-p 127.0.0.1:4510:8080` | `ports:` with the same text, in quotes |
| `--name notes-web` | not needed: the service is called `api` |
| `-d` | `docker compose up -d` |

**Words to know.** A **service** is one kind of container in your application: the recipe for it, not one running copy. The **project** is the whole group, named by `name:` at the top. Without `name:`, Compose uses the folder's name, which differs from one laptop to the next; set it. Compose names what it creates after the project: the container `dk-m10-notes-api-1` (project, service, a number) and a network `dk-m10-notes_default`.

**Quote the ports.** YAML reads some numbers as other numbers, so write `"127.0.0.1:4510:8080"` in quotes. And the address matters as it did in Module 3: without `127.0.0.1:` the port is open to your whole network.

**One command shows what Compose understood.** `docker compose config` prints the file with every default filled in and every path made absolute. Your `ports` line comes back as `host_ip: 127.0.0.1`, `published: "4510"`, `target: 8080`; the values of `notes.env` appear under `environment`. If the file has a mistake, it says where.

**Older names.** Older files are often `docker-compose.yml`, started with `docker-compose` (one word, the old standalone program), and begin with `version: "3.8"`. Today's Compose ignores `version` and warns about it. Use `compose.yaml` and `docker compose`.

## 2 · Why it matters

- **The file is the run recipe that cannot drift.** It lives in Git, so a review sees every change to ports, limits and labels.
- **One command starts and stops everything.** `up -d` and `down` replace a page of copied commands, and replace them the same way for every colleague.
- **The labels still do their job.** `course: docker` on the service puts the label on the container, so the cleanup of Module 8 finds it.

## 3 · Try it

About fifteen minutes. The folder has the service, its `Dockerfile`, `notes.env` and the old `run.sh`.

1. Get the folder and read the old command:

```bash
bash ~/docker-course/practice/m10-compose.sh
cd ~/docker-practice/compose
cat run.sh
```

2. Create `compose.yaml` in that folder with the file shown above. Then ask Compose to read it and save what it understood:

```bash
docker compose config --quiet
docker compose config > out/1-config.txt
cat out/1-config.txt
```

3. Build the image and start the service:

```bash
docker compose up -d --build
```

4. Wait three seconds, then look at it and ask for its health:

```bash
docker compose ps > out/1-ps.txt
cat out/1-ps.txt
curl -s http://127.0.0.1:4510/health > out/1-health.txt
cat out/1-health.txt
```

5. Check that the container carries your label:

```bash
docker ps --filter label=com.docker.compose.project=dk-m10-notes --format '{{.Names}} {{.Label "course"}}' > out/1-labels.txt
cat out/1-labels.txt
```

6. Stop and remove it:

```bash
docker compose down
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 10.1`. It reads `compose.yaml` and the files you saved in `out/`: the resolved configuration, the status, the health answer and the labels.

**What you should see:** (1) The `docker run` command from Module 3 without the volume (that comes in Lesson 10.3). (2) `--quiet` prints nothing, which means the file is valid; the saved configuration starts with `name: dk-m10-notes`, and `ports` shows `host_ip: 127.0.0.1`, `published: "4510"`, `target: 8080`, and `environment` shows `DATA_DIR: /data` and `PORT: "8080"`. (3) Compose builds the image (the first time it takes longer, because of the slow index step of Lesson 6.4), creates the network `dk-m10-notes_default` (it has no `course` label yet; Lesson 10.3 fixes that) and the container, and ends with `Container dk-m10-notes-api-1 Started`. (4) One row for `dk-m10-notes-api-1` with `Up` and `127.0.0.1:4510->8080/tcp`; then `{"status": "ok"}`. Right after `up`, `curl` may print nothing: Python is still loading the index, and Lesson 10.4 shows how to wait properly. (5) `dk-m10-notes-api-1 docker`. (6) `Container dk-m10-notes-api-1 Removed` and `Network dk-m10-notes_default Removed`. The image `dockercourse/notes-api:compose` stays; Lesson 10.6 removes it. Times and IDs on your computer differ.

## 4 · At work

Find out whether your service already has a Compose file. These steps only read.

- Look in the repository for `compose.yaml`, `compose.yml`, `docker-compose.yml` or `docker-compose.yaml`, and for a `version:` line at the top.
- Run `docker compose config > /tmp/resolved.yaml` in that folder and read the result. Careful: it also prints the values of env files, so do not paste it into a ticket or a chat.
- Put the file next to your `docs/run.md` from Module 3. Do they describe the same ports, limits and settings?

Questions to bring to the team:

- Which is the truth for running the service locally: the run recipe, the Compose file, or something in the README?
- Does the Compose file set `name:`, so the project is called the same thing on every laptop?

## 5 · Check yourself

1. What does a Compose file give you that a copied `docker run` command does not? **One reviewed, versioned description of the setup that every colleague starts the same way.**
2. What is the difference between a service and a container? **A service is the recipe for one kind of container in the file; the container is one running copy of it.**
3. Why write `"127.0.0.1:4510:8080"` in quotes and with the address? **Quotes stop YAML reading the number in another way, and the address keeps the port closed to the rest of the network.**
4. What does `docker compose config` do? **It prints the file as Compose understood it, with defaults and env file values filled in, and reports mistakes.**
5. Which command name and file name do you use today? **`docker compose` (two words) and `compose.yaml`, without a `version:` line.**

## 6 · Container note

In section 10 of your service container record, write the name of your service's Compose file, the project name it uses, and whether the file and the run recipe in `docs/run.md` say the same. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Docker Compose", "The Compose Specification" and the Compose file reference (`services`, `name`, `build`, `ports`), at docs.docker.com.
- Docker documentation: the `docker compose config`, `up`, `ps` and `down` command references.
- roadmap.sh, "Docker": topic name "Docker Compose" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a recipe. You can explain the dish out loud to every new colleague: which pan, how hot, how long. Or you can pin a recipe card to the fridge. The card does not change the dish. It makes sure everyone cooks the same one, and when something changes, you edit one card.

In Module 3 we wrote down how to run our service: one docker run command with ten options. That is the spoken version. It lives in a chat message, and it drifts.

Docker Compose is the card. You write a small text file, the Compose file, and Docker reads it. It is written in YAML: a name, a colon and a value on each line, with indentation to show what belongs to what.

Here is our run command as a file. The service has a name, api. Build says where the Dockerfile is, and image gives the result a name. Labels, restart, memory and CPU limits, the env file, and the port. Each line is one option from the command, now with a name you can read. The port is in quotes, because YAML can misread numbers, and it keeps the address in front, so only this computer can reach it.

At the top, name sets the project name. Without it, Compose uses the folder name, and that is different on every laptop.

Before starting anything, we run docker compose config. It prints the file the way Compose understood it, with defaults filled in. If something is wrong, it tells us where.

Now docker compose up, in the background, with a build first. Compose builds the image, creates a network, starts the container, and names everything after the project. Docker compose ps shows it running, with its port open to this computer only. Give it a few seconds, and the health address answers. And the container carries our label, so the cleanup from Module 8 will find it.

Docker compose down stops it and removes the container and the network. The image stays, and so does the file. That is the point.

Your turn: look in your service's repository for a Compose file, and compare it with the run recipe. Do they say the same thing?

</details>

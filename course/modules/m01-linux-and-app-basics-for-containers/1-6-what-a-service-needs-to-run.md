# Lesson 1.6 · What a service needs to run

**Covers:** the questions that describe what any service needs to run (runtime, start command, ports, settings, files it reads and writes, other services, health and stopping); finding the answers by reading the code and by watching the service run with `docker logs`, `docker top` and `docker diff`; writing them down as a service profile. **Does not cover:** publishing ports in depth (Lesson [3.2](../m03-running-containers/3-2-ports-environment-variables-and-names.md)), keeping data with volumes (Module [5](../m05-data-persistence/README.md)), health checks in the image (Lesson [6.7](../m06-building-images/6-7-health-checks.md)), connecting services to each other (Module [9](../m09-networking/README.md)), or secrets (Lesson [13.4](../m13-container-security-at-runtime/13-4-secrets-at-runtime.md)).

## 1 · The idea

Think of moving a small shop to a new building. Before anything is packed, someone walks through with a list: what needs power, which doors customers use, which keys open what, which shelves hold stock that must not be lost, and which suppliers deliver here. Skip the walk-through and the shop opens on the new site with no till and the stock left behind.

Putting a service in a container is that move. The container is a new building with nothing in it that you did not bring. So before you write a Dockerfile for a real service, you walk through what it needs. The result is a **service profile**: one page that answers the same questions for any service.

**Six questions describe almost any service**, plus two about its health:

1. **What runs it?** The runtime and its version (Lesson 1.5) and any system packages (Lesson 1.3).
2. **How does it start?** The exact command, from which folder, and anything that must happen first (Lesson 1.2).
3. **Where does it listen?** The **port** or ports, the numbered doors other programs knock on, such as 8080.
4. **What is it told?** Its **settings**: environment variables, config files, command-line options, each with its default. **Secrets** (passwords, tokens, keys) are settings too, but you list their names, never their values.
5. **What does it read and write?** Files it only reads (code, templates, a built index) can live in the image. Files it writes are the hard part: which of them must survive a restart?
6. **Who does it talk to?** Databases, caches, queues, other services, outside APIs: each one is something the container must be able to reach.

And for the platform that runs it: **how do you know it is healthy** (an address that answers when it works, such as `/health`), and **how does it stop** (which signal it handles, and how long it needs to finish).

**Two ways to find the answers.** Read the code and its docs: `grep` for the settings (Lesson 1.1), look for the start command and the port. Then run it and watch, because code and docs leave things out. Three read-only Docker commands are made for watching a running container:

- `docker logs <name>` shows what the service printed, often including its port and folders.
- `docker top <name>` lists the processes running in it.
- `docker diff <name>` lists every file the container added (`A`), changed (`C`) or deleted (`D`) since it started from its image.

`docker diff` is the honest witness. Run against the practice service after one request, it shows the database the service created, and also something no one wrote down: Python saving compiled copies of its standard library (`.pyc` files) under `/usr/local/lib`. Those are harmless caches, but they prove that a service writes more places than its docs say. A service you will later run with a read-only filesystem (Lesson 13.2) must have every such place listed.

**Mark what you know and what you guess.** A profile is only useful if it is honest. Write each answer as decided (checked), guess (?) (you think so) or open (no one knows yet), with a name next to each open one. The kit's [service profile](../../kit/service-profile.md) is the form for your real service.

## 2 · Why it matters

- **Every later step reads the profile.** The Dockerfile (Module 6), the run command (Module 3), volumes (Module 5) and Compose (Module 10) each answer one of its lines.
- **Missing a written file loses data.** A file the service writes inside the container disappears with the container, unless the profile said it must be kept.
- **Hidden settings break deployments.** A setting that only one person knows about works on their laptop and nowhere else.

## 3 · Try it

About twenty minutes. You profile notes-api by reading it, running it and watching it, then fill in its profile.

1. Get the lesson's starting point:

```bash
bash ~/docker-course/practice/m01-profile.sh
cd ~/docker-practice/profile
cat profile.md
```

2. Read the code and the Dockerfile for settings, addresses and the start command:

```bash
grep -n "environ" app/server.py
grep -n -E 'url.path ==|def do_' app/server.py
cat Dockerfile
```

3. Build it, run it, and use it once:

```bash
docker build --label course=docker -t dockercourse/notes-api:profile .
docker run -d --label course=docker --name notes-profile -p 127.0.0.1:4422:8080 dockercourse/notes-api:profile
curl http://127.0.0.1:4422/health
curl -X POST -d '{"text": "profile me"}' http://127.0.0.1:4422/notes
```

4. Watch what it prints and which processes it runs:

```bash
docker logs notes-profile
docker top notes-profile
```

5. See what it wrote:

```bash
docker diff notes-profile | grep -v /usr/
docker diff notes-profile | grep -c '\.pyc'
```

6. Stop it, see how it says goodbye, and remove it:

```bash
time docker stop notes-profile
docker logs notes-profile
docker rm notes-profile
```

7. Open `profile.md` in your editor and fill in every line from what you saw. Write `none` where the answer is none.

**Check your work:** run `node ~/docker-course/practice/check.mjs 1.6`. It reads your `profile.md` and checks that every line is filled and that the runtime, port, settings, written folder and health address match the service. The Check it card in this lesson asks you to sort the same facts.

**What you should see:** (1) A form of ten labelled lines, all empty. (2) Lines 8, 19 and 20 of `server.py`, reading `PORT` (default `8080`) and `DATA_DIR` (default `/data`); the handlers `do_GET` and `do_POST` and the paths `/health`, `/notes` and `/search`; a Dockerfile that runs `tools/build_index.py` at build time and starts with `CMD ["python", "app/server.py"]`. (3) The build finishes; `{"status": "ok"}`; `{"id": 1, "text": "profile me"}`. (4) `notes-api listening on port 8080, data in /data, 20000 indexed notes`, then one line per request (`GET /health`, `POST /notes`); one process, `python app/server.py`, run by `root`. (5) `C /usr`, `A /data` and `A /data/notes.db`; then a count of `.pyc` files, about 50 (51 on the writer's run). (6) The stop takes well under a second, and the log ends with `notes-api stopped`. (7) Your answers; compare them with the check.

## 4 · At work

Start the profile of your real service. Reading and running it locally change nothing shared.

- Copy the [service profile](../../kit/service-profile.md) into your notes, and answer from the code and docs first: runtime, start command, port, settings.
- If the service already runs in a container on your machine, use `docker logs`, `docker top` and `docker diff` on it after a few requests. Every `A` or `C` line outside the code is a place it writes.
- For each setting, ask where its value comes from in production. Name secrets; never copy their values into the profile.

Questions to bring to the team:

- Which settings does our service read in production that are not in the code's defaults, and where are they kept?
- Which files does it write that must survive a restart or a new release?
- Which other services must it reach, and what happens when one is down?

## 5 · Check yourself

1. Why list a secret's name but never its value? **The profile is shared and stored with the code; a value written there is leaked.**
2. What does `docker diff` show? **Every file the container added, changed or deleted since it started from its image.**
3. Why does it matter which files a service writes? **Files written inside a container disappear with it; the ones that must survive need a volume.**
4. The docs list two settings, but the code reads a third. Which do you trust? **The code, and you update the docs or the profile to match.**
5. What does "guess (?)" mean next to an answer? **You think it is right but have not checked it yet.**

## 6 · Container note

In section 1 of your service container record, fill the three rows: what the service needs to run, which settings it reads and from where, and what it writes and where, using your service profile. Mark each decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker container logs`, `docker container top` and `docker container diff` reference.
- The Twelve-Factor App (12factor.net), "Config" and "Backing services": the idea of settings in the environment and other services as attached resources.
- roadmap.sh, "Docker": topic name "Application Architecture" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture moving a shop to a new building. Before anything is packed, someone walks through with a list. What needs power. Which door customers use. Which shelves hold stock that must not be lost. Which suppliers deliver here. Skip that walk, and the shop opens with no till and the stock left behind.

Putting a service in a container is that move. The container has nothing you didn't bring. So first, walk through what the service needs, and write it down. That page is a service profile.

Six questions cover almost any service. What runs it: the runtime and system packages. How does it start: the exact command. Where does it listen: its port. What is it told: its settings, and the names of its secrets, never their values. What does it read and write. And who does it talk to: databases, caches, other services. Two more for the platform: how do we know it's healthy, and how does it stop?

Let's profile the practice service. First, we read. The code reads two settings, the port and the data folder, and each has a default. It answers at three addresses: health, notes and search. The Dockerfile tells us the start command, and that the search index is made when the image is built.

Then we run it and watch, because code and docs leave things out. The log says which port it listens on and where its data goes. The process list shows one process, Python, running as root. That's worth writing down too.

Now the honest witness: docker diff. It lists every file the container added, changed or deleted since it started. There's the data folder, and the notes database in it. And something no one wrote down: about fifty compiled Python files, saved among the system's own folders. Harmless here, but proof that a service writes more places than its docs say. Every one of them matters on the day you make the filesystem read-only.

Last, we stop it. It takes well under a second, and the log ends with "notes-api stopped". So it handles the stop signal.

Now fill in the profile, and mark each answer: decided, a guess, or open, with a name next to every open one.

Your turn: copy the service profile from the kit, and answer it for your real service, from the code first, then by watching it run.

</details>

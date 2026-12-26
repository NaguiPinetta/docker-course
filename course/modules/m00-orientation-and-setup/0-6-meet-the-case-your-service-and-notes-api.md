# Lesson 0.6 · Meet the case: your service and notes-api

**Covers:** the two services that run through this course (your real service at work and the practice service notes-api); the service container record; getting the course files and the practice folder; the one base image the course uses; building and running notes-api for the first time and asking it for `/health`; the checker. **Does not cover:** what each Dockerfile instruction does (Lessons [6.1](../m06-building-images/6-1-your-first-dockerfile.md) and [6.2](../m06-building-images/6-2-the-dockerfile-instructions.md)), the options of `docker run` in detail (Lessons [3.1](../m03-running-containers/3-1-docker-run-the-core-flags.md) and [3.2](../m03-running-containers/3-2-ports-environment-variables-and-names.md)), or working out what your service needs to run (Lesson [1.6](../m01-linux-and-app-basics-for-containers/1-6-what-a-service-needs-to-run.md)).

## 1 · The idea

Pilots train in a simulator before they fly the real plane with passengers on board. A mistake in the simulator costs nothing and teaches a lot; the real flight uses the same moves, done with care. This course works the same way, with two services.

**Your service** is a real service your team runs at work. Every "At work" step and every module milestone acts on it, read-only first and anything that changes shared things only after you agree it with your team. The course knows nothing about it and never pretends to: it asks you questions instead. You keep the answers in the **service container record** ([container record](../../kit/container-record.md)), one document with a section per module. Each lesson's container note adds a line, marked **decided**, **guess (?)** or **open**.

**The practice service, notes-api**, is the simulator. It is a tiny notes API in Python that uses only the standard library, so it needs no package downloads. It answers on port 8080: `/health` says whether it is well, `/notes` lists and adds notes, and `/search?q=word` searches a built-in index. Building that index is a slow step on purpose, standing in for the dependency install a real service has. Notes people add are saved in a folder called `/data`.

**Where things live.** You clone the course to `~/docker-course` (`~` is your home folder). All practice work happens in `~/docker-practice`, a folder only for practice, so breaking things there costs nothing. Lessons that need a ready-made starting point give you a **setup script** in `~/docker-course/practice/` that copies notes-api into a new folder under `~/docker-practice` with that lesson's files. Scripts never delete anything, never run Docker for you, and refuse to run if their folder already exists, so earlier work is never overwritten.

**One base image.** Every image you build starts from `python:3.15-slim-trixie`: Python on a small Debian 13 ("trixie") system. You download it once. After that, almost every build in the course works offline; the few lessons that install packages need the network and say so. The checker never downloads images.

**The first Dockerfile.** This lesson's script writes a short recipe for the image. Module 6 explains every line; for now, read it top to bottom:

```
FROM python:3.15-slim-trixie
LABEL course=docker
WORKDIR /srv
COPY . .
RUN python tools/build_index.py
EXPOSE 8080
CMD ["python", "app/server.py"]
```

Start from the base image, mark the image as course work, work in the folder `/srv`, copy the service in, build the search index, note that the service listens on 8080, and say which command starts it. The script's copy also has a comment above the first two lines.

**The run command.** You start the service with `docker run -d --rm --label course=docker --name notes-first-run -p 127.0.0.1:8080:8080 dockercourse/notes-api:first-run`. `-d` runs it in the background, `--name` gives the container a name you can use in later commands, and `-p 127.0.0.1:8080:8080` publishes a port only on your own computer: requests to port 8080 on your laptop go to port 8080 in the container, and nobody else on your network can reach it. Lesson 3.2 explains ports in full.

**The checker.** `node ~/docker-course/practice/check.mjs <lesson>` checks a Try it for you: it builds your folder, starts a container, asks it for `/health` and tells you which steps to redo. It needs Node 18 or later.

## 2 · Why it matters

- **Practise where mistakes are free.** notes-api is yours to break; your team's service is not.
- **Write it down as you go.** The container record turns the whole course into one document your team can use, with clear decided, guess and open marks.
- **A working setup now saves every later lesson.** From here on, every Try it starts with the same two folders and the same base image.

## 3 · Try it

About twenty minutes.

1. Get the course files:

```bash
git clone https://github.com/NaguiPinetta/docker-course.git ~/docker-course
```

2. Make the practice folder (it may exist already from Lesson 0.4) and check that Node is there for the checker:

```bash
mkdir -p ~/docker-practice
node --version
```

3. Download the course's base image:

```bash
docker pull python:3.15-slim-trixie
```

4. Copy notes-api into a new practice folder with its first Dockerfile, and look at it:

```bash
bash ~/docker-course/practice/m00-first-run.sh
cd ~/docker-practice/first-run
ls
cat Dockerfile
```

5. Build the image:

```bash
docker build --label course=docker -t dockercourse/notes-api:first-run .
```

6. Start a container from it in the background:

```bash
docker run -d --rm --label course=docker --name notes-first-run -p 127.0.0.1:8080:8080 dockercourse/notes-api:first-run
```

7. Ask the service whether it is well, then search its index:

```bash
curl http://127.0.0.1:8080/health
curl "http://127.0.0.1:8080/search?q=backup"
```

8. Stop the container. Because of `--rm`, Docker removes it too:

```bash
docker stop notes-first-run
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 0.6`. It builds `~/docker-practice/first-run`, checks the pinned base image and the label, starts a container and asks it for `/health`. Now that you have the checker, also run `node ~/docker-course/practice/check.mjs 0.4` and `node ~/docker-course/practice/check.mjs 0.5`.

**What you should see:** (1) Git prints `Cloning into '…/docker-course'...` and a few progress lines. (2) No output from `mkdir`; `node --version` prints a version such as `v22.22.3` (18 or later is fine; if it says `command not found`, install Node from nodejs.org). (3) A few `Pull complete` lines, then `Status: Downloaded newer image for python:3.15-slim-trixie` and `docker.io/library/python:3.15-slim-trixie`. If you did Lesson 0.5, you get `Status: Image is up to date` instead. (4) `Ready: /Users/you/docker-practice/first-run` (your home folder's path), the files `Dockerfile README.md app seed tools`, and the Dockerfile shown above with two comment lines. (5) Build steps `[1/4] FROM`, `[2/4] WORKDIR /srv`, `[3/4] COPY . .` and `[4/4] RUN python tools/build_index.py`, which prints `indexed 20000 notes, 48 words in 5.7 s` (about 6 seconds on the writer's Mac; more or less on yours), then `naming to docker.io/dockercourse/notes-api:first-run`. (6) One long container ID, such as `8c67…`. (7) `{"status": "ok"}`, then `{"query": "backup", "count": 2015, "notes": ["our client checks the backup (note 0) [35f0…]", ...`. (8) `notes-first-run`. The checks print a tick for each passing step and end with `4 of 4 checks pass. Well done.` (3 of 3 for 0.5).

## 4 · At work

Choose the one service you will follow through this course and write down the basics. Reading changes nothing.

- Pick a service your team builds and runs, ideally one you know a little and that is not the most critical one.
- Find its repository and its owner. Clone it, or open it, and list what is there: `ls -a` at the top, and look for a `Dockerfile`, `.dockerignore`, `compose.yaml` and CI files.
- Copy the [service container record](../../kit/container-record.md) somewhere your team can read it, for example as `docs/container-record.md` in your own branch of that repository, and fill in its header. Agree with your team before you merge it.

Questions to bring to the team:

- Which service should the record be about, and who owns it?
- Where should the container record live so the team can find and review it?

## 5 · Check yourself

1. What is the difference between notes-api and your service in this course? **notes-api is the practice service you may break; your service is the real one, where you only read until the team agrees on a change.**
2. Why does the course use only one base image? **You download it once, and almost every build after that works offline.**
3. What do setup scripts do when their folder already exists? **They refuse to run, so earlier work is never overwritten.**
4. What does `-p 127.0.0.1:8080:8080` do? **It publishes container port 8080 on port 8080 of your own computer only.**
5. What do the three marks in the container record mean? **Decided is agreed, guess (?) needs confirming, open needs an answer and a name next to it.**

## 6 · Container note

In section 0 of your service container record, answer the first question: which service the record is about, its repository and who owns it. Mark it decided, guess (?) or open, and put a name next to anything open.

<details>

<summary>Sources and further reading</summary>

- This course: [practice service and checker](../../../practice/README.md) and the [notes-api README](../../../practice/notes-api/README.md).
- Docker documentation: `docker build`, `docker run` and `docker pull` command reference, docs.docker.com.
- roadmap.sh, "Docker": topic names "Installation / Setup" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Pilots train in a simulator before they fly the real plane. A mistake in the simulator costs nothing. The real flight uses the same moves, done with care. This course works the same way, with two services.

The first is your service: a real one your team runs at work. Every "at work" step and every milestone points at it. The course knows nothing about it, so it asks you questions, and you keep the answers in one document, the service container record. Each answer is marked decided, guess, or open.

The second is the simulator: notes-api. A tiny notes service in Python, standard library only. It answers on port 8080, it has a health address that says whether it is well, and its build has one slow step on purpose, so you can feel what the build cache saves later.

Here is the setup. You clone the course into a folder called docker-course in your home folder. All practice happens in a second folder, docker-practice. Lessons that need a starting point give you a script that copies notes-api into a new practice folder. Scripts never delete anything and never overwrite your earlier work.

The course uses one base image: Python on a small Debian system. You download it once, and after that almost every build works offline. The few lessons that install extra packages need the network.

Now the first run. Run this lesson's script, and look at the Dockerfile it wrote: start from the base image, copy the service in, build the index, and say how to start it. Build the image. The index step takes a few seconds. Then run a container in the background, with a name, and with port 8080 published only on your own computer. Ask it for health, and it answers status ok. Search for a word, and you get notes back. Stop it, and the container is gone.

Last, run the checker for this lesson, and for Lessons 0.4 and 0.5, now that you have it. It builds your folder, starts a container, asks it for health, and tells you which step to redo.

Then pick your own service, find its owner and its repository, and write its name at the top of your container record.

</details>

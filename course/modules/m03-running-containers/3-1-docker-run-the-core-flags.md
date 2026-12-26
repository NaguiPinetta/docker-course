# Lesson 3.1 · docker run: the core flags

**Covers:** the shape of a `docker run` command (options, image, command); the options you will type every day: `-d` to run in the background, `--name`, `--rm`, `-p` to publish a port, `--label`; replacing the image's default command; finding containers with `docker ps`; stopping and removing them; keeping your service's run command in a file. **Does not cover:** ports, environment variables and names in depth (Lesson [3.2](3-2-ports-environment-variables-and-names.md)), foreground and interactive runs (Lesson [3.3](3-3-foreground-detached-and-interactive.md)), restart policies (Lesson [3.5](3-5-lifecycle-and-restart-policies.md)), resource limits (Lesson [3.6](3-6-resource-limits.md)), volumes (Lesson [5.2](../m05-data-persistence/5-2-volumes.md)) or networks (Lesson [9.1](../m09-networking/9-1-bridge-networks-and-publishing-ports.md)).

## 1 · The idea

Think of an order slip in a restaurant. It names the dish, and then the changes: no onions, extra sauce, to take away. The kitchen knows the dish; the slip says how you want it this time.

`docker run` is that slip. The **image** is the dish: it already holds the program, its files and a default command. The **options** say how to run it this time: in the background, under which name, with which port reachable. Docker reads the line in a fixed order:

```
docker run [OPTIONS] IMAGE [COMMAND] [ARGUMENTS...]
```

**Options go before the image name.** Everything after the image is the command to run inside the container. `docker run dockercourse/notes-api:run -d` does not start notes-api in the background: Docker tries to run a program called `-d` inside the container, and the start fails with `exec: "-d": executable file not found in $PATH`. This is the most common mistake with `docker run`, and the message does not say "move the option".

**The options you will use every day:**

- `-d` (detached) starts the container in the background and prints its ID, so your terminal is free again.
- `--name notes-web` gives the container a name you choose. Without it Docker makes one up, such as `brave_turing`, and you have to look it up before every later command.
- `--rm` removes the container as soon as it stops. Good for one-off commands; wrong for a service whose logs you may want to read after a crash.
- `-p 127.0.0.1:4440:8080` publishes a port: requests to port 4440 on your computer go to port 8080 inside the container. Lesson 3.2 explains every part.
- `--label course=docker` sticks a note on the container. Labels cost nothing and make it easy to find, filter and clean up containers later.

**The command after the image replaces the default.** An image has a default command (`CMD` in its Dockerfile; for notes-api it is `python app/server.py`). Anything you type after the image name runs instead. `docker run --rm dockercourse/notes-api:run python --version` starts a container from the same files, runs `python --version`, and stops. This is how you look inside an image or run a one-off task with its tools.

**A container stays after it stops.** Unless you used `--rm`, a stopped container keeps its name, its log and its changed files. `docker ps` lists running containers; `docker ps -a` lists all of them. `docker stop notes-web` stops one, `docker rm notes-web` removes it, and `docker rm -f notes-web` does both at once.

**Write the command down.** Once a run command has five or six options, nobody remembers it. Teams keep the exact command in the repository, next to the code: a script, a section of the README, or later a Compose file (Module 10). In this module you grow one file, `run.sh`, into the documented run command of notes-api.

## 2 · Why it matters

- **Most "it does not work" moments are a misplaced option.** Knowing the order (options, image, command) fixes them in seconds.
- **Names save time and mistakes.** A container called `notes-web` can be stopped, read and removed without copying IDs, and two people talking about it mean the same thing.
- **A written command is a shared command.** When the run command lives in the repository, a new colleague starts the service the same way you do, with the same port and settings.

## 3 · Try it

About fifteen minutes. All of Module 3 works in one practice folder, `~/docker-practice/run`.

1. Get the module's starting point and read the run file:

```bash
bash ~/docker-course/practice/m03-run.sh
cd ~/docker-practice/run
cat run.sh
```

2. Build the image:

```bash
docker build --label course=docker -t dockercourse/notes-api:run .
```

3. Replace the default command with two one-off commands:

```bash
docker run --rm --label course=docker dockercourse/notes-api:run python --version
docker run --rm --label course=docker dockercourse/notes-api:run ls index
```

4. Start the service with no options at all. It holds your terminal: press Ctrl+C after a few seconds, then list your containers:

```bash
docker run --label course=docker dockercourse/notes-api:run
docker ps -a --filter label=course=docker
```

Remove the stopped container by the name in the last column: `docker rm <name>`.

5. Start it properly: in the background, named, with its port published on your computer only.

```bash
docker run -d --name notes-web --label course=docker -p 127.0.0.1:4440:8080 dockercourse/notes-api:run
curl http://127.0.0.1:4440/health
docker ps
```

6. Open `run.sh` in your editor and replace its `docker run` line with the command from step 5. Then remove the container and start it again from the file:

```bash
docker rm -f notes-web
bash run.sh
curl http://127.0.0.1:4440/health
```

7. Remove the container. The image stays for the next lessons.

```bash
docker rm -f notes-web
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 3.1`. It reads the command in `run.sh` (options before the image, `-d`, a name, a port on 127.0.0.1, the label), builds your folder and asks a container for `/health`. The Check it card in this lesson checks a command you type.

**What you should see:** (1) Two lines: a comment and `docker run dockercourse/notes-api:run`. (2) The build finishes; the index step takes about 5 seconds the first time. (3) The Python version of the image (`Python 3.` and more digits), then `search.json`: the index made at build time. (4) The line `notes-api listening on port 8080, data in /data, 20000 indexed notes`. Ctrl+C prints a Python `KeyboardInterrupt` message and gives your terminal back; `docker ps -a` shows the container with a made-up name and the status `Exited (130)`. (5) A long container ID, then `{"status": "ok"}`; `docker ps` shows `127.0.0.1:4440->8080/tcp` and the name `notes-web`. (6) `docker rm -f` prints `notes-web`; `bash run.sh` prints a new ID and `/health` answers again. (7) `notes-web`. Your IDs and made-up names differ.

## 4 · At work

Find out how your service is started today. Reading changes nothing.

- Look for a run command in the repository: a script, a `Makefile` target, a README section, a Compose file. If there is none, ask a colleague to show you how they start it, and write their command down.
- For each option in that command, say what it does. Mark the ones nobody can explain.
- On a machine where the service runs in a container, `docker ps --format '{{.Names}} {{.Image}} {{.Ports}}'` shows names, images and published ports without changing anything.

Questions to bring to the team:

- Where is the one command that starts our service, and does everyone use the same one?
- Which options in it does nobody remember the reason for?

## 5 · Check yourself

1. In which order does Docker read a `docker run` line? **Options, then the image, then an optional command and its arguments.**
2. What happens with `docker run dockercourse/notes-api:run -d`? **Docker tries to run a program called `-d` in the container; options must come before the image.**
3. What does a command after the image name do? **It runs instead of the image's default command (`CMD`).**
4. When is `--rm` a good idea, and when not? **Good for one-off commands; not for a service whose log you may need after it stops.**
5. Why give a container a name with `--name`? **So later commands can use a known name instead of a made-up one or an ID.**

## 6 · Container note

In section 3 of your service container record, write the command that starts your service today and where it is written down (or "only in someone's head"). Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker container run` command reference, docs.docker.com.
- Docker documentation: "Running containers" in the Engine section, on `--name`, `--rm` and the default command.
- roadmap.sh, "Docker": topic name "Running Containers" and "docker run" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

You order in a restaurant. The menu names the dish. Your slip adds the changes: no onions, to take away. The kitchen knows the dish; the slip says how you want it today.

Docker run is that slip. The image is the dish: the program, its files, and a default command. The options say how to run it this time.

Docker reads the line in one fixed order. Options first. Then the image. Then, if you want, a command.

That order matters. Put an option after the image name, and Docker thinks it is the program you want to run inside the container. The start fails, and the message does not tell you to move the option. So options always go before the image name.

Five options cover most days. Detached runs the container in the background and gives you your terminal back. A name of your choice replaces the made-up one. The remove option deletes the container when it stops, which is right for a quick one-off and wrong for a service you may need to debug. Publishing a port lets a request to your laptop reach the service inside. And a label is a sticky note that helps you find the container later.

Anything after the image name replaces the default command. Ask the practice image for its Python version, and you get the same files, a different program, and a container that stops when it is done.

Unless you asked Docker to remove it, a stopped container stays, with its name, its log and its files. The normal list shows only running containers, so ask for all of them when you look for one that stopped.

Last idea, and maybe the most useful. Once a command has six options, nobody remembers it. Write it down, in the repository, next to the code. In this module you grow one small script into the documented way to run the practice service.

In the practice, you build the image, run one command inside it, then start the service in the background with a name, a label, and a port on your own computer only. Ask it for health. Then put that exact command into the script, remove the container, and start it again from the file. Same command, every time, for everyone.

Your turn: find out how your service is started today, and where that command is written down.

</details>

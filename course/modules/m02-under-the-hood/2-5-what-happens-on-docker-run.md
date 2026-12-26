# Lesson 2.5 · What happens on docker run

**Covers:** the parts involved when you type `docker run` (the client, the Docker daemon, containerd and runc); the steps it takes (find or pull the image, create the container, connect it to a network, start the program); doing those steps one by one with `docker create` and `docker start`; watching them with `docker events`; how the pieces of this module (writable layer, namespaces, cgroups) come together at start. **Does not cover:** the everyday options of `docker run` (Lesson [3.1](../m03-running-containers/3-1-docker-run-the-core-flags.md)), the container lifecycle and restart policies (Lesson [3.5](../m03-running-containers/3-5-lifecycle-and-restart-policies.md)), logs and exec in depth (Lesson [3.4](../m03-running-containers/3-4-logs-exec-and-attach.md)), or the OCI standards themselves (Lesson [0.3](../m00-orientation-and-setup/0-3-docker-and-the-oci-standards.md)).

## 1 · The idea

Ordering at a restaurant looks like one step: you say "the soup, please" and soup arrives. Behind the door, a waiter writes the order, the kitchen checks the stock, a cook sets a place, heats the pot and serves. When the soup is late, knowing those steps tells you whom to ask.

`docker run` is the same. One command, several parts and several steps.

**The parts.** The `docker` command you type is only a **client**. It sends a request to the **Docker daemon** (`dockerd`), a background service that does the real work. The daemon hands the container to **containerd**, which manages images and containers on the machine, and containerd calls **runc**, a small program that asks the Linux kernel for the namespaces and cgroups and starts your program inside them. On a Linux server all of these run on the server. With Docker Desktop, the client runs on your Mac or Windows PC and everything else runs in Docker Desktop's Linux virtual machine; `docker version` shows the two sides.

**The steps.**

1. **Find the image.** If it is not in the local image store, pull it from the registry first.
2. **Create the container.** Pick an ID and a name, prepare the writable layer on top of the image's layers (Lesson 2.4), and record the settings: command, limits, ports, environment. Nothing runs yet; the container's state is `created`.
3. **Connect it to a network.** Give it its network namespace with an address on the default network.
4. **Start it.** runc sets up the namespaces (Lesson 2.2) and the cgroup with its limits (Lesson 2.3), mounts the layers as `/`, and starts the command as process 1. The state becomes `running`.
5. **Attach.** Without `-d`, the client stays connected and shows the program's output.

When the program ends, the container's state becomes `exited` with the program's exit code. The writable layer stays until the container is removed; `--rm` removes it at once.

**You can do the steps yourself.** `docker create` does steps 1 and 2 and stops. `docker start` does the rest, and starting the same container again reuses its writable layer. `docker run` is create plus start in one command.

**`docker events` is the daemon's diary.** Every step it takes is an event: `create`, `attach`, `start`, `die` (the program ended), `destroy` (the container was removed). Reading it shows exactly what happened and in which order.

## 2 · Why it matters

- **Errors make sense when you know the step.** "No such image" happens at step 1, "name already in use" at step 2, "port is already allocated" at steps 3 to 4, and an exit code after `start` is your program's own failure.
- **Restarts are not fresh starts.** `docker start` on an old container reuses its writable layer and settings. A clean start needs a new container.
- **Problems can be on either side of the daemon.** "Cannot connect to the Docker daemon" means the client cannot reach `dockerd`, not that your container failed. On Docker Desktop, it often means Docker Desktop is not running.

## 3 · Try it

About fifteen minutes. You run the steps of `docker run` one by one and then read the daemon's diary.

1. Go to your practice folder (made in Lesson 2.1) and see the two sides of Docker:

```bash
cd ~/docker-practice/hood
docker version --format 'Client: {{.Client.Os}}/{{.Client.Arch}}  Server: {{.Server.Os}}/{{.Server.Arch}}'
```

2. Create a container without starting it. Its program prints the container's host name:

```bash
docker create --label course=docker --name m02-steps python:3.15-slim-trixie python -c "import socket; print('hello from', socket.gethostname())"
docker ps -a --filter name=m02-steps
docker inspect --format '{{.State.Status}}, process {{.State.Pid}}' m02-steps
```

3. Start it and stay attached to see the output (`-a`):

```bash
docker start -a m02-steps
docker ps -a --filter name=m02-steps
```

4. Start the same container again, then read everything it has printed so far:

```bash
docker start -a m02-steps
docker logs m02-steps
```

5. Read the daemon's diary for this container and save it. `--until 0s` makes the command stop at "now" instead of waiting for new events:

```bash
docker events --since 30m --until 0s --filter container=m02-steps --format '{{.Action}}' | tee events.txt
```

6. Compare with one plain `docker run --rm`:

```bash
docker run --rm --label course=docker --name m02-quick python:3.15-slim-trixie python -c "print('one command')"
docker events --since 30m --until 0s --filter container=m02-quick --format '{{.Action}}'
```

7. Clean up:

```bash
docker rm m02-steps
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 2.5`. It reads `events.txt` and checks that the container was created once, started twice, and that each start ended.

**What you should see:** (1) `Client: darwin/arm64  Server: linux/arm64` on a Mac with Apple silicon: the client is a Mac program, the daemon runs in Linux. On a Linux server both say `linux`. (2) A long ID; one row with status `Created`; `created, process 0`: nothing runs yet. (3) `hello from b23120d3dc08` (your ID differs: it is the container's host name), then status `Exited (0)`. (4) The same line again, then `docker logs` prints it twice: same container, same ID, same log. (5) `create`, `attach`, `start`, `die`, `attach`, `start`, `die`, one per line. (6) `one command`, then `create`, `attach`, `start`, `die`, `destroy`: all steps in one go, and `destroy` because of `--rm`. If the last event is missing, wait a second and run the `docker events` line again. (7) `m02-steps`.

## 4 · At work

Use the daemon's diary on a machine where your service runs. These commands only read.

- `docker events --since 24h --until 0s --filter container=<name> --format '{{.Time}} {{.Action}}'` for one of your service's containers. Repeated `die` and `start` pairs mean it has been restarting.
- `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.State.StartedAt}}' <name>` tells you its state, last exit code and when it last started.
- `docker version` on that machine: where does the daemon run, and is it the same kind of setup your laptop has?

Questions to bring to the team:

- When the service restarts unexpectedly, which step fails, and where do we look first?
- Who can reach the Docker daemon on our servers? Access to it is access to every container there.

## 5 · Check yourself

1. What does the `docker` command itself do? **It is a client: it sends the request to the Docker daemon, which does the work through containerd and runc.**
2. What is the difference between `docker create` and `docker run`? **Create prepares the container and stops; run creates it and starts it in one command.**
3. You run `docker start` on a container that ran before. Does it start clean? **No. It reuses the same writable layer and settings; only a new container starts clean.**
4. Which events does one `docker run --rm` produce? **create, attach, start, die and destroy.**
5. "Cannot connect to the Docker daemon": is your container broken? **Not necessarily: the client cannot reach dockerd, for example because Docker Desktop is not running.**

## 6 · Container note

In section 2 of your service container record, write the first three things you check when a container of your service will not start or keeps restarting (for example: the events, the exit code, the logs). Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Docker overview", the Docker architecture section (client, daemon, registries).
- Docker documentation: `docker container create`, `docker container start` and `docker system events` command references.
- containerd and runc project documentation (containerd.io, github.com/opencontainers/runc).
- roadmap.sh, "Docker": topic name "Underlying Technologies" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

At a restaurant, ordering looks like one step. You say "the soup, please", and soup arrives. Behind the kitchen door there are several people and several steps. When the soup is late, knowing those steps tells you whom to ask.

Docker run is the same. The docker command you type is only a client. It sends a request to the Docker daemon, a background service. The daemon passes the work to containerd, and containerd calls runc, a small program that asks the Linux kernel for the namespaces and the cgroup and starts your program inside them.

On a Mac, Docker's version information shows the two sides: the client is a Mac program, the server runs on Linux. The daemon lives in Docker Desktop's Linux virtual machine.

Now the steps. Find the image, and pull it if it's missing. Create the container: an ID, a name, a writable layer, the settings. Connect it to a network. Start it. And attach, so you see the output.

I can do those steps one at a time. Docker create. The container exists, its state is "created", and no process runs. Then docker start, and I stay connected to see the output: "hello from", and the container's ID. Start it again: same container, same ID, and the log now has the line twice. Starting again is not starting fresh.

Docker keeps a diary of everything it does: docker events. For my container it says: create, attach, start, die, attach, start, die. One create, two runs.

For one plain docker run that removes its container at the end, the diary says create, attach, start, die, destroy. All the steps in one go, and destroy is the removal.

Why care? Because errors belong to steps. No such image: step one. Name already in use: step two. Port already allocated: when it connects and starts. An exit code after start: that's your program. And "cannot connect to the Docker daemon" means the client can't reach the daemon. Your container may be fine. And because the daemon does everything, whoever can reach it controls every container on that machine.

Your turn: on a machine where your service runs, read the events for one of its containers, and look for restarts.

</details>

# Lesson 2.2 · Namespaces: what a container can see

**Covers:** what a Linux namespace is; the namespaces Docker gives every container (processes, network, filesystem mounts, host name, shared memory); seeing the same process from inside and outside a container; turning one namespace off with `--pid=host`; where the "host" is when you use Docker Desktop. **Does not cover:** limits on how much a container may use (Lesson [2.3](2-3-control-groups-what-a-container-can-use.md)), the filesystem layers (Lesson [2.4](2-4-union-filesystems-and-layers.md)), container networks in depth (Module 9, starting with Lesson [9.1](../m09-networking/9-1-bridge-networks-and-publishing-ports.md)), or mapping root in a container to an ordinary user on the host (Lesson [13.3](../m13-container-security-at-runtime/13-3-rootless-mode-and-user-namespaces.md)).

## 1 · The idea

Picture an open-plan office where some desks get tall partitions. The person at a partitioned desk still sits in the same building, breathes the same air and uses the same electricity. But they can only see their own desk, their own phone line and the name plate on their own desk. That is what a container is: an ordinary program on the same computer, with partitions around what it can see.

The partitions are a Linux kernel feature called **namespaces**. A namespace gives a group of processes its own private view of one kind of thing. The kernel (the core of the operating system that runs every program) is still one and the same; only the view differs. Docker puts every container into a fresh set of namespaces:

- **PID** (process IDs): the container sees only its own processes, and its first program gets the number 1.
- **Network**: its own network interfaces, IP address and ports, so two containers can both listen on port 8080.
- **Mount**: its own list of mounted filesystems, with the image's files as its root folder `/`.
- **UTS** (the host name): its own host name, which Docker sets to the short container ID.
- **IPC**: its own shared memory and message queues, so containers cannot poke into each other's memory that way.

**The same process has two numbers.** Inside the container, the main program is process 1. On the machine that runs the containers, the same process has an ordinary number such as 4470. The kernel keeps both; the namespace decides which one you are shown.

**Root inside is root on the kernel.** `id` in a container usually says `uid=0(root)`. Namespaces hide things; they do not by default turn that root into a harmless user. Docker can map container users to unprivileged host users (user namespaces), but it is not on by default. Lesson 7.2 shows how to run as a non-root user and Lesson 13.3 covers the mapping.

**Namespaces can be shared on purpose.** Options such as `--pid=host` or `--network host` skip one partition and let the container see the host's view. Debugging tools use this. It also removes part of the isolation, so use it only for a reason you can name.

**Where is "the host" on a Mac or Windows PC?** Docker Desktop runs a small Linux virtual machine, and every container runs inside it. So your Mac's own `ps` does not list container processes at all, and "the host" in this lesson means that Linux machine. On a Linux server, the host is the server itself and its `ps` shows container processes like any others.

## 2 · Why it matters

- **"Works on my machine" turns into "works in my namespace".** Inside a container, `localhost` is the container itself, not your laptop. A service that calls `localhost:5432` for its database will not find a database running on the host. This one fact explains many first-day networking errors.
- **Debugging needs the right side of the partition.** A process list, a port check or a host name means different things inside and outside. Knowing which side you are on stops you from chasing the wrong problem.
- **Isolation is real but partial.** Namespaces are why a container cannot see other containers' processes or files by default. They are not a security boundary on their own while the container runs as root.

## 3 · Try it

About fifteen minutes. You start one long-running container and look at it from inside and from outside. It uses `alpine:3.22`, a very small official image that has `ps` and `ip` built in.

1. Get the small image and go to your practice folder (made in Lesson 2.1):

```bash
docker pull alpine:3.22
cd ~/docker-practice/hood
```

2. Start a container that just sleeps for ten minutes:

```bash
docker run -d --label course=docker --name m02-sleeper alpine:3.22 sleep 600
```

3. Look from inside: the process list (saved to a file), the host name, the user and the network address:

```bash
docker exec m02-sleeper ps | tee ps-inside.txt
docker exec m02-sleeper hostname
docker exec m02-sleeper id
docker exec m02-sleeper ip -4 -o addr
```

4. Look from outside. `docker top` asks Docker for the container's processes as the host numbers them; your computer's own `ps` searches its own process list:

```bash
docker top m02-sleeper
ps -A -o pid,command | grep "[s]leep 600"
```

5. Start a second container that shares the host's process namespace, and save what it sees. Then count the lines and find the sleeper:

```bash
docker run --rm --label course=docker --pid=host alpine:3.22 ps > ps-host.txt
wc -l ps-host.txt
grep "sleep 600" ps-host.txt
```

6. Clean up:

```bash
docker rm -f m02-sleeper
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 2.2`. It reads `ps-inside.txt` and `ps-host.txt` and checks that the sleeper is process 1 inside, alone there, and a different number in the host's list.

**What you should see:** (1) Alpine downloads in a few seconds (`Status: Downloaded newer image for alpine:3.22`). (2) A long container ID. (3) Two processes, `1 root 0:00 sleep 600` and the `ps` itself (`7 root 0:00 ps` here); the host name is the short container ID, such as `5538be34a88f`; `uid=0(root)`; two addresses, `127.0.0.1/8` on `lo` and one like `172.17.0.2/16` on `eth0`. (4) `docker top` shows `sleep 600` with a large number (`4470` here). On a Mac or Windows PC your own `ps` prints nothing: the process lives in Docker Desktop's Linux machine. On a Linux server it prints the same number as `docker top`. (5) About 335 lines here (yours differ), starting with `1 root 0:04 /initd`, the Linux machine's own first process, and a line like `4470 root 0:00 sleep 600`: the same sleeper, seen with the host's numbers. (6) `m02-sleeper`.

## 4 · At work

Find out where your service's containers run and practise looking from both sides. These commands only read.

- Where does the service run in containers: laptops with Docker Desktop, Linux servers, a managed platform? On which of those could you run `ps` on the host?
- For one running container, compare `docker exec <name> hostname` with the name in `docker ps`, and `docker top <name>` with `docker exec <name> ps` if the image has `ps`.
- Look at how the service finds its database and other services. Any `localhost` in its settings points at the container itself.

Questions to bring to the team:

- Does any of our containers run with `--pid=host`, `--network host` or another shared namespace? Who decided, and why?
- When the service cannot reach something, do we check from inside the container or only from the host?

## 5 · Check yourself

1. What does a namespace do? **It gives a group of processes its own private view of one kind of thing, such as processes or the network, on the same kernel.**
2. Why is the main program process 1 inside the container but 4470 outside? **The PID namespace numbers processes separately; the kernel keeps both numbers for the same process.**
3. Inside a container, what does `localhost` mean? **The container itself, because it has its own network namespace.**
4. On a Mac, why does `ps` not show your container's processes? **They run inside Docker Desktop's Linux virtual machine, not on macOS.**
5. What does `--pid=host` change? **The container shares the host's process namespace and sees every process on the host.**

## 6 · Container note

In section 2 of your service container record, write where your service's containers run (laptop with Docker Desktop, Linux server, managed platform) and therefore where "the host" is when you debug. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Linux manual pages: `namespaces(7)`, `pid_namespaces(7)` and `network_namespaces(7)`.
- Docker documentation: `docker run` reference, the `--pid`, `--network`, `--uts` and `--ipc` options.
- Docker documentation: "Isolate containers with a user namespace", in the Engine security section.
- roadmap.sh, "Docker": topic name "Namespaces" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture an open-plan office. Some desks get tall partitions. The person behind one still works in the same building, on the same power, under the same roof. But all they can see is their own desk, their own phone line and their own name plate.

That is a container. It is an ordinary program on the same computer, with partitions around what it can see. Linux calls those partitions namespaces.

Docker gives each container a fresh set. A process namespace, so it sees only its own programs. A network namespace, with its own address and ports. A mount namespace, with the image's files as its root folder. And its own host name.

Let's look. I start a small Alpine container that just sleeps. Inside, I list the processes. Two lines: sleep, as process number one, and the list command itself. That's the whole world, as far as this container knows. The host name is a short random-looking ID. The network has its own address.

Now from outside. Docker top shows the same sleep, but with a big number, four thousand four hundred and seventy. Same process, two numbers. The kernel keeps both, and the namespace decides which one you see.

On a Mac, the computer's own process list doesn't show it at all. That's because Docker Desktop runs a small Linux virtual machine, and the container lives in there. On a Linux server, the host's own list would show it like any other program.

One more experiment. I start a second container and tell Docker to let it share the host's process namespace. That skips the process partition. Now the list has more than three hundred lines, the whole Linux machine, and there's our sleeper again, under its outside number.

Two warnings. First, inside a container, localhost means the container itself, not your laptop. That explains a lot of "cannot connect" errors. Second, partitions hide things, but root inside the container is still root on that kernel, unless you set up more. Later modules deal with that. And sharing a namespace on purpose, as that second container did, takes a partition down. Do it only for a reason you can name.

Your turn: find out where your service's containers run, so you know where "the host" is when something breaks.

</details>

# Lesson 13.3 · Rootless mode and user namespaces

**Covers:** the question "who is root, as the host sees it?"; what you can read from a container about it (`uid_map`, `docker top`); the three different ways to limit root (the `USER` instruction, user-namespace remapping, rootless mode) and what each protects against; the main prerequisites and limits of each, from Docker's documentation (read 2026-12-22); how to find out which one your Docker uses. **Does not cover:** the `USER` instruction in a Dockerfile (Lesson [7.2](../m07-image-size-and-security/7-2-running-as-a-non-root-user.md)), what namespaces are (Lesson [2.2](../m02-under-the-hood/2-2-namespaces-what-a-container-can-see.md)), installing either mode (this lesson changes no Docker setting; installing rootless Docker is not part of the course), or Kubernetes' own user-namespace settings (Lesson [15.3](../m15-deploying-containers/15-3-kubernetes-the-basic-idea.md)).

## 1 · The idea

Think of a hotel guest with a master key card. If the card is a copy of the hotel's real master key, a guest who loses it exposes every room. If the hotel gives the guest a card that works only inside their own floor, a lost card is a small problem. Same word on the card, "master"; very different power.

In a container, the name on the card is **root**, user ID 0. The question is what that ID means outside the container, on the machine that runs it. There are three answers, from weakest to strongest.

**1. Normal Docker, root is root.** By default the Docker daemon runs as root on the host, and a container's user ID 0 is the host's user ID 0, held back only by the other limits you met: namespaces, capabilities (Lesson 13.1), seccomp. You can read that from inside. `/proc/self/uid_map` lists how the container's user IDs map to the host's, as lines of *first container ID, first host ID, how many*:

```
         0          0 4294967295
```

Container ID 0 is host ID 0, and so on for four billion IDs: an identity mapping. On Docker Desktop, "host" here means the Linux machine Docker runs in (Lesson [0.4](../m00-orientation-and-setup/0-4-installing-docker-desktop.md)), not your Mac. `docker top` shows the same thing: a container running as root lists its process with the user `root`.

**2. The `USER` instruction (or `--user`).** The process runs as an ordinary user, 10001, instead of root (Lesson 7.2). This is the cheapest step, and the one you should take first. It does not change the daemon, and the ID is still the same on the host: user 10001 inside is user 10001 outside. If something goes wrong with the container's isolation, that user is at least not root.

**3. User namespaces: root becomes someone else.** A **user namespace** gives a process its own set of user IDs, mapped to different IDs outside. Two features use it:

- **User-namespace remapping** (`"userns-remap"` in the daemon's `daemon.json`). The daemon still runs as root, but containers get a mapping such as *container 0 is host 231072*, taken from `/etc/subuid`. Root in the container is an unprivileged number on the host. Docker's documentation lists limits: you cannot combine it with `--network=host` or `--pid=host`, `--privileged` needs `--userns=host`, and files in volumes must be owned by the mapped IDs. It applies to the whole daemon, and images are stored per mapping.
- **Rootless mode.** The daemon itself, and the containers it starts, run as a normal user, in a user namespace. A break-out of the daemon gets a normal user's rights, not root's. The documentation lists what the host needs: the programs `newuidmap` and `newgidmap` (package `uidmap`), and at least 65,536 subordinate IDs for the user in `/etc/subuid` and `/etc/subgid`. It is installed with `dockerd-rootless-setuptool.sh install` as that user. As of December 2026 it also changes how networking, low ports and some storage features work, so read the page before you plan it.

A quick way to see whether your Docker is rootless: `docker info` lists its security options. A rootless daemon shows `name=rootless`; a daemon with remapping shows `name=userns`. Plain Docker shows neither. On this computer:

```
[name=seccomp,profile=builtin name=cgroupns]
```

Neither. Docker Desktop's own settings, including the paid "enhanced container isolation" feature, are a separate topic; this lesson only reads what the daemon reports.

**A nested namespace is not free.** Docker's default seccomp profile (a list of system calls a container may not make) blocks `unshare`, the call that creates a user namespace, unless the container has `CAP_SYS_ADMIN`. So a container cannot normally build namespaces of its own; you saw that as "Operation not permitted" in the Try it.

## 2 · Why it matters

- **"Root" is a question about the host.** The same word means very different risks depending on the mapping, so a review needs to ask which of the three you have.
- **Each step protects against something different.** `USER` limits what the program can do. A user namespace limits what the program is if it escapes. Rootless also limits the daemon.
- **It is a team decision with costs.** Remapping and rootless change volumes, ports and networking. They are decided on servers by the people who run Docker, not on a Friday by one developer.
- **The cheap step is already yours.** A non-root `USER` plus dropped capabilities (13.1) covers much of the risk without touching the daemon.

## 3 · Try it

About fifteen minutes. You only read what your Docker reports; nothing is installed and no setting changes. This uses `dockercourse/notes-api:harden` from Lesson 13.1 (setup script `m13-harden.sh`).

1. Read the daemon's security options:

```bash
cd ~/docker-practice/harden
docker info --format '{{.SecurityOptions}}' | tee out/3-secopts.txt
```

2. Read the ID mapping from inside a container:

```bash
docker run --rm --label course=docker dockercourse/notes-api:harden cat /proc/self/uid_map | tee out/3-uidmap.txt
```

3. Start a container as root and look at its process from the daemon's side:

```bash
docker run -d --name dk-m13-top --label course=docker --user 0 dockercourse/notes-api:harden sleep 30
docker top dk-m13-top -o user,pid,comm | tee out/3-top.txt
docker rm -f dk-m13-top
```

4. Try to create a user namespace from inside a container, as a normal user:

```bash
docker run --rm --label course=docker --user 10001 dockercourse/notes-api:harden unshare --user --map-root-user id -u 2>&1 | tee out/3-unshare.txt
```

5. Write your findings in `userns.txt`, three lines, using the output of steps 1 and 2. For `decision`, use one of `rootless`, `userns-remap`, `neither` or `open`:

```
daemon-rootless: no
container-root-maps-to-host-uid: 0
decision: open
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 13.3`. It reads the four output files and `userns.txt` and checks that your answers match what your Docker reported. Use the Check it card after this one to sort the statements.

**What you should see:** (1) `[name=seccomp,profile=builtin name=cgroupns]`: no `rootless` and no `userns`. (2) `         0          0 4294967295`: container ID 0 is host ID 0. (3) A table with `USER`, `PID`, `COMMAND`; the row says `root` for `sleep`. With `--user 10001` it would say `10001` (the Docker host has no name for it). (4) `unshare: unshare failed: Operation not permitted`. (5) Your own three lines. I measured these on Docker Desktop 29.8.2 on Apple silicon; on a Linux server with rootless Docker, step 1 lists `name=rootless` and step 2 shows the ID of the user who runs the daemon, for example 1000 (with user-namespace remapping it shows a high ID). That case was not run for this course.

## 4 · At work

Reading changes nothing.

- On every Docker host that runs your service (laptop, CI runner, server), run `docker info --format '{{.SecurityOptions}}'` and write down the answer.
- Ask the people who run the servers: is the daemon rootless, or does it remap users? If not, is that a decision or a default?
- On a server, `ps -o user,pid,comm -C dockerd` shows who the daemon runs as. (Read-only; on a laptop with Docker Desktop the daemon is inside a virtual machine.)

Switching a daemon to remapping or rootless is a decision for the team and the server owners, never a quick change.

Questions to bring to the team:

- Which Docker hosts do we use, and which of them have remapping or rootless mode?
- If we do not use either, is `USER` plus `cap_drop` plus read-only enough for what the service holds?

## 5 · Check yourself

1. What does `0 0 4294967295` in `/proc/self/uid_map` mean? **Container user ID 0 is host ID 0, and the same for every ID: no remapping.**
2. What does the `USER` instruction change? **Which user the process runs as; not the daemon and not the mapping.**
3. What is the difference between user-namespace remapping and rootless mode? **Remapping keeps the daemon as root but maps container root to an unprivileged host ID; rootless runs the daemon itself as a normal user.**
4. Which line of `docker info` shows rootless mode? **`name=rootless` in the security options.**
5. Why does `unshare` fail in a default container? **Docker's default seccomp profile blocks it without `CAP_SYS_ADMIN`.**

## 6 · Container note

In section 13 of your service container record, write for each Docker host you use whether the daemon is rootless, remapped or neither (from `docker info`), and whether you want that to change. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Run the Docker daemon as a non-root user (Rootless mode)" and "Isolate containers with a user namespace", docs.docker.com (read 2026-12-22).
- Linux manual pages `user_namespaces(7)` and `subuid(5)`, man7.org.
- roadmap.sh, "Docker": topic list only.

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a hotel guest with a master key card. If it is a copy of the real master, losing it exposes every room. If it only works on the guest's floor, a lost card is a small problem. The card says master either way. The power is different.

In a container the card says root, user number zero. The question is what that means on the machine outside.

First answer: by default, root is root. The daemon runs as root on the host, and a container's user zero is the host's user zero, held back only by namespaces, capabilities and seccomp. You can read it from inside, in a small file that maps the container's user numbers to the host's. It shows an identity mapping: zero maps to zero, and so does every other number. On Docker Desktop, the host here is the small Linux machine Docker runs in, not your own computer.

Second answer: the user instruction in the Dockerfile. The process runs as an ordinary user. It is cheap, and the first step. It does not touch the daemon, and the user number is the same outside as inside.

Third answer: user namespaces, where root becomes someone else. With remapping, the daemon stays root, but container root is an unprivileged number on the host. With rootless mode, the daemon itself runs as a normal user, and container root maps to that user. Both are installed on the server, by the people who run it, and both change volumes, networking and low ports. Rootless also needs helper programs and a range of spare user numbers on the host. We teach both from Docker's documentation, read in December 2026. This course does not install them.

How do you tell which one you have? Ask Docker for its information and read the security options. A rootless daemon lists rootless, and one with remapping lists a user namespace. Plain Docker shows neither, as on the computer used for this lesson.

One more detail: inside a default container, trying to create a new user namespace fails with operation not permitted, because the default seccomp profile blocks it.

So which step is yours today? Non-root, no capabilities, read-only. Those cost a few lines and no change to the server. Then ask the people who run your servers what their daemon does, and write the answer in your record, because switching the daemon to remapping or rootless is their decision and the team's, never a quick change on a Friday.

Your turn: ask who runs your servers, and which of the three they use.

</details>

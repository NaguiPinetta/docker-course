# Lesson 0.5 · Docker Engine on a Linux server

**Covers:** how Docker runs on a Linux server without Docker Desktop; installing Docker Engine from Docker's own apt repository on Debian or Ubuntu; starting it as a system service; the `docker` group and why membership is as powerful as root; rootless mode as a safer option. **Does not cover:** Docker Desktop on a laptop (Lesson [0.4](0-4-installing-docker-desktop.md)), running services as a non-root user inside the image (Lesson [7.2](../m07-image-size-and-security/7-2-running-as-a-non-root-user.md)), rootless mode in depth (Lesson [13.3](../m13-container-security-at-runtime/13-3-rootless-mode-and-user-namespaces.md)), or deploying to servers (Module 15).

## 1 · The idea

A laptop needs a travel adapter abroad; a device built for the local socket does not. A Linux server is already the right socket: it has the Linux kernel containers need, so there is no virtual machine in between. You install only the engine and the `docker` command, and containers run on the server's own kernel.

**Docker Desktop and Docker Engine share the same** engine and the same `docker` command; what differs is the package around them. On a server you install **Docker Engine**, the open-source background service (`dockerd`), plus the CLI, containerd, BuildKit and the Compose plugin, as ordinary system packages. There is no dashboard and no VM, and no Docker Desktop subscription is involved.

**Where the packages come from.** Debian and Ubuntu have their own Docker packages, often older and named differently. Docker's install guide adds Docker's own **apt repository**, a package source run by Docker, so you get current versions with the names the documentation uses. Two facts about the server decide which packages apt fetches: the distribution and its **codename** (the release name, such as `trixie` for Debian 13), and the processor **architecture** (`amd64` or `arm64`). The Try it reads both from a Debian system.

**The install, as Docker's guide shows it for Debian.** Shown here, not run: this course never changes a server. Copy the current lines from Docker's install page for your distribution rather than from here, because they change:

```
sudo apt update
sudo apt install ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/debian
Suites: $(. /etc/os-release && echo "$VERSION_CODENAME")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
sudo apt update
sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

In words: install the tools to fetch a key, save Docker's signing key and let every user read it (so apt can prove the packages really come from Docker), add the repository for this release and architecture, and install the packages. On Ubuntu the same steps use `ubuntu` in the two web addresses. Afterwards, `sudo systemctl status docker` shows the engine running as a system service, and `sudo docker run hello-world` proves it works.

**The docker group.** The engine listens on a **socket**, a file (`/var/run/docker.sock`) that programs use to talk to it. Only root and members of the `docker` group may use it, which is why every command above starts with `sudo`. Docker's post-install guide shows how to add yourself to the group (`sudo usermod -aG docker $USER`, then log in again) so you can drop `sudo`. Know what that means: whoever can talk to the engine can start a container as root with the server's whole disk mounted inside it. **Membership of the docker group is as powerful as root.** Give it only to people who would get root anyway.

**Rootless mode** is the safer option. The engine itself runs as your normal user, not as root, so a container that breaks out gets only your user's rights. It costs some features and some setup: for example, ports below 1024 need extra steps, and some network and storage options behave differently. Docker's documentation covers it under "Rootless mode", and Lesson 13.3 goes deeper.

## 2 · Why it matters

- **Most production containers run on Linux hosts.** Even if your laptop runs Docker Desktop, the servers are where your service lives.
- **The docker group is a root key.** Teams that hand it out freely have more root users than they think.
- **Same commands everywhere.** Everything you learn on Docker Desktop works on a server, because it is the same engine and the same CLI.

## 3 · Try it

About fifteen minutes. You do not need a Linux server: you read the facts Docker's install steps use from a Debian system running in a container on your laptop. The first command downloads the course's base image, Python on Debian; Lesson 0.6 uses it again.

1. Read the release information of the Debian system in the image:

```bash
docker run --rm --label course=docker python:3.15-slim-trixie cat /etc/os-release
```

2. Ask that system for its processor architecture:

```bash
docker run --rm --label course=docker python:3.15-slim-trixie dpkg --print-architecture
```

3. See which user a container runs as when nobody says otherwise:

```bash
docker run --rm --label course=docker python:3.15-slim-trixie id
```

4. Save the three facts an apt repository line depends on, in one line:

```bash
docker run --rm --label course=docker python:3.15-slim-trixie sh -c '. /etc/os-release && echo "$ID $VERSION_CODENAME $(dpkg --print-architecture)"' | tee ~/docker-practice/setup/server.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 0.5`. Like the 0.4 check, you run it after Lesson 0.6 gives you the course files; it reads `setup/server.txt` and compares it with the same facts read from the image.

**What you should see:** (1) The first time, a few `Pull complete` lines, then lines such as `PRETTY_NAME="Debian GNU/Linux 13 (trixie)"`, `VERSION_CODENAME=trixie` and `ID=debian`. (2) `arm64` on an Apple silicon Mac, `amd64` on most other laptops and servers: the container reports the processor it runs on. (3) `uid=0(root) gid=0(root) groups=0(root)`: without other settings, a container's program runs as root, which is why access to the engine matters so much. (4) One line, `debian trixie arm64` on the writer's Mac (`amd64` on yours, perhaps), saved in `setup/server.txt`. The install commands, `systemctl`, the docker group and rootless setup in section 1 are described from Docker's documentation, not run in this course.

## 4 · At work

If your team runs servers with Docker, look at them. Every command here only reads.

- On a server you may log in to, check what is installed: `docker version` (the `Server:` line says `Docker Engine - Community` for Docker's packages) and `systemctl status docker`.
- List who is in the docker group: `getent group docker`. Each name there has root-level power on that server.
- Find out whether anything runs rootless, and where the install steps for new servers are written down (a script, an image, an automation tool).

Questions to bring to the team:

- Who is in the docker group on our servers, and should all of them be?
- How do new servers get Docker, and who updates it?

## 5 · Check yourself

1. Why does a Linux server need no VM to run Linux containers? **It already has a Linux kernel, so containers run on it directly.**
2. Why add Docker's own apt repository instead of using the distribution's packages? **To get current versions with the package names Docker's documentation uses.**
3. Which two facts about the server decide which packages apt fetches? **The distribution release (codename) and the processor architecture.**
4. Why is membership of the docker group as powerful as root? **Anyone who can talk to the engine can start a root container with the server's disk mounted inside.**
5. What does rootless mode change? **The engine runs as a normal user, so a container breakout gets only that user's rights.**

## 6 · Container note

In section 0 of your service container record, write whether your servers run Docker Engine, who is in the docker group, and whether rootless mode is used or wanted. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Install Docker Engine on Debian" and "on Ubuntu", "Linux post-installation steps for Docker Engine" and "Rootless mode", docs.docker.com.
- Docker documentation: "Docker Engine security", the section on the attack surface of the Docker daemon.
- Debian manual page: os-release(5).
- roadmap.sh, "Docker": topic names "Docker Engine (Linux)" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

A laptop needs a travel adapter abroad. A device built for the local socket does not. A Linux server is that device. It already has the Linux kernel containers need, so there is no virtual machine in between. You install the engine, and containers run on the server's own kernel.

On a server you install Docker Engine, the open-source engine on its own. It is the same engine and the same docker command as in Docker Desktop, but packaged as ordinary system packages. No dashboard, no virtual machine, and no Desktop subscription.

Debian and Ubuntu have their own Docker packages, often older. Docker's install guide adds Docker's own package source instead. You fetch Docker's signing key, so the system can prove the packages really come from Docker. You add the source for your release. Then you install the engine, the command, containerd, BuildKit and the Compose plugin. Two facts about the server decide which packages you get: the release codename, and the processor architecture. In the Try it, you read both from a Debian system running in a container on your laptop.

After the install, the engine runs as a system service. It listens on a socket file, and only root and the docker group may use it. That is why every command starts with sudo, and why many people add themselves to the docker group.

Stop and think before you do. Anyone who can talk to the engine can start a container as root with the whole server disk inside it. So membership of the docker group is as powerful as root. Give it only to people who would get root anyway.

The safer option is rootless mode. The engine runs as a normal user, so a container that breaks out gets only that user's rights. It costs some setup and some features: low port numbers, for example, need extra steps. Docker's documentation explains it under rootless mode, and Lesson 13.3 goes deeper.

Your turn: read the release, the architecture and the default user from a Debian container, and then find out who holds the docker group key on your team's servers.

</details>

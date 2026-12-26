# Lesson 0.4 · Installing Docker Desktop

**Covers:** what Docker Desktop is and what it puts on your laptop; what to check before you install (processor, admin rights, licence); installing and starting it; proving it works with `docker version` and a first container; where its resource settings live. **Does not cover:** Docker Engine on a Linux server (Lesson [0.5](0-5-docker-engine-on-a-linux-server.md)), the practice service (Lesson [0.6](0-6-meet-the-case-your-service-and-notes-api.md)), or what each `docker run` option does (Lesson [3.1](../m03-running-containers/3-1-docker-run-the-core-flags.md)).

## 1 · The idea

When you travel abroad with a laptop, you pack an adapter: the laptop stays the same, and the adapter makes it fit the local socket. Docker Desktop is that adapter. Containers in this course are Linux containers and need a Linux kernel; Docker Desktop brings one to a Mac or a Windows laptop, together with the tools to use it.

**What Docker Desktop installs.** It is one application, for macOS, Windows and Linux desktops, that bundles:

- a small **Linux virtual machine** (Lesson [0.2](0-2-bare-metal-virtual-machines-and-containers.md)). On a Mac it uses the virtualisation built into macOS; on Windows it usually uses **WSL 2**, the Windows Subsystem for Linux, which runs a real Linux kernel next to Windows;
- **Docker Engine** inside that VM, the background service that builds images and runs containers;
- the **docker** command for your terminal, with Compose and BuildKit included;
- a dashboard window and a settings screen for CPU, memory, disk and file sharing.

**Before you install, check three things.**

- **Your processor.** Docker offers separate downloads for Apple silicon and Intel Macs, and its install pages list the Windows versions and settings it needs. On a Mac, the Apple menu's "About This Mac" names the chip.
- **Your rights.** Installing needs administrator rights. On a work laptop, IT may install it for you, give you an approved package, or ask you to use another tool. Ask before you install.
- **The licence.** As of December 2026, Docker Desktop is free for personal use, education, non-commercial open source projects and small businesses, while larger companies need a paid subscription for it. The limits and prices change, so read Docker's current terms and ask who manages the licence in your company. Docker Engine on Linux (Lesson 0.5) is open source and needs no subscription. Other desktop tools that run containers exist, such as Podman Desktop, Rancher Desktop and Colima; most of this course works with them, but outputs and settings differ.

**Installing.** Download Docker Desktop from Docker's documentation site (docs.docker.com, "Install Docker Desktop"), picking your system and processor. On a Mac, open the download and drag Docker into Applications; on Windows, run the installer and keep WSL 2 selected. Start Docker Desktop and wait until it says the engine is running. It may offer you a sign-in: this course needs no Docker account, so you may skip it unless your company asks you to sign in.

**Proving it works.** Two commands tell you everything. `docker version` prints two parts. The **Client** part is the `docker` command on your laptop. The **Server** part is the engine inside the VM; if it is missing and you see an error that starts with `Cannot connect to the Docker daemon`, Docker Desktop is not running. Note that `docker --version`, with two dashes, only prints the version of the client, so it cannot tell you whether the engine works.

The second command runs a first container from **hello-world**, a tiny official image that only prints a message. Docker does not have it yet, so it downloads it from Docker Hub, starts a container, shows what it printed, and the container ends. hello-world is the one image in this course used without a version tag, because it has only the tag `latest`; Lesson [4.2](../m04-using-third-party-images/4-2-tags-and-digests.md) explains why every other image is pinned. Two options appear in every course command that starts a container: `--rm` removes the container when it ends, and `--label course=docker` marks it as course work, so Module 8 can clean up without touching anything else.

**Resources.** Docker Desktop's settings, in the Resources area, decide how much CPU, memory and disk its VM may use. The defaults are enough for this course. If containers get slow or stop with "out of memory" later, that is the first place to look.

## 2 · Why it matters

- **A broken install wastes a day later.** Proving that both the client and the server answer now saves guessing in Lesson 3.1.
- **The licence is a company question, not a personal one.** Settling it early avoids having to swap tools mid-project.
- **The VM's limits are your laptop's limits for containers.** A service that runs fine on a server can run out of memory in a small VM.

## 3 · Try it

About fifteen minutes, most of it the download.

1. Install Docker Desktop as described above and start it. Wait until it reports that the engine is running.

2. Make a practice folder for setup work and check both halves of Docker. `tee` shows the output and also saves it in a file:

```bash
mkdir -p ~/docker-practice/setup
docker version | tee ~/docker-practice/setup/version.txt
```

3. Run your first container and save its greeting:

```bash
docker run --rm --label course=docker hello-world | tee ~/docker-practice/setup/hello.txt
```

4. Look at the image Docker downloaded:

```bash
docker image ls hello-world
```

5. Open Docker Desktop's settings, then the Resources area, and note how much CPU and memory the VM may use. Change nothing.

**Check your work:** run `node ~/docker-course/practice/check.mjs 0.4`. The checker comes with the course files you download in Lesson 0.6, which reminds you to run it; it reads the two files you saved and asks Docker whether it is running Linux containers.

**What you should see:** (1) Docker Desktop's window or menu-bar icon says the engine is running. (2) A `Client:` part with `OS/Arch: darwin/arm64` on an Apple silicon Mac (`windows/amd64` on most Windows laptops), and a `Server: Docker Desktop` part whose `Engine` shows `OS/Arch: linux/arm64` (or `linux/amd64`): the client runs on your system, the engine on Linux. Below it, `containerd` and `runc` with their versions. Your version numbers may differ. (3) `Unable to find image 'hello-world:latest' locally`, a few `Pull complete` lines, then `Hello from Docker!` and a numbered list of the four steps Docker took: the client contacted the engine, the engine pulled the image, created a container, and streamed its output back to your terminal. (4) One row: `hello-world:latest`, an ID like `8c1b…`, and a size of a few kilobytes. (5) A CPU count and a memory limit, for example 24 CPUs on the writer's Mac.

## 4 · At work

Find out how your team gets Docker. Nothing here installs or changes anything.

- Ask colleagues who already use Docker to run `docker version` and tell you the `Server:` line: Docker Desktop, Docker Engine, or another tool?
- Find your company's rule for installing developer tools: an IT portal, an approved software list, a policy page.
- Find out whether the company has a Docker subscription, and who manages it.

Questions to bring to the team:

- Which tool do we use to run containers on laptops, and is it the same for everyone?
- Does our company size mean Docker Desktop needs a subscription, and do we have one?
- Do company proxies or security tools need settings in Docker Desktop?

## 5 · Check yourself

1. What does Docker Desktop add to a Mac or Windows laptop that containers need? **A small Linux VM with a Linux kernel, with Docker Engine running inside it.**
2. `docker version` shows a Client part but no Server part. What is wrong? **The engine is not reachable: Docker Desktop is not running or has not finished starting.**
3. Why is `docker --version` not enough to check an install? **It prints only the client's version and does not contact the engine.**
4. What did Docker do when you ran hello-world for the first time? **It did not find the image, downloaded it from Docker Hub, created a container from it and showed its output.**
5. Who decides whether your company needs a Docker Desktop subscription? **The company, based on Docker's current terms; ask whoever manages software licences.**

## 6 · Container note

In section 0 of your service container record, answer the second and third questions: which Docker your team uses on which systems, and who may install it and whether a Docker Desktop subscription is needed. Mark each decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Install Docker Desktop" for Mac, Windows and Linux, and "Docker Desktop license agreement", docs.docker.com.
- Docker documentation: `docker version` and `docker run` command reference.
- Microsoft documentation: "What is the Windows Subsystem for Linux?".
- roadmap.sh, "Docker": topic names "Installation / Setup", "Docker Desktop (Win/Mac/Linux)" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

When you travel with a laptop, you pack an adapter. The laptop stays the same; the adapter makes it fit the local socket. Docker Desktop is that adapter. The containers in this course are Linux containers, and they need a Linux kernel. A Mac or a Windows laptop does not have one, so Docker Desktop brings one.

It is one application. Inside, it runs a small Linux virtual machine: on a Mac with the virtualisation built into macOS, on Windows usually with WSL 2. Inside that machine runs Docker Engine, the service that builds images and runs containers. On your side, you get the docker command, with Compose and BuildKit, plus a dashboard and a settings screen.

Before you install, check three things. Your processor: Apple silicon or Intel. Your rights: on a work laptop, IT may install it for you, or ask you to use something else. And the licence. Docker Desktop is free for personal use, education, non-commercial open source projects and small businesses, but larger companies need a paid subscription. The terms change, so read Docker's current ones and ask who manages licences at work.

Install it, start it, and wait until the engine is running. Then prove it works with two commands.

First, ask Docker for its version. Look for two parts. Client is the docker command on your laptop. Server is the engine inside the Linux machine. If the server part is missing, Docker Desktop is not running yet. And careful: there is a shorter form of that command that prints only the client's version. It never asks the engine, so it proves nothing about it.

Second, run hello-world. Docker does not have the image, so it pulls it from Docker Hub, creates a container, and shows you what it printed: Hello from Docker, and the four steps it just took.

In this course, that command also carries two options. One removes the container when it ends. The other is a label that marks it as course work, so you can clean up later without touching anything else.

Save both outputs in your practice folder. You will check them with the course's checker in Lesson 0.6.

Your turn: install it, run both commands, then open Docker Desktop's settings and find Resources. That is how much CPU and memory your containers can use. Note the numbers, and leave them as they are for now.

</details>

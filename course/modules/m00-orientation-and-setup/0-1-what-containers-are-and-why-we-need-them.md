# Lesson 0.1 · What containers are and why we need them

**Covers:** what a container image and a container are, in plain terms; the "works on my machine" problem they solve; what travels inside an image and what comes from the computer it runs on or from outside; what Docker does and what containers cost you. **Does not cover:** how containers differ from virtual machines (Lesson [0.2](0-2-bare-metal-virtual-machines-and-containers.md)), the standards behind images (Lesson [0.3](0-3-docker-and-the-oci-standards.md)), installing Docker (Lesson [0.4](0-4-installing-docker-desktop.md)), or the kernel features that make a container possible (Lessons [2.2](../m02-under-the-hood/2-2-namespaces-what-a-container-can-see.md) and [2.3](../m02-under-the-hood/2-3-control-groups-what-a-container-can-use.md)).

## 1 · The idea

Think of how goods were shipped before the steel shipping container. Sacks, barrels and crates each needed their own handling at every port, and things broke or went missing on the way. The standard box changed that: what is inside does not matter to the crane, the ship or the truck. Pack it once, and every port handles it the same way.

Software has the same problem. A service needs a certain language version, some libraries, some system files and some settings. On your laptop they are one way, on a colleague's laptop another, and on the server a third. The result is the most famous sentence in software: "it works on my machine".

**A container image** (an **image** for short) is a package that holds everything an application needs to run: its code, its language runtime (Python, Node, Java...), the libraries it uses and the operating-system files it expects, for example a small Debian Linux. An image is read-only and has a name and a tag, such as `python:3.15-slim-trixie`: the image called `python`, in the version labelled `3.15-slim-trixie`.

**A container** is a running program started from an image. From the inside, it looks as if it has a computer to itself: its own files (those of the image), its own network address, its own list of running programs. From the outside, it is an ordinary process on the **host**, the computer or server it runs on. The host's **kernel**, the core of the operating system that talks to the hardware and runs every program, keeps the container fenced off from everything else.

**What travels in the image, and what does not.** It helps to sort everything a service needs into three places:

- **In the image:** the code, the language runtime, the libraries, the operating-system files, and anything produced when the image is built.
- **From the host:** the kernel, CPU time, memory, disk and network. Containers share the host's kernel, which is why Linux containers need a Linux kernel to run on (Lesson 0.2 shows how a Mac or Windows laptop gets one).
- **From outside, when the container starts:** settings, secrets such as passwords, and data that must survive the container, such as a database's files. Keeping these out of the image is what lets one image run on a laptop, in a test system and in production.

**The practice service as an example.** This course uses a tiny service called notes-api (Lesson [0.6](0-6-meet-the-case-your-service-and-notes-api.md)). It needs Python 3.12 or later and its own code. When its image is built, it creates a search index from a word list in `seed/notes.json`, a step that is slow on purpose. When it runs, it listens on port 8080 and saves the notes people add in a folder called `/data`. Without containers, every learner would install the right Python, build the index and set the folder up by hand. With an image, one command starts the same thing on every computer.

**Docker** is the tool that does the work: it builds images from a recipe file (a **Dockerfile**, Module 6), stores them, downloads them from and uploads them to shared stores called **registries**, and starts containers from them. Other tools can do the same jobs, because images follow a common standard (Lesson 0.3).

**What containers cost.** They are not free. You learn new tools, images need updates like any other software (Module 13), and because containers share a kernel, their walls are thinner than those of a virtual machine. They also do not fix a service that is broken: a container runs exactly what you put in it, including the bugs.

## 2 · Why it matters

- **The same thing runs everywhere.** The image you tested is, byte for byte, the image that runs in production. "Works on my machine" becomes "works in this image".
- **New people start in minutes.** One command instead of a page of setup steps that went out of date last year.
- **Services stop getting in each other's way.** Two services that need different Python versions run side by side on one host, each with its own.
- **Knowing what is outside the image is half the job.** Most container problems at work are about settings, secrets and data, not about the code.

## 3 · Try it

About ten minutes. No Docker yet: this one is about seeing the problem containers solve.

1. Check which Python and which system your computer has:

```bash
python3 --version
uname -sm
```

2. Ask a colleague to run the same two commands, or look at a server you can reach with your terminal. Write down what differs.

3. Read "The practice service as an example" above again. Sort what notes-api needs into three places: image, host or outside, in the card after this one.

**Check your work:** Use the Check it card after this one. It tells you which items you placed in the wrong place, one at a time.

**What you should see:** (1) Two short lines, for example `Python 3.15.2` and `Darwin arm64` on a Mac with Apple silicon. Yours may show another version, `command not found` (no Python installed, or on Windows it may be called `python`), or `Linux x86_64` or `MINGW64_NT...` on other systems. (2) Most pairs of computers differ in at least one of these: another Python version, another system, another processor type. Each difference is a way for a service to behave differently. (3) Python, the code, the search index and the Debian files go in the image; the kernel, CPU and memory come from the host; the notes people add and any password come from outside.

## 4 · At work

Think of one service your team runs. Nothing here changes anything; you are only looking and asking.

- Find the setup instructions for that service: a README, a wiki page, a script. Count the steps a new person follows before the service starts on their laptop.
- Look for a `Dockerfile` or a `compose.yaml` in its repository. If there is one, your team already builds an image; if not, that is fine, this course gets you there.
- List what the service needs from outside when it starts: settings, secrets, a database, files it writes.

Questions to bring to the team:

- How long does it take a new person to get the service running locally today?
- Which problems in the last months were "it works on my machine" problems?

## 5 · Check yourself

1. What is the difference between an image and a container? **An image is the read-only package; a container is a running program started from it.**
2. What does a container get from the host rather than from its image? **The kernel and the hardware resources: CPU time, memory, disk and network.**
3. Why should a database password not be built into an image? **Anyone who has the image can read it, and the same image could not run with another password in another place.**
4. Name one thing containers do not solve. **A bug in the code: the container runs exactly what you put in it.**
5. What does Docker do? **It builds images, stores them, moves them to and from registries and starts containers from them.**

## 6 · Container note

In section 0 of your service container record, add one line: the biggest setup or "works on my machine" problem your service has today, in your own words, or "none we know of". Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "What is a container?" and "What is an image?", in the Get started section of docs.docker.com.
- Open Container Initiative, opencontainers.org: why a common image format exists.
- roadmap.sh, "Docker": topic names "Introduction", "What are Containers?" and "Why do we need Containers?" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Before the steel shipping container, every port handled sacks, barrels and crates in its own way. Things broke, things got lost, and loading a ship took days. Then came one standard box. The crane does not care what is inside. Pack it once, and every port handles it the same way.

Software has the same problem. Your service needs a certain Python version, some libraries, some system files, some settings. Your laptop has one set. Your colleague's laptop has another. The server has a third. And so we hear the most famous sentence in software: it works on my machine.

A container image is the standard box for software. It holds the code, the language runtime, the libraries, and the operating-system files the code expects. It is read-only, and it has a name and a tag that says which version it is. The one this course uses is called python, and its tag says Python three point fifteen on a small Debian Linux.

A container is a program running from that image. From the inside, it looks like it has a computer to itself: its own files, its own network address, its own list of processes. From the outside, it is just a process on the host, and the host's kernel keeps it fenced in.

Here is the most useful habit in this whole course. Sort everything your service needs into three places. In the image: code, runtime, libraries, system files. From the host: the kernel, CPU, memory, disk and network. From outside, at start time: settings, secrets and the data that must survive. Keep the third group out of the image, and one image can run on your laptop, in test and in production.

Docker is the tool that builds images, stores them, moves them to and from shared stores called registries, and starts containers. Other tools can do the same jobs, because images follow a common standard.

Containers are not magic. You learn new tools, you keep images updated like any other software, and the walls between containers are thinner than those between virtual machines, which is the next lesson. And a container runs exactly what you put in it, bugs included.

Your turn: ask your computer which Python and which system it has, compare with a colleague, and sort what our practice service needs into image, host and outside.

</details>

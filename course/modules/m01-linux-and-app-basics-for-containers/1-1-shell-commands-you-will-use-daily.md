# Lesson 1.1 · Shell commands you will use daily

**Covers:** what a shell is and why you meet one in almost every container; the Linux folder tree; the dozen commands for finding your way around, reading files, searching and checking settings; pipes, redirection and exit codes; what to do when a slim image lacks a command. **Does not cover:** writing shell scripts (Lesson [1.2](1-2-shell-scripts-for-entrypoints.md)), installing a missing tool (Lesson [1.3](1-3-package-managers-apt-apk-and-dnf.md)), file permissions (Lesson [1.4](1-4-users-groups-and-file-permissions.md)), opening a shell in a running container (Lesson [3.4](../m03-running-containers/3-4-logs-exec-and-attach.md)), or sharing a folder with a container (Lesson [5.3](../m05-data-persistence/5-3-bind-mounts.md)).

## 1 · The idea

Think of a shop counter with a bell. You do not walk into the stockroom; you say one clear sentence, the clerk does it and tells you the result. A **shell** is that counter for a computer: you type one line, it runs it, prints what happened, and waits for the next line.

Almost every container you will meet is a small Linux system, and when something goes wrong inside one, a shell is how you look around. There is no desktop and no file browser in there. So a handful of commands is worth knowing by heart.

**The parts of a command line.** In `ls -l app`, `ls` is the **command** (the program to run), `-l` is an **option** (how to run it: here, the long listing) and `app` is an **argument** (what to run it on). The text the shell prints before your cursor, such as `root@3f2a…:/work#`, is the **prompt**: who you are, which machine, which folder. A `#` at the end means you are the all-powerful root user; `$` means an ordinary user.

**One tree, starting at `/`.** Linux has no drive letters. Every file sits in one tree whose top is `/`, the **root folder**. A few branches come up again and again in containers: `/etc` holds settings files, `/usr` holds installed programs, `/tmp` is scratch space anyone may write, `/root` is the root user's home, and `/srv` or `/app` is where many images put the service's code. `/proc` is not on disk at all: the system fills it live with facts about the running processes.

**The commands you will use daily:**

| Command | Job | Example |
|---|---|---|
| `pwd` | print the folder you are in | `pwd` |
| `ls` | list a folder (`-l` long, `-a` include hidden files) | `ls -l app` |
| `cd` | change folder (`..` is the parent) | `cd app` |
| `cat`, `head` | show a whole file, or its first lines | `head -5 seed/notes.json` |
| `grep` | find lines that contain a word (`-n` line numbers, `-r` every file below) | `grep -n "environ" app/server.py` |
| `find` | find files by name | `find . -name "*.py"` |
| `env`, `echo` | show environment variables, or one of them | `echo $HOME` |
| `which` | which program a command name runs | `which python` |
| `mkdir` | make a folder (`-p` with its parents) | `mkdir -p out` |

**Pipes and redirection join commands.** A `|` (pipe) sends one command's output into the next: `env | sort` prints the variables in order. A `>` writes the output to a file instead of the screen, replacing the file; `>>` adds to the end. These two signs turn small commands into answers: `grep -n "environ" app/server.py > settings.txt` saves every line that reads a setting.

**Every command ends with an exit code.** `0` means it worked; anything else means it did not. The shell keeps the last one in `$?`. Scripts and Docker itself rely on this number: a container whose main command exits with a non-zero code has failed. The code `127` means "command not found".

**Slim images leave tools out.** An image made for running a service keeps only what the service needs. Commands you take for granted, such as `ps` (list processes), `curl`, `less` or a text editor, are often missing. That is on purpose: fewer programs, fewer things to patch and fewer tools for an intruder. You can still look around: `ls /proc` lists the running processes by number, and Lesson 1.3 shows how to add a tool when you really need one.

**A shell inside a container.** `docker run --rm -it python:3.15-slim-trixie bash` starts a container from the image and runs `bash`, the most common Linux shell, instead of the image's usual command. `-i` keeps your keyboard connected, `-t` gives it a proper terminal, and `--rm` deletes the container when you type `exit`. Some small images, such as Alpine, have no `bash`; use `sh` there.

## 2 · Why it matters

- **Containers are debugged from a shell.** When a service misbehaves in a container, the first questions (which files are there, which settings did it get, what is it running) are answered with these commands.
- **Dockerfiles are full of shell.** Every `RUN` line is a shell command line. Reading one is much easier when `&&`, `|` and `>` mean something to you.
- **Knowing what is missing saves time.** "Command not found" in a slim image is normal, not broken. Knowing that stops a long hunt for the wrong problem.

## 3 · Try it

About fifteen minutes. You open a Linux shell in a throwaway container and explore a copy of the practice service from inside it.

1. Get a fresh copy of the practice service:

```bash
bash ~/docker-course/practice/m01-shell.sh
cd ~/docker-practice/shell
```

2. Open a shell in a container, with this folder shared at `/work` (`-v` shares a folder from your computer and `-w` sets the starting folder; Lesson 5.3 explains both):

```bash
docker run --rm --label course=docker -it -v "$PWD":/work -w /work python:3.15-slim-trixie bash
```

3. Inside the container, find your way around:

```bash
pwd
ls
ls -l app
head -5 seed/notes.json
```

4. Search the code for the settings it reads and for its Python files:

```bash
grep -n "environ" app/server.py
grep -rn "8080" .
find . -name "*.py"
```

5. Look at the environment and at a missing command:

```bash
whoami
env | sort | head
ps
echo $?
```

6. Save two answers into the shared folder, then leave:

```bash
grep -n "environ" app/server.py > settings.txt
find . -name "*.py" > python-files.txt
exit
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 1.1`. It reads `settings.txt` and `python-files.txt` in `~/docker-practice/shell` and checks that they hold the right lines.

**What you should see:** (1) `Ready: …/docker-practice/shell`. (2) The prompt changes to something like `root@3f2a…:/work#`; your ID differs. (3) `/work`; then `README.md  app  seed  tools`; then one line for `server.py` owned by `root root`; then the start of a JSON file with `"subjects"`. (4) Three lines from `server.py`, numbered 8, 19 and 20, the last two reading `PORT` and `DATA_DIR` from `os.environ`; then four lines that mention 8080, in `server.py` and `README.md`; then `./tools/build_index.py` and `./app/server.py`. (5) `root`; ten variables starting with `HOME=/root`, including `PATH=…` and `PYTHON_VERSION=…`; `bash: ps: command not found`; and `127`. (6) No output in the container; back on your computer, `ls` shows the two new files beside the code.

## 4 · At work

Take the same commands to your service's repository. Reading changes nothing.

- Find where the code reads its settings. Search for the way your language reads environment variables: `os.environ` or `os.getenv` (Python), `process.env` (Node.js), `System.getenv` (Java), `os.Getenv` (Go), `ENV[` (Ruby). For example `grep -rn "process.env" src/`.
- Find how the service is started: a `Procfile`, the `scripts` in `package.json`, a `Makefile`, the README, or an existing Dockerfile's `CMD`.
- If your team already runs the service in containers, ask before opening a shell in a shared or production one. Looking is safe; one mistyped command in there is not.

Questions to bring to the team:

- Is there one list of the settings our service reads, or is the code the only list?
- When a container of ours misbehaves, which tools do people expect to find inside it?

## 5 · Check yourself

1. In `grep -n PORT app/server.py`, which part is the option? **`-n`, which adds line numbers.**
2. What is the difference between `>` and `>>`? **`>` replaces the file with the output; `>>` adds the output to its end.**
3. A command prints nothing and `echo $?` says `1`. What happened? **It failed: any exit code other than 0 means it did not work.**
4. `ps` says "command not found" in a container. Is the container broken? **No: slim images leave tools out on purpose; `ls /proc` still shows the processes.**
5. What does `--rm` do in `docker run --rm -it … bash`? **It deletes the container when the shell exits.**

## 6 · Container note

In section 1 of your service container record, write the settings your service reads, as far as a `grep` of the code shows them, and where you found them. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- GNU Bash manual: "Basic Shell Features", including pipelines, redirections and exit status.
- The manual pages of `grep`, `find` and `ls` (`man grep` on a Linux or macOS machine).
- Filesystem Hierarchy Standard (Linux Foundation): what `/etc`, `/usr`, `/srv` and `/tmp` are for.
- Docker documentation: `docker container run` reference, options `-i`, `-t`, `--rm`, `-v` and `-w`.
- roadmap.sh, "Docker": topic name "Shell Commands" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a shop counter with a bell. You don't walk into the stockroom. You say one clear sentence, the clerk does it, and tells you what happened. A shell is that counter for a computer. You type one line. It runs it, prints the result, and waits.

Why care, in a Docker course? Because almost every container is a small Linux system with no desktop and no file browser. When something goes wrong inside one, a shell is how you look around.

Let's open one. We start a throwaway container from the Python image and ask for a shell instead of its usual program. The prompt changes. The hash sign at the end says we are root, the all-powerful user. And we are standing in a folder that is shared with our own computer: a copy of the practice service.

A handful of short commands is enough to find your way. One prints the folder you are in. One lists what is in it, and with an option it shows more: who owns each file and how big it is. Another prints the first lines of a file.

Now the question you will ask most often: which settings does this service read? We search the code for the word "environ" with a tool called grep. Three lines come back, with their line numbers. The service reads two settings from its environment: the port it listens on, and the folder for its data.

Next, we look at the environment variables the container got. And here is a surprise: the command that lists processes is not found. That's not a broken container. Slim images leave out tools the service doesn't need. The shell also remembers how that command ended, as a number, the exit code. Here it is one hundred twenty-seven, which means "command not found". Zero means success. Anything else means failure, and Docker reads the same number to decide whether your service failed.

Two signs turn small commands into answers. A pipe sends one command's output into the next. A greater-than sign writes it to a file. So we save the settings lines in one file and a list of the Python files in another, and we leave the shell. The container is gone, because we asked Docker to remove it at the end. The two files stay in our folder.

Your turn: open your service's code and search for the way your language reads environment variables. That list is the start of your service's profile.

</details>

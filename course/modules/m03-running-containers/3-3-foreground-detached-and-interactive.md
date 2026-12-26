# Lesson 3.3 · Foreground, detached and interactive

**Covers:** the three ways a container can be connected to your terminal: in the foreground (the default), detached with `-d`, and interactive with `-i` and `-t`; what `-i` and `-t` each do on their own; what Ctrl+C does in each case; leaving a container running with Ctrl+P Ctrl+Q and coming back with `docker attach`. **Does not cover:** reading logs and running extra commands in a running container (Lesson [3.4](3-4-logs-exec-and-attach.md)), stopping and restarting (Lesson [3.5](3-5-lifecycle-and-restart-policies.md)), or how a stop signal reaches the program (Lesson [6.6](../m06-building-images/6-6-entrypoint-cmd-and-signals.md)).

## 1 · The idea

Think of three ways to watch a pot on the stove. You can stand next to it and do nothing else until it is done. You can set a timer, walk away and check later. Or you can stay and stir, adding things as you go.

A container's main program has the same three relationships with your terminal.

**Foreground: you watch.** Plain `docker run` connects the program's output to your terminal and waits until the program ends. You see every line as it is printed, and the command ends when the program does, with the program's exit code. Ctrl+C is passed on to the program as an interrupt signal: notes-api stops and the container stops with it. Right for a one-off job whose output you want to read now.

**Detached: you walk away.** `-d` starts the container, prints its ID and gives you the terminal back at once. The program keeps running in the background, and nothing it prints shows up in your terminal; you read it later with `docker logs` (Lesson 3.4). Ctrl+C in your terminal no longer touches it. Right for services.

**Interactive: you stir.** Two separate switches, almost always used together:

- `-i` (interactive) keeps the program's **standard input** open: whatever you type, or pipe in, reaches the program. Without `-i`, the program sees an empty input.
- `-t` (tty) gives the program a **terminal**, a "screen and keyboard" it can draw a prompt on. A shell only shows its `$` prompt, handles arrow keys and line editing when it has one.

`docker run -it --rm dockercourse/notes-api:run sh` opens a shell inside a new container: `-i` so your keys reach it, `-t` so it behaves like a shell. Typing `exit` ends the shell, which is the main program, so the container stops; `--rm` then removes it.

**`-i` without `-t` is for pipes.** `cat seed/notes.json | docker run -i ... wc -l` sends a file from your computer into a program in the container. Add `-t` there and Docker refuses: "cannot attach stdin to a TTY-enabled container because stdin is not a terminal". A pipe is not a keyboard.

**Leaving without stopping.** In a container started with `-it`, the key pair Ctrl+P then Ctrl+Q **detaches**: your terminal is free again and the shell keeps running. `docker attach <name>` connects you back. Press Enter once to see the prompt again.

**Which flags for which job.** A service: `-d`. A shell to look around in an image: `-it --rm`. Feeding a file to a tool in a container: `-i --rm`. A short job whose output you want to read as it runs: no extra flag, plus `--rm`.

## 2 · Why it matters

- **Ctrl+C means different things.** In the foreground it stops your service; in a detached container it does nothing to it. Knowing which mode you are in avoids stopping the wrong thing.
- **Scripts and CI have no keyboard.** `-t` in a script or a CI job fails or mangles the output; `-i` alone is what a pipe needs.
- **A shell in an image is the fastest way to look around.** `docker run -it --rm <image> sh` shows you the files, the user and the tools of any image in seconds, and leaves nothing behind.

## 3 · Try it

About fifteen minutes, with the image from Lesson 3.1.

1. Go to the practice folder and run a short job in the foreground. It prints three lines, one per second, and then gives the terminal back:

```bash
cd ~/docker-practice/run
docker run --rm --label course=docker dockercourse/notes-api:run sh -c 'for n in 1 2 3; do echo "step $n"; sleep 1; done'
echo $?
```

2. Start the service detached, look at it, and remove it:

```bash
docker run -d --name notes-bg --label course=docker dockercourse/notes-api:run
docker ps
docker logs notes-bg
docker rm -f notes-bg
```

3. Count the lines of a file on your computer, then pipe the same file into a container, first without `-i`, then with it:

```bash
wc -l < seed/notes.json
cat seed/notes.json | docker run --rm --label course=docker dockercourse/notes-api:run wc -l
cat seed/notes.json | docker run --rm -i --label course=docker dockercourse/notes-api:run wc -l
```

4. Save the count from inside the container:

```bash
cat seed/notes.json | docker run --rm -i --label course=docker dockercourse/notes-api:run wc -l > lines.txt
```

5. Ask a container whether it has a terminal, without and with `-t`, and save the second answer:

```bash
docker run --rm --label course=docker dockercourse/notes-api:run tty
docker run --rm -t --label course=docker dockercourse/notes-api:run tty > tty.txt
```

6. Open a shell in a new container. At its `$` prompt, type `id`, then `ls`, then `exit`:

```bash
docker run -it --rm --label course=docker dockercourse/notes-api:run sh
```

7. Open another shell, this time without `--rm`. Type `hostname`, then press Ctrl+P followed by Ctrl+Q. Back on your computer, list the containers and attach again; press Enter, type `exit`, and remove it:

```bash
docker run -it --name notes-detach --label course=docker dockercourse/notes-api:run sh
docker ps
docker attach notes-detach
docker rm notes-detach
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 3.3`. It reads `lines.txt` and compares it with the real line count of `seed/notes.json`, and reads `tty.txt` for the name of a terminal. The Check it card in this lesson asks you to pick the flags for five jobs.

**What you should see:** (1) `step 1`, `step 2`, `step 3`, about a second apart; the command takes about 3 seconds and `echo $?` prints `0`, the job's exit code. (2) An ID, then `notes-bg` with status `Up`; the log holds the `listening on port 8080` line; `docker rm -f` prints `notes-bg`. (3) `37` on your computer (with some spaces before it), `0` without `-i` (the container got no input), and `37` with `-i`. (4) Nothing; `lines.txt` holds `37`. (5) `not a tty`; `tty.txt` holds `/dev/pts/0`. (6) A `$` prompt; `id` prints `uid=10001(app) gid=10001(app) groups=10001(app)`; `ls` prints `app  index  seed  tools`; `exit` gives your prompt back. (7) `hostname` prints the short container ID; after Ctrl+P Ctrl+Q your prompt is back and `docker ps` shows `notes-detach` still `Up`; after `exit` in the attached shell, `docker rm` prints `notes-detach`. Your IDs differ.

## 4 · At work

Look at how containers are started in your team's scripts and CI. Reading changes nothing.

- Search the repository for `docker run`. For each one, is it a service (`-d`), a one-off job, or a shell? Do its flags match?
- Look for `-it` in scripts or CI files. Unless a person types into it, it does not belong there; `-i` alone, or nothing, usually does.
- Try `docker run -it --rm <your image> sh` on your own computer (or `bash` if the image has it) and look around: `id`, `ls`, `env`.

Questions to bring to the team:

- Which of our scripts use `-it` and run without a person at the keyboard?
- How does someone get a shell in our service's image today, and is that written down?

## 5 · Check yourself

1. What does Ctrl+C do to a container started in the foreground? **It passes an interrupt to the main program, which stops, and the container stops with it.**
2. What does `-i` do on its own? **It keeps standard input open, so what you type or pipe in reaches the program.**
3. What does `-t` do on its own? **It gives the program a terminal, so a shell shows a prompt and handles keys.**
4. Why does `echo hi | docker run -it ...` fail? **A pipe is not a terminal; for a pipe use `-i` without `-t`.**
5. How do you leave a `-it` container without stopping it? **Press Ctrl+P then Ctrl+Q; come back with `docker attach`.**

## 6 · Container note

In section 3 of your service container record, write how someone gets a shell in your service's image (the exact command, and whether the image has `sh` or `bash`). Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker container run` reference, options `--detach`, `--interactive`, `--tty` and `--detach-keys`.
- Docker documentation: `docker container attach` reference.
- roadmap.sh, "Docker": topic name "Running Containers" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

There are three ways to watch a pot on the stove. Stand next to it until it is done. Set a timer and walk away. Or stay and stir.

A container's main program has the same three relationships with your terminal.

Foreground is the default. Docker connects the program's output to your screen and waits until it ends. You see each line as it comes, and you get the program's exit code at the end. Press Control C, and the interrupt goes to the program, so a service stops. This is good for short jobs you want to watch.

Detached is walking away. Docker prints an ID and gives your terminal back. The program keeps running in the background, and you read its output later in the log. Control C in your terminal no longer touches it. That is how you run services.

Interactive is staying to stir, and it is really two switches. The first keeps the input open, so what you type or pipe in reaches the program. Watch: we pipe a file into a container that counts lines, without that switch, and it counts zero. It never saw the file. With the switch, it counts thirty-seven.

The second switch gives the program a terminal, a screen and keyboard it can draw a prompt on. Put the two together, and you can open a shell inside a new container. You get a prompt and look around. Type exit, the shell ends, and the container stops with it.

You can also leave without stopping. Press Control P, then Control Q, and the shell keeps running while you get your own terminal back. Docker attach takes you in again.

One warning: don't ask for a terminal in a script or a CI job. Nobody is typing there, and a pipe is not a keyboard. Docker may refuse, or the output gets mangled.

So which one for which job? A service runs detached. A shell to look around needs both switches, plus the option that removes the container afterwards. Feeding a file to a tool needs only the open input. And a short job you want to watch needs neither, just the clean-up at the end.

Your turn: search your team's scripts for containers started with a terminal, and ask whether a person ever types into them.

</details>

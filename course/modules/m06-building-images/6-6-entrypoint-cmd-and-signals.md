# Lesson 6.6 · ENTRYPOINT, CMD and signals

**Covers:** what `ENTRYPOINT` and `CMD` each set and how they combine; the shell form and the exec form of both; what a signal is and what `docker stop` sends; why the exec form lets the service stop at once, and what happens in the shell form; overriding either at run time. **Does not cover:** shell scripts as entrypoints (Lesson [1.2](../m01-linux-and-app-basics-for-containers/1-2-shell-scripts-for-entrypoints.md)), restart policies and the other container states (Lesson [3.5](../m03-running-containers/3-5-lifecycle-and-restart-policies.md)), health checks (Lesson [6.7](6-7-health-checks.md)), or stopping many services in order with Compose (Lesson [10.6](../m10-docker-compose/10-6-docker-compose-day-to-day.md)).

## 1 · The idea

Think of a shop assistant who is told "close up at six". If the assistant is the person in charge, they hear it and lock the till. If the message goes to a doorman who passes it on to nobody, the assistant keeps working until the owner switches off the lights by force.

**`CMD`** and **`ENTRYPOINT`** say what a container runs when it starts. **`ENTRYPOINT`** is the program; **`CMD`** is the default arguments for it, or, with no `ENTRYPOINT`, the whole command. `docker run image something` replaces the `CMD` (the arguments), and `docker run --entrypoint other image` replaces the `ENTRYPOINT`. With this pair, the service runs as before, but you can also run the same image with other arguments:

```
ENTRYPOINT ["python"]
CMD ["app/server.py"]
```

`docker run dockercourse/notes-api:signals` runs `python app/server.py`. `docker run dockercourse/notes-api:signals -c "print(6 * 7)"` runs `python -c "print(6 * 7)"`.

**Two forms.** The square-bracket list, `CMD ["python", "app/server.py"]`, is the **exec form**: Docker starts that program directly. The plain text form, `CMD python app/server.py`, is the **shell form**: Docker runs `/bin/sh -c "python app/server.py"`, so a shell starts first and the shell starts your program.

**Signals.** A **signal** is a short message the operating system sends to a process. `docker stop` sends `SIGTERM`, which means "please finish and exit". It sends it to the container's first process, the one with process ID 1. If that process has not exited after a grace period, Docker sends `SIGKILL`, which ends it at once with no clean-up: no last log line, no closed connections, no finished write. The grace period is a setting (`docker stop -t`). Docker documents 10 seconds as the default, but on the Docker Desktop this lesson was tested on, a plain `docker stop` gave up after about 3 seconds. That is a Docker Desktop setting, so yours may differ; the lesson uses `-t 10` to make the wait the same everywhere.

**Why the form matters.** In the shell form, process 1 is the shell, not your service. A shell that is running a program does not pass `SIGTERM` on, so notes-api never hears it, and Docker waits out the grace period and kills it. The exit code shows it: `137` means "killed" (128 plus signal 9). In the exec form, process 1 is your service. notes-api handles `SIGTERM` and exits at once with code `0`.

Two other ways round it exist and you will see them. A shell script as entrypoint should end with `exec python app/server.py` (Lesson 1.2), which replaces the shell with the program. And `docker run --init` puts a tiny program in front that passes signals on; you have to know to add it, so the exec form is the better default.

## 2 · Why it matters

- **Deploys stop waiting.** A service that handles `SIGTERM` stops in a fraction of a second; one that does not stalls every restart and rolling update for the grace period.
- **Clean shutdowns.** A service that is killed cannot finish a write or close a connection. A service that is asked to stop can.
- **One image, many uses.** With `ENTRYPOINT` as the program and `CMD` as the defaults, the same image serves, runs a one-off script, or opens a diagnostic.

## 3 · Try it

About twenty minutes. The container is named `dk-m06-signals`. The Dockerfile starts in shell form.

1. Get the starting point and look at its last line:

```bash
bash ~/docker-course/practice/m06-signals.sh
cd ~/docker-practice/signals
tail -n 1 Dockerfile
```

2. Build and run it, and ask what process 1 is (the `tr` turns the zero characters that separate the words into spaces):

```bash
docker build --label course=docker -t dockercourse/notes-api:signals .
docker run -d --label course=docker --name dk-m06-signals -p 127.0.0.1:4473:8080 dockercourse/notes-api:signals
docker exec dk-m06-signals cat /proc/1/cmdline | tr '\0' ' '
```

3. Time how long it takes to stop (with the grace period set to 10 seconds), then read the exit code and the end of the log, and remove the container:

```bash
time docker stop -t 10 dk-m06-signals
docker inspect --format '{{.State.ExitCode}}' dk-m06-signals
docker logs dk-m06-signals
docker rm dk-m06-signals
```

4. Change the last line of `Dockerfile` to the two lines `ENTRYPOINT ["python"]` and `CMD ["app/server.py"]`. Build, run and look at process 1 again:

```bash
docker build --label course=docker -t dockercourse/notes-api:signals .
docker run -d --label course=docker --name dk-m06-signals -p 127.0.0.1:4473:8080 dockercourse/notes-api:signals
docker exec dk-m06-signals cat /proc/1/cmdline | tr '\0' ' '
```

5. Stop it again, with the same command and measurements. Save the exit code in a file for the check:

```bash
time docker stop -t 10 dk-m06-signals
docker inspect --format '{{.State.ExitCode}}' dk-m06-signals > exit.txt
docker logs dk-m06-signals
docker rm dk-m06-signals
```

6. Use the same image for something else, by changing the arguments and then the entrypoint:

```bash
docker run --rm --label course=docker dockercourse/notes-api:signals -c "print(6 * 7)"
docker run --rm --label course=docker --entrypoint id dockercourse/notes-api:signals -u
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 6.6`. It builds your folder and reads the image's `ENTRYPOINT` and `CMD`, runs it once with other arguments to see that they replace `CMD`, reads the exit code in `exit.txt`, and asks a container for `/health`.

**What you should see:** (1) `CMD python app/server.py`, the shell form. (2) `/bin/sh -c python app/server.py`: process 1 is a shell. (3) The stop takes about 10 seconds, the whole grace period running out, then `137`, and a log that ends with `notes-api listening on port 8080, data in /data, 20000 indexed notes` and no further line: the service was killed. (4) `python app/server.py`: process 1 is now python itself. (5) The stop takes about 0.2 seconds, the exit code is `0`, and the log ends with `notes-api stopped`. (6) `42`, and then `0`: the arguments replaced `CMD`, and `--entrypoint` replaced `python` with `id`, which printed 0 as the user ID (root, since this image sets no user yet). Timings are for the machine this lesson was tested on; yours differ, but the gap between stopping at once and waiting out the grace period does not. The reliable sign is the exit code: `0` is a clean stop, `137` is a kill.

## 4 · At work

Open your service's Dockerfile and, if you have one, its Compose file. Reading changes nothing.

- Is the last instruction `CMD` or `ENTRYPOINT` in the list form, or plain text? Plain text means the shell form.
- If it starts a script, read the script: does its last line say `exec <program>`? Without `exec`, the program is a child of the shell.
- Look at a running container of your service: `docker exec <name> cat /proc/1/cmdline | tr '\0' ' '`. Is process 1 your program, or a shell?
- Stop one in a test environment, not production, and read the exit code: `docker stop <name>`, then `docker inspect --format '{{.State.ExitCode}}' <name>`. `137` means the service is being killed.

Questions to bring to the team:

- Does our service handle `SIGTERM`, finishing the request it is on and closing connections? If it does not, what should it do?
- How long is the grace period in our orchestrator, and is it enough for the longest request?

## 5 · Check yourself

1. What does `docker stop` send first? **`SIGTERM`, to the container's first process; after the grace period it sends `SIGKILL`.**
2. What is the difference between `ENTRYPOINT` and `CMD`? **`ENTRYPOINT` is the program; `CMD` is its default arguments, which `docker run image args` replaces.**
3. What is the shell form, and what is wrong with it for a service? **Plain text such as `CMD python app/server.py`: a shell becomes process 1 and does not pass `SIGTERM` on, so the service is killed after the grace period.**
4. A container's exit code is `137` after `docker stop`. What does it tell you? **The process did not exit on `SIGTERM` and was killed with `SIGKILL` (128 plus 9).**
5. How do you run a different program from the same image? **`docker run --entrypoint other image args`.**

## 6 · Container note

In section 6 of your service container record, write which form your service's `CMD` or `ENTRYPOINT` uses, whether process 1 is the service, and the exit code after `docker stop` (`0` or `137`). Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: Dockerfile reference, `CMD`, `ENTRYPOINT` and "Understand how CMD and ENTRYPOINT interact".
- Docker documentation: `docker stop` and `docker run --init` (the 10-second default of the grace period is from the docs; checked December 2026).
- roadmap.sh, "Docker": topic name "ENTRYPOINT vs CMD" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a shop assistant who is told: close up at six. If the assistant is the person in charge, they hear it and lock the till. If the message goes to a doorman who passes it to nobody, the assistant keeps working until the owner pulls the plug.

Two Dockerfile instructions say what a container runs when it starts. ENTRYPOINT is the program. CMD is its default arguments. Run the image with other arguments and they replace CMD. Use the entrypoint option and you replace the program. One image, many uses.

Each has two forms. The square bracket list is the exec form: Docker starts that program directly. Plain text is the shell form: Docker starts a shell, and the shell starts your program.

Now signals. When you run docker stop, Docker sends SIGTERM, which means "please finish and exit", to the first process in the container. If it is still there after the grace period, Docker sends SIGKILL, and that is the end, no clean-up, no last log line.

Here is the catch. In the shell form, the first process is the shell. A shell does not pass SIGTERM on. Our service never hears it.

We try it. Shell form. Process one is a shell. We stop the container with a ten second grace period, and it takes all ten seconds: the grace period running out. The exit code is one hundred and thirty-seven: killed. The log has no goodbye.

We change that last line to the exec form, with the program and its arguments on two lines. Process one is now python. We stop it: a fifth of a second. Exit code zero. And the log ends with a goodbye: the service says it stopped.

Two more details. If your entrypoint is a shell script, its last line should start with the word exec, so that the script is replaced by your program instead of staying in front of it. And the grace period is a setting: if your service really needs thirty seconds to finish its work, tell Docker, and do not rely on the default.

Your turn: in a test environment, not in production, stop one container of your service and read its exit code. Zero is a clean stop. One hundred and thirty-seven means it was killed.

</details>

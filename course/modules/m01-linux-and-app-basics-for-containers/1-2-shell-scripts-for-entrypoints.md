# Lesson 1.2 · Shell scripts for entrypoints

**Covers:** what a shell script is; the shebang line; why many images start their service through a small script (an entrypoint script); `set -e` so a failed step stops the start; `exec "$@"` so the service, not the shell, receives the stop signal; making a script executable. **Does not cover:** the difference between `ENTRYPOINT` and `CMD` in a Dockerfile (Lesson [6.6](../m06-building-images/6-6-entrypoint-cmd-and-signals.md)), which user the script runs as (Lesson [1.4](1-4-users-groups-and-file-permissions.md)), or keeping secrets out of scripts (Lesson [7.3](../m07-image-size-and-security/7-3-keeping-secrets-out-of-images.md)).

## 1 · The idea

Think of the checklist a pilot reads before take-off. It is short, it runs in order, and if one item fails the plane does not leave. Once the checklist is done, the pilot hands over to the flight itself and the checklist is put away.

An **entrypoint script** is that checklist for a container. It is a small shell script that Docker runs first, every time a container starts. It prepares what the service needs (a data folder, a setting with a default, a file made from a template) and then starts the service itself.

**A script is commands in a file.** A **shell script** is a text file of the same command lines you type by hand, run top to bottom. Its first line is the **shebang**: `#!` followed by the program that should read the file, such as `#!/bin/sh`. Use `/bin/sh` in containers: every Linux image that has a shell has `sh`, while `bash` is missing from small images such as Alpine. The file also needs the **execute permission**, given with `chmod +x docker-entrypoint.sh`; `ls -l` then shows an `x` in its first column (Lesson 1.4 explains those letters).

**How Docker uses it.** In a Dockerfile, `ENTRYPOINT ["./docker-entrypoint.sh"]` names the script and `CMD ["python", "app/server.py"]` names the service. Docker runs the script and passes the `CMD` words to it as **arguments**. Inside the script, `"$@"` stands for all of those arguments, each kept whole even when it holds a space. So the last line of the script can start whatever command it was given.

**`set -e`: stop at the first failure.** By default a script ignores a failed command and runs the next line. In an entrypoint that is dangerous: if creating the data folder fails, the service starts anyway and breaks later, far from the cause. `set -e` makes the script stop at the first command that exits with a non-zero code, and the container stops with it. `set -u` adds a second guard: using a variable that was never set becomes an error instead of an empty string. Most entrypoint scripts start with `set -eu`.

**`exec`: hand over and step aside.** A normal last line, `"$@"`, starts the service as a child of the shell. The shell stays around as **PID 1**, the first process in the container, which is the one Docker sends the stop signal to. A plain `sh` does not pass that signal on, so `docker stop` waits out its grace period and then kills everything; the service never gets to close its files. Writing `exec "$@"` replaces the shell with the service: same process, new program. The service becomes PID 1, receives the signal and stops cleanly.

**A good entrypoint script for** the practice service is six lines:

```sh
#!/bin/sh
set -eu
DATA_DIR="${DATA_DIR:-/data}"
mkdir -p "$DATA_DIR"
echo "entrypoint: data in $DATA_DIR"
exec "$@"
```

`${DATA_DIR:-/data}` means "the value of `DATA_DIR`, or `/data` if it is not set". The `echo` leaves one line in the container log, which helps when someone later asks what the container did at start.

**Keep the script small.** If the service needs nothing prepared at start, it needs no entrypoint script at all. Heavy work, such as installing packages or building assets, belongs in the image build, where it runs once, not at every start.

## 2 · Why it matters

- **A failed start should fail loudly.** With `set -e`, a container whose preparation fails stops at once with the error in its log, instead of running half-broken.
- **Clean stops protect data.** With `exec`, the service gets the stop signal and can finish writing; without it, `docker stop` ends in a kill.
- **You will read many of these.** Official images for databases and web servers ship an entrypoint script. Knowing the pattern lets you see in a minute what an image does before your service runs.

## 3 · Try it

About fifteen minutes. The practice script gives you notes-api with an entrypoint script that works but has both faults.

1. Get the lesson's starting point and read the script and the Dockerfile:

```bash
bash ~/docker-course/practice/m01-entrypoint.sh
cd ~/docker-practice/entrypoint
cat docker-entrypoint.sh
ls -l docker-entrypoint.sh
cat Dockerfile
```

2. Build it and start a container in the background:

```bash
docker build --label course=docker -t dockercourse/notes-api:entrypoint .
docker run -d --label course=docker --name notes-entry -p 127.0.0.1:4420:8080 dockercourse/notes-api:entrypoint
```

3. See which processes run in it, then time a stop:

```bash
docker top notes-entry
time docker stop notes-entry
docker inspect --format '{{.State.ExitCode}}' notes-entry
docker rm notes-entry
```

4. Start it with a data folder that cannot be created:

```bash
docker run --rm --label course=docker -e DATA_DIR=/proc/notes dockercourse/notes-api:entrypoint python -c "print('service started')"
```

5. Open `docker-entrypoint.sh` in your editor. Add `set -eu` as the first line after the shebang, and change the last line from `"$@"` to `exec "$@"`.

6. Build again and repeat steps 3 and 4:

```bash
docker build --label course=docker -t dockercourse/notes-api:entrypoint .
docker run -d --label course=docker --name notes-entry -p 127.0.0.1:4420:8080 dockercourse/notes-api:entrypoint
docker top notes-entry
time docker stop notes-entry
docker inspect --format '{{.State.ExitCode}}' notes-entry
docker rm notes-entry
docker run --rm --label course=docker -e DATA_DIR=/proc/notes dockercourse/notes-api:entrypoint python -c "print('service started')"
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 1.2`. It reads your script, builds the image, starts it once to ask for `/health`, and runs two one-off containers: one that reports what PID 1 is, and one with a data folder that cannot be created. The Check it card in this lesson checks a script you type.

**What you should see:** (1) A short script with no `set` line that ends with `"$@"`; `-rwxr-xr-x` for the script (the `x` means it can run); a Dockerfile ending with `ENTRYPOINT ["./docker-entrypoint.sh"]` and `CMD ["python", "app/server.py"]`. (2) The build finishes (the index step takes about 5 seconds the first time); `docker run` prints a long container ID. (3) Two processes: `/bin/sh ./docker-entrypoint.sh python app/server.py` and, below it, `python app/server.py`. The stop takes a few seconds (about 3 on the writer's Mac; the grace period is a setting) and the exit code is `137`: the container was killed. (4) `mkdir: cannot create directory '/proc/notes': No such file or directory`, then `entrypoint: data in /proc/notes` and `service started`: the script carried on after the failure. (6) One process only, `python app/server.py`; the stop takes well under a second and the exit code is `0`; the bad data folder now prints only the `mkdir` error: the container stops there and never prints `service started`.

## 4 · At work

Look at how your service starts today. Reading changes nothing.

- If it has a Dockerfile, read its `ENTRYPOINT` and `CMD`. If the entrypoint is a script, open it: does it start with `set -e`, and does it end with `exec`?
- If it has no Dockerfile yet, list what has to happen before the service can start: a folder, a migration, waiting for a database, a config file. Each item is a candidate for the image build, the entrypoint script, or the platform that runs the container.
- Time a stop of a local container: `time docker stop <name>`. Several seconds and exit code `137` usually mean the signal never reached the service.

Questions to bring to the team:

- What must happen before our service starts, and does any of it belong in the image build instead?
- Does our service finish its work cleanly when it gets a stop signal?

## 5 · Check yourself

1. What does the shebang line `#!/bin/sh` say? **Which program reads the script: here, the plain `sh` shell that every Linux image with a shell has.**
2. What does `"$@"` stand for in an entrypoint script? **All the arguments the script was given, each kept whole: the `CMD` of the image or the command typed after the image name.**
3. Without `set -e`, what happens when `mkdir` fails in the script? **The script prints the error and carries on, so the service starts without its folder.**
4. Why end with `exec "$@"` instead of `"$@"`? **`exec` replaces the shell with the service, so the service is PID 1 and gets the stop signal.**
5. `docker stop` takes several seconds and the exit code is 137. What is the likely cause? **The stop signal did not reach the service, so Docker killed the container after the grace period.**

## 6 · Container note

In section 1 of your service container record, write what has to happen before your service can start (folders, migrations, waiting for another service), and whether each step belongs in the build or at start. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- POSIX Shell Command Language (The Open Group): special parameters `$@`, the `set` built-in and `exec`.
- Docker documentation: Dockerfile reference, `ENTRYPOINT`, including how it combines with `CMD`.
- Docker documentation: `docker container stop` and `docker container top` reference.
- roadmap.sh, "Docker": topic name "Shell Scripting" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Before take-off, a pilot reads a short checklist. In order. If one item fails, the plane does not leave. When the list is done, the pilot hands over to the flight, and the checklist is put away.

An entrypoint script is that checklist for a container. Docker runs it first, every time the container starts. It prepares what the service needs, then starts the service.

Here is one for the practice service. The first line, called the shebang, says which program reads the file: the plain shell that every Linux image with a shell has. Then the script picks a data folder, creates it, and prints one line for the log. The last line runs whatever command the script was given. Here that is the Python service, because the Dockerfile passes it in.

It works. But watch two things.

First, we ask Docker which processes run in the container. There are two: the shell, and Python below it. The shell is process number one, the one Docker sends the stop signal to. A plain shell does not pass that signal on. So when we stop the container, Docker waits a few seconds, gives up, and kills everything. The exit code is one hundred thirty-seven. The service never got to close its files.

Second, we start it with a data folder that cannot be created. The script prints an error, and carries on. "Service started." Now we have a service without its folder, which will fail later, far from the cause.

Two small changes fix both. Near the top, one line tells the shell to stop at the first command that fails, and to treat a missing variable as an error. On the last line, we put the word "exec" in front. Exec replaces the shell with the service. Same process, new program.

Build again. Now there is one process, Python. The stop takes well under a second, with exit code zero. And the bad folder? We see the error, and the container stops right there. It never says that the service started. It fails early, and it fails loudly.

Keep these scripts small. If nothing needs preparing, you need no script at all. Anything slow, like installing packages, belongs in the image build, where it runs once.

Your turn: look at how your service starts. If it has a start script, does it stop on errors, and does it end with exec?

</details>

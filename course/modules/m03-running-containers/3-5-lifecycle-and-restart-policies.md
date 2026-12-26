# Lesson 3.5 · Lifecycle and restart policies

**Covers:** the states of a container (created, running, paused, restarting, exited) and the commands that move it between them; what `docker stop` does (a polite signal, then a kill after a grace period) and how `docker kill` differs; restart policies `no`, `on-failure`, `unless-stopped` and `always`; changing a policy with `docker update`. **Does not cover:** making the program stop cleanly on the signal (Lesson [6.6](../m06-building-images/6-6-entrypoint-cmd-and-signals.md)), health checks (Lesson [6.7](../m06-building-images/6-7-health-checks.md)), Compose's `restart:` key (Lesson [10.1](../m10-docker-compose/10-1-the-compose-file.md)), or restarts on a platform in production (Module 15).

## 1 · The idea

Think of a shop. The shop is fitted out but not yet open, then open, then closed for the night, and one day closed for good. Sometimes the owner pauses for five minutes with the door locked and the lights on. And some shops have a rule for the manager: "if we ever close by accident, open again".

A container moves through the same **states**:

- **created**: it exists, with its writable layer and settings, but nothing runs (`docker create`).
- **running**: its main program runs (`docker start`, or `docker run`, which is create plus start).
- **paused**: the program is frozen in place; it holds its memory but gets no CPU time, so requests wait (`docker pause`, `docker unpause`).
- **exited**: the program has ended, with an exit code. The container, its log and its files remain (`docker stop`, `docker kill`, or the program ending on its own).
- **restarting**: Docker is starting it again because of a restart policy.

`docker rm` removes an exited container; a running one needs `docker rm -f`.

**Stop is polite, kill is not.** `docker stop` sends the main program the terminate signal, `SIGTERM`, and waits. A program that handles it, like notes-api, closes its files and exits at once with code 0. A program that ignores it is killed when the grace period runs out, and exits with 137. The grace period is a setting: `docker stop -t 10` waits 10 seconds, `--stop-timeout` on `docker run` changes it for one container, and on the writer's Docker Desktop the default came to about 3 seconds. `docker kill` skips the polite part and kills at once.

**A restart policy tells Docker what to do** when the main program ends. You set it with `--restart` on `docker run`:

- `no` (the default): stay exited.
- `on-failure` or `on-failure:3`: start again only after a non-zero exit code, at most 3 times if you give a number.
- `unless-stopped`: start again after any exit, except when you stopped it yourself.
- `always`: like `unless-stopped`, but also starts again when Docker itself restarts, even if you had stopped it.

Docker waits a little longer before each new restart, so a container that fails at once does not spin the CPU. While it waits, `docker ps` shows it as `Restarting`. `--rm` and `--restart` cannot be combined: Docker cannot both remove a container on exit and start it again.

**A policy is not a fix.** It brings a service back after a rare crash. A service that fails every time it starts just fails again and again; the log (Lesson 3.4) tells you why. `docker update --restart on-failure:5 notes-web` changes the policy of an existing container without recreating it.

## 2 · Why it matters

- **Services should come back on their own.** A laptop reboot or a rare crash should not need someone to remember a command.
- **Stopping cleanly protects data.** A stop that ends in a kill (exit code 137) means the program never got to finish writing.
- **The wrong policy hides problems.** `always` on a broken container loops forever; `on-failure` with a limit stops trying and leaves the evidence in the log.

## 3 · Try it

About fifteen minutes, with the image from Lesson 3.1 and `run.sh` and `notes.env` from Lesson 3.2.

1. Go to the practice folder:

```bash
cd ~/docker-practice/run
```

2. Walk a container through its states. Wait a second after `docker start`, then ask for `/health` before and while it is paused:

```bash
docker create --name notes-life --label course=docker -p 127.0.0.1:4444:8080 dockercourse/notes-api:run
docker inspect --format '{{.State.Status}}' notes-life
docker start notes-life
curl http://127.0.0.1:4444/health
docker pause notes-life
docker inspect --format '{{.State.Status}}' notes-life
curl -m 2 http://127.0.0.1:4444/health
docker unpause notes-life
curl http://127.0.0.1:4444/health
```

3. Stop it politely, start it, then kill it, and compare the exit codes:

```bash
time docker stop notes-life
docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' notes-life
docker start notes-life
docker kill notes-life
docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' notes-life
docker rm notes-life
```

4. Time a stop of a program that ignores the polite signal:

```bash
docker run -d --name notes-sleep --label course=docker dockercourse/notes-api:run sleep 600
time docker stop notes-sleep
docker rm notes-sleep
```

5. Start a container that fails at once, with a restart limit. Wait about five seconds, then look at it and save what you see:

```bash
docker run -d --name notes-crash --label course=docker --restart on-failure:3 dockercourse/notes-api:run python -c "import sys; print('starting, then failing'); sys.exit(3)"
docker logs notes-crash
docker inspect --format '{{.HostConfig.RestartPolicy.Name}} {{.RestartCount}} {{.State.Status}}' notes-crash > crash.txt
cat crash.txt
```

6. Open `run.sh` and add `--restart unless-stopped` before the image name.

7. Start the service from the file, end its main program from inside, and see Docker start it again. Save the result, then stop it yourself and look once more:

```bash
bash run.sh
docker exec notes-web sh -c 'kill 1'
docker inspect --format '{{.HostConfig.RestartPolicy.Name}} {{.RestartCount}} {{.State.Status}}' notes-web > restart.txt
cat restart.txt
docker logs notes-web
docker stop notes-web
docker inspect --format '{{.HostConfig.RestartPolicy.Name}} {{.RestartCount}} {{.State.Status}}' notes-web
```

Wait two seconds between `docker exec` and `docker inspect`, so Docker has time to start it again.

8. Change the policy of the stopped container, then remove both:

```bash
docker update --restart on-failure:5 notes-web
docker rm -f notes-web notes-crash
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 3.5`. It reads `crash.txt` and `restart.txt` and the command in `run.sh` (a restart policy, and no `--rm` beside it). The Check it card in this lesson asks you to choose a policy for four containers.

**What you should see:** (2) An ID, `created`, `notes-life`, `{"status": "ok"}`, `notes-life` again, `paused`; `curl` gives up after 2 seconds with no answer (`Operation timed out`); after `unpause`, `{"status": "ok"}`. (3) The stop takes well under a second (`0.16` real on the writer's Mac) and leaves `exited 0`; the kill leaves `exited 137`. (4) The stop takes about 3 seconds: `sleep` ignores the polite signal and is killed when the grace period ends. (5) `starting, then failing` four times (the first start plus three restarts) and `on-failure 3 exited`: Docker gave up. (7) `unless-stopped 1 running`; the log shows `notes-api stopped` and then a second `listening` line; after `docker stop` the same line says `exited`, and the container stays stopped. (8) `notes-web`, then both names. Your IDs and timings differ.

## 4 · At work

Look at how your service is kept running today. Reading changes nothing.

- On a machine where it runs, `docker inspect --format '{{.HostConfig.RestartPolicy.Name}} {{.RestartCount}}' <name>` shows its policy and how often it has restarted. A high count is a symptom worth an issue.
- `time docker stop` a local copy of your service. Exit code 137 or a stop that takes the whole grace period means it never handled the signal (Lesson 6.6).
- If your service runs on a platform (Kubernetes, a cloud service), the platform restarts it, not Docker. Find out which setting does that there.

Questions to bring to the team:

- Should our service come back after a crash on its own, and after how many failures should someone be told?
- How long does our service need to stop cleanly, and is the grace period longer than that?

## 5 · Check yourself

1. What is the difference between `docker stop` and `docker kill`? **Stop sends `SIGTERM` and kills only after the grace period; kill kills at once.**
2. A stop ends with exit code 137. What does that tell you? **The program was killed, usually because it ignored the stop signal.**
3. What does `--restart on-failure:3` do? **Restarts after a non-zero exit, at most three times, then leaves it exited.**
4. How do `unless-stopped` and `always` differ? **After Docker restarts, `always` starts the container again even if you had stopped it; `unless-stopped` does not.**
5. Why can't you use `--rm` with `--restart`? **A container cannot be removed on exit and also started again.**

## 6 · Container note

In section 3 of your service container record, write the restart policy your service should have and why, and how long it needs to stop cleanly. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Start containers automatically" (restart policies) in the Engine section of docs.docker.com.
- Docker documentation: `docker container stop`, `kill`, `pause` and `update` references.
- roadmap.sh, "Docker": topic name "Running Containers" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

A shop has a life. Fitted out but not open. Open. Paused for five minutes with the door locked. Closed for the night. Closed for good. And some managers have a rule: if we ever close by accident, open again.

A container has the same states. Created: it exists, nothing runs. Running. Paused: frozen, holding its memory, answering nobody. Watch a request just hang. Exited: the program ended with an exit code, and the container, its log and its files are still there until you remove it.

There are two ways to close. Docker stop is polite. It sends the terminate signal and waits. The practice service handles it, closes its files and exits with code zero in a fraction of a second. A program that ignores the signal keeps Docker waiting until the grace period runs out, about three seconds in our test, and is then killed. Exit code one hundred thirty-seven. Docker kill skips the polite part.

Now the manager's rule: the restart policy. There are four. The default is "no": stay closed. "On failure" restarts only after an error, and you can cap the number of tries. "Unless stopped" restarts after any exit, except when you stopped it yourself. "Always" goes one step further: when Docker itself restarts, it starts the container again even if you had stopped it.

Here is a container that fails at once, with "on failure" and at most three tries. Four lines in the log: the first start, three restarts, then Docker gives up and leaves it exited. That is a good thing. A restart policy is for rare crashes. It does not fix a service that fails every time; the log does that.

And here is the practice service with "unless stopped". End its main program from inside, and Docker starts it again: restart count one, running. Stop it yourself, and it stays down.

One more rule: a restart policy and the option that removes a container on exit never go together. Docker cannot both throw a container away and start it again. And if you need a different policy later, docker update changes it on the existing container, without recreating it. In the practice, you add "unless stopped" to your run script, so the documented command keeps the service up.

Your turn: find out which restart policy your service runs with, and how many times it has restarted.

</details>

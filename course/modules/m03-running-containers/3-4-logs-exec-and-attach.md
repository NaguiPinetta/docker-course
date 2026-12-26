# Lesson 3.4 · Logs, exec and attach

**Covers:** where a container's log comes from and how `docker logs` reads it (`--tail`, `-f`, `-t`, `--since`); how long a log lasts; running an extra command in a running container with `docker exec`, including a shell; what `docker attach` connects you to and why Ctrl+C there stops the service. **Does not cover:** shipping logs to a central system (Module 15), health checks (Lesson [6.7](../m06-building-images/6-7-health-checks.md)), the container-or-host debug card (Lesson [2.5](../m02-under-the-hood/2-5-what-happens-on-docker-run.md)), or debugging network connections (Lesson [9.5](../m09-networking/9-5-debugging-a-connection.md)).

## 1 · The idea

Think of a ship. The captain writes every event in the logbook, and anyone can read it later without disturbing the crew. If you need to check something yourself, you go aboard and look around. And if you want to talk to the captain directly, you take the radio: but whatever you say on that channel, the captain hears.

A running container gives you the same three ways in.

**The log is what the program prints.** Docker collects everything the main program writes to its **standard output** and **standard error**, the two text streams every program has, and keeps it on the Docker host. `docker logs notes-logs` prints it all, from the first line. A program that writes its log to a file inside the container instead leaves `docker logs` empty; that is why container-friendly services print to the screen.

**You will use four options all the time.** `--tail 20` shows only the last 20 lines. `-f` (follow) keeps printing new lines as they come, until you press Ctrl+C; that Ctrl+C ends only the `docker logs` command, not the container. `-t` puts a timestamp in front of each line, and `--since 10m` starts ten minutes ago.

**How long a log lasts.** The log survives `docker stop` and a restart: you can read why a stopped container failed. It disappears with `docker rm`. A container that runs for months can build a very large log; how much Docker keeps depends on the **logging driver**, which `docker info --format '{{.LoggingDriver}}'` names (on the writer's Mac it said `local`, which rotates its files). Some drivers keep everything unless a size limit is set, so ask how it is set up where your service runs.

**`docker exec` goes aboard.** `docker exec notes-logs ls /data` runs one more program inside the running container: same files, same network, same user as the service, unless you say otherwise. It needs the container to be running, and only tools that exist in the image are available: the slim Python image has no `ps`, for example. `docker exec -it notes-logs sh` opens a shell there; `exit` ends the shell, not the service.

**`docker attach` takes the radio.** It connects your terminal to the main program's own input and output, the same streams you saw in the foreground in Lesson 3.3. You see new output, but Ctrl+C is passed to the program, and the service stops. Use `docker logs -f` to watch and `docker exec` to work inside; keep `attach` for containers you started with `-it`.

## 2 · Why it matters

- **The log is the first place to look.** Most "the container stopped" questions are answered by the last 20 lines of `docker logs`.
- **Exec lets you check without changing the image.** You can confirm a file, a setting or a database row in a running service in seconds.
- **The wrong command can stop production.** `docker attach` and Ctrl+C on a live service is a classic way to cause an outage; `docker logs -f` is the safe habit.

## 3 · Try it

About fifteen minutes, with the image from Lesson 3.1. You need a second terminal window for step 6.

1. Start the service in the background:

```bash
cd ~/docker-practice/run
docker run -d --name notes-logs --label course=docker -p 127.0.0.1:4443:8080 dockercourse/notes-api:run
```

2. Ask it for its health:

```bash
curl http://127.0.0.1:4443/health
```

3. Add two notes, list them, and ask for a page that does not exist:

```bash
curl -X POST -d '{"text": "buy milk"}' http://127.0.0.1:4443/notes
curl -X POST -d '{"text": "call the plumber"}' http://127.0.0.1:4443/notes
curl http://127.0.0.1:4443/notes
curl http://127.0.0.1:4443/nothing-here
```

4. Read the log three ways, then save the whole log:

```bash
docker logs notes-logs
docker logs --tail 2 -t notes-logs
docker logs --since 1m notes-logs
docker logs notes-logs > logs.txt
```

5. Run commands inside the running container and save their answers:

```bash
docker exec notes-logs ls -l /data
docker exec notes-logs ls /data > data.txt
docker exec notes-logs python -c "import sqlite3; print(sqlite3.connect('/data/notes.db').execute('SELECT count(*) FROM notes').fetchone()[0])" > count.txt
docker exec notes-logs ps
```

6. Follow the log. In the first terminal:

```bash
docker logs -f --tail 1 notes-logs
```

In the second terminal, search for a word, then come back and press Ctrl+C:

```bash
curl "http://127.0.0.1:4443/search?q=report"
```

7. Attach to the main program, ask for `/health` from the second terminal, then press Ctrl+C in the first and look at the container:

```bash
docker attach notes-logs
docker ps -a --filter name=notes-logs
docker logs --tail 3 notes-logs
docker rm notes-logs
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 3.4`. It reads `logs.txt` (the whole log, with your two notes), `data.txt` (the database file inside the container) and `count.txt` (the number of notes). The Check it card in this lesson checks a command you type.

**What you should see:** (1) A container ID. (2) `{"status": "ok"}`. (3) `{"id": 1, "text": "buy milk"}`, `{"id": 2, "text": "call the plumber"}`, both notes newest first, and `{"error": "not found"}`. (4) Six lines starting with `notes-api listening on port 8080`, then one per request: `GET /health`, `POST /notes` twice, `GET /notes`, `GET /nothing-here`. With `--tail 2 -t`, the last two lines with a timestamp such as `2026-12-18T13:21:02.197145050Z` in front; `--since 1m` shows the same six lines. (5) `-rw-r--r-- 1 app app 8192 ... notes.db`: the file belongs to the service's user; `ps` fails with `exec: "ps": executable file not found in $PATH`. (6) The last line, then `GET /search?q=report` appears the moment you search; Ctrl+C ends only `docker logs`. (7) New requests appear; Ctrl+C prints `notes-api stopped` and a Python `KeyboardInterrupt`, and the container is `Exited (130)`. Its log is still there until `docker rm`. Your timestamps differ.

## 4 · At work

Use the safe commands on your service. They only read.

- On your own computer or a test machine, run `docker logs --tail 50 <name>` for your service. Is the log useful: does it say when the service started, on which port, and what failed?
- `docker logs` empty? The service may write its log to a file, or buffer its output. Note it as an open question.
- Try `docker exec <name> sh -c 'id; ls'` to see which user and files the service has. Which tools does the image have for debugging?

Questions to bring to the team:

- Where do our service's logs go after `docker logs`, and how long are they kept?
- Is `docker attach` or `exec` into production containers allowed, and who may do it?

## 5 · Check yourself

1. What does `docker logs` show? **Everything the main program wrote to standard output and standard error.**
2. Does the log survive `docker stop`? **Yes; it is gone only after `docker rm`.**
3. What does Ctrl+C do during `docker logs -f`? **It ends the `docker logs` command; the container keeps running.**
4. Why can `docker exec <name> ps` fail? **`exec` can only run tools that exist in the image, and slim images often have no `ps`.**
5. Why is `docker attach` risky on a service? **Ctrl+C is passed to the main program and stops the service.**

## 6 · Container note

In section 3 of your service container record, write where your service's logs go (`docker logs`, a file in the container, a central system) and how long they are kept. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker container logs`, `docker container exec` and `docker container attach` references.
- Docker documentation: "Configure logging drivers" in the Engine section of docs.docker.com.
- roadmap.sh, "Docker": topic names "Logs" and "Running Containers" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a ship at sea. The captain writes every event in the logbook, and you can read it later without bothering anyone. You can also go aboard and look around yourself. Or you can take the radio and talk to the captain directly. But careful: the captain hears everything you say on that channel.

A running container gives you the same three ways in.

The logbook is docker logs. Docker keeps everything the main program prints, both normal output and errors. You can read it all from the first line, or only the last twenty lines, or follow new lines as they arrive. Press Control C while you follow, and only the reading ends; the service keeps running. The log survives a stop. It goes away when you remove the container.

One catch: if your program writes its log to a file instead of the screen, docker logs stays empty. Container-friendly services print.

Going aboard is docker exec. It runs one more program inside the running container: same files, same network, same user. We list the data folder, and there is the database file. We can even ask the database how many notes it holds. Only tools inside the image work, though. The slim Python image has no command to list processes, and Docker tells you so.

The radio is docker attach. It connects you to the main program's own input and output. You see the requests come in. Then you press Control C out of habit, and the program gets it. The service stops, with exit code one hundred thirty.

So the safe habit is simple. To watch, follow the log. To check something inside, use exec. Attach only to containers you started with a terminal, on purpose.

In the practice, you add two notes, save the whole log to a file, and ask the database inside the running container how many notes it holds. Then you follow the log from one terminal while you search from another. Finally you attach and press Control C on purpose, so you know exactly what it does before it happens at work.

Your turn: read the last fifty lines of your service's log, and ask whether it tells you when it started, where it listens and what went wrong.

</details>

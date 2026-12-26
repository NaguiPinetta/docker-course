# Lesson 3.2 · Ports, environment variables and names

**Covers:** publishing a port with `-p` and what each of its three parts means; why the address part matters; `EXPOSE` versus publishing; passing settings with `-e` and `--env-file`; where those settings can be read back; container names, why they must be unique, and what a port or name clash looks like. **Does not cover:** how container networks work (Lesson [9.1](../m09-networking/9-1-bridge-networks-and-publishing-ports.md)), containers reaching each other by name (Lesson [9.2](../m09-networking/9-2-user-defined-networks-and-dns-by-name.md)), secrets (Lesson [13.4](../m13-container-security-at-runtime/13-4-secrets-at-runtime.md)), or env files in Compose (Lesson [10.2](../m10-docker-compose/10-2-services-ports-and-env-files.md)).

## 1 · The idea

Think of a hotel. Each room has its own phone, numbered from inside the room. Guests outside cannot dial a room directly: they call the hotel's number, and the front desk puts them through to the right room. The front desk keeps a list: "outside line 4440 goes to room 8080".

A container is a room. It has its own network (Lesson [2.2](../m02-under-the-hood/2-2-namespaces-what-a-container-can-see.md) called it a network namespace), so notes-api listening on port 8080 is listening on the container's port 8080, not your laptop's. **Publishing a port** puts an entry on the front desk's list.

**The three parts of `-p`.** `-p 127.0.0.1:4440:8080` reads left to right:

- `127.0.0.1` is the address on your computer that accepts the calls. `127.0.0.1` means "this computer only".
- `4440` is the port on your computer. It must be free: two containers cannot both take it.
- `8080` is the port inside the container. It must be the port the service really listens on.

**Leave out the address and the port is open to your network.** `-p 4440:8080` publishes on every address your computer has, so a colleague on the same Wi-Fi, or anyone on a café network, can reach the service. For local work, write `127.0.0.1:` every time.

**`EXPOSE` does not publish.** The `EXPOSE 8080` line in a Dockerfile is documentation: it says which port the image's service uses. Nothing is reachable from your computer until you add `-p`.

**Environment variables carry settings.** Most services read settings from **environment variables**: named values handed to a program when it starts. notes-api reads `PORT` (default 8080) and `DATA_DIR` (default `/data`). `-e PORT=9090` sets one for this container; `-e PORT` with no value copies the value from your own shell. For more than two or three, put them in an **env file**, one `KEY=value` per line, and pass `--env-file notes.env`. Docker takes each value literally: quotes in the file become part of the value.

**Change the port the service listens on and the mapping must change with it.** With `-e PORT=9090`, notes-api listens on 9090, so the right-hand side of `-p` must say 9090. If it still says 8080, Docker forwards your requests to a port where nothing listens, and `curl` reports an empty reply. This mismatch is a classic: the setting and the mapping live in different places and drift apart.

**Settings are not secret.** Anyone who can run `docker inspect` on the container can read every variable you passed. Fine for ports and folders; not for passwords and tokens (Lesson 13.4).

**Names are unique.** On one Docker host only one container can have a given name, running or stopped. A second `--name notes-web` fails with a "Conflict" error until you remove the first. Pick names that say what the container is (`notes-web`, `notes-db`); in Module 9 containers will find each other by these names.

## 2 · Why it matters

- **An open port is an open door.** `127.0.0.1:` keeps a service with no password from being reachable by everyone on your network.
- **One image, many settings.** The same image runs on your laptop, in CI and in production with different environment variables. That only works if the run command passes them clearly.
- **Clashes are quick to read once you know them.** "Port is already allocated" and "name is already in use" mean something else holds the port or the name, not that your image is broken.

## 3 · Try it

About fifteen minutes, in the folder and with the image from Lesson 3.1.

1. Go to the practice folder:

```bash
cd ~/docker-practice/run
```

2. Tell notes-api to listen on 9090, but keep the old mapping:

```bash
docker run -d --name notes-wrong --label course=docker -e PORT=9090 -p 127.0.0.1:4442:8080 dockercourse/notes-api:run
curl http://127.0.0.1:4442/health
docker logs notes-wrong
```

3. Now map to the port the service listens on:

```bash
docker run -d --name notes-9090 --label course=docker -e PORT=9090 -p 127.0.0.1:4441:9090 dockercourse/notes-api:run
curl http://127.0.0.1:4441/health
docker port notes-9090
```

4. Try to reuse a name, then a host port, and look at what is left:

```bash
docker run -d --name notes-9090 --label course=docker dockercourse/notes-api:run
docker run -d --name notes-clash --label course=docker -p 127.0.0.1:4441:8080 dockercourse/notes-api:run
docker ps -a --filter label=course=docker --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
docker rm -f notes-wrong notes-9090 notes-clash
```

5. Create a file `notes.env` in the folder with your editor, with these lines:

```
# Settings for notes-api. One KEY=value per line; no quotes, no spaces around =.
PORT=9090
DATA_DIR=/data/notes
```

6. Open `run.sh`. Add `--env-file notes.env` before the image name, and change the mapping to `-p 127.0.0.1:4440:9090`. Start it and read the settings back:

```bash
bash run.sh
curl http://127.0.0.1:4440/health
docker logs notes-web
docker inspect --format '{{json .Config.Env}}' notes-web
```

7. Remove the container:

```bash
docker rm -f notes-web
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 3.2`. It reads `notes.env` and the command in `run.sh`, checks that the mapping follows the port, and starts your image with the same two settings to ask for `/health` on port 9090. The Check it card in this lesson checks a command you type.

**What you should see:** (2) A container ID, then `curl: (52) Empty reply from server`; the log says `notes-api listening on port 9090`: the service is fine, the mapping points at 8080. (3) `{"status": "ok"}`, and `9090/tcp -> 127.0.0.1:4441`. (4) `Conflict. The container name "/notes-9090" is already in use`, then `Bind for 127.0.0.1:4441 failed: port is already allocated`. The list shows `notes-clash` as `Created`: the clash left a container that never started. `docker rm -f` prints the three names. (6) A new ID and `{"status": "ok"}`; the log says `listening on port 9090, data in /data/notes`; the environment starts with `"PORT=9090","DATA_DIR=/data/notes"`, followed by the image's own variables such as `PATH`. (7) `notes-web`. Your IDs differ.

## 4 · At work

Look at how your service gets its port and settings. Reading changes nothing.

- Find every setting your service reads (your service profile from Module 1 lists them). Which ones are passed with `-e` or an env file today, and which rely on a default?
- In your run command, does every `-p` start with an address? If not, ask whether the port is meant to be reachable from other machines.
- On a machine where it runs, `docker inspect --format '{{json .Config.Env}}' <name>` shows what the container really got. Do not paste that output anywhere shared if it may hold a secret.

Questions to bring to the team:

- Which settings belong in a committed env file, and which must never be committed?
- Which ports of our service must be reachable from other machines, and from which?

## 5 · Check yourself

1. In `-p 127.0.0.1:4440:8080`, which number is inside the container? **8080, the right-hand one.**
2. What changes when you leave out `127.0.0.1:`? **The port is published on every address of your computer, so other machines on the network can reach it.**
3. Does `EXPOSE 8080` in a Dockerfile make the service reachable? **No; it documents the port. Only `-p` publishes it.**
4. The log says the service listens on 9090 and `curl` gets an empty reply. What is the likely cause? **The `-p` mapping still points at 8080 inside the container.**
5. Why not pass a password with `-e`? **Anyone who can inspect the container can read it.**

## 6 · Container note

In section 3 of your service container record, list the ports your service publishes and the address each one is published on (only this computer, or the network), and which settings its run command passes. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker container run` reference, options `--publish`, `--env` and `--env-file`.
- Docker documentation: "Port publishing and mapping" in the Networking section of docs.docker.com.
- Docker documentation: Dockerfile reference, `EXPOSE`.
- roadmap.sh, "Docker": topic names "Ports", "Environment Variables" and "Running Containers" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture a hotel. Every room has a phone, numbered from inside the room. You cannot dial a room from the street. You call the hotel, and the front desk puts you through. The desk keeps a list: this outside line goes to that room.

A container is a room. It has its own network. When the practice service listens on port 8080, that is the container's port, not your laptop's. Publishing a port adds a line to the front desk's list.

That line has three parts. First, the address on your computer that takes the calls. There is a special one that means "this computer only". Second, the port on your computer, which must be free. Third, the port inside, which must be the one the service really listens on.

Leave out the address, and the port opens on every address your laptop has. Anyone on the same Wi-Fi can call in. So for local work, write the address every time.

Settings travel as environment variables: named values the program gets when it starts. You can pass them one by one, or put them in an env file, one name and value per line, and hand Docker the whole file.

Now the classic mistake. We tell the service to listen on port 9090, but leave the mapping alone. The front desk still puts calls through to 8080, where nobody answers. We get an empty reply. The log says: listening on port 9090. The service is fine. The mapping is wrong. When that setting changes, the inside port of the mapping must change with it.

Two more things. Every setting you pass can be read back by anyone who may inspect the container, so passwords do not belong there. And names are unique: start a second container with the same name, and Docker answers "conflict". The same goes for a port on your computer that is taken: "port is already allocated".

In the practice, you make that mistake on purpose, read the log, and fix the mapping. Then you move the settings into a small env file and use it in your run script. At the end you read back exactly which settings the container got, so you never have to guess.

Your turn: list the ports and settings your service gets today, and check that every published port starts with an address.

</details>

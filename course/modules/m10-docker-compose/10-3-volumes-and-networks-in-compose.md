# Lesson 10.3 · Volumes and networks in Compose

**Covers:** declaring named volumes and a network in the Compose file and attaching services to them; how Compose names and labels them; how services find each other by service name; the difference between `docker compose down` (keeps the volumes) and `docker compose down -v` (removes them). **Does not cover:** what a volume is and how to back one up (Lessons [5.2](../m05-data-persistence/5-2-volumes.md) and [5.5](../m05-data-persistence/5-5-backing-up-and-restoring-a-volume.md)), how bridge networks and DNS work underneath (Lesson [9.2](../m09-networking/9-2-user-defined-networks-and-dns-by-name.md)), waiting for the database to be ready (Lesson [10.4](10-4-start-order-with-health-checks.md)), or bind mounts for live code (Lesson [11.1](../m11-developer-experience/11-1-hot-reloading-with-compose-watch.md)).

## 1 · The idea

Think of a block of flats. Each flat (a container) can be emptied and given to someone else. The storage lockers in the cellar (volumes) stay as they are. And the building has an intercom: you press "db" and the right flat answers, whatever its number is today (the network and its names).

Compose lets you declare both next to the services.

**Volumes have two parts.** The service says where to mount one; the top level of the file declares it.

```yaml
services:
  api:
    volumes:
      - notes-data:/data
  db:
    volumes:
      - db-data:/var/lib/postgresql

volumes:
  notes-data:
    labels:
      course: docker
  db-data:
    labels:
      course: docker
```

`notes-data:/data` reads "the volume called `notes-data`, inside the container at `/data`". A name that is not declared at the top level is a mistake that Compose reports. `labels:` under a volume puts your `course=docker` label on it, so the cleanup of Module 8 finds it. The database path is `/var/lib/postgresql`, as in [Lesson 4.3](../m04-using-third-party-images/4-3-running-databases.md), not `.../data`.

**Compose adds the project name.** The volume is really called `dk-m10-notes_notes-data`. Your file says `notes-data`; Docker's list says `dk-m10-notes_notes-data`. Two projects can use the same short names without meeting. Compose also marks everything it makes with the label `com.docker.compose.project`, so you can list one project's objects with a filter.

**A network of your own.** Without a `networks:` section, Compose makes one network called `<project>_default` and puts every service on it. That works, and you can label it too (`networks: default: labels:`), but it has a name you did not choose and every service is on it. Declaring your own network, here `backend`, gives it an explicit name and a scope: only the services that list it can reach each other on it. Declare one and name it in each service:

```yaml
networks:
  backend:
    labels:
      course: docker
```

with `networks: [backend]` (or a list with `- backend`) in `api` and in `db`. A service that lists no `networks:` joins the default network; when every service names its own, the default one is not created.

**Services find each other by name.** On a network that Compose made, the service name is a DNS name. From the `api` container, the database is at `db`, port `5432`, whatever its address is today. Inside the network you use the container port (`5432`), not the published one (`4511`); the published port is for programs on your computer. This is the same user-defined network DNS as Lesson 9.2.

**Down keeps your data, on purpose.** `docker compose down` removes containers and networks, but not volumes, because the data in them may be all you have. Start again and the notes are there. `docker compose down -v` also removes the volumes **of this project**, and the data with them. Use it for a clean slate, never on data you need.

## 2 · Why it matters

- **Data outlives containers by design.** You can rebuild and replace a service as often as you like, and the notes stay.
- **The file lists everything the service owns.** A reviewer sees the volumes and networks too, not only the containers.
- **A clean slate is one flag.** `down -v` gives a new colleague, or a failed test, a fresh start without hunting for leftovers.

## 3 · Try it

About twenty minutes, in the folder from Lesson 10.2 (with `db.env` in place and the `db` service in `compose.yaml`).

1. Add the volumes and the network to `compose.yaml`: under `api` add `volumes: [notes-data:/data]` and `networks: [backend]`; under `db` add `volumes: [db-data:/var/lib/postgresql]` and `networks: [backend]`; then add the top-level `volumes:` and `networks:` sections shown above. Check it:

```bash
cd ~/docker-practice/compose
docker compose config --quiet
```

2. Start the services, wait until the api answers, and write a note:

```bash
docker compose up -d
until curl -fs http://127.0.0.1:4510/health > /dev/null; do sleep 1; done
curl -s -X POST -H 'Content-Type: application/json' -d '{"text":"survives down"}' http://127.0.0.1:4510/notes > out/3-post.txt
cat out/3-post.txt
```

3. From inside `api`, open a connection to the database by its service name:

```bash
until docker compose exec -T db pg_isready -q -h 127.0.0.1; do sleep 1; done
docker compose exec -T api python -c "import socket; socket.create_connection(('db', 5432), timeout=2); print('db reachable')" > out/3-dns.txt
cat out/3-dns.txt
```

4. List what Compose created, using the labels:

```bash
docker volume ls --filter label=course=docker --filter label=com.docker.compose.project=dk-m10-notes --format '{{.Name}}' > out/3-volumes.txt
docker network ls --filter label=course=docker --filter label=com.docker.compose.project=dk-m10-notes --format '{{.Name}}' > out/3-networks.txt
cat out/3-volumes.txt out/3-networks.txt
```

5. Remove everything except the volumes, start again, and read the notes:

```bash
docker compose down
docker compose up -d
until curl -fs http://127.0.0.1:4510/health > /dev/null; do sleep 1; done
curl -s http://127.0.0.1:4510/notes > out/3-after-down.txt
cat out/3-after-down.txt
```

6. Now remove the volumes too, and count what is left:

```bash
docker compose down -v
docker volume ls -q --filter label=com.docker.compose.project=dk-m10-notes > out/3-after-v.txt
cat out/3-after-v.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 10.3`. It reads `compose.yaml` and the six files you saved in `out/`.

**What you should see:** (1) No output. (2) `{"id": 1, "text": "survives down"}`. The loop prints nothing; it ends when `/health` answers, usually after a second or two. (3) `db reachable`. The loop before it waits until the database accepts connections, which takes a few seconds on the first start; Lesson 10.4 turns that wait into part of the Compose file. (4) The volumes `dk-m10-notes_db-data` and `dk-m10-notes_notes-data`, and one network, `dk-m10-notes_backend`. There is no `..._default`, because every service named its network. (5) `[{"id": 1, "text": "survives down"}]`: the note outlived the container, the network and a full `down`. (6) Nothing: `cat` prints an empty file, because the volumes are gone. The images stay on your computer. Your note's `id` and the order of the lines may differ.

## 4 · At work

Find out where your service keeps its data in Compose. These steps only read.

- In your Compose file, list every volume and every `volumes:` line of every service. Which are named volumes, which are bind mounts (a path starting with `./` or `/`), and which data is irreplaceable?
- Run `docker volume ls --filter label=com.docker.compose.project` and see which projects have volumes on your laptop.
- Look for `down -v` in scripts, a `Makefile` or the README. Who runs it, and when?

Questions to bring to the team:

- Which volume holds data we cannot recreate, and is it backed up (Lesson 5.5)?
- Does anything in our setup depend on the default network, or on a fixed container name?

## 5 · Check yourself

1. Why is a volume declared at the top level of the file as well as in the service? **The service says where to mount it; the top level declares that it exists, and holds its labels.**
2. The file says `notes-data`; Docker lists `dk-m10-notes_notes-data`. Why? **Compose adds the project name, so different projects do not share volumes by accident.**
3. How does `api` reach the database? **By the service name `db` and the container port `5432`, over the network they share.**
4. What does `docker compose down` keep that `docker compose down -v` removes? **The named volumes of the project, and the data in them.**
5. Where does the PostgreSQL volume go in the current image? **At `/var/lib/postgresql`, not `/var/lib/postgresql/data`.**

## 6 · Container note

In section 10 of your service container record, write which volumes your service's Compose setup has, which of them hold data you cannot recreate, and what `down -v` would delete. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: the Compose file reference for the top-level `volumes` and `networks` elements and for the service `volumes` and `networks` attributes.
- Docker documentation: "Networking in Compose" and the `docker compose down` reference.
- The official PostgreSQL image's page on Docker Hub: "PGDATA".
- roadmap.sh, "Docker": topic name "Docker Compose" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a block of flats. Each flat is a container. It can be emptied and given to someone else. The storage lockers in the cellar are volumes, and they stay. And there is an intercom: you press "db" and the right flat answers, whatever its number is today. That is the network.

Compose lets you declare both, right next to the services.

Volumes come in two parts. In the service, one line says which volume to mount, and at which folder in the container. Then a separate volumes section, at the outer level of the file, declares that it exists, and gives it the course label, so Module 8's cleanup finds it. The database volume goes at the folder the current PostgreSQL image expects, as we learned in Module 4.

Compose adds the project name in front. Our file uses a short name. Docker lists the same volume with the project in front. Two projects can use the same short names and never meet.

Next, a network of our own, called backend, with the same label. Both services name it. Without it, Compose makes one default network that every service joins. You can label that one too, but a network you declare has a name you chose and only the services you list on it.

Now the intercom. From inside the api container, we open a connection to the name db. It works. Inside the network, you use the container port, not the published one.

Now we write a note through the api, and run docker compose down. The containers and the network are gone. Up again, and the note is still there. Down keeps volumes, on purpose, because the data in them may be all you have.

If you really want a clean slate, there is an option on down that removes the volumes too. We use it, and now the volumes are gone, and so is the note. That flag belongs to test setups and failed experiments, never to data you need.

One more thing to remember. The file, the volumes and the network are all described in Git, so anyone can recreate the shape of the setup. The data inside the volumes is not in Git, so backing it up is a separate job, and Module 5 showed how.

Your turn: list every volume in your service's Compose file, and decide which data you could not recreate.

</details>

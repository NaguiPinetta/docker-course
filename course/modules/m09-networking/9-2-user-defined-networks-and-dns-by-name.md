# Lesson 9.2 · User-defined networks and DNS by name

**Covers:** why a network you create gives containers names that work and the default bridge does not; the small name server Docker runs inside every container on such a network; aliases; why two networks are two separate worlds; a container on more than one network. **Does not cover:** the commands that create and remove networks (Lesson [8.4](../m08-docker-cli-and-housekeeping/8-4-working-with-networks.md)), the default bridge and publishing (Lesson [9.1](9-1-bridge-networks-and-publishing-ports.md)), reaching your own computer (Lesson [9.4](9-4-reaching-the-host-and-other-services.md)), or the networks Compose makes for you (Lesson [10.3](../m10-docker-compose/10-3-volumes-and-networks-in-compose.md)).

## 1 · The idea

Think of a phone book. You do not memorise a colleague's number; you look up the name, and when the number changes the book changes. A **user-defined network** comes with a phone book. The default bridge does not.

**DNS, the phone book.** **DNS** (the domain name system) turns a name into an address. On a network you created, Docker runs a small DNS server and points every container on that network at it. Inside a container, `/etc/resolv.conf` says `nameserver 127.0.0.11`: that address is Docker's own server, reached from inside the container. Ask it for `dk-m09-api` and it answers with the address of that container on this network, for example `172.22.0.2`. Start the container again, get a new address, and the name still works.

**The default bridge has no phone book.** A container on `bridge` uses your computer's DNS server instead (it showed `192.168.65.7` here), which has never heard of your container. So `http://dk-m09-plain:8080` fails there with `bad address`. Lesson 8.4 showed this; the reason is that the default bridge is the old design, kept so old setups keep working. Everything you build now should use a network of its own.

**Where names come from.** On a user-defined network a container answers to:

- its **container name** (`--name dk-m09-api`);
- its **network alias**, a second name you give it with `--network-alias notes`;
- the start of its container ID (a short hex string; never use it).

Give a service an alias when the name other containers use should not depend on what you called the container. The container may be `dk-m09-api-2` today and something else next month; the alias `notes` stays. Compose uses the same mechanism: every service name in a Compose file is an alias on the project's network (Module 10).

**Two networks, two worlds.** A container sees only the containers on networks it has joined. Put the service on `dk-m09-net` and a client on `dk-m09-other`, and the client's lookup of `dk-m09-api` fails with `bad address`: no shared network, no phone book entry. This is useful. A database on a network that only the API joins cannot be reached by a container on another network.

**On more than one network.** A container can join several networks. Start it on one, then add the other with `docker network connect NET CONTAINER`. It gets an address and a name on each. A service that sits on a "front" network (talking to a web gateway) and a "back" network (talking to its database) is the usual use.

**Names work inside the network, not outside.** Your own computer's DNS does not know these names. From your terminal, `dk-m09-api` means nothing; you reach a container from outside only through a published port (Lesson 9.1).

## 2 · Why it matters

- **Names survive restarts.** Addresses change; names do not.
- **Configuration becomes readable.** `NOTES_URL=http://notes:8080` says what it is; `http://172.22.0.2:8080` says nothing and breaks.
- **Networks are cheap walls.** Putting the database on its own network is one flag and keeps every other container away from it.

## 3 · Try it

About fifteen minutes. Nothing is published in this lesson: every request comes from another container. Use the folder and the image `dk-m09-notes:1` from Lesson 9.1 (if the folder is gone, run step 1 of 9.1 again).

1. Create a network, start the service on it with an alias, and start a second copy on the default bridge:

```bash
cd ~/docker-practice/net
docker network create --label course=docker dk-m09-net
docker run -d --label course=docker --name dk-m09-api --network dk-m09-net --network-alias notes dk-m09-notes:1
docker run -d --label course=docker --name dk-m09-plain dk-m09-notes:1
```

2. From a client container on `dk-m09-net`, ask for the service by its container name and then by its alias. Wait a second after step 1 so the services have started:

```bash
docker run --rm --label course=docker --network dk-m09-net alpine:3.22 wget -qO- -T 3 http://dk-m09-api:8080/health | tee by-name.txt
docker run --rm --label course=docker --network dk-m09-net alpine:3.22 wget -qO- -T 3 http://notes:8080/health | tee by-alias.txt
```

3. Find out who answers the lookup:

```bash
docker run --rm --label course=docker --network dk-m09-net alpine:3.22 cat /etc/resolv.conf | grep nameserver | tee resolver.txt
docker run --rm --label course=docker --network dk-m09-net alpine:3.22 nslookup dk-m09-api | tee lookup.txt
```

4. Try the same by name on the default bridge:

```bash
docker run --rm --label course=docker alpine:3.22 wget -qO- -T 3 http://dk-m09-plain:8080/health 2>&1 | tee default.txt
```

5. Make a second network and try to reach the service from it:

```bash
docker network create --label course=docker dk-m09-other
docker run --rm --label course=docker --network dk-m09-other alpine:3.22 wget -qO- -T 3 http://dk-m09-api:8080/health 2>&1 | tee isolated.txt
```

6. Put the service on the second network too, try again, and list the networks it is on:

```bash
docker network connect dk-m09-other dk-m09-api
docker run --rm --label course=docker --network dk-m09-other alpine:3.22 wget -qO- -T 3 http://dk-m09-api:8080/health | tee both.txt
docker inspect --format '{{range $name, $net := .NetworkSettings.Networks}}{{$name}} {{end}}' dk-m09-api | tee networks.txt
```

7. Remove everything this lesson made:

```bash
docker container rm -f dk-m09-api dk-m09-plain
docker network rm dk-m09-net dk-m09-other
```

After the reading about aliases, use the Check it card to write the run command for the service.

**Check your work:** run `node ~/docker-course/practice/check.mjs 9.2`. It reads the eight files you saved and checks names, alias, the name server, the default bridge, the separate network and the service on two networks.

**What you should see:** (1) A network ID and two container IDs. (2) `{"status": "ok"}` twice. (3) `nameserver 127.0.0.11`, then a lookup answered by `127.0.0.11:53` with `Name: dk-m09-api` and an address such as `172.22.0.2` (yours may differ). (4) `wget: bad address 'dk-m09-plain:8080'`. (5) A network ID, then `wget: bad address 'dk-m09-api:8080'`. (6) `{"status": "ok"}`, then `dk-m09-net dk-m09-other` (either order). (7) Four names printed.

## 4 · At work

Read-only commands first.

- `docker network ls`, then for one network of your service: `docker network inspect --format '{{range .Containers}}{{.Name}} {{end}}' NAME`.
- In your service's settings, find every address it calls: `localhost`, a bare IP, a name. A bare IP or a container ID is the thing to fix.
- `docker inspect --format '{{range $n, $net := .NetworkSettings.Networks}}{{$n}} {{end}}' NAME` lists the networks one container is on.

Creating or changing networks that other services use is an agree-first decision.

Questions to bring to the team:

- Which names do our services call each other by, and are they container names or aliases?
- Which of our services should not be reachable from the others, and are they on a network of their own?

## 5 · Check yourself

1. Why does a lookup by container name work on your own network and not on the default bridge? **Docker runs a name server for networks you create; the default bridge uses your computer's DNS, which does not know the containers.**
2. What does `nameserver 127.0.0.11` in a container mean? **The container asks Docker's built-in name server, which answers for the containers on its networks.**
3. What is a network alias for? **A second name for the service, so other containers can use a name that does not change when the container is renamed.**
4. A client on network B cannot find a service on network A. Two ways to fix it? **Connect the service (or the client) to the other network; or start both on one network.**
5. Can you use the container name from your own terminal? **No; the names exist only inside the Docker networks. From outside you need a published port.**

## 6 · Container note

In section 9 of your service container record, write the names your service's containers call each other by and the network each one is on (or "default bridge, by IP"). Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Networking overview", "User-defined bridge networks" and "Embedded DNS server" in the Networking section of docs.docker.com.
- Docker documentation: `docker network connect` and the `--network-alias` option of `docker run`.
- roadmap.sh, "Docker": topic name "Networking" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

You do not memorise a colleague's phone number. You look up the name. When the number changes, the book changes, and you never notice.

A network you create comes with a phone book. The default bridge does not.

On your own network, Docker runs a small name server and points every container at it. Look inside a container, and the file that says where to look up names points at one special address. That is Docker's own server. Ask it for a container's name and it gives back that container's address on this network. The container restarts, the address changes, the name still works.

On the default bridge, containers use your computer's name server, and it has never heard of them. The lookup fails with bad address. The default bridge is the old design, kept for old setups. For anything new, make a network.

Containers answer to their container name, and to an alias, a second name you choose when you start them. Give the service an alias like notes, and every other container on that network can simply call it notes. Rename the container next month, and nothing else changes. Compose does exactly this with the service names in your file.

Two networks are two separate worlds. A client on one network cannot look up a service on another, because they share no phone book. That is useful: put a database on a network only its API joins, and a container on any other network cannot find it.

A container can join more than one network. Start it on one, then connect it to the other. It gets an address and a name on each.

One limit: these names exist only inside Docker. From your own terminal the name means nothing. From outside, you use a published port.

In the Try it, you start the service with an alias, reach it by name and alias from a client, fail on the default bridge, fail from a second network, then connect the service to both and succeed.

Your turn: look at the addresses your service calls, and find any that are numbers.

</details>

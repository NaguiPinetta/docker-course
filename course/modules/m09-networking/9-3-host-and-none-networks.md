# Lesson 9.3 · Host and none networks

**Covers:** the `none` network and when a container should have no network at all; the `host` network and what it removes; why `host` behaves differently on Docker Desktop and on a Linux server; why `-p` does nothing with either. **Does not cover:** bridge networks and publishing (Lesson [9.1](9-1-bridge-networks-and-publishing-ports.md)), names between containers (Lesson [9.2](9-2-user-defined-networks-and-dns-by-name.md)), reaching services on your computer without `host` (Lesson [9.4](9-4-reaching-the-host-and-other-services.md)), or sharing other namespaces (Lesson [2.2](../m02-under-the-hood/2-2-namespaces-what-a-container-can-see.md)).

## 1 · The idea

Think of two extremes. In one, a room with no door and no phone: whoever is inside can work but cannot call anyone or be called. In the other, no room at all: the worker sits in the open office on the same phone lines as everyone else. Those are the `none` and `host` networks. The bridge networks of Lessons 9.1 and 9.2 are in between.

**The `none` network.** `--network none` gives the container its own network namespace (Lesson 2.2) with only the **loopback** interface, `lo`, the one whose address is `127.0.0.1` and which only talks to itself. No address on any bridge, no route out, no names. The service inside still runs, and processes in the container still reach each other on `127.0.0.1`. Use it for work that needs no network: converting a file, running a test that must not call out, opening a file you do not trust.

**`-p` does nothing on `none`.** There is no address for Docker to forward to. Docker still accepts the command and starts the container, without a warning (measured on 2026-12-19), and the published port answers nobody. Leave `-p` off.

**The `host` network.** `--network host` skips the network namespace: the container uses the network of the machine Docker runs on. A service listening on port 4503 in the container is listening on port 4503 of that machine, with no forwarding and no private address. On a Linux server, that is the machine you are logged in to. A few tools that must see the machine's network interfaces need it.

**What `host` costs.**

- **No isolation.** The container sees every interface and every port of the machine. A service started this way is open on every address the machine has, unless the service itself binds to `127.0.0.1`. There is no `127.0.0.1:` prefix to protect you, because there is no `-p`.
- **`-p` is ignored.** Docker prints `WARNING: Published ports are discarded when using host network mode` and publishes nothing.
- **Port clashes.** Two containers on `host` that both listen on 8080 collide, as two programs would.

**Docker Desktop is different.** On a Mac or Windows PC, "the host" for a container is Docker's Linux virtual machine, not your computer. A service running with `--network host` is in that VM, and your own `127.0.0.1:4503` has nothing on it: measured here, the request fails with `Failed to connect` (2026-12-19, Docker Desktop with its default settings). The container's interface list shows the VM's addresses, such as `192.168.65.3`. According to the Docker documentation, newer Docker Desktop versions can be set to share host networking with the computer, an option in its Settings that is off by default and was not tried here. On a Linux server the same command answers on the server. Write down which machine your team means.

## 2 · Why it matters

- **`none` is a cheap safety measure.** A job that cannot reach the network cannot leak data, download surprises or call the wrong service.
- **`host` removes the walls.** What is isolated on a bridge is open on `host`, and no flag narrows it.
- **Desktop and Linux differ.** A tutorial written on one often fails on the other; `host` is the clearest case.

## 3 · Try it

About fifteen minutes. The host-network container listens on port 4503 until step 6. On a Linux server that port is open on every network of the machine meanwhile, so do steps 4 to 6 without a break. Use the folder and image `dk-m09-notes:1` from Lesson 9.1.

1. Look at the network of a container that has none:

```bash
cd ~/docker-practice/net
docker run --rm --label course=docker --network none alpine:3.22 ip -o -4 addr show | tee none-ip.txt
```

2. Start the service on `none`, call it from inside, and read its network mode. Wait a second after starting:

```bash
docker run -d --label course=docker --name dk-m09-batch --network none dk-m09-notes:1
docker exec dk-m09-batch python -c "import urllib.request as u; print(u.urlopen('http://127.0.0.1:8080/health').read().decode())" | tee none-inside.txt
docker inspect --format '{{.HostConfig.NetworkMode}}' dk-m09-batch | tee none-mode.txt
```

3. Publish a port on a `none` container anyway, and call it from your computer:

```bash
docker run -d --label course=docker --name dk-m09-batch2 --network none -p 127.0.0.1:4502:8080 dk-m09-notes:1
curl -sS --max-time 3 http://127.0.0.1:4502/health > none-publish.txt 2>&1
echo "exit $?" >> none-publish.txt
cat none-publish.txt
```

4. Start the service on the host network, with the port set to 4503 (the service reads `PORT`), and also ask to publish it, to see what Docker says:

```bash
docker run -d --label course=docker --name dk-m09-host --network host -p 127.0.0.1:4503:8080 -e PORT=4503 dk-m09-notes:1 2>&1 | tee host-run.txt
docker inspect --format '{{.HostConfig.NetworkMode}}' dk-m09-host | tee host-mode.txt
```

5. Call it from your computer, then look at the interfaces a host-network container sees:

```bash
curl -sS --max-time 3 http://127.0.0.1:4503/health > host-curl.txt 2>&1
echo "exit $?" >> host-curl.txt
cat host-curl.txt
docker run --rm --label course=docker --network host alpine:3.22 ip -o -4 addr show | tee host-ip.txt
```

6. Remove the three containers:

```bash
docker container rm -f dk-m09-batch dk-m09-batch2 dk-m09-host
```

After the reading about `none`, use the Check it card to write the run command for a job that must have no network.

**Check your work:** run `node ~/docker-course/practice/check.mjs 9.3`. It reads the eight files you saved and checks the interfaces, both network modes, what a published port does on `none` and Docker's warning for `host`.

**What you should see:** (1) One line: `lo ... inet 127.0.0.1/8`. (2) A container ID; `{"status": "ok"}`; `none`. (3) A container ID, then `curl: (7) Failed to connect to 127.0.0.1 port 4502 ...` and `exit 7`: the port was accepted and forwards nowhere. (4) `WARNING: Published ports are discarded when using host network mode`, a container ID, then `host`. (5) On Docker Desktop with default settings, `curl: (7) Failed to connect to 127.0.0.1 port 4503` and `exit 7`; on a Linux server `{"status": "ok"}` and `exit 0`. Then several interfaces: `lo`, `eth0` with an address such as `192.168.65.3` (Docker's VM), and one per Docker network. (6) The three names printed.

## 4 · At work

Read-only commands first.

- Which of your service's containers run with `--network host` or `network_mode: host`? `docker inspect --format '{{.HostConfig.NetworkMode}}' NAME` prints `host`, `none`, `bridge` or a network name.
- Does any job container (a migration, a report) need the network? If not, `--network none` is a free restriction.
- If one uses `host`, does it run on a Linux server or on a laptop with Docker Desktop?

Changing the network mode of a shared container is an agree-first decision.

Questions to bring to the team:

- Who decided that a service needs `host`, and what does it need that a bridge cannot give?
- Which of our batch jobs could run with no network at all?

## 5 · Check yourself

1. What does a container on the `none` network have? **Only the loopback interface: it can talk to itself on `127.0.0.1` and nothing else.**
2. What does `-p` do with `--network none` or `--network host`? **Nothing useful: on `none` there is nothing to forward to, and on `host` Docker prints a warning and discards it.**
3. Name one cost of `--network host`. **No isolation: the service is open on every address of the machine, and its ports can clash with other programs.**
4. Why can `--network host` work on a Linux server and fail on a Mac with Docker Desktop? **On Desktop the "host" is Docker's virtual machine, not your computer.**
5. When is `none` a good choice? **For work that must not touch the network: file conversion, tests, opening files you do not trust.**

## 6 · Container note

In section 9 of your service container record, write which of your containers use `host` or `none` and why, or "none: all on bridge networks". Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Host network driver" and "None network driver", in the Networking section of docs.docker.com.
- Docker documentation: Docker Desktop, host networking setting (as of December 2026, not tried here).
- roadmap.sh, "Docker": topic name "Networking" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Picture two extremes. In one, a room with no door and no phone. Whoever is inside can work, but cannot call anyone, and nobody can call them. In the other, there is no room: the worker sits in the open office, on the same phone lines as everyone else.

Those are the none and host networks.

With none, the container has a network of its own, but with only the loopback interface, the one that talks only to itself. The service inside still runs. Processes inside still reach each other. Nothing goes out and nothing comes in. Use it for work that needs no network: converting a file, running a test that must not call out, opening something you do not trust. If a process inside tries to send data away, it cannot.

And publishing a port on none does nothing. Docker accepts the command without a warning, and the port answers nobody. So leave the flag off.

With host, the container has no network namespace. It uses the network of the machine Docker runs on. A service that listens on port eighty-eighty is listening on port eighty-eighty of that machine. No forwarding, no private address.

That costs you. There is no isolation. Unless the service itself listens on loopback only, it is open on every address the machine has. And you cannot narrow that by publishing a port, because Docker prints a warning and discards it. Ports can clash with other programs.

And it differs by machine. On a Linux server, the host is the server. On Docker Desktop, with its default settings, the host is Docker's virtual machine, not your computer, so your own localhost has nothing on it. The same command answers on one and fails on the other.

Use host rarely, decide it per service, and write down why.

In the Try it you start containers on both, publish ports on both, and see what Docker does: nothing on none, a warning on host. Then you call both from your own computer, and see who answers.

Your turn: find out which of your containers use host or none, and which jobs could run with no network.

</details>

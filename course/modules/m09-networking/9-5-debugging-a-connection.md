# Lesson 9.5 · Debugging a connection

**Covers:** a fixed order of questions for "I cannot reach my container"; what the error text tells you (refused, timed out, empty reply, bad address); testing from inside the container's own network without installing anything into it; the usual causes (listening on the wrong address, the wrong port, no shared network, nothing published). **Does not cover:** container logs and `exec` in general (Lesson [3.4](../m03-running-containers/3-4-logs-exec-and-attach.md)), the container-or-host question (the [debug card](../../kit/debug-card.md), Module 2), or health checks (Lesson [6.7](../m06-building-images/6-7-health-checks.md)).

## 1 · The idea

Think of a call that does not connect. A good engineer checks in order: is the phone on, is the number right, is the line connected, is the person at their desk. Each check rules out one part. A failed connection has the same short list.

**Read the error first.** The words tell you where the call stopped:

- **`Connection refused`**: the call reached the machine and nobody was listening on that port.
- **Timed out**: the call never arrived: a wrong address, no route, or a firewall dropping it.
- **`Empty reply from server`** (or `connection reset`): the call arrived at something, and it hung up. With a published port this means Docker is forwarding but the container's side is wrong (measured here, 2026-12-19; Linux may say `connection reset` instead, not tried).
- **`bad address`** or `Could not resolve host`: the name was not found. The caller and the target do not share a network, or the name is misspelt (Lesson [9.2](9-2-user-defined-networks-and-dns-by-name.md)).

**The ladder.** Climb it from the bottom. Stop at the first rung that fails.

1. **Is it running?** `docker ps` shows the container as `Up`. If it exited, read `docker logs`.
2. **Is the port forwarded?** `docker port NAME` lists the mapping. The right-hand number must be the port the service listens on, not a guess.
3. **Does it work from inside?** `docker exec NAME ...` runs a request from inside the container. If this fails, the service itself is broken: read its logs.
4. **Which address does it listen on?** A service that listens on `127.0.0.1` inside the container answers only calls from inside. Docker's forwarding arrives from outside, from the container's point of view. The service must listen on `0.0.0.0`, which means every address.
5. **Do both ends share a network?** For calls between containers: `docker inspect --format '{{range $n, $net := .NetworkSettings.Networks}}{{$n}} {{end}}' NAME` for both.
6. **Is something between them?** A firewall, a VPN or a proxy. Only now.

**Testing from inside, without installing anything.** Slim images have no `netstat`, `curl` or `ping`, on purpose. Do not add them. Run a second, throwaway container that has the tools and shares the network of the one you are debugging:

```
docker run --rm --network container:dk-m09-svc alpine:3.22 netstat -tln
```

`--network container:NAME` makes the new container use the same network namespace (Lesson [2.2](../m02-under-the-hood/2-2-namespaces-what-a-container-can-see.md)). It sees the same `127.0.0.1`, ports and addresses as the target, so `netstat -tln` lists the target's listening sockets, and nothing in the target changes.

**Reading `netstat -tln`.** In the Local Address column, `0.0.0.0:8080` means every address: good. `127.0.0.1:8080` means inside only: this lesson's fault.

**A mapping has two numbers.** `-p 127.0.0.1:4507:80` forwards to port 80; if the service listens on 8080, the call arrives where nobody listens. Compare the right-hand number of `docker port` with the port in `netstat`.

## 2 · Why it matters

- **Order beats guessing.** Climbing the ladder finds most faults in three commands.
- **The error text points at a rung.** Refused, timed out, empty and bad address each leave a short list.
- **Nothing to install.** The throwaway container keeps the image small and the target untouched.

## 3 · Try it

About twenty minutes. The practice folder has a fault built in: a teammate made the service listen on `127.0.0.1` only ("so it is not open to everyone"). You find it with the ladder. Ports 4506 and 4507.

1. Get the folder with the fault and build it:

```bash
bash ~/docker-course/practice/m09-debug.sh
cd ~/docker-practice/debug
docker build --label course=docker -t dk-m09-debug:1 .
```

2. Run it with a published port, wait a second, and call it from your computer:

```bash
docker run -d --label course=docker --name dk-m09-svc -p 127.0.0.1:4506:8080 dk-m09-debug:1
sleep 1
curl -sS --max-time 3 http://127.0.0.1:4506/health > symptom.txt 2>&1
echo "exit $?" >> symptom.txt
cat symptom.txt
```

3. Rungs 1 and 2: is it running, and what does Docker forward?

```bash
docker ps --filter name=dk-m09-svc --format '{{.Names}} {{.Status}} {{.Ports}}' | tee ps.txt
docker port dk-m09-svc | tee -a ps.txt
```

4. Rung 3: ask from inside the container:

```bash
docker exec dk-m09-svc python -c "import urllib.request as u; print(u.urlopen('http://127.0.0.1:8080/health').read().decode())" | tee inside.txt
```

5. Rung 4: list what the container listens on, from a throwaway container that shares its network:

```bash
docker run --rm --label course=docker --network container:dk-m09-svc alpine:3.22 netstat -tln | tee listen.txt
```

6. Fix it. In `app/server.py`, change `("127.0.0.1", PORT)` to `("0.0.0.0", PORT)`, rebuild, replace the container and call it again:

```bash
sed -i.bak 's/("127.0.0.1", PORT)/("0.0.0.0", PORT)/' app/server.py
docker build --label course=docker -t dk-m09-debug:2 .
docker container rm -f dk-m09-svc
docker run -d --label course=docker --name dk-m09-svc -p 127.0.0.1:4506:8080 dk-m09-debug:2
sleep 1
curl -sS --max-time 3 http://127.0.0.1:4506/health | tee fixed.txt
```

7. A second fault: publish to the wrong container port, and compare the mapping with what listens:

```bash
docker container rm -f dk-m09-svc
docker run -d --label course=docker --name dk-m09-svc -p 127.0.0.1:4507:80 dk-m09-debug:2
docker port dk-m09-svc | tee wrongport.txt
docker run --rm --label course=docker --network container:dk-m09-svc alpine:3.22 netstat -tln | tee -a wrongport.txt
```

8. Remove the container:

```bash
docker container rm -f dk-m09-svc
```

After the reading about testing from inside, use the Check it card to write the throwaway-container command.

**Check your work:** run `node ~/docker-course/practice/check.mjs 9.5`. It reads the six files you saved, then builds the folder as it is now, starts it with a published port and calls it: the fix must be in your code.

**What you should see:** (1) A build log. (2) A container ID, `curl: (52) Empty reply from server` and `exit 52`. (3) `dk-m09-svc Up ... 127.0.0.1:4506->8080/tcp`, then `8080/tcp -> 127.0.0.1:4506`: both look right, so the fault is further in. (4) `{"status": "ok"}`: the service works from inside. (5) A table with one line, `tcp 0 0 127.0.0.1:8080 0.0.0.0:* LISTEN`: inside only. (6) A build log, a container ID, then `{"status": "ok"}`. (7) `80/tcp -> 127.0.0.1:4507`, then a listening line `0.0.0.0:8080`: the mapping points at port 80, the service listens on 8080. (8) The name printed. The `server.py.bak` file stays in the folder; `.dockerignore` keeps it out of the image.

## 4 · At work

Read-only commands first. When something fails to connect, climb the ladder and write down the first rung that failed.

- `docker ps` and `docker port NAME` for your service: is the mapping's right-hand number the port the service uses?
- `docker run --rm --network container:NAME alpine:3.22 netstat -tln` against a running container of your service, if your team allows a second container next to it. It changes nothing.
- Which setting says the address your service listens on (`HOST`, `BIND`, `LISTEN`)? `127.0.0.1` there is this lesson's fault.

Questions to bring to the team:

- Which address does our service bind to inside the container, and where is that set?
- What are the first three commands we run when a container "does not answer", and are they written down?

## 5 · Check yourself

1. What does `Connection refused` tell you? **The call reached the machine, but nothing listens on that port.**
2. A published port answers with `Empty reply from server`. What is the likely cause? **The container's side: the service listens on `127.0.0.1` only, or the mapping points at the wrong container port.**
3. How do you list what a container listens on when its image has no `netstat`? **Run a throwaway container with `--network container:NAME` and run `netstat -tln` in it.**
4. In `netstat`, what is wrong with `127.0.0.1:8080`? **The service accepts calls from inside the container only; it must listen on `0.0.0.0`.**
5. `bad address 'dk-api:8080'` from another container. Which rung? **Whether both containers share a network (and the name is right): names work only on a user-defined network.**

## 6 · Container note

In section 9 of your service container record, write the first three commands your team runs when your service does not answer, and the address and port the service listens on inside the container. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Networking overview" and the `--network container:<name>` option in the `docker run` reference, on docs.docker.com.
- Docker documentation: "Port publishing and mapping".
- roadmap.sh, "Docker": topic name "Networking" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a call that does not connect. A good engineer does not guess. They check in order. Is the phone on? Is the number right? Is the line connected? Is the person at their desk? Every check rules out one thing.

A failed connection has a short list too. First, read the error. Connection refused means the call reached the machine and nothing listens on that port. Timed out means it never arrived. Empty reply means it arrived and was dropped on the container's side. Bad address means the name was not found, so the two ends do not share a network, or the name is misspelt.

Then climb the ladder from the bottom. Is the container running? Docker ps. Is the port forwarded, and to the right container port? Docker port. Does it work from inside? Docker exec, and call it from there. Which address does the service listen on? And only then, do both ends share a network, and is something between them.

The fourth step finds the fault in this lesson. A service that listens only on the loopback address inside a container answers only calls from inside. Docker's forwarding arrives from outside. The service has to listen on every address, which is written as four zeros.

How do you look, when the image has no netstat? You do not install anything. You start a second, throwaway container that has the tools, and tell Docker to let it share the network of the first. It sees the same ports and the same addresses. Run netstat in it, and you see exactly what the target listens on. Then it disappears, and the target is untouched.

Read the local address column. Four zeros mean every address: good. The loopback address, the one that starts with one-twenty-seven, means inside only.

And a port mapping has two numbers. If you forward to port eighty and the service listens on eighty-eighty, the call arrives where nobody is.

In the Try it, the folder has a fault built in. You see the empty reply, climb the ladder, find the loopback address, fix the line, and then find a wrong port.

Your turn: write down the first three commands you run when your service does not answer.

</details>

# Lesson 9.1 · Bridge networks and publishing ports

**Covers:** the default bridge network that every container joins; the private address each container gets and why you cannot count on it; what happens to a call from the outside when a port is published and when it is not; the address in front of a published port; why two containers cannot publish the same host port. **Does not cover:** the three parts of `-p` and how to read them (Lesson [3.2](../m03-running-containers/3-2-ports-environment-variables-and-names.md)), the `docker network` commands (Lesson [8.4](../m08-docker-cli-and-housekeeping/8-4-working-with-networks.md)), names between containers (Lesson [9.2](9-2-user-defined-networks-and-dns-by-name.md)), or the host and none networks (Lesson [9.3](9-3-host-and-none-networks.md)).

## 1 · The idea

Think of an office building with a front desk. Every room has an extension. People inside call each other on extensions; nobody outside can dial one. To let outside callers reach room 8080, you ask the front desk to forward calls from one of its own numbers to that extension. No forwarding rule, no calls from outside.

**The default bridge network.** When you run a container and say nothing about networks, Docker puts it on a network called `bridge`. A **bridge network** is a virtual switch inside the machine that runs Docker. Each container plugged into it gets a **private address** from a range Docker keeps for itself, for example `172.17.0.2`. Containers on the same bridge can reach each other by those addresses. Docker also translates addresses on the way out (**NAT**, network address translation), so a container can call out to the internet without anyone outside knowing its private address.

**Nothing comes in by itself.** The private address is not a way in. On Docker Desktop the bridge lives inside Docker's Linux virtual machine, so your Mac or PC has no route to it at all: a request to `172.17.0.2:8080` from your computer waits and then times out (measured on 2026-12-19, about three seconds). On a Linux server, where Docker runs on the machine itself, that same address does answer. Do not build on it: the address changes whenever the container is created again.

**Publishing is the front desk.** `-p 127.0.0.1:4500:8080` tells Docker to listen on port 4500 of your computer's address `127.0.0.1` and forward every connection to port 8080 of the container. The three parts are explained in Lesson 3.2. What matters here is the first one. Docker listens on the address you name:

- `127.0.0.1:4500:8080` listens on this computer only.
- `4500:8080`, with no address, listens on `0.0.0.0`, which means every address the computer has. Anyone who can reach your computer can reach the service: a colleague on the same Wi-Fi, or a stranger on a café network.

Always name the host address in front of the ports.

**`EXPOSE` and `-P`.** `EXPOSE 8080` in the Dockerfile only documents the port (Lesson [6.2](../m06-building-images/6-2-the-dockerfile-instructions.md)). The capital `-P` publishes every exposed port on a random host port, on every address. Avoid it.

**A firewall may not protect you on Linux.** According to the Docker documentation (not tried here), Docker writes its own firewall rules for published ports, and they can let traffic in even when your own rules say no.

**One host port, one container.** A host port can serve only one container. Start a second container on a port that is taken and Docker refuses with `port is already allocated`. The container is still created and holds its name until you remove it.

## 2 · Why it matters

- **Publishing decides who can reach the service.** The address in front of the port is a security setting, not a detail.
- **A private address is not a contract.** Anything that remembers `172.17.0.2` breaks at the next restart. Names fix that (Lesson 9.2).
- **"Connection refused" and "timed out" mean different things.** Refused means nothing listens there. A timeout means the traffic never got to a listener. Telling them apart halves the search (Lesson [9.5](9-5-debugging-a-connection.md)).

## 3 · Try it

About fifteen minutes. You start the service with nothing published, find out who can and cannot reach it, then publish it on port 4500. Needs `alpine:3.22` from earlier lessons; if it is missing, run `docker pull alpine:3.22` first.

1. Get the practice folder for this module and build the image:

```bash
bash ~/docker-course/practice/m09-net.sh
cd ~/docker-practice/net
docker build --label course=docker -t dk-m09-notes:1 .
```

2. Start the service with nothing published and read its address on the default bridge:

```bash
docker run -d --label course=docker --name dk-m09-web dk-m09-notes:1
docker inspect --format '{{.NetworkSettings.Networks.bridge.IPAddress}}' dk-m09-web | tee ip.txt
```

3. Ask for it from your computer, on the port you plan to use later, and keep what you saw. A failure here is the point:

```bash
curl -sS --max-time 3 http://127.0.0.1:4500/health > before.txt 2>&1
echo "exit $?" >> before.txt
cat before.txt
```

4. Ask from another container on the same bridge, using the address from step 2. Wait a second after step 2 so the service has started:

```bash
docker run --rm --label course=docker alpine:3.22 wget -qO- -T 3 http://$(cat ip.txt):8080/health | tee by-ip.txt
```

5. Replace the container with one that publishes the port on this computer only:

```bash
docker container rm -f dk-m09-web
docker run -d --label course=docker --name dk-m09-web -p 127.0.0.1:4500:8080 dk-m09-notes:1
```

6. Ask again from your computer, and ask Docker what it is forwarding:

```bash
curl -sS http://127.0.0.1:4500/health | tee after.txt
docker port dk-m09-web | tee port.txt
```

7. Start a second container on the same host port, and keep the error:

```bash
docker run -d --label course=docker --name dk-m09-web2 -p 127.0.0.1:4500:8080 dk-m09-notes:1 2>&1 | tee clash.txt
```

8. Remove both containers:

```bash
docker container rm -f dk-m09-web dk-m09-web2
```

Use the Check it card after the reading about the address in front of the port to write the run command yourself.

**Check your work:** run `node ~/docker-course/practice/check.mjs 9.1`. It reads the six files you saved and checks the address, what each side could reach, the forwarding rule and the port clash.

**What you should see:** (1) A build log ending with the image name. (2) A container ID, then an address such as `172.17.0.2` (yours may differ). (3) `curl: (7) Failed to connect to 127.0.0.1 port 4500 ...` and `exit 7`: nothing listens on your computer. (4) `{"status": "ok"}`: containers on the same bridge reach each other by address. (5) Two names printed. (6) `{"status": "ok"}`, then `8080/tcp -> 127.0.0.1:4500`. (7) A container ID, then `docker: Error response from daemon: ... Bind for 127.0.0.1:4500 failed: port is already allocated`. (8) The two names printed.

## 4 · At work

Read-only commands first.

- `docker ps --format 'table {{.Names}}\t{{.Ports}}'`. For each published port, which address does it show? `127.0.0.1:` is this computer only; `0.0.0.0:` or `[::]:` is every network.
- For your service: `docker port NAME` lists what it publishes.
- Look in the run command or Compose file for `-p` or `ports:` lines with no address in front.

Changing a published port on a shared machine is an agree-first decision.

Questions to bring to the team:

- Which of our services publish a port on every address, and does each one need to?
- Does anything in our scripts or documents use a container's private address?

## 5 · Check yourself

1. Which network does a container join when you name none? **The default `bridge` network, with a private address from Docker's range.**
2. Can your Mac or Windows PC reach a container's private address with Docker Desktop? **No; the bridge is inside Docker's virtual machine, so the call times out. On a Linux server it works, but the address changes, so do not use it.**
3. What does `-p 4500:8080` with no address do? **It listens on every address of the computer, so anyone who can reach the computer can reach the service.**
4. Does `EXPOSE 8080` publish the port? **No; it only documents it. Only `-p` or `-P` publishes.**
5. Two containers both ask for host port 4500. What happens to the second? **Docker refuses with "port is already allocated"; the container stays created with its name until you remove it.**

## 6 · Container note

In section 9 of your service container record, write which ports your service publishes, on which address each (this computer only, or the network), and who reaches them. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Networking overview" and "Bridge network driver", in the Networking section of docs.docker.com.
- Docker documentation: "Port publishing and mapping" and "Docker and iptables" (the Linux firewall note above is from there, not run here).
- roadmap.sh, "Docker": topic name "Networking" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of an office building with a front desk. Every room has an extension. People inside call each other on extensions. Nobody outside can dial an extension. If outsiders must reach room eighty-eighty, you ask the front desk to forward calls from one of its own numbers.

That is how containers work. Run a container and say nothing about networks, and Docker plugs it into the default bridge. That is a virtual switch inside the machine that runs Docker. Each container gets a private address there, from a range Docker keeps for itself.

Containers on the same bridge reach each other by that address. And they can call out to the internet, because Docker translates the address on the way. But nothing comes in. On Docker Desktop the bridge lives inside Docker's virtual machine, so your own computer cannot even reach that address. The call hangs, then times out. On a Linux server it would work, but do not rely on it, because the address can change every time the container is created again.

To let your computer in, you publish a port. You name three things: an address, a host port, and a container port. Docker listens on the host port and forwards every connection to the container.

The first part, the address, is a security setting. Write the loopback address, the one that means this computer, and only your computer can call. Leave it out, and Docker listens on every address the computer has. Anyone on your Wi-Fi can reach the service. On Linux, according to the documentation, Docker even writes its own firewall rules, which can let that traffic through when your own rules say no.

Expose in a Dockerfile publishes nothing. It is a note. And the shortcut that publishes every exposed port at once picks random host ports, on every address. Avoid it.

One more rule: a host port serves one container. Start a second one on the same port and Docker refuses, port is already allocated. The container is created anyway, and keeps its name until you remove it.

In the Try it, you start the service with nothing published, fail to reach it from your computer, reach it from another container by address, then publish it and watch Docker forward the call.

Your turn: list what your service publishes, and look at the address in front of every port.

</details>

# Lesson 9.4 · Reaching the host and other services

**Covers:** what `localhost` means inside a container; reaching a program that runs on your own computer with `host.docker.internal`, and the extra option a Linux server needs; reaching another container by name; keeping every address out of the code and in a setting. **Does not cover:** the `docker network` commands (Lesson [8.4](../m08-docker-cli-and-housekeeping/8-4-working-with-networks.md)), how names work (Lesson [9.2](9-2-user-defined-networks-and-dns-by-name.md)), `-e` and `--env-file` in depth (Lesson [3.2](../m03-running-containers/3-2-ports-environment-variables-and-names.md)), or reaching services on the internet (Lesson [9.5](9-5-debugging-a-connection.md) shows how to test them).

## 1 · The idea

Think of a person who says "call me at my desk". If you are in the same room, "my desk" means one thing. If you are in another building, it means something else. `localhost` is "my desk": it means whoever is speaking.

**`localhost` is the container itself.** Inside a container, `localhost` and `127.0.0.1` mean that container's own loopback (Lesson [2.2](../m02-under-the-hood/2-2-namespaces-what-a-container-can-see.md)). A service that calls `localhost:5432` for its database finds nothing there, unless the database runs in the same container. This is the most common networking mistake in a first containerised service. The error is `Connection refused`: something answered, and the answer was "nothing is listening here".

**Reaching your own computer.** A container often needs a program that runs outside Docker: a database you installed, a tool you are developing. The program lives on "the host". Docker Desktop gives every container a name for it: **`host.docker.internal`**. Use it where you would have written `localhost`. Docker Desktop answers with an address that leads to your computer, and, measured here, it reaches a program that listens only on your computer's `127.0.0.1`.

**On a Linux server the name must be added.** A plain Docker Engine on Linux does not define `host.docker.internal`. Add it when you start the container: `--add-host host.docker.internal:host-gateway`. The special word `host-gateway` stands for the address of the machine from the container's side. The same option works on Docker Desktop, so a command with it runs on both. There is one more difference, from the Docker documentation and not tried here: on Linux that address belongs to the Docker bridge, so a program on the host must listen on an address that bridge can reach, not only on `127.0.0.1`. Check this before you rely on it.

**Reaching another container.** Put both on one network and use the name or alias (Lesson 9.2): `http://notes:8080`. There is no reason to go out through the host and back in through a published port. That detour needs a published port, and what it reaches differs between Docker Desktop and Linux (not tried here).

**Pass the address as a setting, not in the code.** The same service needs three different addresses for the same database: `localhost` when you run it directly, a container name in Compose, `host.docker.internal` when it talks to a program on your computer. So the address should be a setting the program reads, such as an environment variable `NOTES_URL`, and the run command supplies it (`-e`, Lesson 3.2). The program does not change; the command does.

| The program is on... | It calls... |
|---|---|
| the same container | `localhost` |
| another container, same network | its name or alias: `http://notes:8080` |
| your computer, from Docker Desktop | `host.docker.internal` |
| your computer, from Linux Engine | `host.docker.internal` with `--add-host ...:host-gateway` |
| another machine | its own name or address, with a route from the host |

## 2 · Why it matters

- **"Connection refused" on `localhost` is a classic.** One look at what `localhost` means saves an hour.
- **One build runs everywhere.** With addresses in settings, the image is the same on your laptop, in Compose and on a server.
- **The host is not a free pass.** A container that can call your computer can call whatever listens there. Reach out to it on purpose.

## 3 · Try it

About fifteen minutes. You need two terminals. Terminal A runs a small web server on your computer, using Node, which you installed for the course checks. Terminal B runs the rest. Use the folder and the image `dk-m09-notes:1` from Lesson 9.1.

1. In terminal A, start a server on your computer's port 4504, on `127.0.0.1` only. It answers every request with one line. Leave it running:

```bash
node -e "require('http').createServer((q, r) => r.end('hello from the host\n')).listen(4504, '127.0.0.1')"
```

2. In terminal B, call it from your computer:

```bash
cd ~/docker-practice/net
curl -sS http://127.0.0.1:4504 | tee host-ok.txt
```

3. Call the same address from a container:

```bash
docker run --rm --label course=docker alpine:3.22 wget -qO- -T 3 http://127.0.0.1:4504 2>&1 | tee localhost.txt
```

4. Call it by the name Docker Desktop provides:

```bash
docker run --rm --label course=docker alpine:3.22 wget -qO- -T 3 http://host.docker.internal:4504 | tee via-host.txt
```

5. Do the same with the option a Linux server needs:

```bash
docker run --rm --label course=docker --add-host host.docker.internal:host-gateway alpine:3.22 wget -qO- -T 3 http://host.docker.internal:4504 | tee add-host.txt
```

6. Start the service on a network with an alias, and make a client read its address from a setting. Wait a second after starting the service:

```bash
docker network create --label course=docker dk-m09-net
docker run -d --label course=docker --name dk-m09-api --network dk-m09-net --network-alias notes dk-m09-notes:1
docker run --rm --label course=docker --network dk-m09-net -e NOTES_URL=http://notes:8080 alpine:3.22 sh -c 'wget -qO- "$NOTES_URL/health"' | tee via-name.txt
```

7. Stop the server in terminal A with Ctrl+C. Then remove what you made:

```bash
docker container rm -f dk-m09-api
docker network rm dk-m09-net
```

After the reading about settings, use the Check it card to write the run command for a client that calls your computer.

**Check your work:** run `node ~/docker-course/practice/check.mjs 9.4`. It reads the five files you saved and checks that `localhost` failed and the other three ways worked.

**What you should see:** (1) Nothing: the server waits. (2) `hello from the host`. (3) `wget: can't connect to remote host (127.0.0.1): Connection refused`: the container looked at itself. (4) `hello from the host`. (5) `hello from the host`. (6) A network ID, a container ID, then `{"status": "ok"}`. (7) Ctrl+C returns the prompt in terminal A; then the two names are printed.

## 4 · At work

Read-only first.

- Search your service's settings and code for `localhost`, `127.0.0.1` and bare IP addresses. Each one is an address that will mean something else inside a container.
- `docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' NAME` lists the settings a running container has. Look for URLs and host names. (Some settings may be secrets: do not paste the output anywhere.)
- Ask who runs services on laptops and expects containers to call them.

Changing a shared service's settings is an agree-first decision.

Questions to bring to the team:

- Which settings hold the address of another service, and who sets them in each place the service runs?
- Does any container of ours call a program on a laptop or a server's host, and does that work on both Docker Desktop and Linux?

## 5 · Check yourself

1. What does `localhost` mean inside a container? **The container itself; a service on your computer or in another container is not there.**
2. Which name reaches your own computer from a container on Docker Desktop? **`host.docker.internal`.**
3. What does a Linux server need to make that name work? **`--add-host host.docker.internal:host-gateway` on the run command; the program on the host may also need to listen beyond `127.0.0.1`.**
4. How should one container call another? **By name or alias on a network both share, not through the host.**
5. Why put the address in a setting? **The right address differs between your laptop, Compose and a server; the program stays the same and the run command supplies it.**

## 6 · Container note

In section 9 of your service container record, write what your service calls (databases, other services, programs on a host) and which setting holds each address. Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: "Networking overview", in the Networking section of docs.docker.com, and the Docker Desktop networking pages (`host.docker.internal`).
- Docker documentation: the `--add-host` option of `docker run` and the `host-gateway` value (the Linux behaviour is from the documentation, not tried here).
- roadmap.sh, "Docker": topic name "Networking" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Imagine someone says, call me at my desk. In the same room, that means one place. From another building, it means another. Localhost is the same kind of word. It means whoever is speaking.

Inside a container, localhost is the container itself. So a service that calls localhost for its database finds nothing, unless the database runs in the same container. The error is connection refused: something answered, and what it said was nothing is listening here. It is the most common networking mistake in a first containerised service.

What if the program you need runs on your own computer? Docker Desktop gives every container a name for it: host dot docker dot internal. Use it where you would have written localhost. On Docker Desktop it even reaches a program that listens only on your computer's own loopback address.

On a Linux server, the name is not defined. You add it with one extra option when you start the container. The option uses a special word, host-gateway, which means the address of the machine, seen from the container. The same option works on Docker Desktop too. On Linux, according to the documentation, the program on the host must also listen on an address that Docker's bridge can reach. We did not try that here. Check before you rely on it.

And for another container, do not go through the host. Put both on one network and use the name or the alias.

The last point is the important one. Do not write any of these addresses in the code. Read them from a setting, an environment variable, and let the run command supply it. On your laptop the address is one thing, in Compose another, on a server a third. The program stays the same. Only the command changes.

In the Try it, you start a small server on your computer. A container looks at localhost and fails. Another container reaches the server through the host name, with and without the extra option. Then a client reaches the service by an alias read from a setting.

Your turn: search your service for localhost and for bare addresses.

</details>

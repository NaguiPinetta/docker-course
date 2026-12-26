# Lesson 8.4 · Working with networks

**Covers:** the `docker network` commands: `create`, `ls`, `inspect`, `connect`, `disconnect`, `rm`, `prune`; starting a container on a network with `--network`; listing who is on a network; why one container can reach another by its name on a network you created; why Docker refuses to remove a network that has containers on it; the three networks every Docker has. **Does not cover:** how bridge networks, ports and addresses work (Lesson [9.1](../m09-networking/9-1-bridge-networks-and-publishing-ports.md)), name lookup in depth (Lesson [9.2](../m09-networking/9-2-user-defined-networks-and-dns-by-name.md)), the host and none networks (Lesson [9.3](../m09-networking/9-3-host-and-none-networks.md)), or debugging a connection (Lesson [9.5](../m09-networking/9-5-debugging-a-connection.md)).

## 1 · The idea

Think of a meeting room with a badge reader. Containers are people, the network is the room, and "connect" and "disconnect" are badging in and out. People inside can call each other by name. People outside cannot hear them, even if they sit one desk away.

This lesson is only the commands. Lesson 9.1 onwards explains how the room works.

**What every Docker has.** `docker network ls` always lists three networks: `bridge` (where containers go if you say nothing), `host` and `none`. These are built in and cannot be removed. On a busy computer you will see more: networks made by tools or by Compose projects.

**Your own network.** `docker network create --label course=docker dk-m08-net` makes a **user-defined bridge network**. Label it when you create it. Then `docker network ls --filter label=course=docker` shows yours and no others.

**Joining.** Start a container on it with `--network dk-m08-net`. Put the option before the image name, as with every `docker run` option. A container can also join or leave later: `docker network connect NET CONTAINER` and `docker network disconnect NET CONTAINER`. One container can be on several networks.

**Who is on it.** `docker network inspect --format '{{range .Containers}}{{.Name}} {{end}}' dk-m08-net` prints the names of the containers on the network. The `--format` option takes a template; `range` loops over a list. Lesson 8.5 explains the template language.

Put a container on a network when you start it with `--network`, and every other container on that network can reach it **by its container name**: `http://dk-m08-b:8080/health` works from `dk-m08-a`. On the default `bridge` network that name lookup does not exist: the same request fails there with `Name or service not known` (measured on 2026-12-18). That is the main reason to create your own network.

**Removing.** `docker network rm dk-m08-net` is refused while a running container is on the network: `network ... has active endpoints`, followed by the names of those containers. Stop, remove or disconnect them first. Stopped containers do not hold it back: the network goes, and such a container then fails to start with `network ... not found`. The built-in networks cannot be removed at all (from the docs; not tried on this computer, since the course never touches them).

**Cleaning up.** `docker network prune` removes the networks no container uses. The built-ins are never removed. With the filter it is as safe as the others:

```
docker network ls --filter label=course=docker
docker network prune --filter label=course=docker
```

Networks cost nothing on disk, but each takes an address range, and according to the docs a computer that runs very many projects can run out of ranges. An unfiltered `docker network prune` removes the networks of any stopped project, and their containers cannot be started again: they have to be created anew.

## 2 · Why it matters

- **Names beat addresses.** A container's IP address changes at every start; its name does not.
- **Isolation is a command away.** Two containers on different networks cannot talk to each other.
- **Removing a network can break a stopped project.** Its containers remember the old network and will not start without it, so look at what is stopped before you clean up.

## 3 · Try it

About fifteen minutes. You make a network, put two containers on it, make one call the other by name, and see what blocks the removal. If the image `dk-m08-notes:2` does not exist yet, step 1 builds it.

1. Make sure the image exists, create the network and list it:

```bash
cd ~/docker-practice/cli
docker build --label course=docker --label practice=m08 -t dk-m08-notes:2 .
docker network create --label course=docker --label practice=m08 dk-m08-net
docker network ls --filter label=course=docker --filter label=practice=m08 | tee networks.txt
```

2. Start two containers on it:

```bash
docker run -d --label course=docker --label practice=m08 --name dk-m08-a --network dk-m08-net dk-m08-notes:2
docker run -d --label course=docker --label practice=m08 --name dk-m08-b --network dk-m08-net dk-m08-notes:2
```

3. See who is on the network:

```bash
docker network inspect --format '{{range .Containers}}{{.Name}} {{end}}' dk-m08-net | tee members.txt
```

4. From `dk-m08-a`, ask `dk-m08-b` for its health, by name. Wait a second after step 2 so the service has started:

```bash
docker exec dk-m08-a python -c "import urllib.request as u; print(u.urlopen('http://dk-m08-b:8080/health').read().decode())" | tee reach.txt
```

5. Try to remove the network while both containers are on it:

```bash
docker network rm dk-m08-net 2>&1 | tee network-rm.txt
```

6. Take `dk-m08-b` off the network and look again:

```bash
docker network disconnect dk-m08-net dk-m08-b
docker network inspect --format '{{range .Containers}}{{.Name}} {{end}}' dk-m08-net | tee members-after.txt
```

7. Remove both containers by name, preview the network with the filters, then prune. Answer `y` when asked:

```bash
docker container rm -f dk-m08-a dk-m08-b
docker network ls --filter label=course=docker --filter label=practice=m08
docker network prune --filter label=course=docker --filter label=practice=m08 | tee network-prune.txt
```

**Check your work:** run `node ~/docker-course/practice/check.mjs 8.4`. It reads the six files you saved and checks the network, its members before and after, the call by name, Docker's refusal to remove a used network and what the prune removed.

**What you should see:** (1) A build log (cached), a long network ID, then a table `NETWORK ID  NAME  DRIVER  SCOPE` with `dk-m08-net`, `bridge`, `local`. (2) Two container IDs. (3) `dk-m08-b dk-m08-a ` (either order). (4) `{"status": "ok"}`. (5) `Error response from daemon: error while removing network: network dk-m08-net has active endpoints (name:"dk-m08-a" id:"…", name:"dk-m08-b" id:"…")` and a last line `exit status 1`. (6) `dk-m08-a ` only. (7) The two names printed, the one-row table, then the question `WARNING! This will remove all custom networks not used by at least one container.` and `Deleted Networks:` with `dk-m08-net`.

## 4 · At work

Read-only commands first.

- `docker network ls`. Which networks belong to which projects? Which look like leftovers?
- For one network of your service: `docker network inspect --format '{{.Driver}} {{range .IPAM.Config}}{{.Subnet}}{{end}}' NAME`. How many containers use it?
- On a container of your service: `docker container inspect --format '{{range $name, $net := .NetworkSettings.Networks}}{{$name}} {{end}}' NAME` lists the networks it is on.

Creating, changing or removing networks that other people's services use is an agree-first decision.

Questions to bring to the team:

- Does our service talk to other containers by name on a network of its own, or through the default bridge?
- Who creates our networks: a tool, Compose or by hand, and do they carry a label?

## 5 · Check yourself

1. Which networks does every Docker have, and can you remove them? **`bridge`, `host` and `none`; they are built in and cannot be removed.**
2. How do you start a container on your own network? **Add `--network NAME` before the image name of `docker run`.**
3. `docker network rm` says "has active endpoints". What does that mean? **At least one running container is still on the network; stop, disconnect or remove it first.**
4. Why create your own network instead of using the default bridge? **Containers on your network can reach each other by name; on the default bridge they cannot.**
5. What does `docker network prune --filter label=course=docker` remove? **Networks with that label that no container uses; built-in networks and networks without the label stay.**

## 6 · Container note

In section 8 of your service container record, write the network(s) your service's containers are on, who creates them, and the label they carry (or "none yet"). Mark it decided, guess (?) or open.

<details>

<summary>Sources and further reading</summary>

- Docker documentation: `docker network create`, `ls`, `inspect`, `connect`, `disconnect`, `rm` and `prune`, in the CLI reference on docs.docker.com.
- Docker documentation: "Networking overview" and "Prune unused Docker objects".
- roadmap.sh, "Docker": topic names "Docker CLI" and "Networking" (used as a topic list only).

All text and examples in this lesson are original.

</details>

<details>

<summary>Video script</summary>

Think of a meeting room with a badge reader. Containers are the people. The network is the room. Badge in, and you can call everyone inside by name. Badge out, and you cannot.

Every Docker has three built-in networks: bridge, host and none. They are always there, and you cannot remove them. Everything else on the list was made by you, or by a tool.

To make your own, run docker network create, and give it a label, so you can find it later. Then start a container with the network option and that name. Put the option before the image name, like every run option.

Now both containers can reach each other by name. From one, you can ask the other for its health, with its container name as the host name. On the default bridge, that does not work. That is why we make our own.

To see who is in the room, use docker network inspect. It lists the containers by name.

Try to remove the network while running containers are on it, and Docker says: active endpoints, and lists the names. Good. Disconnect them, or remove them, and then it works.

To clean up, docker network prune removes networks nobody uses. With a label filter, only yours. Without it, it removes the networks of every stopped project on the computer, and the containers of those projects can no longer start.

So the routine is the same as before: list with the filter, read, then prune with the filter.

Let us try it. We create a labelled network and start two containers on it, a and b. Inspect the network, and both names are listed. From a, we ask b for its health by name, and we get "ok". No addresses, no ports published, just the name.

Now try to remove the network. Docker lists the two containers that are still on it. Disconnect b, and the list shows only a. Remove both containers, preview the network with the filter, and prune it. The room is closed.

Your turn: run docker network ls and work out which networks belong to which project.

</details>

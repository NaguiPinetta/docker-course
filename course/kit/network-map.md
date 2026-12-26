# Network map

Which services talk to which, on which network and port, and what is open outside the host? Module 9 builds this
map. Fill it with your team and keep the answers in section 9 of the [service container record](container-record.md)
(or copy this page next to the record, for example as `docs/network-map.md`). Mark every answer **decided**,
**guess (?)** or **open**, and put a name next to every open item.

## Part 1 · The services

One row for each container your service starts, and for each outside system it calls.

| Service | Listens on (address and port inside the container) | Network(s) | Name or alias others use | Calls (name and port) | Decided, guess (?) or open |
|---|---|---|---|---|---|
| _for example `api`_ | _`0.0.0.0:8080`_ | _`app`_ | _`notes`_ | _`db:5432`_ | |

Rules for a row:

- A service that other containers call listens on `0.0.0.0`, not `127.0.0.1` (Lesson 9.5).
- A call between containers uses a name or alias on a shared network, never a private address (Lessons 9.1, 9.2).
- A call to a program on a laptop or a server's host uses a setting, and the row says which one (Lesson 9.4).

## Part 2 · What is open

One row for each published port.

| Service | Host address and port | Container port | Who can reach it | Why it is published | Decided, guess (?) or open |
|---|---|---|---|---|---|
| _for example `api`_ | _`127.0.0.1:4500`_ | _`8080`_ | _this computer only_ | _local development_ | |

- `127.0.0.1:` in front means this computer only. `0.0.0.0:`, `[::]:` or no address means every network the computer
  is on, and needs a written reason (Lesson 9.1).
- A container on `host` publishes nothing and is open on every address; list it here too (Lesson 9.3).
- Machines where the answer differs between Docker Desktop and Linux Engine: _fill in_

## Part 3 · The first three commands

When the service does not answer, run these in order and write down the first rung that fails (Lesson 9.5).

| Rung | Command | A good answer |
|---|---|---|
| Running? | `docker ps --filter name=NAME` | `Up`, and the port mapping you expect |
| Forwarded? | `docker port NAME` | the container port is the one the service uses |
| Inside? | `docker exec NAME ...` a request to `127.0.0.1:PORT` | the service answers |
| Listening where? | `docker run --rm --network container:NAME alpine:3.22 netstat -tln` | `0.0.0.0:PORT`, not `127.0.0.1:PORT` |
| Same network? | `docker inspect --format '{{range $n, $net := .NetworkSettings.Networks}}{{$n}} {{end}}' NAME` | the caller and the target share one |

Our own first three: _fill in_

## Part 4 · The map as a picture

Draw the services as boxes, the networks as outlines around them, each published port as an arrow in from outside,
labelled with its address. Anything that crosses an outline without an arrow is a mistake to look at.

## Done when

The same checks as the [Module 9 milestone](../modules/m09-networking/README.md#milestone-use-it-at-work).

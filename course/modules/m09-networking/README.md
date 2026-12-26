# Module 9 · Networking

Containers sit on virtual networks. This module shows how a request gets into a container and from one container to another, what the address in front of a published port decides, how names work, what the host and none networks give up, how a container reaches your own computer, and how to find a broken connection in a fixed order.

| | Page | Time |
|---|---|---|
| 9.1 | [Bridge networks and publishing ports](9-1-bridge-networks-and-publishing-ports.md) | 20 min |
| 9.2 | [User-defined networks and DNS by name](9-2-user-defined-networks-and-dns-by-name.md) | 20 min |
| 9.3 | [Host and none networks](9-3-host-and-none-networks.md) | 20 min |
| 9.4 | [Reaching the host and other services](9-4-reaching-the-host-and-other-services.md) | 20 min |
| 9.5 | [Debugging a connection](9-5-debugging-a-connection.md) | 25 min |

**By the end of this module** you can say which of your service's ports are open to this computer only and which to the network, give containers names that survive a restart, choose between the default bridge, your own network, `host` and `none` and say what each costs, make a container reach a program on your computer or another container, and find the first broken step of a failed connection with five commands.

**Adds to the work kit:** the [network map](../../kit/network-map.md).

## Milestone: use it at work

- **At work you can now:** draw your service's connections on one page, with every address, name and port, and say who can reach each one.
- **Tool:** [Network map](../../kit/network-map.md), kept next to the run recipe and copied into the record.
- **Record section:** 9, which now holds the services and what they call, the networks, every published port and its address, and the first three debug commands.
- **Done when:**
  - [ ] Every published port of your service is listed with its address, and each one that is not `127.0.0.1` has a written reason.
  - [ ] Every call from one container to another uses a name or alias on a shared network, not a private address.
  - [ ] No setting of your service holds `localhost` or a bare IP for another service without a note saying where it runs.
  - [ ] Any container using `host` or `none` is listed with the reason, and the map says which machine runs it.
  - [ ] The first three commands for "the container does not answer" are written down, and a teammate has run them on a test container.

**Team session (optional, about an hour):** put the network map on a screen and fill it in together from what each person believes. Then check every row with the read-only commands (`docker ps`, `docker port`, `docker network inspect`). Mark the rows where the map and the facts disagree. Pick one, break it on purpose on a test machine (publish on the wrong port, or bind to `127.0.0.1`), and let a teammate who did not break it find the fault with the ladder.

# Service profile

What does our service need to run? Module 1 builds this tool. It lands in section 1 of your
[service container record](container-record.md) and is the page every later module reads: the Dockerfile,
the run command, volumes, networks and Compose each answer one of its lines.

Fill it from the code and docs first, then by running the service and watching it (`docker logs`, `docker top`,
`docker diff`, or the same questions on a server). Mark each answer **decided**, **guess (?)** or **open**, and put
a name next to every open one. List secrets by name only: never write a secret's value here.

The example column is the practice service, notes-api, as profiled in Lesson 1.6.

| # | Question | How to find out | Example: notes-api | Our answer | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 1 | Runtime and version | Version files (`.python-version`, `.nvmrc`, `go.mod`, `pom.xml`), the `FROM` line | Python, `python:3.15-slim-trixie`, standard library only | | |
| 2 | Third-party libraries, and is there a lock file? | `requirements.txt`, `package.json` and `package-lock.json`, `pom.xml` | none | | |
| 3 | System packages and libraries | Install lines in a Dockerfile or setup script; libraries that ship compiled code | SQLite library, already in the base image | | |
| 4 | Linux family and CPU types | `cat /etc/os-release`; `uname -m`; where it runs | Debian; the CPU type of the machine that builds it (arm64 on Apple silicon) | | |
| 5 | Build steps | Build scripts, `Makefile`, CI config | `python tools/build_index.py` makes the search index | | |
| 6 | Start command, and what must happen first | `Procfile`, `package.json` scripts, `CMD`, entrypoint script | `python app/server.py` from `/srv`; nothing first | | |
| 7 | Ports it listens on | Code, logs at start | 8080 (setting `PORT`) | | |
| 8 | Settings, with defaults and where production values come from | `grep` for environment reads; config files | `PORT` (8080), `DATA_DIR` (`/data`) | | |
| 9 | Secrets, by name only | Settings that are passwords, tokens or keys | none | | |
| 10 | Files it reads | Code, `docker diff` | `index/search.json`, made at build time | | |
| 11 | Files it writes, and which must survive a restart | Code, `docker diff` | `/data/notes.db` (must survive); `.pyc` caches (need not) | | |
| 12 | Other services it talks to, and what happens when one is down | Connection settings, code, the team | none | | |
| 13 | Health: how we know it works | An address or command that answers when it works | `GET /health` returns 200 | | |
| 14 | Stopping: signal handled, time needed | `docker stop` timing, logs | `SIGTERM`, stops at once | | |
| 15 | User it runs as, and does it need root for anything? | `USER` line, `id`, the server's service account | root today in the plain image; needs no root (Lesson 1.4) | | |

## Done when

The same checks as the [Module 1 milestone](../modules/m01-linux-and-app-basics-for-containers/README.md#milestone-use-it-at-work).

# Third-party image vetting checklist

May we run this image, and pinned to what? Module 4 builds this checklist. Use it before your service starts
using a new third-party image (a database, a cache, a base image, a tool), and once for every image it uses
today. Keep the filled checklist with your service's
[service container record](container-record.md): its answers fill section 4.

Fill one copy per image. Every row says how to find out and which lesson explains it. Mark each answer
**decided**, **guess (?)** or **open**, and put a name next to every open one. The example column is the
official PostgreSQL image as read in Module 4; your answers will differ, and the example's tag, digest and
dates are only true for the day they were read.

**Image:** _name_ · **Used for:** _what our service needs it for_ · **Checked by:** _name, date_

## Part 1 · Who publishes it (Lesson 4.1)

| # | Question | How to find out | Example: postgres | Our answer | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 1 | Who is the publisher? | The name: no slash (Docker Official Image), an account, or another registry's host name | Docker Official Images (`postgres`, no slash) | | |
| 2 | Which badge does it have? | Its Docker Hub page | Docker Official Image | | |
| 3 | Is its source public, with the Dockerfile? | The page's links; `docker buildx imagetools inspect <image> \| grep -m1 image.source` | `github.com/docker-library/postgres` | | |
| 4 | Are the docs enough to run it? | Its page or README: variables, ports, volumes, user | yes: variables, `PGDATA`, initialization scripts | | |
| 5 | When was the tag we use last updated? | The tag list on its page | a few days before it was read | | |
| 6 | If it is on another registry: does the project's own site link to this exact name? | The project's website or README | not needed (Docker Hub) | | |

## Part 2 · How we pin it (Lesson 4.2)

| # | Question | How to find out | Example: postgres | Our answer | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 7 | Which tag do we use, and how fast does it move? | `latest`, major, full version or digest | `19-trixie`: one major on one Debian; moves at minor releases and rebuilds | | |
| 8 | Which digest runs today? | `docker image inspect --format '{{index .RepoDigests 0}}' <image>` | `postgres@sha256:ffa9…` | | |
| 9 | Who moves the pin forward, and how often? | Ask the team; look for an update bot | open | | |

## Part 3 · What it does when it runs (Lesson 4.5)

| # | Question | How to find out | Example: postgres | Our answer | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 10 | Which user does it run as? | `docker image inspect --format '{{json .Config.User}}' <image>`; if empty, read the entrypoint | root at start, then `postgres` (`exec gosu postgres` in the entrypoint) | | |
| 11 | What starts? | `Entrypoint` and `Cmd` in the config | `docker-entrypoint.sh postgres` | | |
| 12 | Which ports and volumes does it declare, and do we mount every volume? | `ExposedPorts` and `Volumes` in the config | `5432/tcp`; `/var/lib/postgresql` | | |
| 13 | Anything in `Env` that looks like a secret? | `docker image inspect --format '{{range .Config.Env}}{{println .}}{{end}}' <image>` | none | | |
| 14 | Anything odd in how it was built? | `docker history <image>`: scripts fetched from the internet, layers you cannot explain | none found | | |

## Part 4 · How we run it (Lessons 4.3 and 4.4)

| # | Question | How to find out | Example: postgres | Our answer | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 15 | Where does its data live? | Our Compose file or run command | named volume at `/var/lib/postgresql` | | |
| 16 | Which host address are its ports published on? | `docker port <container>` | `127.0.0.1` only | | |
| 17 | How do we know it is ready? | Its health check | `pg_isready` | | |
| 18 | For a tool: does it run as our user on our files? | Our script or alias | `--user "$(id -u):$(id -g)"` | | |

## Part 5 · Verdict

| Question | Our answer | Decided, guess (?) or open |
|---|---|---|
| Use it, use it with conditions (which), or look for another image? | | |
| Who checks it again, and when (for example at each major version)? | | |

## Done when

The same checks as the [Module 4 milestone](../modules/m04-using-third-party-images/README.md#milestone-use-it-at-work).

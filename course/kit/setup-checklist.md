# Workstation setup checklist

Is this laptop ready for container work, and do we know the basics of the service we follow? Module 0 builds
this tool. You work through it on your own laptop (and help a colleague through theirs); it does not land in the
service repository as a file. Its answers fill section 0 of the [service container record](container-record.md).

## On your laptop

| # | Check | How to check | Lesson | Done |
|---|---|---|---|---|
| 1 | You may install Docker on this laptop, and know which tool the company allows. | Ask IT or read the company's software list. | 0.4 | |
| 2 | Docker Desktop (or the agreed alternative) is installed and running. | Its window or menu-bar icon says the engine is running. | 0.4 | |
| 3 | The client and the engine both answer. | `docker version` shows a `Client:` and a `Server:` part. | 0.4 | |
| 4 | A first container runs. | `docker run --rm --label course=docker hello-world` prints `Hello from Docker!`. | 0.4 | |
| 5 | You know how much CPU and memory Docker's VM may use. | Docker Desktop's settings, Resources area. | 0.2, 0.4 | |
| 6 | Git and Node 18 or later are installed. | `git --version`, `node --version`. | 0.6 | |
| 7 | The course is in `~/docker-course` and the practice folder `~/docker-practice` exists. | `ls ~/docker-course/practice ~/docker-practice` | 0.6 | |
| 8 | The base image is on this computer. | `docker image ls python:3.15-slim-trixie` shows one row. | 0.6 | |
| 9 | The practice service builds, runs and answers. | `node ~/docker-course/practice/check.mjs 0.6` passes every check. | 0.6 | |
| 10 | The setup checks pass. | `node ~/docker-course/practice/check.mjs 0.4` and `0.5` pass every check. | 0.4, 0.5 | |

## For the record (section 0)

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| Which service is this record about, its repository, and who owns it? | | | |
| Where does it run today: bare metal, VMs, containers on VMs, a managed platform? | | | |
| Which tools build, store and run its images, if any? | | | |
| Which Docker do people use: Docker Desktop or Docker Engine, on which systems? | | | |
| Who may install Docker on work machines, and is a Docker Desktop subscription needed? | | | |
| On servers: who is in the docker group, and is rootless mode used or wanted? | | | |
| The biggest setup or "works on my machine" problem today. | | | |

As of December 2026, Docker Desktop needs a paid subscription in larger companies; check Docker's current terms
before you answer the subscription question.

## Done when

The same checks as the [Module 0 milestone](../modules/m00-orientation-and-setup/README.md#milestone-use-it-at-work).

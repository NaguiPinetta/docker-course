# Service container record

How one service is built, shipped and run in containers, in one place. Copy this file into your service's
repository (for example as `docs/container-record.md`) and fill it as you go through the course: each lesson's
container note tells you which section to add to. Keep answers short, one or two lines, and mark each one
**decided**, **guess (?)** or **open**.

**Service:** _name and repository link_ · **Team:** _name_ · **Last reviewed:** _date, by whom_

## 0 · Orientation and setup

*Filled by the container notes of Module 0. Tool: [Workstation setup checklist](setup-checklist.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| Which service is this record about, and who owns it? | | | |
| Which Docker do people use: Docker Desktop or Docker Engine, on which systems? | | | |
| Who may install Docker on work machines, and is a Docker Desktop subscription needed? | | | |

## 1 · Linux and app basics for containers

*Filled by the container notes of Module 1. Tool: [Service profile](service-profile.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| What does the service need to run: language runtime, system packages, ports, files, other services? | | | |
| Which settings does it read, and from where? | | | |
| What does it write, and where? | | | |

## 2 · Under the hood

*Filled by the container notes of Module 2. Tool: [Container-or-host debug card](debug-card.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| When something breaks, how do we tell a container problem from a host problem? | | | |
| Which resource limits matter for this service (memory, CPU)? | | | |

## 3 · Running containers

*Filled by the container notes of Module 3. Tool: [Run recipe for your service](run-recipe.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| What is the one documented command that runs the service locally? | | | |
| Which restart policy do we use, and why? | | | |
| Which resource limits do we set? | | | |

## 4 · Using third-party images

*Filled by the container notes of Module 4. Tool: [Third-party image vetting checklist](image-vetting.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| Which third-party images do we run (databases, tools), at which pinned tag or digest? | | | |
| Who checks a new image before we use it? | | | |

## 5 · Data persistence

*Filled by the container notes of Module 5. Tool: [Data plan](data-plan.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| Which paths hold state that must survive a restart? | | | |
| Volume or bind mount for each, and how is it backed up? | | | |

## 6 · Building images

*Filled by the container notes of Module 6. Tool: [Dockerfile standard and template](dockerfile-standard.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| What is the slowest build step, and how long does a one-line code change take to rebuild? | | | |
| Do we follow the team Dockerfile standard? Which exceptions, and why? | | | |

## 7 · Image size and security

*Filled by the container notes of Module 7. Tool: [Image checklist](image-checklist.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| Base image, image size today and target size? | | | |
| Does the image run as a non-root user? Which UID? | | | |
| Which scanner do we use, and what blocks a release? | | | |

## 8 · Docker CLI and housekeeping

*Filled by the container notes of Module 8. Tool: [CLI card and cleanup routine](cli-card.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| How do we clean up old images and volumes safely, and how often? | | | |

## 9 · Networking

*Filled by the container notes of Module 9. Tool: [Network map](network-map.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| Which services talk to which, on which network and port? | | | |
| What is exposed outside the host? | | | |

## 10 · Docker Compose

*Filled by the container notes of Module 10. Tool: [Compose file for local development](compose-standard.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| Does compose.yaml start the whole stack with one command? Which services, which profiles? | | | |
| Where do local secrets live (an env file kept out of Git)? | | | |

## 11 · Developer experience

*Filled by the container notes of Module 11. Tool: [Dev override and dev container](dev-setup.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| How do people get hot reload, a debugger and the tests in the container? | | | |
| Do we use a dev container? | | | |

## 12 · Container registries

*Filled by the container notes of Module 12. Tool: [Tagging policy](tagging-policy.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| Which registry holds our images? Which tags do we push, and which tag does production run? | | | |

## 13 · Container security at runtime

*Filled by the container notes of Module 13. Tool: [Runtime hardening baseline](runtime-baseline.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| Read-only root filesystem, dropped capabilities, no-new-privileges: which do we use? | | | |
| How do runtime secrets reach the container? | | | |

## 14 · Continuous integration

*Filled by the container notes of Module 14. Tool: [CI build-and-push workflow](ci-image-workflow.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| Does CI build, scan and push the image on every merge? Which workflow file? | | | |
| How is the build cache shared between CI runs? | | | |

## 15 · Deploying containers

*Filled by the container notes of Module 15. Tool: [Deploy decision record](deploy-decision.md).*

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| Where does the service run, and why that platform? | | | |
| Who can deploy, and how do we roll back? | | | |

## Capstone · Ship your service

| Question | Our answer | Decided, guess (?) or open | Who to ask |
|---|---|---|---|
| Link to the pull request that applies the kit | | | |
| Image size, user and health status of the image CI pushed | | | |
| Who reviewed it, and when | | | |

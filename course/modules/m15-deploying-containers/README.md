# Module 15 · Deploying containers

An image is only useful when it runs where people can reach it. This module shows what a deploy is, what a platform
as a service, Kubernetes, Swarm and Nomad each give and cost, and how to write down a choice with its reasons.

| | Page | Time |
|---|---|---|
| 15.1 | [What deploying a container means](15-1-what-deploying-a-container-means.md) | 20 min |
| 15.2 | [Platform as a service options](15-2-platform-as-a-service-options.md) | 20 min |
| 15.3 | [Kubernetes: the basic idea](15-3-kubernetes-the-basic-idea.md) | 20 min |
| 15.4 | [Docker Swarm and Nomad](15-4-docker-swarm-and-nomad.md) | 20 min |
| 15.5 | [Choosing for your service](15-5-choosing-for-your-service.md) | 20 min |

**By the end of this module** you can deploy an image by digest with a health check, a restart policy and limits,
replace a running version and roll it back; say what a container must do to run on a platform; read a Kubernetes
manifest, a Swarm stack file and a Nomad job for the five lines that decide whether an update is safe; and write
a deploy decision with reasons that your team can challenge.

**Adds to the work kit:** the [Deploy decision record](../../kit/deploy-decision.md).

## Milestone: use it at work

- **At work you can now:** say where your service runs and why, who may deploy it, and how it goes back, in one page.
- **Tool:** [Deploy decision record](../../kit/deploy-decision.md), kept in your service repository (for example as `docs/deploy-decision.md`) and linked from the container record.
- **Record section:** 15, which now holds where the service runs, the reasons, who can deploy, and how to roll back.
- **Done when:**
  - [ ] All eight rows of the record have an answer and a mark (decided, guess (?) or open), and every open row names a person.
  - [ ] The image is named by a digest or a version tag, never `latest`, and the previous one is written down.
  - [ ] Row 4 gives reasons from the three questions (how many services and copies, who runs the platform, what you give up), not "everyone uses it".
  - [ ] The service has a health check that the deploy waits for, and a restart policy or its platform equivalent.
  - [ ] Someone other than the author has read the record and has done or walked through a rollback once.

**Team session (optional, about an hour):** put the record on a screen with the people who deploy and who are on
call. Read row 4 aloud and ask the room: "Which reason would change first?" Then pick a harmless release on a test
environment and roll it back using only what the record says. Write down every step that needed a question, and
fix the record.

## What next

You have reached the end of the lessons. Open your [service container record](../../kit/container-record.md) from
the top and read it as someone new to the team would. Every row should be answered, marked decided, guess (?) or
open, and every open one should have a name next to it. Then do the capstone: apply the kit to your service in one
pull request. The [kit overview](../../kit/README.md) lists every tool and the module that built it. Revisit the
record when something changes: a new platform, a new base image, an incident. It is a living page.

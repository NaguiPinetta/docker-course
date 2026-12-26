# Module 0 · Orientation and setup

This module explains what containers are, how they differ from running a service straight on a machine or in a virtual machine, and which standards make images portable; then it gets Docker working on your laptop, shows how it runs on a Linux server, and builds and runs the practice service for the first time. Lessons 0.1 to 0.3 need no Docker; Lesson 0.4 installs it.

| | Page | Time |
|---|---|---|
| 0.1 | [What containers are and why we need them](0-1-what-containers-are-and-why-we-need-them.md) | 15 min |
| 0.2 | [Bare metal, virtual machines and containers](0-2-bare-metal-virtual-machines-and-containers.md) | 15 min |
| 0.3 | [Docker and the OCI standards](0-3-docker-and-the-oci-standards.md) | 20 min |
| 0.4 | [Installing Docker Desktop](0-4-installing-docker-desktop.md) | 25 min |
| 0.5 | [Docker Engine on a Linux server](0-5-docker-engine-on-a-linux-server.md) | 20 min |
| 0.6 | [Meet the case: your service and notes-api](0-6-meet-the-case-your-service-and-notes-api.md) | 30 min |

**By the end of this module** you can explain to a colleague what a container is and what it is not, run Docker on your laptop and prove it works, say what installing Docker on a Linux server involves and why the docker group matters, and build, run and check the practice service from the course files.

**Adds to the work kit:** the [Workstation setup checklist](../../kit/setup-checklist.md).

## Milestone: use it at work

- **At work you can now:** get a working Docker setup on your own laptop, help a colleague get theirs, and say which service the course will follow.
- **Tool:** [Workstation setup checklist](../../kit/setup-checklist.md), worked through on your laptop, with its answers copied into the record.
- **Record section:** 0, which now holds the service the record is about and its owner, where it runs today, which Docker people use on which systems, who may install it and whether a subscription is needed, and who holds docker group access on servers.
- **Done when:**
  - [ ] `docker version` on your laptop shows both a Client and a Server part.
  - [ ] `node ~/docker-course/practice/check.mjs 0.6` ends with every check passing (and 0.4 and 0.5 too).
  - [ ] Section 0 of the container record names the service, its repository and its owner.
  - [ ] The licence question is answered with a name next to it, or marked open with the person who will find out.
  - [ ] Every answer in section 0 is marked decided, guess (?) or open.

**Team session (optional, about an hour):** everyone runs the setup checklist on their own laptop at the same time, so the people who already use Docker can help the others. Then fill section 0 of the record together on a shared screen, and agree who answers each open item.

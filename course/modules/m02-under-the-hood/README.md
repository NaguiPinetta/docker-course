# Module 2 · Under the hood

This module opens the box: what an image and a container really are, the Linux features that make a container (namespaces for what it can see, control groups for what it can use, layered filesystems for its files), and the steps Docker takes when you type `docker run`.

| | Page | Time |
|---|---|---|
| 2.1 | [Images and containers](2-1-images-and-containers.md) | 20 min |
| 2.2 | [Namespaces: what a container can see](2-2-namespaces-what-a-container-can-see.md) | 20 min |
| 2.3 | [Control groups: what a container can use](2-3-control-groups-what-a-container-can-use.md) | 20 min |
| 2.4 | [Union filesystems and layers](2-4-union-filesystems-and-layers.md) | 20 min |
| 2.5 | [What happens on docker run](2-5-what-happens-on-docker-run.md) | 20 min |

**By the end of this module** you can explain what a container is made of, see a container's own changes with `docker diff`, look at a process from inside and outside, read and hit a memory limit, find the fat layers of an image, and follow `docker run` step by step in `docker events`, so you can tell a container problem from a host problem.

**Adds to the work kit:** the [Container-or-host debug card](../../kit/debug-card.md).

## Milestone: use it at work

- **At work you can now:** decide quickly whether a broken container is the program, the image, its limits or the machine it runs on.
- **Tool:** [Container-or-host debug card](../../kit/debug-card.md), filled in Part 1 for your service and kept next to its runbook.
- **Record section:** 2, which now holds where "the host" is for your service, its memory and CPU limits, its image size and biggest layer, and the first checks when a container will not start.
- **Done when:**
  - [ ] Part 1 of the debug card is filled for your service, each answer marked decided, guess (?) or open.
  - [ ] You can show, on a machine where the service runs, its memory and CPU limits with one `docker inspect` command.
  - [ ] You can show `docker history` of the service's image and name its biggest layer.
  - [ ] You can show the `docker events` of one of its containers and say whether it has restarted recently.

**Team session (optional, about an hour):** pick a past incident of your service and walk the debug card row by row on a shared screen. Agree which row would have found it fastest, and fill Part 1 together.

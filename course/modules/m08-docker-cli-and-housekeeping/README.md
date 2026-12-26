# Module 8 · Docker CLI and housekeeping

Docker has one command for every kind of object it keeps: images, containers, volumes and networks. This module shows the commands you use every day, how to read one fact out of a long description, and how to clean up without touching anything that is not yours.

| | Page | Time |
|---|---|---|
| 8.1 | [Working with images](8-1-working-with-images.md) | 20 min |
| 8.2 | [Working with containers](8-2-working-with-containers.md) | 20 min |
| 8.3 | [Working with volumes](8-3-working-with-volumes.md) | 20 min |
| 8.4 | [Working with networks](8-4-working-with-networks.md) | 20 min |
| 8.5 | [inspect, --format and cleaning up safely](8-5-inspect-format-and-cleaning-up-safely.md) | 25 min |

**By the end of this module** you can list, create, read and remove images, containers, volumes and networks with filters and formats, tell what a prune will remove before you run it, read one fact with `docker inspect --format`, and clean up the objects of your own work without touching anyone else's.

**Adds to the work kit:** the [CLI card and cleanup routine](../../kit/cli-card.md).

## Milestone: use it at work

- **At work you can now:** find, read and clean up your service's Docker objects, and say what an unfiltered prune would do on a shared computer.
- **Tool:** [CLI card and cleanup routine](../../kit/cli-card.md), kept next to the run recipe and copied into the record, with the ready script [`cleanup.sh`](../../kit/files/cleanup.sh).
- **Record section:** 8, which now holds the label your tools put on every object, the filters of your cleanup, who may run it, and where.
- **Done when:**
  - [ ] Every image, container, volume and network your service's tools create carries one agreed label, and the CLI card says which.
  - [ ] You can show, with only `ls` commands and filters, every object of your service on a machine, and nothing else.
  - [ ] You have run the cleanup routine in preview mode on a test machine and can say what each line of the preview would remove.
  - [ ] The record says which prune commands are never run unfiltered, and on which machines no prune runs without asking.

**Team session (optional, about an hour):** on a test machine, make a few leftovers of each kind with your team's label (a stopped container, an untagged image, an unused volume, an unused network). Run the cleanup script's preview together, read every line aloud, agree what would go, and run it. Then look for an object that should have been removed but was not, and decide whether the label or the filter is wrong.

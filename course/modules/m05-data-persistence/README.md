# Module 5 · Data persistence

A container's own files disappear with the container. This module shows where a service's data should live instead (volumes, bind mounts and memory-only tmpfs mounts), who must be able to write there, and how to back a volume up and prove the backup works.

| | Page | Time |
|---|---|---|
| 5.1 | [The container filesystem is ephemeral](5-1-the-container-filesystem-is-ephemeral.md) | 20 min |
| 5.2 | [Volumes](5-2-volumes.md) | 20 min |
| 5.3 | [Bind mounts](5-3-bind-mounts.md) | 20 min |
| 5.4 | [tmpfs mounts](5-4-tmpfs-mounts.md) | 20 min |
| 5.5 | [Backing up and restoring a volume](5-5-backing-up-and-restoring-a-volume.md) | 20 min |

**By the end of this module** you can find every path a service writes, give each one the right kind of mount, make sure a non-root service can write to it, run a container with a read-only root filesystem, and back up, restore and check a volume.

**Adds to the work kit:** the [Data plan](../../kit/data-plan.md).

## Milestone: use it at work

- **At work you can now:** say where every piece of your service's state lives, who owns it, and how it comes back after a loss.
- **Tool:** [Data plan](../../kit/data-plan.md), filled for your service and kept in section 5 of the record.
- **Record section:** 5, which now holds every path that holds state, its mount (volume, bind or tmpfs), its owner, and its backup and restore steps.
- **Done when:**
  - [ ] Every path your service writes is in the data plan, with its kind of mount, marked decided, guess (?) or open.
  - [ ] You can show, on a machine where the service runs, its mounts with one `docker inspect` command, and they match the plan.
  - [ ] The user the service runs as can write to each writable mount, and the plan says which UID that is.
  - [ ] The plan names a backup for each kept path, where the copy lives, and the date of the last tested restore (or "never", with a name next to it).

**Team session (optional, about an hour):** on a test machine or a copy of the data, back up one volume of your service with the throwaway-container method from Lesson 5.5, restore it into a new volume, and start the service on it. Time each step and write the times into the data plan.

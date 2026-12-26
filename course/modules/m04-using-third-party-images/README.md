# Module 4 · Using third-party images

Most containers your service needs are not yours: databases, caches, base images, tools. This module is about choosing them well, pinning them so they cannot change under you, running a database and a tool from an image, and reading an image before you trust it.

| | Page | Time |
|---|---|---|
| 4.1 | [Finding images you can trust](4-1-finding-images-you-can-trust.md) | 20 min |
| 4.2 | [Tags and digests](4-2-tags-and-digests.md) | 20 min |
| 4.3 | [Running databases](4-3-running-databases.md) | 25 min |
| 4.4 | [Command-line tools in a container](4-4-command-line-tools-in-a-container.md) | 20 min |
| 4.5 | [Reading an image before you run it](4-5-reading-an-image-before-you-run-it.md) | 20 min |

**By the end of this module** you can tell who publishes an image and whether it is looked after, find and pin its digest, run PostgreSQL locally with its data in a named volume and its port on 127.0.0.1 only, run a command-line tool from a pinned image as your own user, and read an image's user, entrypoint, ports and volumes before you run it.

**Adds to the work kit:** the [Third-party image vetting checklist](../../kit/image-vetting.md).

## Milestone: use it at work

- **At work you can now:** say, for every third-party image your service runs, who publishes it, what exactly runs, and whether you would choose it again.
- **Tool:** [Third-party image vetting checklist](../../kit/image-vetting.md), one filled copy per image, kept with the service container record.
- **Record section:** 4, which now holds the list of third-party images with their publisher, badge and pin (tag or digest), how the local database runs, one tool that could run from an image, and who checks a new image.
- **Done when:**
  - [ ] Section 4 of the record lists every third-party image your service uses, each with its publisher and how it is pinned.
  - [ ] The vetting checklist is filled for at least the image your service depends on most, each answer marked decided, guess (?) or open.
  - [ ] You can show the digest that runs today for that image with one `docker image inspect` command.
  - [ ] You can show that the local database (if your team runs one) publishes its port on 127.0.0.1 only and keeps its data in a named volume.

**Team session (optional, about an hour):** list every `FROM` and `image:` line of your service on a shared screen. Fill Part 1 and Part 2 of the vetting checklist together for each, agree which images to pin more tightly, and name who moves the pins forward.

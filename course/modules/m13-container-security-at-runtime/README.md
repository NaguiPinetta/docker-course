# Module 13 · Container security at runtime

A container that is built well can still be run carelessly. This module is about how it runs: which powers it has, what it can write, who "root" is on the host, how it gets its secrets, and how old its image is. Each step is a line or two in `compose.yaml`.

| | Page | Time |
|---|---|---|
| 13.1 | [Least privilege: capabilities and no-new-privileges](13-1-least-privilege-capabilities-and-no-new-privileges.md) | 20 min |
| 13.2 | [Read-only root filesystem](13-2-read-only-root-filesystem.md) | 20 min |
| 13.3 | [Rootless mode and user namespaces](13-3-rootless-mode-and-user-namespaces.md) | 15 min |
| 13.4 | [Secrets at runtime](13-4-secrets-at-runtime.md) | 20 min |
| 13.5 | [Keeping images patched](13-5-keeping-images-patched.md) | 15 min |

**By the end of this module** you can drop every Linux capability from a container and add back only what a measured failure needs; turn on `no-new-privileges` and say what it stops; run a service with a read-only root filesystem, with a volume and a few tmpfs folders as the only writable places; tell whether your Docker is rootless or remaps users, and what each protects against; give a container a secret as a file instead of an environment variable; and say how old your images are and who patches them.

**Adds to the work kit:** the [Runtime hardening baseline](../../kit/runtime-baseline.md).

## Milestone: use it at work

- **At work you can now:** start your service with the least power it needs, and show a reviewer, in one file, what it may do and write.
- **Tool:** [Runtime hardening baseline](../../kit/runtime-baseline.md), merged into your service repository's `compose.yaml` (the ready file is [`compose.security.yaml`](../../kit/files/compose.security.yaml)).
- **Record section:** 13, which now holds the capabilities your service needs, its writable folders, the daemon's mode on each host, where each secret comes from, and who patches the images and how often.
- **Done when:**
  - [ ] `docker compose -f compose.yaml -f compose.security.yaml config --quiet` passes, and every service has `cap_drop: [ALL]` and `no-new-privileges`, with a written reason for every `cap_add`.
  - [ ] No service is `privileged`, and none has `cap_add: [ALL]`.
  - [ ] Every service that can run read-only has `read_only: true`, and each `tmpfs` or volume next to it has a reason in the record.
  - [ ] No password, token or key is in an `environment:` line or committed; secrets are files from `secrets:`, and `secrets/` is in `.gitignore`.
  - [ ] The record names who patches the base image, how often, and the age of the oldest image in use.

**Team session (optional, about an hour):** pick one service and apply the baseline on a laptop copy. For every error, decide together: add back one capability or folder, or fix the service. Write each reason in the record. Then run `docker inspect` on the running containers and compare with the file.

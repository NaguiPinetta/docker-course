# Dockerfile standard and template

What does a good Dockerfile look like in our team? Module 6 builds this tool, and Module 7 tightens it. It lands
in your service repository as `Dockerfile` and `.dockerignore`, and fills section 6 of the
[service container record](container-record.md).

The ready-to-copy files are [`files/Dockerfile`](files/Dockerfile) and [`files/.dockerignore`](files/.dockerignore),
written for the practice service (Python). Keep the order and the rules; swap the commands for your stack.

## The rules

| # | Rule | Why | Lesson | Our answer: follow, or exception and reason | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 1 | The base image has a version tag, never `latest` or no tag; production pins the digest too. | Same input, same image; updates are a choice. | 4.2, 12.5 | | |
| 2 | Steps go from what changes least to what changes most: dependency files, install, then code. | A code change rebuilds in seconds. | 6.4 | | |
| 3 | `COPY` only what is needed; never `ADD` for local files. A `.dockerignore` keeps `.git`, secrets, caches and local data out. | Small context, nothing private in the image. | 6.2, 6.3 | | |
| 4 | Package installs clean up in the same `RUN` (`--no-install-recommends`, remove the lists; `pip --no-cache-dir`). | Caches in a layer never go away. | 6.2, 7.1 | | |
| 5 | Build tools stay in a build stage; the final stage has only what runs. | Smaller image, smaller attack surface. | 6.5 | | |
| 6 | No secret in `ENV`, `ARG` or a copied file; build secrets use `--mount=type=secret`. | Anything in a layer can be read by anyone with the image. | 7.3 | | |
| 7 | The service runs as a non-root user with a fixed ID (`USER 10001`). | A breakout from the app is not root. | 7.2 | | |
| 8 | `CMD` (and `ENTRYPOINT`) in exec form, JSON array. | The service gets `SIGTERM` and stops cleanly. | 6.6 | | |
| 9 | A `HEALTHCHECK` that uses a tool the image already has. | Docker and Compose know when the service is ready. | 6.7 | | |
| 10 | `EXPOSE` the port the service listens on; settings come from environment variables with safe defaults. | The image documents itself and runs anywhere. | 6.2, 3.4 | | |
| 11 | OCI labels: at least title and source repository. | You can tell where an image came from. | 12.3 | | |

## Check it

- Paste the Dockerfile into the Check it card of Lesson 6.4: it flags unpinned bases, root users, secrets in
  `ENV`/`ARG`, shell-form `CMD`, `ADD`, apt hygiene, missing `HEALTHCHECK` and slow-step order.
- Time a one-line rebuild: `docker build -t yourservice:test .`, change one source file, build again, and look
  for `CACHED` on the install step.
- `docker inspect --format '{{.Config.User}}' yourservice:test` prints your app user, not an empty line.

## Done when

The same checks as the [Module 6 milestone](../modules/m06-building-images/README.md#milestone-use-it-at-work).

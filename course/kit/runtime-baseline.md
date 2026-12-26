# Runtime hardening baseline

What is the least power each of our containers needs, and where is that written down? Module 13 builds this tool. It
lands in your service repository as security keys in `compose.yaml` (merged from a second file or copied in), and
fills section 13 of the [service container record](container-record.md).

The ready-to-copy file is [`files/compose.security.yaml`](files/compose.security.yaml), written for the practice
service (notes-api and a PostgreSQL database) on top of the [Compose file](compose-standard.md) of Module 10. Merge it
with `docker compose -f compose.yaml -f compose.security.yaml up -d --wait`, or copy the keys under your services.
Keep the shape and the rules; change the user, the folders and the capabilities to what you measured for your
service. Two things to change in the Module 10 files when you use it: remove `POSTGRES_PASSWORD` from `db.env`
(keep the user and the database name), and create the secret files, for example `secrets/db_password.txt`, outside Git. Test any change to a database's capabilities with a start, a `docker compose restart` and a `down` followed by `up`: some images work on the first start and fail on the second.

## The rules

| # | Rule | Why | Lesson | Our answer: follow, or exception and reason | Decided, guess (?) or open |
|---|---|---|---|---|---|
| 1 | Every service runs as a numeric non-root `user:` that matches the image's `USER`. | Root in a container is a bigger problem than a normal user. | 13.1, 7.2 | | |
| 2 | Every service has `cap_drop: [ALL]`. Each `cap_add` names the failure that needed it (the kit's database adds `CHOWN`, `SETGID`, `SETUID` and `DAC_READ_SEARCH`; the last one is what lets it start again after a restart). | The default 14 capabilities are more than most services use. | 13.1 | | |
| 3 | Every service has `security_opt: ["no-new-privileges:true"]`. | A setuid file cannot raise the process's rights. | 13.1 | | |
| 4 | No service has `privileged: true`, `cap_add: [ALL]`, `network_mode: host`, or a mounted Docker socket. | Each one removes the isolation the other rules build. | 13.1 | | |
| 5 | Every service that can has `read_only: true`; its writable places are named volumes and `tmpfs` entries, each with a reason. | A break-in cannot change the program or leave tools behind. | 13.2, 5.4 | | |
| 6 | Every service has `pids_limit` and `mem_limit` from what you measured. | A runaway process stops at a limit. | 3.6 | | |
| 7 | Secrets are files from `secrets:` (and `_FILE` variables), never `environment:` lines or `env_file:` values; the files are in `.gitignore`. | The value is not in `docker inspect`, `docker compose config` or the process list. | 13.4, 7.3 | | |
| 8 | We know whether each Docker host is rootless, remapped or neither (`docker info`), and the decision is written down. | The same "root" means different risks. | 13.3 | | |
| 9 | Images are rebuilt for patches on a schedule with `--pull --no-cache`, scanned, and labelled with their build date; someone owns it. | A pinned image goes stale. | 13.5, 7.4, 7.5 | | |

## Check it

- The cards of Lessons 13.1 to 13.5 check the exercise of their own lesson, and only what that exercise asks for.
  They are not a review of your whole file: go through the rules above yourself.
- `docker compose -f compose.yaml -f compose.security.yaml config --quiet` prints nothing when the merged file is valid.
- `docker inspect --format '{{.HostConfig.Privileged}} {{.HostConfig.CapAdd}} {{.HostConfig.CapDrop}} {{.HostConfig.SecurityOpt}} {{.HostConfig.ReadonlyRootfs}}' <container>`
  shows what a running container really has.
- Do not paste `docker compose config` from a project that still uses `environment:` secrets anywhere.

## Done when

The same checks as the [Module 13 milestone](../modules/m13-container-security-at-runtime/README.md#milestone-use-it-at-work).

# Key points · 10.6 docker compose, day to day

## What this lesson covers
at: the commands you use every day
`up`, `ps`, `logs`, `exec`, `run`, `stop`, `restart`, `down` and `ls` on a whole project or one service, and how to clean a project up completely.

## One remote for the project
at: Think of the remote control of a home cinema
The commands you know work on the whole project, or on one service if you name it. Compose finds the project from the file in the current folder; `-p` says which from elsewhere.

## The daily commands
at: Command | What it does
`up -d` creates, replaces and starts and is safe to repeat; `ps`, `logs -f --tail 50 api`, `exec`, `stop`, `start`, `down`, `down -v`, `ls` and `config` each have one job.

## exec or run
at: exec or run?
`exec` goes into a container that is already running; `run` makes a new one, the right tool for a one-off job.

## restart does not read the file
at: restart does not read your file again.
After a change to `compose.yaml` use `up -d`: Compose replaces only what differs. `up -d --build api` rebuilds and replaces `api` while `db` keeps running.

## Stop cleanly
at: Stop cleanly.
`stop` sends `SIGTERM`: a service that handles it exits with 0, one that does not is killed with 137. Stopping right after a start can kill even a good service, so wait with `--wait`.

## Cleaning up a project
at: Cleaning up a project completely.
`down -v` removes containers, networks and volumes but leaves the image and any `run` container without `--rm`. Remove those by name, and never use an unfiltered prune.

## Why it matters
at: Fewer commands, fewer mistakes.
One word starts, shows and removes the project; you can change one part and leave the rest alone; and you know what each command touches.

## On your service
at: Find out how your team uses Compose every day.
Run `docker compose ls -a`, read what the README says about Compose commands and `down -v`, and check your project for exited or unhealthy services.

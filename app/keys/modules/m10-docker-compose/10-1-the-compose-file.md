# Key points · 10.1 The Compose file

## What this lesson covers
at: what Docker Compose is
The Compose file `compose.yaml`: how it turns the `docker run` command of Module 3 into one readable, versioned file, and the commands to read it, start it and remove it.

## A recipe card for your containers
at: Think of a recipe. You can tell a new colleague
A copied `docker run` command is the recipe told out loud. A Compose file is the card on the fridge: everybody cooks the same dish, and a change is one edit.

## What Compose reads
at: is the file format
Compose is part of Docker (`docker compose`, two words). It reads `compose.yaml`, written in YAML: `key: value` lines, indentation for nesting, `-` for list items.

## Every option has a line
at: Each line is a docker run option with a name you can read
`build` and `image`, `labels`, `restart`, `mem_limit` and `cpus`, `env_file`, `ports`. The name `--name` is not needed: the service is called `api`. `-d` becomes `docker compose up -d`.

## Service and project
at: Words to know.
A service is the recipe for one kind of container; the project is the whole group, named by `name:`. Set the name, or Compose uses the folder's name. Containers are named after the project, such as `dk-m10-notes-api-1`.

## Quote the ports
at: Quote the ports.
Write `"127.0.0.1:4510:8080"` in quotes, with the address. Without it the port is open to your whole network.

## See what Compose understood
at: One command shows what Compose understood.
`docker compose config` prints the file with defaults filled in and reports mistakes. It also prints the values of env files, so it is not for pasting.

## Old names
at: Older files are often
`docker-compose.yml`, `docker-compose` (one word) and `version:` are the old way. Use `compose.yaml` and `docker compose`, with no `version:` line.

## Why it matters
at: The file is the run recipe that cannot drift.
It lives in Git, one command starts and stops everything, and the `course: docker` label on the service reaches the container.

## On your service
at: Find out whether your service already has a Compose file.
Look for a Compose file and a `version:` line, read `docker compose config` without pasting it, and compare the file with `docs/run.md`.

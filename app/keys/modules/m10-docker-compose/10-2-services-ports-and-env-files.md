# Key points · 10.2 Services, ports and env files

## What this lesson covers
at: adding a second service
A database next to the api, how ports are published, the three places for settings, and keeping a password out of the Compose file and out of Git.

## Rooms and doors
at: Think of a house with two rooms
Each room is a service; a port is a door to your computer. The services sit side by side under `services:`.

## The practice service and the database
at: A note about the practice service
notes-api keeps its notes in SQLite and does not use PostgreSQL. The database is there to practise the pattern a service with a real database needs.

## Ports
at: Ports. The short form is
`"ADDRESS:HOST_PORT:CONTAINER_PORT"`. No address means every address of your computer. Write `127.0.0.1:` on every port, the database too.

## Three places for settings
at: Three places for settings.
`environment:` for harmless values, `env_file:` for values kept out of Git, and `${NAME}` in the file, which Compose fills in before it starts anything.

## The mix-up with .env
at: The classic mix-up
A file called `.env` fills in `${...}` in the Compose file. It does not go into the containers: for that you need `env_file:`.

## A password in Git
at: A password in the file is a password in Git.
Everyone who can read the repository can read it, in every old version. Keep real values in `db.env`, ignored by Git, and commit `db.env.example` with fake ones.

## Config shows the secrets
at: One surprise.
`docker compose config` prints the contents of env files, passwords included. Do not paste its output into a chat or a ticket.

## A one-off container
at: A one-off container.
`docker compose run --rm api` starts a new container with the service's settings and removes it afterwards. It publishes no ports unless you add `-p`.

## Why it matters
at: A database door open to the network is a classic incident.
`127.0.0.1:` keeps a laptop database private, secrets stay out of the repository, and `${NOTES_PORT:-4510}` lets one person move a port without editing the shared file.

## On your service
at: Read your service's setup and look for secrets.
Search your Compose file for PASSWORD, SECRET, TOKEN and KEY, check the env files, and look at every published port.

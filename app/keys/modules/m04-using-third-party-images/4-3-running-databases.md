# Key points · 4.3 Running databases

## What this lesson covers
at: running PostgreSQL from its official image for local work
PostgreSQL in a container for local work: setup variables, a named volume, a local-only port, a health check, psql from the same image, and managed databases in production.

## Hotel room and locker
at: Think of a hotel room and a storage locker
The room is cleaned when you leave; the locker stays yours. Next time, a new room and the same locker.

## Container is the room, volume the locker
at: A database container is the hotel room
Remove and replace the container any time. The data lives in a named volume that Docker keeps until you remove it.

## Why a container, not an install
at: means one version for every project
Each project gets its exact version, it starts in seconds and leaves nothing behind.

## Setup from environment variables
at: the password of the main user. The only one that is required
POSTGRES_PASSWORD, POSTGRES_USER and POSTGRES_DB set up an empty data folder. On later starts the setup is skipped and they are ignored.

## Where the data lives
at: In this image the volume goes at
Mount the volume at /var/lib/postgresql. Older guides say /var/lib/postgresql/data; current versions stop with an error.

## Only on your computer
at: lets programs on your computer reach the database on port 4450
Publish on 127.0.0.1 so nothing on the network can connect. A plain -p accepts connections from other machines.

## Healthy, not just running
at: A database takes a few seconds to be ready
pg_isready asks the server if it accepts connections. Add it with --health-cmd and docker ps shows healthy.

## Production is usually managed
at: from their cloud provider: backups, upgrades, failover
Managed databases handle backups, upgrades and failover. Containers shine for local work, tests and throwaway copies.

## Why it matters
at: Every developer gets the same database version
Same version for everyone, the volume decides whether data survives, and a local-only port avoids a classic incident.

## On your service
at: Find out how your team runs its database for local work
Find the database image, tag, volume and port your team uses, check for 0.0.0.0, and compare with production's version.

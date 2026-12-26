# Key points · 10.3 Volumes and networks in Compose

## What this lesson covers
at: declaring named volumes and a network
Volumes and a network declared in the Compose file and attached to services, how Compose names them, how services find each other, and what `down` and `down -v` remove.

## Flats, lockers and an intercom
at: Think of a block of flats
Containers are the flats that can be emptied; volumes are the lockers that stay; the network is the intercom that finds the right flat by name.

## Volumes in two parts
at: Volumes have two parts.
The service says where to mount a volume; the top level of the file declares it and holds its labels. An undeclared name is a mistake Compose reports.

## The database path
at: The database path is
In the current PostgreSQL image the volume goes at `/var/lib/postgresql`, not `.../data`, as in Lesson 4.3.

## The project name is added
at: Compose adds the project name.
The file says `notes-data`, Docker lists `dk-m10-notes_notes-data`. Compose labels everything with its project, so a filter lists one project's objects.

## A network of your own
at: A network of your own.
Without `networks:` Compose uses one default network. It can be labelled too (`networks: default: labels:`), but declaring your own gives it an explicit name and a scope: only the services that list it share it. Declare one, label it and name it in each service. When every service names its own, no default network is made.

## Services find each other by name
at: Services find each other by name.
Inside the network the service name is a DNS name: `api` reaches the database at `db:5432`, the container port, not the published one.

## Down keeps your data
at: Down keeps your data, on purpose.
`docker compose down` removes containers and networks but keeps volumes. `down -v` removes the project's volumes too, and the data with them.

## Why it matters
at: Data outlives containers by design.
Replace services freely and the data stays; the file lists everything the service owns; `down -v` is a clean slate.

## On your service
at: Find out where your service keeps its data in Compose.
List every volume and mount, say which data cannot be recreated, and find out who runs `down -v` and where.

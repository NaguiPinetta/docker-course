# Key points · 5.1 The container filesystem is ephemeral

## What this lesson covers
at: where a service's data goes when nothing else is set up
Why data written inside a container lives only as long as that container, which commands keep it, and how to find what a service writes.

## A hotel whiteboard
at: Think of the whiteboard in a hotel room
It survives your trip to dinner, but it is wiped when you check out, and the next guest gets a clean board.

## Writes land in the writable layer
at: Everything a program writes inside it goes into the
That layer belongs to one container and lives exactly as long as it. Ephemeral means short-lived, tied to one container.

## Where notes-api writes
at: The practice service keeps its notes in a small SQLite database
Its database is one file, /data/notes.db. With no mount at /data, docker diff shows it added to the writable layer.

## Stop keeps it, remove loses it
at: the same container runs again with the same writable layer
A stop and start, or a restart, keeps the data. Removing the container and running a new one starts from the clean image.

## Containers get replaced all the time
at: The second case happens far more often than people expect
Every update means a new container, and tools such as Compose or a platform replace containers when settings or machines change.

## Mounts give data another home
at: Docker can put a different piece of storage at a path
The program sees an ordinary folder, but its writes go to that storage instead of the writable layer.

## Three kinds of mount
at: storage that Docker creates and manages, which outlives any container
Volumes are managed by Docker, bind mounts share a host folder, tmpfs mounts live in memory. An empty Mounts list means everything goes to the writable layer.

## Other costs of the writable layer
at: Writes go through Docker's storage driver, which is slower
Write-heavy work is slower there than in a volume, and no backup tool looks inside Docker's own storage.

## Why it matters
at: A service that keeps data in its writable layer loses it
State kept in the container is lost at the first update. Once state lives elsewhere, containers can be replaced freely.

## On your service
at: Find out where your service keeps its state today
Read its mounts with docker inspect, see what it writes with docker diff, and look for data paths in the Dockerfile and settings.

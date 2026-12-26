# Key points · 5.2 Volumes

## What this lesson covers
at: what a named volume is and where Docker keeps it
Named volumes: how to mount them, why they outlive containers, the volume commands, and who owns a new volume.

## A storage unit between flats
at: Think of a storage unit you rent while you move between flats
The flat is temporary; the boxes in the unit are not, and they come with you to the next flat.

## A volume outlives its container
at: storage that Docker creates, names and looks after, separate from any container
Writes under the mounted path go into the volume. Remove the container and the volume stays, ready for the next one.

## Where a volume lives
at: Docker keeps volumes in its own storage area
Under /var/lib/docker/volumes, which on Docker Desktop is inside its Linux virtual machine. You reach the files through a container, and they are fast everywhere.

## -v or --mount
at: Both lines below mount the volume
-v name:/data is short and common; --mount type=volume,source=...,target=... spells everything out. A path instead of a name means a bind mount.

## A typo makes a new, empty volume
at: With both forms, Docker quietly creates a volume that does not exist yet
A mistyped name starts the service with no data and no error. Create volumes on purpose and check the names.

## The volume commands
at: makes one (add
docker volume create, ls, inspect and rm. Removing a volume deletes its data, and Docker refuses while any container, even a stopped one, uses it.

## Who owns a new volume
at: When an empty volume is first mounted at a path that already exists in the image
Docker copies that path's files and owner into it. A path the image lacks gives a root-owned volume the app user cannot write.

## Anonymous volumes
at: A Dockerfile can say
A VOLUME line gives every run without its own mount a randomly named volume. It survives docker rm but is hard to tell apart. Use named volumes.

## Why it matters
at: With the database in a volume, replacing the container for a new image loses nothing
Named volumes are easy to find and back up, and most volume problems are a user that cannot write to a root-owned volume.

## On your service
at: Look at the volumes around your service. These commands only read.
List the volumes, read the container's mounts, and check whether the image creates the data folder for the right user.

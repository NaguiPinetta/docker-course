# Key points · 8.3 Working with volumes

## What this lesson covers
at: commands: create, ls, inspect, rm, prune
The volume commands, finding unused volumes, anonymous volumes, and what each prune removes.

## A locker with data in it
at: A volume is a locker in the building's storage room
The locker is cheap, but what is inside may exist nowhere else. Deleting a volume deletes data.

## Slow down on the removing commands
at: That is why the volume commands are the ones
Listing is free. Removing is not. Go slowly on volumes.

## The commands
at: makes a volume (add
create makes one, ls lists, inspect shows driver, labels and place, rm removes.

## Labels at creation
at: A label is a key and a value attached when
A label cannot be changed afterwards, so add it when you create the volume. Then filter on it.

## Unused volumes
at: lists volumes that no container, running or stopped, uses
--filter dangling=true lists unused volumes. That is the preview for a cleanup.

## In use means protected
at: of a volume a container uses is refused
Docker refuses to remove a volume that any container uses, even a stopped one.

## Named and anonymous
at: A named volume is one you made on purpose
An anonymous volume has a random 64-character name. Your label goes on the container, not on that volume, so a label filter never finds it.

## What prune removes
at: Which volumes does a prune remove?
Measured on Docker 29.8: plain prune removes only unused anonymous volumes, with -a also unused named ones. Volumes in use stay.

## Anonymous leftovers
at: Because an anonymous volume has no label of yours
A filtered prune cannot remove it. Remove its container with -v. Older versions pruned named volumes too: check --help.

## List, read, then prune
at: The safe routine is the same as before
Without a filter, prune removes unused volumes of anyone, and nothing can rebuild them.

## Why it matters
at: An image can be rebuilt; a volume's content usually cannot
A mistake costs data. Labels make a cleanup possible, and anonymous volumes pile up unless containers go with -v.

## On your service
at: Look, do not remove.
List your volumes, find the unused ones, and ask who owns the data and where its backup is before removing any.

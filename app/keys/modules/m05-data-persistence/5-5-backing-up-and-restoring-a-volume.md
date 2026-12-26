# Key points · 5.5 Backing up and restoring a volume

## What this lesson covers
at: backing up a volume with a throwaway container that packs it into a
Back up a volume to a tar file with a throwaway container, restore it into a new volume, keep owners, and know what makes a backup real.

## A copy someone has tried
at: A careful shop owner photocopies the order book every evening
A copy kept elsewhere is only worth something once someone has run the shop from it.

## The throwaway-container trick
at: It lives in Docker's own storage area, and Docker itself has no backup command for it
Start a --rm container from a small image with tar, mount the volume read-only and a folder of your computer, and pack the volume into that folder.

## What tar does
at: packs a folder into one archive file and keeps names, owners, permissions and times
tar cf creates an archive, tar tvf lists one, tar xf unpacks it into a folder.

## The backup in one command
at: Put together, the backup of the practice volume is one command
One docker run mounts the volume at /from read-only and the backup folder at /backup, and runs tar cf.

## Restore into a new volume
at: is the same in reverse: create a new, empty volume
Unpack with tar xf. Owners come back, so the app user can still write. Check the new volume before switching the service over.

## Stop the writers first
at: A file copied while a program writes to it can be half old and half new
Stop the containers that use the volume before copying. For a database, use its own dump tool, such as pg_dump for PostgreSQL.

## List the archive every time
at: A typo in the volume name does not fail
Docker creates an empty volume and you back up nothing. The listing shows it at once.

## When a backup is real
at: a restore has been tested, recently, into a fresh volume
Tested restores, a copy on another machine, a schedule someone watches, and the same protection as the data. The same commands move a volume between machines.

## Why it matters
at: A volume survives every update, but a broken disk
Volumes still die with disks or a wrong delete. Test restores on a quiet day; the trick also copies volumes and seeds test data.

## On your service
at: Find out how your service's data is backed up today
For each volume or folder that holds data, ask where the copy lives and when a restore was last tested. Never back up or restore shared data alone.

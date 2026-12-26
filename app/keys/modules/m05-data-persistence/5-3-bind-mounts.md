# Key points · 5.3 Bind mounts

## What this lesson covers
at: what a bind mount is (a folder or file of your computer shared into a container)
Bind mounts: the two forms, read-only mounts, their everyday uses, ownership and speed on Linux and Docker Desktop, and why not for production data.

## A folder on your own desk
at: A volume is a storage unit that Docker runs for you
With a bind mount the container reaches into your own folder. Both sides see the same files at the same moment.

## A host path inside the container
at: a bind mount makes a folder (or a single file) of the
Nothing is copied and Docker does not manage it. Whatever the image had at that path is hidden while the mount is there.

## -v creates, --mount refuses
at: They differ on a missing source
The source is a path; with -v a bare name would mean a volume. -v quietly creates a missing folder; --mount stops with an error, so a typo fails loudly.

## Read-only mounts
at: and nothing inside the container can change the files, not even root
Add :ro (or readonly with --mount) and nothing in the container can change the files, not even root.

## What bind mounts are good for
at: Mount the source folder over the code in the image
Code during development without rebuilds, configuration files mounted read-only, and results such as reports or backups you want on your computer.

## Who owns the files
at: Inside the container, a process reaches host files with its own numeric user ID
On Linux that ID is used as it is, so writes can fail or leave files you cannot delete. Docker Desktop hides this, so laptops and CI can differ.

## Slower on Docker Desktop
at: There, the files cross from your Mac or Windows disk
A file-sharing layer costs time per file: about 1.8 s against 0.3 s for 3,000 small files here. On Linux a bind mount is as fast as the disk.

## Not for production data
at: A bind mount ties the container to one path on one machine
The data depends on that machine's layout and owners and is easy to delete by accident. A named volume is the safer default.

## Why it matters
at: Changing code without rebuilding the image saves minutes
Bind mounts give fast feedback and config without rebuilds, and explain many works-on-my-Mac permission bugs.

## On your service
at: Look at how your team uses bind mounts. These steps only read.
Find every bind mount in scripts, docs and Compose files, note what it shares and whether it is read-only, and ask teammates on other systems.

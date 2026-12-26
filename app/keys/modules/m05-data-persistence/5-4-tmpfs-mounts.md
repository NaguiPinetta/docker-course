# Key points · 5.4 tmpfs mounts

## What this lesson covers
at: what a tmpfs mount is (a folder that lives only in memory)
Memory-only mounts with a size limit, what they are good for, who owns them, and how a read-only root filesystem uses volumes and tmpfs together.

## A sticky note
at: During a phone call you jot a number on a sticky note
Needed for a minute, by nobody else, and thrown away when you hang up.

## Files in memory only
at: It is a folder inside the container whose files live only in memory
Fast and leaves no trace on disk. The content is gone when the container stops, even if the same container starts again.

## Two forms, with a size
at: Both lines give the container a 16 MB tmpfs
--tmpfs /tmp:size=16m or --mount type=tmpfs with tmpfs-size.

## Always set a size
at: The files use memory, and they count toward the container's memory limit
Without a size a runaway program eats RAM; with one it gets No space left on device.

## What tmpfs is good for
at: Temporary files, unpacked uploads, a cache that is cheap to rebuild
Scratch space, data that should never touch a disk, and the writable bits of a read-only container. Never for anything needed after a restart.

## Who owns a new tmpfs
at: It belongs to root. At
Fine at /tmp, which keeps its open mode. For a non-root service elsewhere, add uid= and gid= (or mode=1777) to the options.

## A read-only root filesystem
at: makes the whole container filesystem read-only
The program cannot change its code or fill the writable layer. Only mounts stay writable.

## Volume plus tmpfs, nothing else
at: of such a container stays empty, which proves the container holds no state
A volume for kept data and a tmpfs for scratch make a read-only container workable. Without a tmpfs many programs break.

## Why it matters
at: Memory is fast, and nothing is left on disk
A read-only container shows every place it can write, and a sized tmpfs keeps a runaway program from hurting the host.

## On your service
at: Look at where your service writes outside its data folder
docker diff shows the paths that would need a mount before the service could run read-only. Try --read-only only on your own machine.

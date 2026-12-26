# Key points · 13.2 Read-only root filesystem

## What this lesson covers
at: why a container that cannot write to its own filesystem is harder to attack
Make the root read-only, find what the service writes with docker diff, and give back only those folders.

## The shop at night
at: Think of a shop at night
Lock the shelves and leave one slot for post.

## Take the writable layer away
at: A container's root filesystem is the shelves
read_only removes the writable layer: writes outside chosen places fail, even for root.

## Find what the service writes
at: Most programs write in fewer places than you would guess
Run it, use it, read docker diff. For the practice service it is one folder, the database.

## Volume or tmpfs
at: A **volume** (or bind mount) for data that must be kept
A volume for data that must survive; a tmpfs for scratch space that can vanish.

## Errors tell you
at: The practice service fails its health check because it cannot open its database
A forgotten folder shows as an error: a missing /tmp, or a database needing /run/postgresql. Add that one folder and retry.

## What read-only does not do
at: It does not protect the volume
The volume stays writable on purpose. Read-only limits what a break-in can leave behind.

## Why it matters
at: A web shell, a replaced binary or a changed settings file
Attackers cannot plant things, the writable list describes the service, and it is a short job.

## On your service
at: Run it normally, use it for a few minutes
Read docker diff, ask who owns each folder, and add folders one at a time.

# Key points · 13.4 Secrets at runtime

## What this lesson covers
at: the places an environment variable shows up
Environment variables leak in several places. Compose secrets give the container a file instead.

## A safe, not a note
at: Think of a hotel safe versus a note on the room door
An environment variable is the note on the door.

## Where a variable shows up
at: The usual way to give a container its database password
inspect, compose config, a shell and the process list all show it.

## Crash reports too
at: Many programs print their environment when they crash
Child processes inherit it and crash reports print it.

## A secret as a file
at: You name a file on your computer
Compose mounts the file read-only under /run/secrets, and the program reads it when it needs the value.

## The _FILE convention
at: Only the path is in the environment, never the value
Official images read POSTGRES_PASSWORD_FILE; do the same for your own service.

## What it protects
at: It does not hide the secret from root on the host
Inspect shows the mount, not the value. The file is still plain text on your disk: keep it out of Git.

## Who may read the file
at: On Linux, a bind-mounted file keeps its owner and mode
A host file owned by you with mode 600 may be unreadable for user 10001. Docker Desktop on a Mac can hide this.

## If a secret leaks
at: Removing the line from Git does not help
Replace the secret at its source, then update the file.

## Why it matters
at: The value is in one file, not in a config dump
Fewer leak places, and a service that reads a file can later read one from a secret manager.

## On your service
at: Search your Compose files for
Search for PASSWORD, TOKEN, SECRET and KEY in environment lines, and check history for a committed value.

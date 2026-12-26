# Key points · 7.2 Running as a non-root user

## What this lesson covers
at: what "root in a container" means and why it is a risk
Why a root process in a container is a risk, and how USER with a fixed ID and one writable folder limits the damage.

## Cleaner and master key
at: Think of a hotel. The cleaner has a key to the rooms on one floor.
A stolen cleaner's key opens one floor. A stolen master key opens the hotel. Root is the master key.

## Root is the default
at: In a Linux system the master key is the user called
Without a USER line the process runs as root, UID 0. Fenced in, but still root: it can change every file in the image.

## Two lines fix it
at: The fix is two lines.
Create a user, then switch to it with USER, as in the practice service's Dockerfile.

## A fixed number
at: Use a number, and make it fixed.
USER 10001 can be checked without a user list, and the same ID in every build keeps volume ownership working. It goes after the steps that need root, before CMD.

## Own one folder
at: Own one folder, not the code.
The service owns /data. The code stays owned by root, so an attacker in the process cannot rewrite it.

## What changes
at: What changes.
Low ports, volume ownership, and the user commands on Alpine all differ. Docker lets containers use port 80 as a normal user.

## It is a default, not a lock
at: Docker can override the image.
docker run --user 0 runs the same image as root. The image's USER is the safe default.

## Why it matters
at: A smaller blast radius.
A flaw gives the attacker an unprivileged user. Scanners and platforms expect it, files stay yours, and it costs two lines.

## On your service
at: Look at the image your service runs today.
Inspect the image's user, run id with --entrypoint id, and read the Dockerfile for USER and recursive chown.

## Questions for the team
at: Which UID do we run as, and is it written down in one place
Agree on one UID, write it down where Compose and the platform can read it, and find what writes outside the data folder.

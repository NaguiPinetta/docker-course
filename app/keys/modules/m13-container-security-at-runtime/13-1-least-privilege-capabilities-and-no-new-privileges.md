# Key points · 13.1 Least privilege: capabilities and no-new-privileges

## What this lesson covers
at: what a Linux capability is and why "root" is really a bundle of them
Root is a bundle of small powers called capabilities. Drop them all, add back only what a measured failure needs, and turn on no-new-privileges.

## One master key
at: Think of a building with one master key that opens every door
Hand out only the keys a job needs, not the master key.

## Capabilities split root
at: Linux used to work like the master key
The kernel splits root into about forty small keys. Without the key, even root hears "Operation not permitted".

## Fourteen by default
at: a trimmed set. You can count them from inside
Docker gives every container 14 capabilities. CapEff is what the process can use now; CapBnd is the most it could ever have.

## Drop all, add back one
at: The option `--cap-drop ALL`
Use cap_drop ALL, read what fails, and add back the single capability that step needs. That is least privilege.

## A normal user and setuid
at: as the second line of the Try it shows
A non-root user has no effective capabilities, but a setuid-root file can climb back up to the bounding set.

## Two settings close the door
at: empties the bounding set, so even a setuid-root program gets no capabilities
cap_drop ALL empties the bounding set; no-new-privileges stops any gain through setuid files. Use both.

## Options to avoid
at: gives the container almost every capability, access to the host
--privileged, --cap-add ALL, SYS_ADMIN and a mounted Docker socket undo everything. Find the one capability a tool needs instead.

## Why it matters
at: Most break-ins start with a flaw in the service
A bug does less harm, it costs one line each, and dropping everything shows what the container really uses.

## On your service
at: Search your repository for
Search for privileged and cap_add, read docker inspect, and look for setuid files. Each hit is a question.

# Key points · 1.4 Users, groups and file permissions

## What this lesson covers
at: users and groups as numbers (UID and GID)
UIDs, GIDs and root; reading and changing permissions; why containers run as root by default; a non-root user with a folder it may write.

## Key cards
at: Think of an office building with key cards
Every door says who may open it, and one caretaker's card opens all of them. Do not hand that card out because it is easy.

## Users and groups are numbers
at: Users and groups are numbers
A UID and GIDs, with names kept in /etc/passwd and /etc/group. id prints them.

## Root is UID 0
at: The **root** user may read, change and delete anything
Permission checks do not apply to root, and a container's main process is root unless the image says otherwise.

## Reading ls -l
at: starts each line with ten characters
The type, then read, write and execute for the owner, the group and everyone else. A dash means not allowed.

## Special folders
at: lets everyone write; the
/tmp is open to all, with a flag that stops people deleting each other's files.

## chmod and chown
at: changes the permissions
chmod sets permissions, by letter or number; chown sets owner and group. Only root may give files away, so do it before USER.

## A bare UID owns nothing
at: A UID needs no name, but it should have one
--user 10001 works without a passwd entry, but falls back to the root group and owns no folder, so writes fail.

## A real user and its folder
at: with a fixed ID and its own group
groupadd and useradd with fixed IDs, mkdir and chown the data folder, then USER. The code stays owned by root.

## Volumes follow the folder
at: Volumes follow the folder
An empty named volume copies the owner and contents of the image's folder the first time it is mounted.

## Why it matters
at: Least privilege limits the damage
A non-root service can do less harm; permission errors are the usual first surprise; owners are numbers everywhere.

## On your service
at: Find out who your service runs as
Look for USER, or the server's service account, and list the folders it writes. Agree before changing owners.

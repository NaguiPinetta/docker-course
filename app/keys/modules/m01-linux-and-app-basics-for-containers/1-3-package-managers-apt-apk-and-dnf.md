# Key points · 1.3 Package managers: apt, apk and dnf

## What this lesson covers
at: what a package and a package manager are
apt, apk and dnf: which images use which, why package names differ, and how to install a tool in a Dockerfile without leaving the package lists behind.

## An app store for Linux
at: Think of a phone's app store
Name the program; the store fetches it from a trusted place with everything it needs.

## Packages and repositories
at: is one program (or library) in an archive
A package manager downloads packages and their dependencies from a repository, using the repository's index of what is on offer.

## Three families
at: Which one an image uses depends on the Linux distribution
apt for Debian and Ubuntu, apk for Alpine, dnf for Fedora and the Red Hat family.

## Know your family
at: says which distribution you are in
cat /etc/os-release tells you. Use apt-get, not apt, in scripts.

## Names differ
at: Same tool, different names
The SQLite tool is sqlite3 on Debian and sqlite on Alpine and Fedora. Copied lines from another family fail with "unable to locate package".

## No index in slim images
at: Slim images ship without an index
Run apt-get update before installing. apk add --no-cache keeps nothing; dnf clean all removes dnf's metadata.

## One RUN, cleaned in the same step
at: Installing in a Dockerfile: one RUN, cleaned in the same step
A file saved in one layer stays in the image. Update, install and remove the lists in a single RUN.

## The flags
at: answers "yes" to the install question
-y because no one can type yes; --no-install-recommends installs only what is needed.

## Separate lines go stale
at: Separate lines go stale
A cached update line leaves later installs working from an old index. Joined, both are always equally fresh.

## Why it matters
at: Your service may need more than its code
Services need system packages, copied lines break across families, and careless installs make big images.

## On your service
at: Find out what your service installs beyond its code
List every install line and what it is for, check the cleanup, and find the base image's family.

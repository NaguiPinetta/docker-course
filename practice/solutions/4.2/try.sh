#!/usr/bin/env bash
# Lesson 4.2 Try it, as the tests run it: save the digest of postgres:19-trixie and run the pinned image once.
# Run from the practice root (the folder that holds images/). Needs postgres:19-trixie pulled; pulls nothing.
set -eu
cd images
docker image inspect --format '{{index .RepoDigests 0}}' postgres:19-trixie > digest.txt
docker run --rm --label course=docker --network none "$(cat digest.txt)" postgres --version > version.txt

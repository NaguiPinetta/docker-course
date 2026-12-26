#!/usr/bin/env bash
# Lesson 7.4 Try it, as the tests run it: put the local image's digest into the Dockerfile and use the pinned
# requirements file. Runs in the practice root (the folder that holds pinning/).
set -eu
cd pinning
digest="$(docker image inspect --format '{{index .RepoDigests 0}}' python:3.15-slim-trixie)"
sed -i.bak "s|^FROM .*|FROM python:3.15-slim-trixie@${digest#*@}|" Dockerfile && rm Dockerfile.bak
cp "$COURSE/practice/solutions/7.4/requirements.txt" requirements.txt

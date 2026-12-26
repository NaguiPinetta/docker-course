#!/usr/bin/env bash
# Lesson 6.1: notes-api with a Dockerfile that has only the base image. You write the rest.
. "$(dirname "$0")/lib.sh"
new_practice_dir first
cat > Dockerfile <<'DOCKERFILE'
# Lesson 6.1: finish this Dockerfile. It has the base image; the lesson adds the rest.
FROM python:3.15-slim-trixie
DOCKERFILE
done_msg

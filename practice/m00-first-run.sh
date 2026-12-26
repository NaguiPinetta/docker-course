#!/usr/bin/env bash
# Lesson 0.6: notes-api with a first, simple Dockerfile, ready to build and run.
. "$(dirname "$0")/lib.sh"
new_practice_dir first-run
cat > Dockerfile <<'DOCKERFILE'
# The base image: Python on Debian, pinned to a version tag.
FROM python:3.15-slim-trixie
# Marks the image as course work, so Module 8 can clean up without touching anything else.
LABEL course=docker
WORKDIR /srv
COPY . .
RUN python tools/build_index.py
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
done_msg

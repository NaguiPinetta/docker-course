#!/usr/bin/env bash
# Lesson 7.4: notes-api with a base image pinned to a tag only, and a requirements file with loose versions.
# The service itself needs no packages; requirements.txt stands in for the file your own service has.
. "$(dirname "$0")/lib.sh"
new_practice_dir pinning
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
cat > requirements.txt <<'REQ'
# What a Python service installs with: pip install -r requirements.txt
# These lines are loose: every build may pick a different version.
requests
REQ
cat > .dockerignore <<'IGNORE'
.git
**/__pycache__
index/
data/
IGNORE
done_msg

#!/usr/bin/env bash
# Lesson 6.2: notes-api with a working Dockerfile that has no settings, labels or non-root user yet, and a small
# tar file for the COPY and ADD experiment.
. "$(dirname "$0")/lib.sh"
new_practice_dir instructions
tar -cf sample.tar README.md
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
cat > .dockerignore <<'IGNORE'
.git
**/__pycache__
index/
data/
IGNORE
done_msg

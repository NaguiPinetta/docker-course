#!/usr/bin/env bash
# Module 2: notes-api in ~/docker-practice/hood, a folder for the module's experiments and the answers you save.
# Its Dockerfile works but has a wasteful layer on purpose: a big download in one step, deleted in the next
# (Lesson 2.4).
. "$(dirname "$0")/lib.sh"
new_practice_dir hood
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY . .
RUN python tools/build_index.py
RUN head -c 50000000 /dev/urandom > /tmp/download.bin
RUN rm /tmp/download.bin
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
cat > .dockerignore <<'IGNORE'
.git
**/__pycache__
index/
data/
*.txt
IGNORE
done_msg

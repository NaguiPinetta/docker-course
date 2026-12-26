#!/usr/bin/env bash
# Lesson 6.4: notes-api with a Dockerfile that works but rebuilds the slow index step on every code change.
. "$(dirname "$0")/lib.sh"
new_practice_dir caching
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY . .
RUN python tools/build_index.py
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

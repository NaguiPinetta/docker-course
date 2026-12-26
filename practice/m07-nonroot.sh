#!/usr/bin/env bash
# Lesson 7.2: notes-api whose Dockerfile never says which user to run as, so the service runs as root.
. "$(dirname "$0")/lib.sh"
new_practice_dir nonroot
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
RUN mkdir /data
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

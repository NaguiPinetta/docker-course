#!/usr/bin/env bash
# Lesson 6.5: notes-api with a single-stage Dockerfile: the index builder and its seed data stay in the image.
. "$(dirname "$0")/lib.sh"
new_practice_dir stages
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

#!/usr/bin/env bash
# Module 5: notes-api in ~/docker-practice/persist, for the module's data experiments and the answers you save.
# The Dockerfile is the one Lesson 1.4 ended with: a non-root app user (UID 10001) that owns /data, where the
# service keeps its SQLite database. It declares no VOLUME, so where the data goes is up to how you run it.
. "$(dirname "$0")/lib.sh"
new_practice_dir persist
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
RUN groupadd --gid 10001 app \
 && useradd --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app \
 && mkdir /data \
 && chown app:app /data
USER 10001
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
cat > .dockerignore <<'IGNORE'
.git
**/__pycache__
index/
data/
host-data/
backup/
*.txt
*.json
IGNORE
done_msg

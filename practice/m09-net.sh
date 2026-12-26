#!/usr/bin/env bash
# Module 9 (Lessons 9.1 to 9.4): notes-api in ~/docker-practice/net, for the module's networking experiments and the
# output you save. The Dockerfile is the one Lesson 1.4 ended with: a non-root app user (UID 10001) that owns /data.
# Every object a lesson creates is named dk-m09-... and carries the label course=docker.
. "$(dirname "$0")/lib.sh"
new_practice_dir net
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
*.txt
*.json
*.sh
IGNORE
done_msg

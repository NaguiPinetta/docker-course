#!/usr/bin/env bash
# Lesson 7.5: notes-api, built as it is, ready to be scanned. Dockerfile is the course's own non-root one.
. "$(dirname "$0")/lib.sh"
new_practice_dir scan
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
*.tar
report.json
IGNORE
done_msg

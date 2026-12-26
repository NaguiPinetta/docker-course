#!/usr/bin/env bash
# Lesson 6.6: notes-api whose CMD is in shell form, so docker stop cannot reach the service.
. "$(dirname "$0")/lib.sh"
new_practice_dir signals
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
EXPOSE 8080
CMD python app/server.py
DOCKERFILE
cat > .dockerignore <<'IGNORE'
.git
**/__pycache__
index/
data/
*.txt
IGNORE
done_msg

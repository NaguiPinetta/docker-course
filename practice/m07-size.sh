#!/usr/bin/env bash
# Lesson 7.1: notes-api whose build downloads a tool, uses it, and deletes it in a later step. The file is
# gone from the running container but still sits in a lower layer, so the image carries it.
. "$(dirname "$0")/lib.sh"
new_practice_dir size
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
# Stands in for a download (a compiler, a package list): 40 MB of random bytes that cannot be compressed.
RUN head -c 40000000 /dev/urandom > /tmp/toolbox.bin
RUN python tools/build_index.py
RUN rm /tmp/toolbox.bin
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

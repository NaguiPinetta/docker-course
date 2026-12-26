#!/usr/bin/env bash
# Module 12: notes-api in ~/docker-practice/registry, ready for the registry lessons 12.1 to 12.5. The folder
# holds the Dockerfile (non-root, base image pinned by tag), Dockerfile.cross (the same service built so that no
# step has to run on a foreign processor: Lesson 12.4), a .dockerignore, and out/, where the lessons save the
# output of their commands. The lessons push only to a registry container you start yourself on
# 127.0.0.1:4530; nothing is ever pushed to Docker Hub or any other outside registry.
. "$(dirname "$0")/lib.sh"
new_practice_dir registry
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
# A user that is not root, with a data folder it owns (Lesson 1.4).
RUN groupadd --gid 10001 app \
 && useradd --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app \
 && mkdir /data \
 && chown app:app /data
USER 10001
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
cat > Dockerfile.cross <<'DOCKERFILE'
# This stage runs on the computer that builds, whatever platform the image is for, so it is never emulated.
FROM --platform=$BUILDPLATFORM python:3.15-slim-trixie AS prep
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py && mkdir /data

# One copy of this stage is built for each platform. It has no RUN, so nothing runs on a foreign processor.
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY --from=prep /srv/index/ index/
COPY --from=prep /srv/seed/ seed/
COPY --from=prep --chown=10001:10001 /data /data
COPY app/ app/
USER 10001
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
cat > .dockerignore <<'IGNORE'
.git
**/__pycache__
index/
data/
out/
*.sh
*.txt
compose*.yaml
IGNORE
mkdir out
done_msg

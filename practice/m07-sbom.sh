#!/usr/bin/env bash
# Lesson 7.6: notes-api with the course's non-root Dockerfile, ready to build with an SBOM and provenance.
. "$(dirname "$0")/lib.sh"
new_practice_dir sbom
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
cat > Dockerfile.tiny <<'DOCKERFILE'
# A one-file image, used only to look at what provenance records about build arguments.
FROM scratch
ARG DEMO=none
COPY README.md /
DOCKERFILE
cat > .dockerignore <<'IGNORE'
.git
**/__pycache__
index/
data/
out/
*.tar
*.json
*.txt
IGNORE
done_msg

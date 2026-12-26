#!/usr/bin/env bash
# Lesson 1.4: notes-api switched to a non-root user ID, but nobody gave that user a folder it may write to.
. "$(dirname "$0")/lib.sh"
new_practice_dir users
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
USER 10001
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
done_msg

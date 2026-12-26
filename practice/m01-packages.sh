#!/usr/bin/env bash
# Lesson 1.3: notes-api with the sqlite3 command-line tool installed the careless way: a separate apt-get update,
# recommended extras, and the package lists left in the image.
. "$(dirname "$0")/lib.sh"
new_practice_dir packages
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
RUN apt-get update
RUN apt-get install -y sqlite3
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
done_msg

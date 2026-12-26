#!/usr/bin/env bash
# Lesson 6.3: notes-api in a folder with things that must not go into an image: a fake .env file, a 20 MB scratch
# file and a fake .git folder. The Dockerfile copies the whole folder and there is no .dockerignore yet.
. "$(dirname "$0")/lib.sh"
new_practice_dir context
printf 'API_TOKEN=example-not-a-secret\n' > .env
mkdir -p scratch .git
head -c 20000000 /dev/zero > scratch/dump.bin
echo 'ref: refs/heads/main' > .git/HEAD
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY . .
RUN python tools/build_index.py
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
done_msg

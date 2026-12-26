#!/usr/bin/env bash
# Lesson 10.3 Try it, as the tests run it. Run from the practice root (the folder that holds compose/).
# Uses a throwaway Compose project dk-m10-test-<pid> and image dk-m10-test-<pid>:compose, host ports 4510 to 4513
# on 127.0.0.1 only, a fake database password, and removes everything it starts (down -v, then the image).
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cd compose
proj="dk-m10-test-$$"; img="dk-m10-test-$$:compose"
dc() { docker compose --progress plain -p "$proj" "$@"; }
put() { sed "s|dockercourse/notes-api:compose|$img|" "$1" > compose.yaml; }
ready() { for _ in $(seq 1 60); do curl -fs "http://127.0.0.1:${1:-4510}/health" >/dev/null 2>&1 && return 0; sleep 0.5; done; echo "api did not answer" >&2; return 1; }
trap 'dc down -v >/dev/null 2>&1 || true; docker image rm "$img" >/dev/null 2>&1 || true' EXIT
mkdir -p out
cp db.env.example db.env
put "$here/compose.yaml"
dc up -d >/dev/null 2>&1
ready
curl -s -X POST -H 'Content-Type: application/json' -d '{"text":"survives down"}' http://127.0.0.1:4510/notes > out/3-post.txt
for _ in $(seq 1 60); do dc exec -T db pg_isready -q -h 127.0.0.1 >/dev/null 2>&1 && break; sleep 0.5; done
dc exec -T api python -c "import socket; socket.create_connection(('db', 5432), timeout=2); print('db reachable')" > out/3-dns.txt
docker volume ls --filter label=course=docker --filter "label=com.docker.compose.project=$proj" --format '{{.Name}}' > out/3-volumes.txt
docker network ls --filter label=course=docker --filter "label=com.docker.compose.project=$proj" --format '{{.Name}}' > out/3-networks.txt
dc down >/dev/null 2>&1
dc up -d >/dev/null 2>&1
ready
curl -s http://127.0.0.1:4510/notes > out/3-after-down.txt
dc down -v >/dev/null 2>&1
docker volume ls -q --filter "label=com.docker.compose.project=$proj" > out/3-after-v.txt

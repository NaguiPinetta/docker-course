#!/usr/bin/env bash
# Lesson 10.6 Try it, as the tests run it. Run from the practice root (the folder that holds compose/).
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
dc up -d --wait >/dev/null 2>&1
docker compose ls --filter "name=$proj" > out/6-ls.txt
dc logs --tail 3 api > out/6-logs.txt
dc exec -T api python --version > out/6-exec.txt
echo "# a small change" >> app/server.py
dc up -d --build --wait api > out/6-rebuild.txt 2>&1
dc stop >/dev/null 2>&1
dc ps -a --format '{{.Service}} {{.Status}}' > out/6-stopped.txt
dc down -v >/dev/null 2>&1
docker ps -a -q --filter "label=com.docker.compose.project=$proj" | wc -l | tr -d ' ' > out/6-left.txt

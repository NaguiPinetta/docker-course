#!/usr/bin/env bash
# Lesson 10.1 Try it, as the tests run it. Run from the practice root (the folder that holds compose/).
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
put "$here/compose.yaml"
dc config --quiet
dc config > out/1-config.txt
dc up -d --build >/dev/null 2>&1
dc ps > out/1-ps.txt
ready
curl -s http://127.0.0.1:4510/health > out/1-health.txt
docker ps --filter "label=com.docker.compose.project=$proj" --format '{{.Names}} {{.Label "course"}}' > out/1-labels.txt
dc down >/dev/null 2>&1

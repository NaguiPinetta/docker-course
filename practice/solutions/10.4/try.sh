#!/usr/bin/env bash
# Lesson 10.4 Try it, as the tests run it. Run from the practice root (the folder that holds compose/).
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
sed "s|dockercourse/notes-api:compose|$img|" "$here/plain.yaml" > compose.yaml
dc up -d > out/4-plain.txt 2>&1
dc ps --format '{{.Service}} {{.Status}}' > out/4-plain-ps.txt
dc down >/dev/null 2>&1
put "$here/compose.yaml"
dc up -d --wait > out/4-up.txt 2>&1
dc ps --format '{{.Service}} {{.Status}}' > out/4-ps.txt
dc config > out/4-config.txt

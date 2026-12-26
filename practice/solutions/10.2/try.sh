#!/usr/bin/env bash
# Lesson 10.2 Try it, as the tests run it. Run from the practice root (the folder that holds compose/).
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
dc config > out/2-config.txt
NOTES_PORT=4512 dc config | grep 'published' > out/2-port.txt
dc up -d >/dev/null 2>&1
sleep 6
dc ps > out/2-ps.txt
dc exec -T db psql -U notes -d notes -At -c 'SELECT current_user, current_database()' > out/2-psql.txt
grep -c PASSWORD compose.yaml > out/2-grep.txt || true
dc down >/dev/null 2>&1

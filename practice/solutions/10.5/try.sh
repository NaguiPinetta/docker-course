#!/usr/bin/env bash
# Lesson 10.5 Try it, as the tests run it. Run from the practice root (the folder that holds compose/).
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
sed "s|dockercourse/notes-api:compose|$img|" "$here/compose.yaml" | sed '/^  dbclient:/,/^        condition: service_healthy$/d' > compose.yaml
dc config --services > out/5-services-before.txt
put "$here/compose.yaml"
dc config --services > out/5-services-default.txt
dc --profile tools config --services > out/5-services-tools.txt
dc up -d --wait >/dev/null 2>&1
dc --profile tools run --rm -T dbclient > out/5-client.txt 2>/dev/null
cp "$here/dev.override.yaml" compose.override.yaml
dc config > out/5-merged.txt
mv compose.override.yaml dev.override.yaml
dc config | grep -c published > out/5-plain-count.txt || true
dc -f compose.yaml -f dev.override.yaml config | grep -c published > out/5-f-count.txt || true

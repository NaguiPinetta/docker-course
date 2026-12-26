#!/usr/bin/env bash
# Lesson 8.2 Try it, as the tests run it: a running container, a container that exits 0 and one that exits 3,
# the listings that find them, docker cp, and the refusal to remove an image a container still uses.
# Run from the practice root. Everything is labelled practice=m08-test-<pid> and named dk-m08-test-<pid>-*.
set -eu
cd cli
n="dk-m08-test-$$"; lab="practice=m08-test-$$"
trap 'docker container rm -f "$n-web" "$n-once" "$n-failed" >/dev/null 2>&1 || true; docker image rm "$n:2" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker --label "$lab" -t "$n:2" . >/dev/null
docker run -d --label course=docker --label "$lab" --name "$n-web" "$n:2" >/dev/null
docker run --label course=docker --label "$lab" --name "$n-once" "$n:2" python -c 'print("done")' >/dev/null
docker run --label course=docker --label "$lab" --name "$n-failed" "$n:2" python -c 'raise SystemExit(3)' >/dev/null 2>&1 || true
docker container ls -a --filter label=course=docker --filter "label=$lab" --format 'table {{.Names}}\t{{.Status}}' > containers.txt
docker container ls -a --filter label=course=docker --filter "label=$lab" --filter exited=3 --format '{{.Names}}' > failed.txt
docker container cp "$n-web:/srv/seed/notes.json" seed-copy.json
docker container stop "$n-web" >/dev/null
docker image rm "$n:2" > image-rm.txt 2>&1 || true
docker container rm "$n-web" "$n-once" "$n-failed" >/dev/null
docker container ls -a --filter label=course=docker --filter "label=$lab" --format 'table {{.Names}}\t{{.Status}}' > containers-after.txt

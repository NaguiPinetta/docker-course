#!/usr/bin/env bash
# Lesson 8.3 Try it, as the tests run it: a volume in use and a volume nobody uses, an anonymous volume, the
# refusal to remove a volume in use, and what a filtered volume prune removes with and without -a.
# Run from the practice root. Everything is labelled practice=m08-test-<pid> and named dk-m08-test-<pid>-*.
set -eu
cd cli
n="dk-m08-test-$$"; lab="practice=m08-test-$$"
trap 'docker container rm -fv "$n-db" "$n-anon" >/dev/null 2>&1 || true; docker volume rm "$n-keep" "$n-spare" >/dev/null 2>&1 || true; docker image rm "$n:2" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker --label "$lab" -t "$n:2" . >/dev/null
docker volume create --label course=docker --label "$lab" "$n-keep" >/dev/null
docker volume create --label course=docker --label "$lab" "$n-spare" >/dev/null
docker run -d --label course=docker --label "$lab" --name "$n-db" -v "$n-keep":/data "$n:2" >/dev/null
docker volume ls --filter label=course=docker --filter "label=$lab" > volumes.txt
docker volume ls --filter dangling=true --filter label=course=docker --filter "label=$lab" > unused.txt
docker volume rm "$n-keep" > volume-rm.txt 2>&1 || true
docker run -d --label course=docker --label "$lab" --name "$n-anon" -v /data "$n:2" >/dev/null
v=$(docker container inspect --format '{{range .Mounts}}{{.Name}}{{end}}' "$n-anon")
docker volume inspect --format '{{json .Labels}}' "$v" > anon-labels.txt
docker volume prune --filter label=course=docker --filter "label=$lab" -f > prune-default.txt
docker volume prune -a --filter label=course=docker --filter "label=$lab" -f > prune-all.txt
docker container rm -fv "$n-anon" >/dev/null
docker volume ls --quiet --filter "name=$v" | wc -l | tr -d ' ' > anon-gone.txt

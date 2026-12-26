#!/usr/bin/env bash
# Lesson 8.4 Try it, as the tests run it: a network with two containers on it, a request by name, the refusal to
# remove a network in use, disconnect, and a filtered network prune. Run from the practice root. Everything is
# labelled practice=m08-test-<pid> and named dk-m08-test-<pid>-*.
set -eu
cd cli
n="dk-m08-test-$$"; lab="practice=m08-test-$$"
trap 'docker container rm -f "$n-a" "$n-b" >/dev/null 2>&1 || true; docker network rm "$n-net" >/dev/null 2>&1 || true; docker image rm "$n:2" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker --label "$lab" -t "$n:2" . >/dev/null
docker network create --label course=docker --label "$lab" "$n-net" >/dev/null
docker network ls --filter label=course=docker --filter "label=$lab" > networks.txt
docker run -d --label course=docker --label "$lab" --name "$n-a" --network "$n-net" "$n:2" >/dev/null
docker run -d --label course=docker --label "$lab" --name "$n-b" --network "$n-net" "$n:2" >/dev/null
docker network inspect --format '{{range .Containers}}{{.Name}} {{end}}' "$n-net" > members.txt
for i in $(seq 1 40); do docker logs "$n-b" 2>&1 | grep -q listening && break; sleep 0.25; done
docker exec "$n-a" python -c "import urllib.request as u; print(u.urlopen('http://$n-b:8080/health').read().decode())" > reach.txt
docker network rm "$n-net" > network-rm.txt 2>&1 || true
docker network disconnect "$n-net" "$n-b"
docker network inspect --format '{{range .Containers}}{{.Name}} {{end}}' "$n-net" > members-after.txt
docker container rm -f "$n-a" "$n-b" >/dev/null
docker network prune --filter label=course=docker --filter "label=$lab" -f > network-prune.txt

#!/usr/bin/env bash
# Lesson 9.4 Try it, as the tests run it: a small web server on the host (127.0.0.1:4504, started and stopped here),
# a container that fails to reach it as localhost, reaches it as host.docker.internal (built in on Docker Desktop,
# --add-host on Linux), and a container that reaches another container by name through an environment variable.
# Run from the practice root.
set -eu
cd net
n="dk-m09-test-$$"; L="course=docker"
node -e "require('http').createServer((q, r) => r.end('hello from the host\n')).listen(4504, '127.0.0.1')" &
hostpid=$!
trap 'kill "$hostpid" >/dev/null 2>&1 || true; docker container rm -f "$n-api" >/dev/null 2>&1 || true; docker network rm "$n-net" >/dev/null 2>&1 || true; docker image rm "$n:1" >/dev/null 2>&1 || true' EXIT
ready() { for i in $(seq 1 60); do docker logs "$1" 2>&1 | grep -q listening && return 0; sleep 0.25; done; return 1; }
for i in $(seq 1 40); do curl -s http://127.0.0.1:4504 > host-ok.txt 2>/dev/null && break; sleep 0.25; done
client() { docker run --rm --label "$L" "$@"; }
client alpine:3.22 wget -qO- -T 3 http://127.0.0.1:4504 > localhost.txt 2>&1 || true
client alpine:3.22 wget -qO- -T 3 http://host.docker.internal:4504 > via-host.txt
client --add-host host.docker.internal:host-gateway alpine:3.22 wget -qO- -T 3 http://host.docker.internal:4504 > add-host.txt
docker build -q --label "$L" -t "$n:1" . >/dev/null
docker network create --label "$L" "$n-net" >/dev/null
docker run -d --label "$L" --name "$n-api" --network "$n-net" --network-alias notes "$n:1" >/dev/null
ready "$n-api"
client --network "$n-net" -e NOTES_URL=http://notes:8080 alpine:3.22 sh -c 'wget -qO- "$NOTES_URL/health"' > via-name.txt

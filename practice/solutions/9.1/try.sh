#!/usr/bin/env bash
# Lesson 9.1 Try it, as the tests run it: a container nothing is published for, its address on the default bridge,
# a request from the host that fails, a request from another container by address, then the same service published
# on 127.0.0.1:4500 and a second container that wants the same port. Run from the practice root.
set -eu
cd net
n="dk-m09-test-$$"; L="course=docker"
trap 'docker container rm -f "$n-web" "$n-web2" >/dev/null 2>&1 || true; docker image rm "$n:1" >/dev/null 2>&1 || true' EXIT
ready() { for i in $(seq 1 60); do docker logs "$1" 2>&1 | grep -q listening && return 0; sleep 0.25; done; return 1; }
docker build -q --label "$L" -t "$n:1" . >/dev/null
docker run -d --label "$L" --name "$n-web" "$n:1" >/dev/null
ready "$n-web"
docker inspect --format '{{.NetworkSettings.Networks.bridge.IPAddress}}' "$n-web" > ip.txt
rc=0; curl -sS --max-time 3 http://127.0.0.1:4500/health > before.txt 2>&1 || rc=$?
echo "exit $rc" >> before.txt
docker run --rm --label "$L" alpine:3.22 wget -qO- -T 3 "http://$(cat ip.txt):8080/health" > by-ip.txt
docker container rm -f "$n-web" >/dev/null
docker run -d --label "$L" --name "$n-web" -p 127.0.0.1:4500:8080 "$n:1" >/dev/null
ready "$n-web"
curl -sS --max-time 3 http://127.0.0.1:4500/health > after.txt
docker port "$n-web" > port.txt
docker run -d --label "$L" --name "$n-web2" -p 127.0.0.1:4500:8080 "$n:1" > clash.txt 2>&1 || true

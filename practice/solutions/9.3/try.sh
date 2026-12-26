#!/usr/bin/env bash
# Lesson 9.3 Try it, as the tests run it: the none network (only loopback, the service still runs, -p publishes
# nothing) and the host network (the container shares the network of the machine Docker runs on). Ports 4502 and
# 4503 on 127.0.0.1. The host-network container is removed straight away. Run from the practice root.
set -eu
cd net
n="dk-m09-test-$$"; L="course=docker"
trap 'docker container rm -f "$n-batch" "$n-batch2" "$n-host" >/dev/null 2>&1 || true; docker image rm "$n:1" >/dev/null 2>&1 || true' EXIT
ready() { for i in $(seq 1 60); do docker logs "$1" 2>&1 | grep -q listening && return 0; sleep 0.25; done; return 1; }
docker build -q --label "$L" -t "$n:1" . >/dev/null
docker run --rm --label "$L" --network none alpine:3.22 ip -o -4 addr show > none-ip.txt
docker run -d --label "$L" --name "$n-batch" --network none "$n:1" >/dev/null
ready "$n-batch"
docker exec "$n-batch" python -c "import urllib.request as u; print(u.urlopen('http://127.0.0.1:8080/health').read().decode())" > none-inside.txt
docker inspect --format '{{.HostConfig.NetworkMode}}' "$n-batch" > none-mode.txt
docker run -d --label "$L" --name "$n-batch2" --network none -p 127.0.0.1:4502:8080 "$n:1" >/dev/null
ready "$n-batch2"
rc=0; curl -sS --max-time 3 http://127.0.0.1:4502/health > none-publish.txt 2>&1 || rc=$?
echo "exit $rc" >> none-publish.txt
docker run -d --label "$L" --name "$n-host" --network host -p 127.0.0.1:4503:8080 -e PORT=4503 "$n:1" > host-run.txt 2>&1
ready "$n-host"
docker inspect --format '{{.HostConfig.NetworkMode}}' "$n-host" > host-mode.txt
rc=0; curl -sS --max-time 3 http://127.0.0.1:4503/health > host-curl.txt 2>&1 || rc=$?
echo "exit $rc" >> host-curl.txt
docker run --rm --label "$L" --network host alpine:3.22 ip -o -4 addr show > host-ip.txt

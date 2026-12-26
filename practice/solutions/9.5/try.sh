#!/usr/bin/env bash
# Lesson 9.5 Try it, as the tests run it, in the folder made by practice/m09-debug.sh: the symptom, the ladder
# (ps and port, inside, who is listening), the one-line fix, and a second fault (wrong container port). Ports 4506
# and 4507 on 127.0.0.1. Run from the practice root; it edits debug/app/server.py, as the learner does.
set -eu
cd debug
n="dk-m09-test-$$"; L="course=docker"
trap 'docker container rm -f "$n-svc" >/dev/null 2>&1 || true; docker image rm "$n:1" "$n:2" >/dev/null 2>&1 || true' EXIT
ready() { for i in $(seq 1 60); do docker logs "$1" 2>&1 | grep -q listening && return 0; sleep 0.25; done; return 1; }
sidecar() { docker run --rm --label "$L" --network "container:$n-svc" alpine:3.22 "$@"; }
docker build -q --label "$L" -t "$n:1" . >/dev/null
docker run -d --label "$L" --name "$n-svc" -p 127.0.0.1:4506:8080 "$n:1" >/dev/null
ready "$n-svc"
rc=0; curl -sS --max-time 3 http://127.0.0.1:4506/health > symptom.txt 2>&1 || rc=$?
echo "exit $rc" >> symptom.txt
{ docker ps --filter "name=$n-svc" --format '{{.Names}} {{.Status}} {{.Ports}}'; docker port "$n-svc"; } > ps.txt
docker exec "$n-svc" python -c "import urllib.request as u; print(u.urlopen('http://127.0.0.1:8080/health').read().decode())" > inside.txt
sidecar netstat -tln > listen.txt
docker container rm -f "$n-svc" >/dev/null
sed -i.bak 's/("127.0.0.1", PORT)/("0.0.0.0", PORT)/' app/server.py && rm app/server.py.bak
docker build -q --label "$L" -t "$n:2" . >/dev/null
docker run -d --label "$L" --name "$n-svc" -p 127.0.0.1:4506:8080 "$n:2" >/dev/null
ready "$n-svc"
curl -sS --max-time 3 http://127.0.0.1:4506/health > fixed.txt
docker container rm -f "$n-svc" >/dev/null
docker run -d --label "$L" --name "$n-svc" -p 127.0.0.1:4507:80 "$n:2" >/dev/null
ready "$n-svc"
{ docker port "$n-svc"; sidecar netstat -tln; } > wrongport.txt

#!/usr/bin/env bash
# Lesson 9.2 Try it, as the tests run it: a user-defined network, a service with an alias, requests by name and by
# alias, the embedded DNS server, the default bridge (no names), a second network (no route), and a service on
# two networks. Run from the practice root. Nothing is published.
set -eu
cd net
n="dk-m09-test-$$"; L="course=docker"
trap 'docker container rm -f "$n-api" "$n-plain" >/dev/null 2>&1 || true; docker network rm "$n-net" "$n-other" >/dev/null 2>&1 || true; docker image rm "$n:1" >/dev/null 2>&1 || true' EXIT
ready() { for i in $(seq 1 60); do docker logs "$1" 2>&1 | grep -q listening && return 0; sleep 0.25; done; return 1; }
client() { docker run --rm --label "$L" "$@"; }
docker build -q --label "$L" -t "$n:1" . >/dev/null
docker network create --label "$L" "$n-net" >/dev/null
docker network create --label "$L" "$n-other" >/dev/null
docker run -d --label "$L" --name "$n-api" --network "$n-net" --network-alias notes "$n:1" >/dev/null
docker run -d --label "$L" --name "$n-plain" "$n:1" >/dev/null
ready "$n-api"; ready "$n-plain"
client --network "$n-net" alpine:3.22 wget -qO- -T 3 "http://$n-api:8080/health" > by-name.txt
client --network "$n-net" alpine:3.22 wget -qO- -T 3 http://notes:8080/health > by-alias.txt
client --network "$n-net" alpine:3.22 cat /etc/resolv.conf | grep nameserver > resolver.txt
client --network "$n-net" alpine:3.22 nslookup "$n-api" > lookup.txt
client alpine:3.22 wget -qO- -T 3 "http://$n-plain:8080/health" > default.txt 2>&1 || true
client --network "$n-other" alpine:3.22 wget -qO- -T 3 "http://$n-api:8080/health" > isolated.txt 2>&1 || true
docker network connect "$n-other" "$n-api"
client --network "$n-other" alpine:3.22 wget -qO- -T 3 "http://$n-api:8080/health" > both.txt
docker inspect --format '{{range $name, $net := .NetworkSettings.Networks}}{{$name}} {{end}}' "$n-api" > networks.txt

#!/usr/bin/env bash
# Lesson 2.2 Try it, as the tests run it: the process list inside a container, then with the host's PID namespace.
set -eu
cd hood
c="dk-m02-test-sleeper-$$"
trap 'docker rm -f "$c" >/dev/null 2>&1 || true' EXIT
docker run -d --label course=docker --name "$c" alpine:3.22 sleep 600 >/dev/null
docker exec "$c" ps > ps-inside.txt
docker run --rm --label course=docker --name "dk-m02-test-pshost-$$" --pid=host alpine:3.22 ps > ps-host.txt

#!/usr/bin/env bash
# Lesson 2.5 Try it, as the tests run it: create, start twice, then save the container's events.
set -eu
cd hood
c="dk-m02-test-steps-$$"
trap 'docker rm -f "$c" >/dev/null 2>&1 || true' EXIT
docker create --label course=docker --name "$c" python:3.15-slim-trixie python -c "import socket; print('hello from', socket.gethostname())" >/dev/null
docker start -a "$c" >/dev/null
docker start -a "$c" >/dev/null
sleep 1
docker events --since 30m --until 0s --filter "container=$c" --format '{{.Action}}' > events.txt

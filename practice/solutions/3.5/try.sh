#!/usr/bin/env bash
# Lesson 3.5 Try it, as the tests run it: a container that fails at once under --restart on-failure:3, and
# notes-api under --restart unless-stopped, whose main process is stopped from inside.
set -eu
cd run
crash="dk-m03-test-crash-$$"
web="dk-m03-test-web-$$"
trap 'docker rm -f "$crash" "$web" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker -t dk-m03-notes-api:test . >/dev/null
docker run -d --label course=docker --name "$crash" --restart on-failure:3 dk-m03-notes-api:test python -c "import sys; print('starting, then failing'); sys.exit(3)" >/dev/null
for i in $(seq 1 60); do
  s=$(docker inspect --format '{{.RestartCount}} {{.State.Status}}' "$crash")
  [ "$s" = "3 exited" ] && break
  sleep 0.5
done
docker inspect --format '{{.HostConfig.RestartPolicy.Name}} {{.RestartCount}} {{.State.Status}}' "$crash" > crash.txt
docker run -d --label course=docker --name "$web" --restart unless-stopped dk-m03-notes-api:test >/dev/null
for i in $(seq 1 40); do docker logs "$web" 2>&1 | grep -q listening && break; sleep 0.25; done
docker exec "$web" sh -c 'kill 1'
for i in $(seq 1 40); do
  s=$(docker inspect --format '{{.RestartCount}} {{.State.Status}}' "$web")
  [ "$s" = "1 running" ] && break
  sleep 0.25
done
docker inspect --format '{{.HostConfig.RestartPolicy.Name}} {{.RestartCount}} {{.State.Status}}' "$web" > restart.txt

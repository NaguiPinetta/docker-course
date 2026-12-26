#!/usr/bin/env bash
# Lesson 6.7 Try it, as the tests run it: a container whose data folder cannot be written, so /health fails and
# Docker marks it unhealthy; the status is saved to unhealthy.txt.
set -eu
cd health
name="dk-m06-test-unhealthy-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker -t dk-m06-test:health . >/dev/null
docker run -d --label course=docker --name "$name" --read-only dk-m06-test:health >/dev/null
for i in $(seq 1 120); do
  s=$(docker inspect --format '{{.State.Health.Status}}' "$name")
  [ "$s" = unhealthy ] && break
  sleep 0.5
done
docker inspect --format '{{.State.Health.Status}}' "$name" > unhealthy.txt

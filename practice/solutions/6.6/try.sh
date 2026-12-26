#!/usr/bin/env bash
# Lesson 6.6 Try it, as the tests run it: build the exec-form image, start it, stop it, save the exit code.
set -eu
cd signals
name="dk-m06-test-signals-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker -t dk-m06-test:signals . >/dev/null
docker run -d --label course=docker --name "$name" dk-m06-test:signals >/dev/null
for i in $(seq 1 40); do docker logs "$name" 2>&1 | grep -q listening && break; sleep 0.25; done
docker stop "$name" >/dev/null
docker inspect --format '{{.State.ExitCode}}' "$name" > exit.txt

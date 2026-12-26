#!/usr/bin/env bash
# Lesson 3.6 Try it, as the tests run it: notes-api with memory, CPU and process limits, then a bigger memory
# limit set on the running container with docker update, read back with docker inspect.
set -eu
cd run
c="dk-m03-test-limits-$$"
trap 'docker rm -f "$c" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker -t dk-m03-notes-api:test . >/dev/null
docker run -d --label course=docker --name "$c" --memory 128m --cpus 0.5 --pids-limit 64 dk-m03-notes-api:test >/dev/null
docker update --memory 256m --memory-swap 256m "$c" >/dev/null
docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.NanoCpus}} {{.HostConfig.PidsLimit}}' "$c" > limits.txt

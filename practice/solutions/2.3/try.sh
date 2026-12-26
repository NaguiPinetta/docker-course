#!/usr/bin/env bash
# Lesson 2.3 Try it, as the tests run it: a 64 MB memory limit, read from inside, then hit on purpose.
set -eu
cd hood
c="dk-m02-test-oom-$$"
trap 'docker rm -f "$c" >/dev/null 2>&1 || true' EXIT
docker run --rm --label course=docker --name "dk-m02-test-max-$$" --memory 64m python:3.15-slim-trixie cat /sys/fs/cgroup/memory.max > memory-max.txt
docker run --label course=docker --name "$c" --memory 64m python:3.15-slim-trixie python -c "data = b'x' * 300_000_000; print('allocated', len(data))" || true
docker inspect --format '{{.State.OOMKilled}} {{.State.ExitCode}}' "$c" > oom.txt

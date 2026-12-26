#!/usr/bin/env bash
# Lesson 15.2 Try it, as the tests run it. Run from the practice root (the folder that holds deploy/).
# Image dk-m15-test-<pid>:paas, containers dk-m15-test-a-<pid> and -b-<pid>, ports 4562 and 4563 on 127.0.0.1.
set -eu
cd deploy
img="dk-m15-test-$$:paas"; a="dk-m15-test-a-$$"; b="dk-m15-test-b-$$"
trap 'docker rm -f "$a" "$b" >/dev/null 2>&1 || true; docker image rm "$img" >/dev/null 2>&1 || true' EXIT
healthy() { for _ in $(seq 1 60); do [ "$(docker inspect -f '{{.State.Health.Status}}' "$1")" = healthy ] && return 0; sleep 1; done; echo "$1 never became healthy" >&2; return 1; }
mkdir -p out
docker build -q --label course=docker -t "$img" . >/dev/null
# the platform tells each copy its port with PORT; nothing else is set
docker run -d --name "$a" --label course=docker -e PORT=4562 -p 127.0.0.1:4562:4562 "$img" >/dev/null
docker run -d --name "$b" --label course=docker -e PORT=4563 -p 127.0.0.1:4563:4563 "$img" >/dev/null
healthy "$a"; healthy "$b"
curl -s http://127.0.0.1:4562/health > out/2-health-a.txt
curl -s http://127.0.0.1:4563/health > out/2-health-b.txt
curl -s -X POST -d '{"text": "only on copy a"}' http://127.0.0.1:4562/notes > out/2-post.txt
curl -s http://127.0.0.1:4562/notes > out/2-notes-a.txt
curl -s http://127.0.0.1:4563/notes > out/2-notes-b.txt
docker logs "$a" > out/2-logs.txt 2>&1
docker stop "$a" >/dev/null
docker inspect -f '{{.State.ExitCode}}' "$a" > out/2-exit.txt
docker rm -f "$a" "$b" >/dev/null
docker ps -a -q --filter "name=$a" --filter "name=$b" | wc -l | tr -d ' ' > out/2-left.txt

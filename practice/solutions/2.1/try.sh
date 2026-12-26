#!/usr/bin/env bash
# Lesson 2.1 Try it, as the tests run it: two containers from one image, each with its own changes.
# Run from the practice root (the folder that holds hood/). Containers are labelled and removed at the end.
set -eu
cd hood
one="dk-m02-test-one-$$"; two="dk-m02-test-two-$$"
trap 'docker rm -f "$one" "$two" >/dev/null 2>&1 || true' EXIT
docker run -d --label course=docker --name "$one" python:3.15-slim-trixie sleep 600 >/dev/null
docker run -d --label course=docker --name "$two" python:3.15-slim-trixie sleep 600 >/dev/null
docker exec "$one" sh -c 'echo "hello from one" > /tmp/note.txt'
docker exec "$two" rm /usr/local/bin/pydoc3
docker diff "$one" > diff-one.txt
docker diff "$two" > diff-two.txt

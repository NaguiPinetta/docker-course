#!/usr/bin/env bash
# Lesson 8.1 Try it, as the tests run it: build two versions, add and drop a second name, make a dangling image
# and remove it with a filtered prune. Run from the practice root. Every object carries the label
# practice=m08-test-<pid> (plus course=docker), so the filters below can touch nothing else on the computer.
set -eu
cd cli
n="dk-m08-test-$$"; lab="practice=m08-test-$$"
trap 'docker image rm "$n:1" "$n:2" "$n:stable" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker --label "$lab" -t "$n:1" . >/dev/null
echo "# version 2" >> app/server.py
docker build -q --label course=docker --label "$lab" -t "$n:2" . >/dev/null
docker image tag "$n:2" "$n:stable"
docker image ls --filter label=course=docker --filter "label=$lab" --format 'table {{.Repository}}\t{{.Tag}}\t{{.ID}}\t{{.Size}}' > images.txt
docker image inspect --format '{{.Id}}' "$n:2" "$n:stable" > ids.txt
docker image rm "$n:stable" > untag.txt 2>&1
# a build without -t leaves an image with no name at all (a dangling image)
echo "# version 3" >> app/server.py
docker build -q --label course=docker --label "$lab" . >/dev/null
docker image ls --filter dangling=true --filter label=course=docker --filter "label=$lab" > dangling.txt
docker image prune --filter label=course=docker --filter "label=$lab" -f > image-prune.txt
docker image ls --filter dangling=true --filter label=course=docker --filter "label=$lab" > after-prune.txt

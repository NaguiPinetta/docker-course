#!/usr/bin/env bash
# Lesson 8.5 Try it, as the tests run it: read facts with docker inspect --format, look at disk use, then make
# leftovers (a stopped container, a dangling image, an unused volume, an unused network) next to a container that
# is not the course's, preview them, remove them with filtered prunes and show the bystander survived.
# Run from the practice root. Everything the course would clean carries practice=m08-test-<pid>; the bystander
# is a container of alpine:3.22 with no labels at all. Host port 4492 stands in for the lesson's 4490.
set -eu
cd cli
n="dk-m08-test-$$"; lab="practice=m08-test-$$"
trap 'docker container rm -f "$n-web" "$n-old" "$n-bystander" >/dev/null 2>&1 || true; docker volume rm "$n-old-data" >/dev/null 2>&1 || true; docker network rm "$n-old-net" >/dev/null 2>&1 || true; docker image rm "$n:2" >/dev/null 2>&1 || true' EXIT
docker build -q --label course=docker --label "$lab" -t "$n:2" . >/dev/null
docker run -d --label course=docker --label "$lab" --name "$n-web" --restart unless-stopped -p 127.0.0.1:4492:8080 "$n:2" >/dev/null
docker inspect --format '{{.State.Status}} {{.HostConfig.RestartPolicy.Name}} {{index .Config.Labels "practice"}}' "$n-web" > facts.txt
docker inspect --format '{{json .NetworkSettings.Ports}}' "$n-web" > ports.txt
docker system df > df.txt
# leftovers the course made, and a bystander that is not the course's
docker run --label course=docker --label "$lab" --name "$n-old" "$n:2" python -c 'print("done")' >/dev/null
echo "# version 4" >> app/server.py
docker build -q --label course=docker --label "$lab" . >/dev/null
docker volume create --label course=docker --label "$lab" "$n-old-data" >/dev/null
docker network create --label course=docker --label "$lab" "$n-old-net" >/dev/null
docker create --name "$n-bystander" alpine:3.22 true >/dev/null
# the kit's cleanup routine, narrowed to this run's label: preview first, then remove (volumes too)
clean=(env LABELS="course=docker $lab" bash "$(cd "$(dirname "$0")/../../.." && pwd)/course/kit/files/cleanup.sh")
"${clean[@]}" > preview.txt
"${clean[@]}" --yes --volumes > /dev/null
docker container ls -a --filter "name=$n-bystander" --format '{{.Names}}' > bystander.txt
"${clean[@]}" > after.txt

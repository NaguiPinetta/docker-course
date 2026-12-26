#!/usr/bin/env bash
# Lesson 11.4 Try it, as the tests run it: what a dev container tool does with .devcontainer/devcontainer.json,
# written out as plain docker commands (the Dev Containers CLI is not needed or run).
set -eu
cd devloop
mkdir -p .devcontainer
cp "$COURSE/practice/solutions/11.4/devcontainer.json" .devcontainer/devcontainer.json
# per-run names, so a learner's own dk-m11-devc container and image are never touched
c="dk-m11-devc-$$"; img="dk-m11-devc-$$:dev"
cleanup() { docker rm -f $c >/dev/null 2>&1 || true; docker image rm "$img" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker build -q --target dev --label course=docker -t $img . >/dev/null
docker run -d --label course=docker --name $c -u app -v "$PWD":/workspaces/devloop -w /workspaces/devloop \
  -e DATA_DIR=/tmp/notes-data -p 127.0.0.1:4524:8080 -p 127.0.0.1:4525:5678 $img sleep infinity >/dev/null
docker exec $c sh -c 'python tools/build_index.py && python -m unittest discover -s tests' > devc-test.txt 2>&1
docker exec -d $c python -m debugpy --listen 0.0.0.0:5678 app/server.py
python3 stopwatch.py wait up http://127.0.0.1:4524/health status ok > /dev/null
curl -s http://127.0.0.1:4524/health > devc-health.txt
docker port $c > devc-ports.txt
docker exec $c id -u > devc-user.txt
perl -pi -e 's/BUILD = "1"/BUILD = "4"/' app/server.py
docker exec $c grep -n '^BUILD' app/server.py > devc-edit.txt

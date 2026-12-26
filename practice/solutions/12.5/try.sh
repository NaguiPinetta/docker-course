#!/usr/bin/env bash
# Lesson 12.5 Try it, as the tests run it. Starts registry dk-m12-test-<pid> on 127.0.0.1:4539 (own volume) and a
# Compose project dk-m12-test-<pid> on 127.0.0.1:4534; pushes 0.1.0, writes a Compose file that pins its digest,
# moves a tag, and removes everything it started (Compose project, registry, volume, image tags).
set -eu
cd registry
n="dk-m12-test-$$"; port=4539; H="127.0.0.1:$port"; R="$H/notes/api"
digest() { docker buildx imagetools inspect --format '{{json .Manifest.Digest}}' "$1" | tr -d '"'; }
start_registry() {
  docker volume create --label course=docker "$n-data" >/dev/null
  # the port may still be held for a moment by a registry that was just removed: try a few times
  for try in 1 2 3 4 5 6; do
    docker run -d --name "$n" --label course=docker -p "127.0.0.1:$port:5000" -v "$n-data:/var/lib/registry" registry:3.1.5 >/dev/null 2>&1 && break
    docker rm -f "$n" >/dev/null 2>&1 || true
    [ "$try" = 6 ] && { echo "could not start the registry on port $port" >&2; return 1; }
    sleep 2
  done
  for _ in $(seq 1 40); do curl -fs "http://127.0.0.1:$port/v2/" >/dev/null 2>&1 && return 0; sleep 0.5; done
  echo "registry did not answer" >&2; return 1
}
cleanup() {
  docker rm -f "$n" >/dev/null 2>&1 || true
  docker volume rm "$n-data" >/dev/null 2>&1 || true
  docker image ls --format "{{.Repository}}:{{.Tag}}" | grep -E "^($n[:/]|$H/)" | while read -r i; do docker image rm "$i" >/dev/null 2>&1 || true; done
  # an image that was pulled by digest has no tag: remove it by repository@digest
  docker image ls --digests --format "{{.Repository}}@{{.Digest}} {{.Tag}}" | grep -E "^$H/.* <none>$" | while read -r i _; do docker image rm "$i" >/dev/null 2>&1 || true; done
}
trap cleanup EXIT
mkdir -p out
start_registry
docker build -q --label course=docker -t "$n:0.1.0" . >/dev/null
docker tag "$n:0.1.0" "$R:0.1.0"; docker push -q "$R:0.1.0" >/dev/null
digest "$R:0.1.0" > out/5-digest.txt
cat > compose.prod.yaml <<YAML
name: $n
services:
  api:
    image: $R:0.1.0@$(cat out/5-digest.txt)
    ports:
      - "127.0.0.1:4534:8080"
    labels:
      course: docker
networks:
  default:
    labels:
      course: docker
YAML
trap 'docker compose -f compose.prod.yaml down >/dev/null 2>&1 || true; cleanup' EXIT
docker compose -f compose.prod.yaml config > out/5-config.txt
docker compose -f compose.prod.yaml up -d >/dev/null 2>&1
for _ in $(seq 1 40); do curl -fs http://127.0.0.1:4534/health >/dev/null 2>&1 && break; sleep 0.5; done
docker inspect --format '{{.Config.Image}}' "$n-api-1" > out/5-running.txt
docker tag "$n:0.1.0" "$R:stable"; docker push -q "$R:stable" >/dev/null
digest "$R:stable" > out/5-stable-1.txt
echo "# a different build" >> app/server.py
docker build -q --label course=docker -t "$n:0.1.2" . >/dev/null
docker tag "$n:0.1.2" "$R:stable"; docker push -q "$R:stable" >/dev/null
digest "$R:stable" > out/5-stable-2.txt
docker compose -f compose.prod.yaml up -d >/dev/null 2>&1
docker inspect --format '{{.Config.Image}}' "$n-api-1" > out/5-running-after.txt

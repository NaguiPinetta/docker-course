#!/usr/bin/env bash
# Lesson 12.1 Try it, as the tests run it. Run from the practice root (the folder that holds registry/).
# Reads Docker Hub anonymously (no sign-in, nothing pushed) and tags a Hub-style name without pushing it.
# Uses an image named dk-m12-test-<pid>; no registry is started.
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
docker build -q --label course=docker -t "$n:0.1.0" . >/dev/null
docker buildx imagetools inspect python:3.15-slim-trixie 2>&1 | head -3 > out/1-name.txt
TOKEN=$(curl -s "https://auth.docker.io/token?service=registry.docker.io&scope=repository:ratelimitpreview/test:pull" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
curl -sI -H "Authorization: Bearer $TOKEN" https://registry-1.docker.io/v2/ratelimitpreview/test/manifests/latest | grep -i '^ratelimit' > out/1-limit.txt
docker search --limit 5 --filter is-official=true python > out/1-search.txt
docker tag "$n:0.1.0" "$n/notes-api:0.1.0"
docker image ls --format '{{.Repository}}:{{.Tag}} {{.ID}}' --filter "reference=$n:0.1.0" --filter "reference=$n/notes-api:0.1.0" > out/1-names.txt

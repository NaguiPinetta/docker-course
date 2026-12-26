#!/usr/bin/env bash
# Lesson 12.3 Try it, as the tests run it. Starts registry dk-m12-test-<pid> on 127.0.0.1:4539 (own volume),
# makes a Git commit in the practice folder, tags and pushes release names, moves a minor tag, and overwrites a
# scratch tag; removes everything it started and every image tag it made.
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
git init -q
git add -A
git -c user.name=test -c user.email=test@example.test commit -qm "notes-api for the registry lessons"
SHA=$(git rev-parse --short HEAD)
echo "$SHA" > out/3-sha.txt
docker build -q --label course=docker -t "$n:0.1.0" . >/dev/null
for t in 0.1.0 0.1 "sha-$SHA"; do docker tag "$n:0.1.0" "$R:$t"; docker push -q "$R:$t" >/dev/null; done
for t in 0.1.0 0.1 "sha-$SHA"; do echo "$t $(digest "$R:$t")"; done > out/3-same.txt
echo "# a small fix" >> app/server.py
docker build -q --label course=docker -t "$n:0.1.1" . >/dev/null
for t in 0.1.1 0.1; do docker tag "$n:0.1.1" "$R:$t"; docker push -q "$R:$t" >/dev/null; done
for t in 0.1.0 0.1 0.1.1; do echo "$t $(digest "$R:$t")"; done > out/3-release.txt
docker tag "$n:0.1.0" "$R:scratch"; docker push -q "$R:scratch" >/dev/null
echo "first $(digest "$R:scratch")" > out/3-scratch.txt
docker tag "$n:0.1.1" "$R:scratch"; docker push -q "$R:scratch" >/dev/null
echo "second $(digest "$R:scratch")" >> out/3-scratch.txt
curl -s "http://$H/v2/notes/api/tags/list" > out/3-tags.txt

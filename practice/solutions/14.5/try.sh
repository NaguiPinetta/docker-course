#!/usr/bin/env bash
# Lesson 14.5 Try it, as the tests run it. A local registry:3.1.5 on 127.0.0.1:4550, a throwaway Git repository
# in ci/, image dk-m14-test-<pid>. The scan is replaced by "exit 0" or "exit 1" (GATE_SCAN). Removes everything.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cd ci
name="dk-m14-test-$$"; reg="dk-m14-reg-$$"
cleanup() {
  docker rm -fv "$reg" >/dev/null 2>&1 || true
  docker image rm $(docker image ls "127.0.0.1:4550/$name" --format '{{.Repository}}:{{.Tag}}') "$name:ci" >/dev/null 2>&1 || true
}
trap cleanup EXIT
export GIT_AUTHOR_NAME=test GIT_AUTHOR_EMAIL=test@example.invalid GIT_COMMITTER_NAME=test GIT_COMMITTER_EMAIL=test@example.invalid NAME="$name"
mkdir -p out .github/workflows
cp "$here/image.yml" .github/workflows/image.yml
docker run -d --name "$reg" --label course=docker -p 127.0.0.1:4550:5000 registry:3.1.5 >/dev/null
docker ps --filter "name=$reg" --format '{{.Ports}}' > out/5-ports.txt
for _ in $(seq 1 40); do curl -fs http://127.0.0.1:4550/v2/ >/dev/null 2>&1 && break; sleep 0.5; done
git init -q -b main; git add -A; git commit -q -m "notes-api for CI" >/dev/null 2>&1
git checkout -q -b feature/x
GATE_SCAN='exit 0' bash ci.sh > out/5-feature.txt 2>&1 || true
git checkout -q main
GATE_SCAN='exit 1' bash ci.sh > out/5-gate.txt 2>&1 || true
curl -s "http://127.0.0.1:4550/v2/$name/tags/list" > out/5-empty.txt
GATE_SCAN='exit 0' bash ci.sh > out/5-main.txt 2>&1
git tag v0.1.0
GATE_SCAN='exit 0' bash ci.sh > out/5-tag.txt 2>&1
curl -s "http://127.0.0.1:4550/v2/$name/tags/list" > out/5-tags.json

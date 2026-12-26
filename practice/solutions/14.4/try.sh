#!/usr/bin/env bash
# Lesson 14.4 Try it, as the tests run it. A throwaway Git repository inside ci/, image dk-m14-test-<pid>.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cd ci
name="dk-m14-test-$$"
trap 'docker image rm $(docker image ls "$name" -q) >/dev/null 2>&1 || true; docker image rm $(docker image ls "$name" --format "{{.Repository}}:{{.Tag}}") >/dev/null 2>&1 || true' EXIT
export GIT_AUTHOR_NAME=test GIT_AUTHOR_EMAIL=test@example.invalid GIT_COMMITTER_NAME=test GIT_COMMITTER_EMAIL=test@example.invalid
mkdir -p out .github/workflows
cp "$here/image.yml" .github/workflows/image.yml
git init -q -b main
git add -A
git commit -q -m "notes-api for CI" >/dev/null 2>&1
git tag v0.1.0
v=$(git describe --tags --exact-match); v=${v#v}
printf '%s\n' "sha-$(git rev-parse --short=7 HEAD)" "$v" "${v%.*}" > out/4-tags.txt
git rev-parse HEAD > out/4-sha.txt
docker buildx build --load --label course=docker --label "org.opencontainers.image.revision=$(git rev-parse HEAD)" $(sed "s|^|-t $name:|" out/4-tags.txt) . >/dev/null 2>&1
docker image ls "$name" --format '{{.Tag}}' > out/4-images.txt
docker image inspect "$name:$v" --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' > out/4-label.txt

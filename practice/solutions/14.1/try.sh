#!/usr/bin/env bash
# Lesson 14.1 Try it, as the tests run it. Run from the practice root (the folder that holds ci/).
# Builds image dk-m14-test-<pid>:ci twice (clean, then with the cache) and removes it.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cd ci
img="dk-m14-test-$$:ci"
trap 'docker image rm "$img" >/dev/null 2>&1 || true' EXIT
mkdir -p out .github/workflows
cp "$here/image.yml" .github/workflows/image.yml
docker buildx build --no-cache --progress=plain --load --label course=docker -t "$img" . 2> out/1-build.txt
docker buildx build --progress=plain --load --label course=docker -t "$img" . 2> out/1-again.txt

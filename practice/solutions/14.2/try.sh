#!/usr/bin/env bash
# Lesson 14.2 Try it, as the tests run it. Run from the practice root. Exports and imports a local build cache.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cd ci
img="dk-m14-test-$$:ci"
trap 'docker image rm "$img" >/dev/null 2>&1 || true' EXIT
mkdir -p out .github/workflows
cp "$here/image.yml" .github/workflows/image.yml
b() { docker buildx build --progress=plain --load --label course=docker -t "$img" "$@" .; }
b --cache-to type=local,dest=out/cache,mode=max 2> out/2-cold.txt
ls out/cache > out/2-cache.txt
b --cache-from type=local,src=out/cache 2> out/2-warm.txt
echo "# change $(date +%s)" >> app/server.py
b --cache-from type=local,src=out/cache 2> out/2-change.txt

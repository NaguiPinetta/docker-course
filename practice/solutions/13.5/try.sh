#!/usr/bin/env bash
# Lesson 13.5 Try it, as the tests run it. Run from the practice root (the folder that holds harden/).
# Reads digests (the registry is asked for one digest, read-only; nothing is pulled and no one signs in), pins the
# base by digest in a copy of the Dockerfile, builds with labels. Throwaway image dk-m13-test-<pid>:harden, removed.
set -eu
cd harden
tag="dk-m13-test-$$"; img="$tag:harden"
trap 'docker image rm "$img" >/dev/null 2>&1 || true' EXIT
mkdir -p out
base=python:3.15-slim-trixie
docker image inspect "$base" --format '{{index .RepoDigests 0}}' > out/5-local-digest.txt
docker image inspect "$base" --format '{{.Created}}' > out/5-base-created.txt
docker buildx imagetools inspect "$base" --format '{{.Manifest.Digest}}' > out/5-registry-digest.txt 2>/dev/null || echo "unreachable" > out/5-registry-digest.txt
digest="$(cut -d@ -f2 out/5-local-digest.txt)"
sed -i.bak "s|^FROM python:3.15-slim-trixie|FROM python:3.15-slim-trixie@$digest|; s|^WORKDIR /srv|ARG BUILD_DATE=unknown\nLABEL org.opencontainers.image.created=\$BUILD_DATE \\\\\n      org.opencontainers.image.base.name=python:3.15-slim-trixie\nWORKDIR /srv|" Dockerfile
docker build -q --label course=docker --build-arg BUILD_DATE="$(date -u +%Y-%m-%dT%H:%M:%SZ)" -t "$img" . >/dev/null
docker image inspect --format '{{json .Config.Labels}}' "$img" > out/5-labels.txt
printf 'rebuild-every-days: 14\nscan-before-deploy: yes\nowner: platform team\n' > patch-plan.md

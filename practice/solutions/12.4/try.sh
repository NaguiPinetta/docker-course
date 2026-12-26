#!/usr/bin/env bash
# Lesson 12.4 Try it, as the tests run it. Starts registry dk-m12-test-<pid> on 127.0.0.1:4539 (own volume), builds
# Dockerfile.cross for two platforms with the default builder and pushes it; removes everything it started.
# No builder is created, no emulation is needed (the only RUN step runs on the build computer's own platform).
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
docker buildx inspect | grep -i '^ *Platforms' > out/4-platforms.txt
docker buildx build -f Dockerfile.cross --platform linux/amd64,linux/arm64 --label course=docker -t "$R:0.2.0" --push . > out/4-build.txt 2>&1
docker buildx imagetools inspect "$R:0.2.0" > out/4-inspect.txt
docker buildx imagetools inspect --format '{{range .Manifest.Manifests}}{{if ne .Platform.OS "unknown"}}{{.Platform.OS}}/{{.Platform.Architecture}} {{.Digest}}{{"\n"}}{{end}}{{end}}' "$R:0.2.0" > out/4-digests.txt
docker run --rm --label course=docker "$R:0.2.0" python -c "import platform; print(platform.machine())" > out/4-run.txt 2>/dev/null
docker buildx build -f Dockerfile.cross --platform linux/arm64 --label course=docker -t "$R:0.2.0-arm64" --push . > /dev/null 2>&1
docker pull --platform linux/amd64 "$R:0.2.0-arm64" > out/4-trap.txt 2>&1 || true

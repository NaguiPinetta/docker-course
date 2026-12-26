#!/usr/bin/env bash
# Module 14: notes-api with a Dockerfile, an empty workflow folder and ci.sh, a small script that runs the same
# build, scan, tag and push steps as the workflow, on your own computer. Used by Lessons 14.1 to 14.5.
. "$(dirname "$0")/lib.sh"
new_practice_dir ci
mkdir -p .github/workflows out
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
RUN groupadd --gid 10001 app \
 && useradd --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app \
 && mkdir /data \
 && chown app:app /data
USER 10001
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE
cat > .dockerignore <<'IGNORE'
.git
.github
**/__pycache__
index/
data/
out/
*.tar
IGNORE
cat > .gitignore <<'IGNORE'
out/
*.tar
IGNORE
cat > ci.sh <<'CI'
#!/usr/bin/env bash
# The pipeline of .github/workflows/image.yml, run on this computer (Lesson 14.5):
#   build -> scan (the gate) -> tags from Git -> push, and the push only on main or on a version tag.
# Defaults push to a registry on this computer. Nothing here signs in anywhere.
#   REGISTRY   where to push (default 127.0.0.1:4550, the local registry of Lesson 14.5)
#   GATE_SCAN  the scan command; it gets the saved image as $TAR. Default: pinned Trivy, HIGH and CRITICAL
#              findings that have a fix. Replace it to see the gate stop the push: GATE_SCAN='exit 1' bash ci.sh
set -eu
cd "$(dirname "$0")"
NAME="${NAME:-dk-m14-notes-api}"
REGISTRY="${REGISTRY:-127.0.0.1:4550}"
TAR="${TAR:-out/image.tar}"
mkdir -p out

branch="$(git rev-parse --abbrev-ref HEAD)"
sha="$(git rev-parse --short=7 HEAD)"
exact="$(git describe --tags --exact-match 2>/dev/null || true)"

# 1 build: load the image into the local Docker, do not push
docker buildx build --load --label course=docker \
  --label "org.opencontainers.image.revision=$(git rev-parse HEAD)" \
  -t "$NAME:ci" .

# 2 scan: the gate. The image is saved by its tag: that file is also what the workflow's publish job loads and
#   pushes, so the scanned image is the pushed image. A failure stops the script here (set -e).
docker save -o "$TAR" "$NAME:ci"
export TAR
if [ -n "${GATE_SCAN:-}" ]; then
  sh -c "$GATE_SCAN"
else
  docker run --rm --label course=docker -v dk-m14-trivy-cache:/root/.cache -v "$PWD":/work -w /work \
    aquasec/trivy:0.77.0 image --input "$TAR" --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --quiet
fi
echo "scan passed"

# 3 tags from Git
tags="sha-$sha"
case "$exact" in
  v[0-9]*.[0-9]*.[0-9]*) v="${exact#v}"; tags="$tags ${v} ${v%.*}" ;;
esac
[ -n "$exact" ] || tags="$tags $(printf '%s' "$branch" | tr '/' '-')"

# 4 push, only from main or a version tag: the same image that was scanned, tagged again, never rebuilt
if [ "$branch" = main ] || [ -n "$exact" ]; then
  for t in $tags; do
    docker tag "$NAME:ci" "$REGISTRY/$NAME:$t"
    docker push "$REGISTRY/$NAME:$t"
  done
  echo "pushed: $tags"
else
  echo "not pushed: $branch is not main and HEAD has no version tag (would have been: $tags)"
  exit 3
fi
CI
done_msg

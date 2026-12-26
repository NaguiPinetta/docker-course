#!/usr/bin/env bash
# Safe cleanup for the Docker objects a course (or a team) labels. Read it before you run it.
#
#   bash cleanup.sh                   preview only: lists what each prune below would look at. Removes nothing.
#   bash cleanup.sh --yes             removes stopped containers, dangling images and unused networks that carry
#                                     every label in LABELS.
#   bash cleanup.sh --yes --volumes   also removes unused volumes with those labels. Volumes hold data: look at
#                                     the preview first, and back up anything you may still need.
#
# LABELS is a space-separated list of key=value labels; an object must carry all of them. The default is the
# whole course. Narrow it for one module:   LABELS="course=docker practice=m08" bash cleanup.sh
# It never runs a prune without a label filter, never uses -a on images, and never touches build cache.
# Labels are inherited: an image keeps the LABEL lines of its base image, and a container the labels of its image.
# Pick a label key that no base image you use sets, and read the preview before you run it with --yes.
set -eu
LABELS="${LABELS:-course=docker}"
yes=no; vols=no
for a in "$@"; do
  case "$a" in
    --yes) yes=yes ;;
    --volumes) vols=yes ;;
    *) echo "Unknown option: $a (use --yes and --volumes)" >&2; exit 2 ;;
  esac
done
f=()
for l in $LABELS; do f+=(--filter "label=$l"); done
[ "${#f[@]}" -gt 0 ] || { echo "LABELS is empty: refusing to run without a filter." >&2; exit 2; }

echo "Filters: ${f[*]}"
echo "== containers (only the ones that are not running are removed)"
docker container ls -a "${f[@]}" --format 'table {{.Names}}\t{{.Status}}\t{{.Image}}'
echo "== dangling images (no name; images with a tag are kept)"
docker image ls --filter dangling=true "${f[@]}"
echo "== volumes (removed only with --volumes, and only if no container uses them)"
docker volume ls "${f[@]}"
echo "== networks (removed only if no container uses them)"
docker network ls "${f[@]}"

if [ "$yes" = no ]; then
  echo
  echo "Preview only. Nothing was removed. Run again with --yes to remove the objects above."
  exit 0
fi
echo
echo "== removing"
docker container prune "${f[@]}" -f
docker image prune "${f[@]}" -f
docker network prune "${f[@]}" -f
if [ "$vols" = yes ]; then docker volume prune -a "${f[@]}" -f; else echo "Volumes kept (add --volumes to remove unused ones)."; fi

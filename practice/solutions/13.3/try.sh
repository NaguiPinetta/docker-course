#!/usr/bin/env bash
# Lesson 13.3 Try it, as the tests run it. Run from the practice root (the folder that holds harden/).
# Reads what the daemon and a container report; changes no setting. Throwaway image dk-m13-test-<pid>:harden,
# one container dk-m13-test-<pid>-top, no published ports. Removes what it starts.
set -eu
cd harden
tag="dk-m13-test-$$"; img="$tag:harden"; L="--label course=docker"
trap 'docker rm -f "$tag-top" >/dev/null 2>&1 || true; docker image rm "$img" >/dev/null 2>&1 || true' EXIT
mkdir -p out
docker build -q $L -t "$img" . >/dev/null
docker info --format '{{.SecurityOptions}}' > out/3-secopts.txt
docker run --rm $L "$img" cat /proc/self/uid_map > out/3-uidmap.txt
docker run -d --name "$tag-top" $L --user 0 "$img" sleep 30 >/dev/null
docker top "$tag-top" -o user,pid,comm > out/3-top.txt
docker rm -f "$tag-top" >/dev/null
docker run --rm $L --user 10001 "$img" unshare --user --map-root-user id -u > out/3-unshare.txt 2>&1 || true
printf 'daemon-rootless: no\ncontainer-root-maps-to-host-uid: 0\ndecision: open\n' > userns.txt

#!/usr/bin/env bash
# Lesson 4.4 Try it, as the tests run it: the report script in bash:5.3, as the current user.
# Run from the practice root (the folder that holds images/). Needs bash:5.3 pulled; pulls nothing.
set -eu
cd images
docker run --rm --label course=docker --network none -v "$PWD":/work -w /work --user "$(id -u):$(id -g)" bash:5.3 bash scripts/report.sh >/dev/null

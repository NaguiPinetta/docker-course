#!/usr/bin/env bash
# Lesson 3.3 Try it, as the tests run it: pipe a file into a container with -i, and ask for a terminal with -t.
# The base image has wc and tty too, so no build is needed here.
set -eu
cd run
cat seed/notes.json | docker run --rm -i --label course=docker --name "dk-m03-test-pipe-$$" python:3.15-slim-trixie wc -l > lines.txt
docker run --rm -t --label course=docker --name "dk-m03-test-tty-$$" python:3.15-slim-trixie tty > tty.txt

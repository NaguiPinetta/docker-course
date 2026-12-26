#!/usr/bin/env bash
# Lesson 14.3 Try it, as the tests run it. The scan results are the ones recorded on 2026-12-22 with
# aquasec/trivy:0.77.0 (the tests do not download the vulnerability database); the lesson runs Trivy for real.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cd ci
mkdir -p out .github/workflows
cp "$here/image.yml" .github/workflows/image.yml
cp "$here/gate-report.txt" out/3-high-report.txt
cp "$here/.trivyignore" .trivyignore
echo 0 > out/3-critical.txt
echo 1 > out/3-high.txt
echo 0 > out/3-final.txt

#!/bin/sh
# Runs before the service: prepares the data folder, then hands over to the command it was given.
set -eu
DATA_DIR="${DATA_DIR:-/data}"
mkdir -p "$DATA_DIR"
echo "entrypoint: data in $DATA_DIR"
exec "$@"

#!/usr/bin/env bash
# Lesson 1.2: notes-api with an entrypoint script that works, but keeps going after a failure and never hands
# PID 1 to the service.
. "$(dirname "$0")/lib.sh"
new_practice_dir entrypoint
cat > docker-entrypoint.sh <<'SCRIPT'
#!/bin/sh
# Runs before the service: prepares the data folder, then starts the command it was given.
DATA_DIR="${DATA_DIR:-/data}"
mkdir -p "$DATA_DIR"
echo "entrypoint: data in $DATA_DIR"
"$@"
SCRIPT
chmod +x docker-entrypoint.sh
cat > Dockerfile <<'DOCKERFILE'
FROM python:3.15-slim-trixie
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
COPY docker-entrypoint.sh ./
EXPOSE 8080
ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["python", "app/server.py"]
DOCKERFILE
done_msg

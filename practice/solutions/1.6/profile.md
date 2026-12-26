# Service profile: notes-api

Fill in each line after the colon. Keep the labels as they are: the checker reads them.

- Runtime: Python 3 (python:3.15-slim-trixie), standard library only
- System libraries or packages: SQLite library, already in the base image; nothing extra installed
- Start command: python app/server.py, from /srv
- Port: 8080 inside the container (set by PORT)
- Settings: PORT (default 8080), DATA_DIR (default /data); no secrets
- Reads: index/search.json, made at build time by tools/build_index.py
- Writes: /data/notes.db (SQLite); Python byte-code caches under /usr/local/lib
- Other services: none
- Health check: GET /health answers 200 {"status": "ok"}
- Stops on: SIGTERM, at once ("notes-api stopped")

# notes-api

The practice service for the Docker course: a tiny notes API in Python, standard library only, so it needs no
package installs and its images build offline once the base image is on your computer.

| Path | What it is |
|---|---|
| `app/server.py` | The service: `/health`, `/notes`, `/search?q=` on port 8080 (`PORT`), data in `/data` (`DATA_DIR`) |
| `seed/notes.json` | Word lists the index is built from |
| `tools/build_index.py` | Builds `index/search.json` at image build time; slow on purpose, like a dependency install |

Run it without Docker (Python 3.12 or later):

```bash
python3 tools/build_index.py
DATA_DIR=./data PORT=8080 python3 app/server.py
```

Each module's setup script copies this folder into `~/docker-practice/<name>` with that lesson's Dockerfile.

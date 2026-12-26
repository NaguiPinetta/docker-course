"""notes-api: the course's practice service. Python standard library only.

GET  /health          {"status": "ok"} when the service can reach its database
GET  /notes           the newest notes
POST /notes           {"text": "..."} adds a note
GET  /search?q=word   notes from the built-in index that contain the word

Settings come from environment variables: PORT (default 8080), DATA_DIR (default /data).
"""
import json
import os
import signal
import sqlite3
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

PORT = int(os.environ.get("PORT", "8080"))
DATA_DIR = Path(os.environ.get("DATA_DIR", "/data"))
INDEX = Path(__file__).resolve().parent.parent / "index" / "search.json"


def db():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DATA_DIR / "notes.db")
    con.execute("CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, text TEXT NOT NULL)")
    return con


def load_index():
    if not INDEX.exists():
        return {"words": {}, "notes": []}
    return json.loads(INDEX.read_text())


SEARCH = load_index()


class Handler(BaseHTTPRequestHandler):
    def send(self, code, body):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        url = urlparse(self.path)
        if url.path == "/health":
            try:
                with db() as con:
                    con.execute("SELECT 1")
                return self.send(200, {"status": "ok"})
            except sqlite3.Error as e:
                return self.send(503, {"status": "error", "detail": str(e)})
        if url.path == "/notes":
            with db() as con:
                rows = con.execute("SELECT id, text FROM notes ORDER BY id DESC LIMIT 20").fetchall()
            return self.send(200, [{"id": i, "text": t} for i, t in rows])
        if url.path == "/search":
            q = parse_qs(url.query).get("q", [""])[0].lower()
            ids = SEARCH["words"].get(q, [])[:10]
            return self.send(200, {"query": q, "count": len(SEARCH["words"].get(q, [])), "notes": [SEARCH["notes"][i] for i in ids]})
        return self.send(404, {"error": "not found"})

    def do_POST(self):
        if urlparse(self.path).path != "/notes":
            return self.send(404, {"error": "not found"})
        try:
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", "0"))) or b"{}")
            text = str(body["text"]).strip()
        except (ValueError, KeyError):
            return self.send(400, {"error": 'send JSON like {"text": "..."}'})
        with db() as con:
            cur = con.execute("INSERT INTO notes (text) VALUES (?)", (text,))
        return self.send(201, {"id": cur.lastrowid, "text": text})

    def log_message(self, fmt, *args):
        sys.stdout.write("%s %s\n" % (self.command, self.path))
        sys.stdout.flush()


def stop(signum, frame):
    raise SystemExit(0)


def main():
    server = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    # Docker stops a container with SIGTERM; exit cleanly at once instead of waiting to be killed.
    signal.signal(signal.SIGTERM, stop)
    print(f"notes-api listening on port {PORT}, data in {DATA_DIR}, {len(SEARCH['notes'])} indexed notes", flush=True)
    try:
        server.serve_forever()
    finally:
        server.server_close()
        print("notes-api stopped", flush=True)


if __name__ == "__main__":
    main()

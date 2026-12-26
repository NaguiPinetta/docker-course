#!/usr/bin/env bash
# Module 11: notes-api in ~/docker-practice/devloop, set up for a developer loop: a Dockerfile with dev and test
# stages, a Compose file (a trimmed copy of the Module 10 one), an override file to grow, a small test suite,
# a .dockerignore and two helper scripts (stopwatch.py, dap_break.py). Every lesson of the module works here.
# Everything it creates carries course=docker; Compose project dk-m11-devloop; host ports 4520-4529 on 127.0.0.1.
. "$(dirname "$0")/lib.sh"
new_practice_dir devloop

# The service reports which build it is, so you can see a change arrive: /health shows "build".
tmp="$(mktemp)"
sed -e 's|^INDEX = \(.*\)$|INDEX = \1\nBUILD = "1"|' \
    -e 's|return self.send(200, {"status": "ok"})|return self.send(200, {"status": "ok", "build": BUILD})|' app/server.py > "$tmp"
cat "$tmp" > app/server.py && rm -f "$tmp"

mkdir tests
cat > tests/test_api.py <<'PY'
"""Tests for notes-api. Standard library only: python -m unittest discover -s tests"""
import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

os.environ["DATA_DIR"] = tempfile.mkdtemp(prefix="notes-test-")  # a throwaway database, set before the import
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "app"))
import server  # noqa: E402


class ApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        cls.base = f"http://127.0.0.1:{cls.httpd.server_address[1]}"
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def call(self, path, body=None):
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(self.base + path, data=data, method="POST" if data else "GET")
        try:
            with urllib.request.urlopen(req, timeout=5) as r:
                return r.status, json.loads(r.read())
        except urllib.error.HTTPError as e:
            try:
                return e.code, json.loads(e.read())
            finally:
                e.close()

    def test_health(self):
        status, body = self.call("/health")
        self.assertEqual(status, 200)
        self.assertEqual(body["status"], "ok")

    def test_add_and_list_a_note(self):
        status, body = self.call("/notes", {"text": "buy milk"})
        self.assertEqual(status, 201)
        status, notes = self.call("/notes")
        self.assertEqual(status, 200)
        self.assertIn("buy milk", [n["text"] for n in notes])

    def test_a_note_needs_text(self):
        status, _ = self.call("/notes", {"title": "no text"})
        self.assertEqual(status, 400)

    def test_search_uses_the_index(self):
        if not server.INDEX.exists():
            self.skipTest("no search index here: python tools/build_index.py builds it")
        status, body = self.call("/search?q=team")
        self.assertEqual(status, 200)
        self.assertGreater(body["count"], 0)


if __name__ == "__main__":
    unittest.main()
PY

cat > Dockerfile <<'DOCKERFILE'
# One Dockerfile, three stages: base (shared), dev (adds the debugger), test (adds the tests), and runtime last,
# so a plain "docker build ." still builds what ships.
FROM python:3.15-slim-trixie AS base
WORKDIR /srv
COPY tools/ tools/
COPY seed/ seed/
RUN python tools/build_index.py
COPY app/ app/
RUN groupadd --gid 10001 app \
 && useradd --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app \
 && mkdir /data \
 && chown app:app /data
ENV PORT=8080 DATA_DIR=/data PYTHONUNBUFFERED=1
HEALTHCHECK --interval=5s --timeout=3s --start-period=3s --retries=3 \
  CMD ["python", "-c", "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8080/health', timeout=2).status == 200 else 1)"]

FROM base AS dev
# a home folder for the editor's helper program of a dev container (Lesson 11.4); the shipped stage has none
RUN mkdir -p /home/app && chown app:app /home/app
RUN pip install --no-cache-dir debugpy==1.8.23
ENV PYTHONDONTWRITEBYTECODE=1
USER 10001
EXPOSE 8080 5678
CMD ["python", "app/server.py"]

FROM base AS test
COPY tests/ tests/
USER 10001
CMD ["python", "-m", "unittest", "discover", "-s", "tests", "-v"]

FROM base AS runtime
USER 10001
EXPOSE 8080
CMD ["python", "app/server.py"]
DOCKERFILE

cat > .dockerignore <<'IGNORE'
.git
.devcontainer
**/__pycache__
index/
data/
*.txt
*.log
*.sh
/*.py
/*.json
IGNORE

cat > compose.yaml <<'COMPOSE'
# The Compose file from Module 10, trimmed to the one service this module needs. It is what runs everywhere.
name: dk-m11-devloop

services:
  api:
    build:
      context: .
      target: runtime
      labels:
        course: docker
    ports:
      - "127.0.0.1:4520:8080"
    volumes:
      - notes-data:/data
    labels:
      course: docker

volumes:
  notes-data:
    labels:
      course: docker

networks:
  default:
    labels:
      course: docker
COMPOSE

cat > compose.override.yaml <<'OVERRIDE'
# Development settings. Compose reads this file automatically, next to compose.yaml, and merges it on top.
# Nothing in here is needed in production, and nothing secret goes in here.
services:
  api:
    build:
      target: dev
    image: dk-m11-devloop-api:dev
OVERRIDE

cat > stopwatch.py <<'PY'
#!/usr/bin/env python3
"""A tiny stopwatch for the developer-loop lessons. Prints one line, "<label>: <seconds> s".

  python3 stopwatch.py run LABEL COMMAND [ARGS...]      times a command; its output is hidden unless it fails
  python3 stopwatch.py wait LABEL URL KEY VALUE         times how long until the JSON at URL has KEY == VALUE
  python3 stopwatch.py waitnot LABEL URL KEY VALUE      times how long until the JSON at URL has KEY != VALUE
"""
import json
import subprocess
import sys
import time
import urllib.request

mode, label, rest = sys.argv[1], sys.argv[2], sys.argv[3:]
start = time.time()
if mode == "run":
    r = subprocess.run(rest, capture_output=True, text=True)
    elapsed = time.time() - start
    if r.returncode:
        sys.stderr.write(r.stdout + r.stderr)
        print(f"{label}: failed (exit code {r.returncode}) after {elapsed:.1f} s", flush=True)
    else:
        print(f"{label}: {elapsed:.1f} s", flush=True)
    sys.exit(r.returncode)
if mode in ("wait", "waitnot"):
    url, key, value = rest
    while time.time() - start < 60:
        try:
            with urllib.request.urlopen(url, timeout=2) as resp:
                if (str(json.loads(resp.read()).get(key)) == value) == (mode == "wait"):
                    print(f"{label}: {time.time() - start:.1f} s", flush=True)
                    sys.exit(0)
        except (OSError, ValueError):
            pass
        time.sleep(0.1)
    print(f"{label}: gave up after 60 s", flush=True)
    sys.exit(1)
sys.exit("usage: stopwatch.py run|wait|waitnot LABEL ...")
PY

cat > dap_break.py <<'PY'
#!/usr/bin/env python3
"""Attach to a debugpy port, set a breakpoint, make the service handle a request, and report where it stopped.

  python3 dap_break.py DEBUG_PORT APP_PORT

It speaks the Debug Adapter Protocol, the same language your editor uses, over a plain socket to 127.0.0.1.
The breakpoint is on the line of app/server.py that answers /health. It lets the service carry on afterwards.
"""
import json
import socket
import sys
import threading
import urllib.request

debug_port, app_port = int(sys.argv[1]), int(sys.argv[2])
LINE = next(i for i, l in enumerate(open("app/server.py"), 1) if '"build": BUILD' in l)
sock = socket.create_connection(("127.0.0.1", debug_port), timeout=10)
buf, seq = b"", 0


def send(command, **arguments):
    global seq
    seq += 1
    body = json.dumps({"seq": seq, "type": "request", "command": command, "arguments": arguments}).encode()
    sock.sendall(b"Content-Length: %d\r\n\r\n" % len(body) + body)
    return seq


def message():
    global buf
    while b"\r\n\r\n" not in buf:
        buf += sock.recv(65536)
    head, _, buf = buf.partition(b"\r\n\r\n")
    n = int(head.split(b":")[1])
    while len(buf) < n:
        buf += sock.recv(65536)
    body, buf = buf[:n], buf[n:]
    return json.loads(body)


def wait_for(pred):
    while True:
        m = message()
        if pred(m):
            return m


send("initialize", adapterID="notes-api", clientID="dap_break", pathFormat="path", linesStartAt1=True, columnsStartAt1=True)
wait_for(lambda m: m.get("command") == "initialize")
send("attach", justMyCode=True)
wait_for(lambda m: m.get("event") == "initialized")
# The editor sees app/server.py on your computer; the process sees /srv/app/server.py. This is the path mapping.
send("setBreakpoints", source={"path": "/srv/app/server.py"}, breakpoints=[{"line": LINE}])
wait_for(lambda m: m.get("command") == "setBreakpoints")
send("configurationDone")
wait_for(lambda m: m.get("command") == "configurationDone")
threading.Thread(target=lambda: urllib.request.urlopen(f"http://127.0.0.1:{app_port}/health", timeout=30).read(), daemon=True).start()
stop = wait_for(lambda m: m.get("event") == "stopped")
thread = stop["body"]["threadId"]
rid = send("stackTrace", threadId=thread, levels=1)
frame = wait_for(lambda m: m.get("request_seq") == rid)["body"]["stackFrames"][0]
rid = send("scopes", frameId=frame["id"])
scope = wait_for(lambda m: m.get("request_seq") == rid)["body"]["scopes"][0]
rid = send("variables", variablesReference=scope["variablesReference"])
local = {v["name"]: v["value"] for v in wait_for(lambda m: m.get("request_seq") == rid)["body"]["variables"]}
print(f"stopped: {stop['body']['reason']} at {frame['source']['path']}:{frame['line']} in {frame['name']}()")
print(f"local variable url = {local.get('url', '?')[:60]}")
send("continue", threadId=thread)
send("disconnect", restart=False, terminateDebuggee=False)
PY

done_msg

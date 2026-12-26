"""Builds the search index from the seed notes. Runs once, when the image is built.

It is slow on purpose, like a real dependency install or asset build: it expands the seed into sample notes,
gives each one a fingerprint with a deliberately expensive hash, and indexes every word. No network is used.
"""
import hashlib
import json
import random
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
seed = json.loads((ROOT / "seed" / "notes.json").read_text())

start = time.time()
rng = random.Random(42)
notes = []
for i in range(20_000):
    a, b, c = rng.choice(seed["subjects"]), rng.choice(seed["verbs"]), rng.choice(seed["objects"])
    text = f"{a} {b} {c} (note {i})"
    fp = hashlib.pbkdf2_hmac("sha256", text.encode(), b"notes-api", 2_500).hex()[:12]
    notes.append(f"{text} [{fp}]")

words = {}
for i, text in enumerate(notes):
    for w in set(text.lower().replace("(", " ").replace(")", " ").split()):
        if w.isalpha():
            words.setdefault(w, []).append(i)

out = ROOT / "index"
out.mkdir(exist_ok=True)
(out / "search.json").write_text(json.dumps({"words": words, "notes": notes}))
print(f"indexed {len(notes)} notes, {len(words)} words in {time.time() - start:.1f} s")

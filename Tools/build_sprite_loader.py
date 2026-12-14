#!/usr/bin/env python3
"""Build SpriteAnimationLoader.html: inject the bundled sample sheets into
web/loader/index.html as a base64 JSON payload (window.__TIDES_SAMPLES__).
Fully offline single-file tool used to slice, preview, normalize and export
sprite animations for the game (atlas_meta.json-compatible output).
"""
import base64
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "web", "loader", "index.html")
SAMPLE_DIR = os.path.join(ROOT, "web", "loader", "samples")
OUT = os.path.join(ROOT, "SpriteAnimationLoader.html")


def main():
    html = open(SRC, encoding="utf-8").read()
    samples = []
    for name in sorted(os.listdir(SAMPLE_DIR)):
        if not name.endswith(".png"):
            continue
        raw = open(os.path.join(SAMPLE_DIR, name), "rb").read()
        samples.append({
            "name": name,
            "data": "data:image/png;base64," + base64.b64encode(raw).decode("ascii"),
        })
    payload = json.dumps(samples, separators=(",", ":"))
    html = html.replace("window.__TIDES_SAMPLES__ || []",
                        "window.__TIDES_SAMPLES__ || " + json.dumps("__PAYLOAD__"))
    html = html.replace(json.dumps("__PAYLOAD__"), payload)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Built {os.path.basename(OUT)} ({os.path.getsize(OUT) // 1024} KB, "
          f"{len(samples)} sample sheets)")


if __name__ == "__main__":
    main()

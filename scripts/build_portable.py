#!/usr/bin/env python3
"""Build a portable NBChat ZIP while keeping SQL migrations out of the app."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import os

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "NBChat-latest.zip"
APP = ROOT / "chat-app.html"
sha = os.environ.get("GITHUB_SHA", "local-build")
if not APP.exists():
    raise SystemExit("chat-app.html is missing")

excluded_dirs = {".git", ".github", ".vscode", "node_modules", "__pycache__", "scripts"}
excluded_names = {"README.md", "nbchat-all-in-one-diagnostic.sql", "NBChat-latest.zip", "chat-app.html"}
excluded_suffixes = {".sql", ".md", ".py", ".yml", ".yaml"}
with ZipFile(OUT, "w", ZIP_DEFLATED) as zf:
    zf.writestr("index.html", APP.read_text(encoding="utf-8").replace("__NBCHAT_BUILD_SHA__", sha))
    for path in ROOT.rglob("*"):
        if not path.is_file() or path == APP or path == OUT or path == (ROOT / "index.html"):
            continue
        rel = path.relative_to(ROOT)
        if any(part in excluded_dirs for part in rel.parts):
            continue
        if path.name in excluded_names or path.suffix.lower() in excluded_suffixes or path.name.startswith("."):
            continue
        zf.write(path, rel.as_posix())
print(f"Built {OUT} for {sha}")

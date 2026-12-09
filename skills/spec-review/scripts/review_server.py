#!/usr/bin/env python3
"""Local review server for OpenSpec artifacts.

Serves a single-page review UI and persists comments to
<project>/openspec/review/comments.json so Claude can read and act on them.
Standard library only, binds to 127.0.0.1.
"""

import argparse
import json
import os
import re
import sys
import tempfile
import threading
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ASSET_HTML = Path(__file__).resolve().parent.parent / "assets" / "review.html"
CHANGE_FILE_ORDER = ["proposal.md", "design.md", "specs", "tasks.md"]
VALID_STATUSES = {"open", "addressed", "resolved"}
UC_FILE_RE = re.compile(r"^(UC-\d+)\b")
# The product spec format (FORMAT.md): docs/product/ describes the product of the change product.json names
PRODUCT_DOCS = ["brief.md", "releases.md", "business-rules.md", "entities.md", "systems.md", "autonomy.md"]

write_lock = threading.Lock()


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def find_openspec(start: Path) -> Path:
    for candidate in [start, *start.parents]:
        if (candidate / "openspec").is_dir():
            return candidate / "openspec"
    sys.exit(f"No openspec/ folder found in {start} or its parents.")


def read_md(path: Path, openspec: Path):
    return {
        "path": str(path.relative_to(openspec.parent)),
        "name": path.name,
        "content": path.read_text(encoding="utf-8"),
    }


def change_files(change_dir: Path, openspec: Path):
    files = []
    for entry in CHANGE_FILE_ORDER:
        target = change_dir / entry
        if entry == "specs" and target.is_dir():
            for spec in sorted(target.glob("*/spec.md")):
                doc = read_md(spec, openspec)
                doc["name"] = f"spec · {spec.parent.name}"
                files.append(doc)
        elif target.is_file():
            files.append(read_md(target, openspec))
    return files


def use_case_files(change_dir: Path, openspec: Path, folders=("use-cases",)):
    # one use-cases/UC-xx-<slug>.md per use case
    files = []
    for folder in folders:
        uc_dir = change_dir / folder
        if not uc_dir.is_dir():
            continue
        for path in sorted(uc_dir.rglob("UC-*.md")):
            match = UC_FILE_RE.match(path.name)
            if match is None:
                continue  # e.g. UC-template.md: not a numbered use case
            doc = read_md(path, openspec)
            doc["id"] = match.group(1)
            files.append(doc)
    return files


def product_spec(openspec: Path):
    """The change docs/product/product.json names, with the product docs and use cases that belong to it."""
    product_dir = openspec.parent / "docs" / "product"
    try:
        meta = json.loads((product_dir / "product.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    change = meta.get("change") if isinstance(meta, dict) else None
    if not isinstance(change, str) or not (openspec / "changes" / change).is_dir():
        return None
    docs = [read_md(product_dir / name, openspec) for name in PRODUCT_DOCS if (product_dir / name).is_file()]
    return {"change": change, "docs": docs, "use_cases": use_case_files(product_dir, openspec, ("use-cases", "work-in-progress"))}


def collect_docs(openspec: Path, include_archive: bool):
    changes_dir = openspec / "changes"
    changes, archived, baseline = [], [], {}
    product = product_spec(openspec)
    if changes_dir.is_dir():
        for d in sorted(p for p in changes_dir.iterdir() if p.is_dir()):
            if d.name == "archive":
                continue
            change = {"name": d.name, "files": change_files(d, openspec), "use_cases": use_case_files(d, openspec), "product": []}
            if product and product["change"] == d.name:
                change["product"] = product["docs"]
                change["use_cases"] += product["use_cases"]
            changes.append(change)
        archive_dir = changes_dir / "archive"
        archive = sorted(p for p in archive_dir.iterdir() if p.is_dir()) if archive_dir.is_dir() else []
        # Archiving doesn't merge use cases into specs/, so the latest archived copy is the current version
        for d in archive:
            for doc in use_case_files(d, openspec):
                doc["change"] = d.name
                baseline[doc["id"]] = doc
        if include_archive:
            for d in reversed(archive):
                archived.append({"name": d.name, "files": change_files(d, openspec), "use_cases": use_case_files(d, openspec)})

    specs = []
    specs_dir = openspec / "specs"
    if specs_dir.is_dir():
        for spec in sorted(specs_dir.glob("*/spec.md")):
            doc = read_md(spec, openspec)
            doc["name"] = spec.parent.name
            specs.append(doc)

    return {
        "project": openspec.parent.name,
        "changes": changes,
        "archived": archived,
        "specs": specs,
        "baseline_use_cases": sorted(baseline.values(), key=lambda d: d["id"]),
    }


class CommentFileError(Exception):
    pass


class CommentStore:
    def __init__(self, path: Path):
        self.path = path

    def load(self):
        if not self.path.exists():
            return {"version": 1, "comments": []}
        try:
            data = json.loads(self.path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, UnicodeDecodeError) as e:
            raise CommentFileError(f"{self.path.name} is not valid JSON ({e}); fix or remove it") from e
        if not isinstance(data, dict) or not isinstance(data.get("comments"), list):
            raise CommentFileError(f"{self.path.name} has no comments list; fix or remove it")
        return data

    def save(self, data):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        # Atomic write so Claude never reads a half-written file
        fd, tmp = tempfile.mkstemp(dir=self.path.parent, suffix=".tmp")
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
            f.write("\n")
        os.replace(tmp, self.path)


def make_handler(openspec: Path, store: CommentStore, include_archive: bool, port: int):
    allowed_hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            pass

        def send_json(self, status, payload):
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def host_ok(self):
            # Blocks DNS-rebinding: other sites can't reach us under a foreign hostname
            if self.headers.get("Host") not in allowed_hosts:
                self.send_json(403, {"error": "forbidden host"})
                return False
            return True

        def read_body(self):
            # Requiring JSON forces a CORS preflight, which we never approve,
            # so other web pages can't write comments
            if not self.headers.get("Content-Type", "").startswith("application/json"):
                self.send_json(415, {"error": "expected application/json"})
                return None
            try:
                length = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                length = -1
            if length < 0:
                self.send_json(400, {"error": "invalid Content-Length"})
                return None
            try:
                payload = json.loads(self.rfile.read(length) or b"{}")
            except (json.JSONDecodeError, UnicodeDecodeError):
                self.send_json(400, {"error": "invalid json"})
                return None
            if not isinstance(payload, dict):
                self.send_json(400, {"error": "expected a JSON object"})
                return None
            return payload

        def do_GET(self):
            if not self.host_ok():
                return
            if self.path in ("/", "/index.html"):
                body = ASSET_HTML.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            elif self.path == "/api/docs":
                self.send_json(200, collect_docs(openspec, include_archive))
            elif self.path == "/api/comments":
                try:
                    self.send_json(200, store.load())
                except CommentFileError as e:
                    self.send_json(500, {"error": str(e)})
            else:
                self.send_json(404, {"error": "not found"})

        def do_POST(self):
            if not self.host_ok():
                return
            payload = self.read_body()
            if payload is None:
                return
            try:
                if self.path == "/api/comments":
                    self.add_comment(payload)
                elif self.path.startswith("/api/comments/"):
                    self.update_comment(self.path.rsplit("/", 1)[-1], payload)
                else:
                    self.send_json(404, {"error": "not found"})
            except CommentFileError as e:
                # Never overwrite a file we couldn't read: it may hold the user's comments
                self.send_json(500, {"error": str(e)})

        def add_comment(self, p):
            body = str(p.get("body") or "").strip()
            if not body or not p.get("file"):
                self.send_json(400, {"error": "file and body are required"})
                return
            comment = {
                "id": uuid.uuid4().hex[:8],
                "file": str(p["file"]),
                "section": str(p.get("section", "")),
                "quote": str(p.get("quote", ""))[:300],
                "body": body,
                "status": "open",
                "created": now_iso(),
                "replies": [],
            }
            with write_lock:
                data = store.load()
                data["comments"].append(comment)
                store.save(data)
            self.send_json(201, comment)

        def update_comment(self, comment_id, p):
            with write_lock:
                data = store.load()
                match = next((c for c in data["comments"] if c["id"] == comment_id), None)
                if match is None:
                    self.send_json(404, {"error": "unknown comment"})
                    return
                if p.get("delete"):
                    data["comments"].remove(match)
                else:
                    if p.get("status") in VALID_STATUSES:
                        match["status"] = p["status"]
                    body = str(p.get("body") or "").strip()
                    if body:
                        match["body"] = body
                    reply = str(p.get("reply") or "").strip()
                    if reply:
                        match["replies"].append({"author": "you", "body": reply, "at": now_iso()})
                        match["status"] = "open"
                    match["updated"] = now_iso()
                store.save(data)
            self.send_json(200, match)

    return Handler


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=".", help="project folder (or any folder inside it)")
    parser.add_argument("--port", type=int, default=4321)
    parser.add_argument("--include-archive", action="store_true")
    args = parser.parse_args()

    openspec = find_openspec(Path(args.root).resolve())
    store = CommentStore(openspec / "review" / "comments.json")

    server = None
    for port in range(args.port, args.port + 20):
        try:
            handler = make_handler(openspec, store, args.include_archive, port)
            server = ThreadingHTTPServer(("127.0.0.1", port), handler)
            break
        except OSError:
            continue
    if server is None:
        sys.exit(f"No free port between {args.port} and {args.port + 19}.")

    print(f"Reviewing {openspec}", flush=True)
    print(f"Comments file: {store.path}", flush=True)
    print(f"URL: http://127.0.0.1:{server.server_address[1]}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

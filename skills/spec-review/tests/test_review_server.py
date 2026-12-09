"""Behaviour tests for the spec-review server. Standard library only.

Run: python3 -m unittest discover -s ~/.claude/skills/spec-review/tests -v
"""

import http.client
import json
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent.parent / "scripts"
sys.path.insert(0, str(SCRIPTS))
import review_server as rs  # noqa: E402

SPEC = """# auth Specification

## Requirements

### Requirement: Users sign in
#### Scenario: Valid password
- WHEN the password is right
- THEN the user is signed in
"""


def write(root: Path, rel: str, text: str = "x\n"):
    path = root / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    return path


def make_project(root: Path):
    write(root, "openspec/specs/auth/spec.md", SPEC)
    write(root, "openspec/changes/add-sso/proposal.md", "# Proposal\n\n## Why\n\nSSO.\n")
    write(root, "openspec/changes/add-sso/tasks.md", "- [ ] 1.1 Do it\n")
    write(root, "openspec/changes/add-sso/design.md", "# Design\n")
    write(root, "openspec/changes/add-sso/specs/auth/spec.md", "## MODIFIED Requirements\n")
    write(root, "openspec/changes/add-sso/use-cases/UC-02-sso.md", "# UC-02 SSO\n")
    write(root, "openspec/changes/archive/2026-01-01-first/proposal.md", "# Old\n")
    write(root, "openspec/changes/archive/2026-01-01-first/use-cases/UC-01-login.md", "# UC-01 v1\n")
    write(root, "openspec/changes/archive/2026-02-01-second/use-cases/UC-01-login.md", "# UC-01 v2\n")
    return root / "openspec"


class CollectDocsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.openspec = make_project(Path(self.tmp.name))

    def tearDown(self):
        self.tmp.cleanup()

    def test_lists_pending_changes_without_archive(self):
        docs = rs.collect_docs(self.openspec, include_archive=False)
        self.assertEqual([c["name"] for c in docs["changes"]], ["add-sso"])
        self.assertEqual(docs["archived"], [])

    def test_change_files_follow_proposal_design_specs_tasks_order(self):
        files = rs.collect_docs(self.openspec, False)["changes"][0]["files"]
        self.assertEqual([f["name"] for f in files], ["proposal.md", "design.md", "spec · auth", "tasks.md"])

    def test_paths_are_relative_to_the_project(self):
        files = rs.collect_docs(self.openspec, False)["changes"][0]["files"]
        self.assertEqual(files[0]["path"], "openspec/changes/add-sso/proposal.md")

    def test_lists_current_specs(self):
        specs = rs.collect_docs(self.openspec, False)["specs"]
        self.assertEqual([s["name"] for s in specs], ["auth"])

    def test_latest_archived_use_case_is_the_baseline(self):
        baseline = rs.collect_docs(self.openspec, False)["baseline_use_cases"]
        self.assertEqual(len(baseline), 1)
        self.assertEqual(baseline[0]["change"], "2026-02-01-second")
        self.assertIn("v2", baseline[0]["content"])

    def test_include_archive_lists_newest_first(self):
        archived = rs.collect_docs(self.openspec, True)["archived"]
        self.assertEqual([a["name"] for a in archived], ["2026-02-01-second", "2026-01-01-first"])

    def test_empty_openspec_folder(self):
        empty = Path(self.tmp.name) / "empty"
        (empty / "openspec").mkdir(parents=True)
        docs = rs.collect_docs(empty / "openspec", False)
        self.assertEqual((docs["changes"], docs["specs"]), ([], []))

    def test_use_case_file_without_a_number_does_not_break_the_page(self):
        write(Path(self.tmp.name), "openspec/changes/add-sso/use-cases/UC-draft.md")
        docs = rs.collect_docs(self.openspec, False)
        self.assertEqual([u["id"] for u in docs["changes"][0]["use_cases"]], ["UC-02"])


class ProductSpecTest(unittest.TestCase):
    """docs/product/ (FORMAT.md) belongs to the change product.json names."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.openspec = make_project(self.root)
        write(self.root, "docs/product/product.json", '{"formatVersion": 5, "change": "add-sso"}\n')
        write(self.root, "docs/product/brief.md", "# Brief\n")
        write(self.root, "docs/product/business-rules.md", "# Business Rules\n")
        write(self.root, "docs/product/answers.md", "not a product doc\n")
        write(self.root, "docs/product/use-cases/UC-03-reset.md", "# UC-03: Reset\n")
        write(self.root, "docs/product/use-cases/diagram.md", "diagram\n")
        write(self.root, "docs/product/work-in-progress/UC-04-audit.md", "# UC-04: Audit\n")

    def tearDown(self):
        self.tmp.cleanup()

    def change(self):
        return rs.collect_docs(self.openspec, False)["changes"][0]

    def test_product_docs_belong_to_the_named_change_in_format_order(self):
        self.assertEqual([f["path"] for f in self.change()["product"]], ["docs/product/brief.md", "docs/product/business-rules.md"])

    def test_product_use_cases_join_the_change_including_work_in_progress(self):
        self.assertEqual([u["id"] for u in self.change()["use_cases"]], ["UC-02", "UC-03", "UC-04"])

    def test_no_product_docs_when_product_json_names_no_existing_change(self):
        write(self.root, "docs/product/product.json", '{"change": "gone"}\n')
        self.assertEqual((self.change()["product"], [u["id"] for u in self.change()["use_cases"]]), ([], ["UC-02"]))

    def test_damaged_product_json_is_ignored(self):
        write(self.root, "docs/product/product.json", "{")
        self.assertEqual(self.change()["product"], [])


class FindOpenspecTest(unittest.TestCase):
    def test_found_from_a_subfolder(self):
        with tempfile.TemporaryDirectory() as tmp:
            openspec = make_project(Path(tmp))
            self.assertEqual(rs.find_openspec(openspec / "changes" / "add-sso"), openspec)

    def test_exits_when_missing(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(SystemExit):
                rs.find_openspec(Path(tmp))


class ServerTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.openspec = make_project(Path(self.tmp.name))
        self.store = rs.CommentStore(self.openspec / "review" / "comments.json")
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            self.port = s.getsockname()[1]
        handler = rs.make_handler(self.openspec, self.store, False, self.port)
        self.server = ThreadingHTTPServer(("127.0.0.1", self.port), handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.tmp.cleanup()

    def request(self, method, path, body=None, host=None, content_type="application/json", raw=None, headers=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        hdrs = {"Host": host or f"127.0.0.1:{self.port}"}
        data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
        if data is not None:
            hdrs["Content-Type"] = content_type
        hdrs.update(headers or {})
        conn.request(method, path, body=data, headers=hdrs)
        res = conn.getresponse()
        text = res.read().decode()
        conn.close()
        try:
            return res.status, json.loads(text)
        except json.JSONDecodeError:
            return res.status, text

    def add(self, **over):
        payload = {"file": "openspec/specs/auth/spec.md", "section": "Requirements › Users sign in",
                   "quote": "Users sign in", "body": "Add MFA?"}
        payload.update(over)
        return self.request("POST", "/api/comments", payload)

    # Reading

    def test_serves_the_page(self):
        status, body = self.request("GET", "/")
        self.assertEqual(status, 200)
        self.assertIn("<html", body.lower())

    def test_serves_docs(self):
        status, docs = self.request("GET", "/api/docs")
        self.assertEqual((status, docs["changes"][0]["name"]), (200, "add-sso"))

    def test_docs_follow_file_edits(self):
        write(Path(self.tmp.name), "openspec/specs/auth/spec.md", "# changed\n")
        _, docs = self.request("GET", "/api/docs")
        self.assertEqual(docs["specs"][0]["content"], "# changed\n")

    def test_no_comments_yet(self):
        self.assertEqual(self.request("GET", "/api/comments"), (200, {"version": 1, "comments": []}))

    def test_unknown_path_is_404(self):
        self.assertEqual(self.request("GET", "/etc/passwd")[0], 404)

    # Security

    def test_rejects_a_foreign_host(self):
        self.assertEqual(self.request("GET", "/api/docs", host="evil.example:80")[0], 403)

    def test_accepts_localhost(self):
        self.assertEqual(self.request("GET", "/api/docs", host=f"localhost:{self.port}")[0], 200)

    def test_rejects_non_json_writes(self):
        status, _ = self.request("POST", "/api/comments", raw=b"file=a&body=b",
                                 content_type="application/x-www-form-urlencoded")
        self.assertEqual(status, 415)
        self.assertFalse(self.store.path.exists())

    # Adding

    def test_adds_an_open_comment_and_saves_it(self):
        status, c = self.add()
        self.assertEqual((status, c["status"], c["replies"]), (201, "open", []))
        saved = json.loads(self.store.path.read_text())
        self.assertEqual(saved["comments"][0]["id"], c["id"])

    def test_requires_file_and_body(self):
        self.assertEqual(self.add(body="   ")[0], 400)
        self.assertEqual(self.add(file="")[0], 400)

    def test_long_quotes_are_cut_at_300_characters(self):
        _, c = self.add(quote="q" * 1000)
        self.assertEqual(len(c["quote"]), 300)

    def test_keeps_unicode(self):
        _, c = self.add(body="Précisez « l'étape » ✓")
        self.assertIn("« l'étape »", self.store.path.read_text(encoding="utf-8"))
        self.assertEqual(c["body"], "Précisez « l'étape » ✓")

    def test_invalid_json_is_400(self):
        self.assertEqual(self.request("POST", "/api/comments", raw=b"{nope")[0], 400)

    def test_json_that_is_not_an_object_is_400(self):
        self.assertEqual(self.request("POST", "/api/comments", body=["a"])[0], 400)

    def test_bad_content_length_is_400(self):
        status, _ = self.request("POST", "/api/comments", raw=b"{}", headers={"Content-Length": "abc"})
        self.assertEqual(status, 400)

    def test_concurrent_adds_are_all_kept(self):
        # 5 at once: the server's listen backlog is 5, and more than one person's
        # browser tab never writes this fast anyway
        accepted = []
        threads = [threading.Thread(target=lambda i=i: accepted.append(self.add(body=f"c{i}")[0]))
                   for i in range(5)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        self.assertEqual(accepted, [201] * 5)
        self.assertEqual(len(self.request("GET", "/api/comments")[1]["comments"]), 5)

    # Updating

    def test_resolve_and_reopen(self):
        _, c = self.add()
        self.assertEqual(self.request("POST", f"/api/comments/{c['id']}", {"status": "resolved"})[1]["status"], "resolved")
        self.assertEqual(self.request("POST", f"/api/comments/{c['id']}", {"status": "open"})[1]["status"], "open")

    def test_unknown_status_is_ignored(self):
        _, c = self.add()
        _, after = self.request("POST", f"/api/comments/{c['id']}", {"status": "done"})
        self.assertEqual(after["status"], "open")

    def test_a_reply_reopens_an_addressed_comment(self):
        _, c = self.add()
        self.request("POST", f"/api/comments/{c['id']}", {"status": "addressed"})
        _, after = self.request("POST", f"/api/comments/{c['id']}", {"reply": "Not quite"})
        self.assertEqual(after["status"], "open")
        self.assertEqual(after["replies"][-1]["author"], "you")

    def test_edit_body(self):
        _, c = self.add()
        self.assertEqual(self.request("POST", f"/api/comments/{c['id']}", {"body": " New "})[1]["body"], "New")

    def test_non_text_body_is_kept_as_text(self):
        _, c = self.add()
        status, after = self.request("POST", f"/api/comments/{c['id']}", {"body": 42, "reply": 7})
        self.assertEqual((status, after["body"], after["replies"][-1]["body"]), (200, "42", "7"))

    def test_null_body_is_rejected_not_saved_as_none(self):
        self.assertEqual(self.add(body=None)[0], 400)

    def test_delete(self):
        _, c = self.add()
        self.request("POST", f"/api/comments/{c['id']}", {"delete": True})
        self.assertEqual(self.request("GET", "/api/comments")[1]["comments"], [])

    def test_unknown_comment_is_404(self):
        self.assertEqual(self.request("POST", "/api/comments/nope", {"status": "resolved"})[0], 404)

    def test_hand_edited_broken_comments_file_gives_an_error_not_a_hang(self):
        self.store.path.parent.mkdir(parents=True, exist_ok=True)
        self.store.path.write_text("{broken")
        status, body = self.request("GET", "/api/comments")
        self.assertEqual(status, 500)
        self.assertIn("comments.json", body["error"])

    def test_a_broken_comments_file_is_never_overwritten(self):
        self.store.path.parent.mkdir(parents=True, exist_ok=True)
        self.store.path.write_text("{broken")
        self.assertEqual(self.add()[0], 500)
        self.assertEqual(self.store.path.read_text(), "{broken")

    def test_docs_still_load_with_a_broken_comments_file(self):
        self.store.path.parent.mkdir(parents=True, exist_ok=True)
        self.store.path.write_text("{broken")
        self.assertEqual(self.request("GET", "/api/docs")[0], 200)


class CliTest(unittest.TestCase):
    def test_moves_to_the_next_port_when_taken(self):
        with tempfile.TemporaryDirectory() as tmp:
            make_project(Path(tmp))
            with socket.socket() as busy:
                busy.bind(("127.0.0.1", 0))
                busy.listen()
                port = busy.getsockname()[1]
                proc = subprocess.Popen([sys.executable, str(SCRIPTS / "review_server.py"), "--root", tmp,
                                         "--port", str(port)], stdout=subprocess.PIPE, text=True)
                try:
                    lines = [proc.stdout.readline() for _ in range(3)]
                finally:
                    proc.terminate()
                    proc.wait()
            url = next(l for l in lines if l.startswith("URL:"))
            self.assertNotIn(f":{port}/", url)


if __name__ == "__main__":
    unittest.main()

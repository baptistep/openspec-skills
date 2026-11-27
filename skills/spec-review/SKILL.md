---
name: spec-review
description: Open the project's OpenSpec artifacts (active changes and current specs) in a local web page where the user can read them and leave comments, then act on those comments. Use when the user wants to review, read, or comment on specs/proposals/designs/tasks in a browser, or asks to address/process their spec review comments.
---

# Spec review

A local web page renders `openspec/` and lets the user comment on any block. It's organized by how specs link together:
- **Overview:** the use case map (below) when the project has use cases; otherwise the All changes page.
- **Changes:** an *All changes & comments* page (every pending change with its capabilities and use cases, plus all comments), and one page per change, with Proposal / Design / Specs / Tasks tabs. The Specs tab maps the affected capabilities (+added ~modified −removed). Each MODIFIED requirement shows a word diff against the current spec, and each REMOVED requirement shows the text being removed. A warning appears when a delta names a requirement that doesn't exist.
- **Capabilities:** the current spec, listing the pending changes that touch it, and under each requirement, which change modifies, removes or renames it. Capabilities that only exist in a change are marked NEW.
- **Use Cases** (projects on the `product-spec` schema, with `use-cases/UC-xx-<slug>.md` files): the use cases affected by at least one pending change, meaning the change has the UC file or one of its spec-delta requirements cites `UC-xx`. For each change, the page shows a recap (the first paragraph of the proposal's Why) and the size of the change: **NEW** (no archived change has the use case), *text updated* (with a word diff against the latest archived copy), *text unchanged*, or *via requirements only*, plus the +/~/− requirements that cite it, each linking to the change's Specs tab. The use case text can be commented on. Below it, **Affected specs** shows every requirement that cites the use case, in full (with the word diff for MODIFIED/REMOVED), commentable in place; those comments are stored against the spec delta file, so they also appear on the change's Specs tab. Change pages link back to the use cases they affect. On the Overview, each change card groups its use cases into those connected by shared business rules (`BR-xx` in their Business Rules section, transitively) and standalone ones. The **Use case map** is the landing page (also reached from the button on each change card and change page). It shows every use case in the app grouped by primary actor, for one change or all pending ones: changed use cases are highlighted, unchanged ones that share a business rule with them are outlined, the rest are dimmed. It's built from the archived copies plus the pending changes' use case files. Archiving doesn't merge use cases into `specs/`, so the latest archived copy counts as the current version; it's always read, even without `--include-archive`.

 Comments are saved to `openspec/review/comments.json`. Then Claude addresses them.

## Mode 1: Start a review

1. Find the project: the nearest folder (cwd or a parent) that contains `openspec/`. If cwd has several projects below it and no `openspec/` above it, ask which project.
2. Start the server **in the background** (`run_in_background: true`):
   ```
   python3 ~/.claude/skills/spec-review/scripts/review_server.py --root <project>
   ```
   Add `--include-archive` only if the user asks for archived changes. The port defaults to 4321 and moves up if that one is taken.
3. Read the server's output for the `URL:` line, then run `open <URL>` (macOS).
4. Tell the user: the URL, that they hover a block and click **+** to comment, and to come back and say "address my review comments" when done. Do not wait or poll.

## Mode 2: Address comments

1. Read `openspec/review/comments.json`. Work only on comments with `"status": "open"`.
2. Each comment has `file` (relative to the project), `section` (heading path, joined with ` › `), `quote` (the commented block's text, possibly truncated), `body`, and `replies` (a thread; the latest `you` reply is the most recent ask).
3. For each comment, find the block via `section` + `quote`, then:
   - **Clear change request** → edit the artifact. Keep OpenSpec conventions (`### Requirement:`, `#### Scenario:`, WHEN/THEN bullets, delta headers such as `## ADDED Requirements`). For use case files, follow the schema's use-case template, never change a `UC-xx` identifier, and keep `product.md`'s First-Release list and `use-cases/diagram.md` in agreement. If the change touches several artifacts (e.g. proposal and spec delta), keep them consistent.
   - **Question or ambiguous request** → do not edit; answer in a reply.
   - Ask in the chat only when a decision is truly the user's to make and it blocks several comments.
4. Record the outcome in `comments.json`: append `{"author": "claude", "body": "<what changed, or the answer>", "at": "<ISO-8601 UTC>"}` to `replies`, and set `status` to `"addressed"`. Never set `"resolved"`; only the user resolves. Write valid JSON and keep all other fields unchanged.
5. If the OpenSpec CLI is installed, run `openspec validate --strict` on the changes you touched and fix any errors.
6. Summarize in the chat: how many comments were addressed, which were answered without edits, and which files changed. The open page picks up replies within a few seconds; the user clicks **Reload files** to see the edited text. Comments whose block text changed appear under "Comments on text that has since changed" at the top of the file, which is expected.

## Stopping

When the user is done reviewing, stop the background server (kill the task, or the `review_server.py` process).

## Notes

- The server binds to 127.0.0.1 only, reads only `openspec/`, and writes only `openspec/review/comments.json`.
- Whether `openspec/review/` is committed is the user's choice. Mention it the first time comments are created in a repo, and suggest adding it to `.gitignore` if they want reviews kept local.

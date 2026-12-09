---
name: spec-review
description: Open the project's OpenSpec artifacts (active changes and current specs) in a local web page where the user can read them and leave comments, then act on those comments. Use when the user wants to review, read, or comment on specs/proposals/designs/tasks in a browser, or asks to address/process their spec review comments.
---

# Spec review

A local web page renders `openspec/` and lets the user comment on any block. It's organized by how specs link together:
- **Overview:** the use case map (below) when the project has use cases; otherwise the All changes page.
- **Changes:** an *All changes & comments* page (every pending change with its capabilities and use cases, plus all comments), and one page per change, with Proposal / Design / Specs / Tasks tabs. The Specs tab maps the affected capabilities (+added ~modified −removed). Each MODIFIED requirement shows a word diff against the current spec, and each REMOVED requirement shows the text being removed. A warning appears when a delta names a requirement that doesn't exist.
- **Capabilities:** the current spec, listing the pending changes that touch it, and under each requirement, which change modifies, removes or renames it. Capabilities that only exist in a change are marked NEW.
- **Use Cases** (only for projects whose changes hold `use-cases/UC-xx-<slug>.md` files, where `xx` is a number): the use cases affected by at least one pending change, meaning the change has the UC file or one of its spec-delta requirements cites `UC-xx`. For each change, the page shows a recap (the first paragraph of the proposal's Why) and the size of the change: **NEW** (no archived change has the use case), *text updated* (with a word diff against the latest archived copy), *text unchanged*, or *via requirements only*, plus the +/~/− requirements that cite it, each linking to the change's Specs tab. The use case text can be commented on. Below it, **Affected specs** shows every requirement that cites the use case, in full (with the word diff for MODIFIED/REMOVED), commentable in place; those comments are stored against the spec delta file, so they also appear on the change's Specs tab. Change pages link back to the use cases they affect. On the Overview, each change card groups its use cases into those connected by shared business rules (`BR-xx` in their Business Rules section, transitively) and standalone ones. The **Use case map** is the landing page (also reached from the button on each change card and change page). It shows every use case in the app grouped by primary actor, for one change or all pending ones: changed use cases are highlighted, unchanged ones that share a business rule with them are outlined, the rest are dimmed. It's built from the archived copies plus the pending changes' use case files. Archiving doesn't merge use cases into `specs/`, so the latest archived copy counts as the current version; it's always read, even without `--include-archive`.

- **Product spec** (only for projects in the [product spec format](${CLAUDE_PLUGIN_ROOT}/FORMAT.md), with a `docs/product/product.json`): the change it names gets a **Product** tab, opened first, showing the brief, release plan, business rules, entities, systems and autonomy rules. Its use cases come from `docs/product/use-cases/` and `work-in-progress/`, and join the use case map.

Comments are saved to `openspec/review/comments.json`. Then Claude addresses them.

## Mode 1: Start a review

1. Find the project: the nearest folder (cwd or a parent) that contains `openspec/`. If cwd has several projects below it and no `openspec/` above it, ask which project.
2. Start the server **in the background** (`run_in_background: true`):
   ```
   python3 "${CLAUDE_SKILL_DIR}/scripts/review_server.py" --root <project>
   ```
   Add `--include-archive` only if the user asks for archived changes. The port defaults to 4321 and moves up if that one is taken.
3. Read the server's output for the `URL:` line, then open it in the browser: `open <URL>` on macOS, `xdg-open <URL>` on Linux, `start <URL>` on Windows.
4. Tell the user: the URL, that they hover a block and click **+** to comment, and to come back and say "address my review comments" when done. Do not wait or poll.

## Mode 2: Address comments

1. Read `openspec/review/comments.json`. Work only on comments with `"status": "open"`; `status` is the only signal (the page sets a comment back to `open` when the user replies). If the file is missing or has none, say so and stop.
2. Each comment has `file` (relative to the project), `section` (heading path, joined with ` › `), `quote` (the commented block's text, possibly truncated), `body`, and `replies` (a thread; the latest `you` reply is the most recent ask).
3. For each comment, find the block via `section` + `quote`, then:
   - **Clear change request** → edit the artifact. Keep OpenSpec conventions (`### Requirement:`, `#### Scenario:`, WHEN/THEN bullets, delta headers such as `## ADDED Requirements`).
     - **Keep the change consistent.** Search the whole change folder (proposal, design, tasks, every spec delta, use case files) for what you edited, and update every place that says the same thing. Adding a scenario that makes the request testable is part of the edit. Mention in the reply each other file you changed.
     - **Outside the change.** If the edit also affects a current spec or an archived use case that isn't in this change, don't copy it into the change; name it in the reply so the user can decide.
     - **Side effects.** If a clear request conflicts with something else in the change, still make the edit, and point out the conflict in the reply.
     - **Completed tasks.** If the edit means a task ticked `[x]` is no longer done as written, untick it and say so in the reply.
     - **Product spec.** In a project with `docs/product/product.json`, `docs/product/` is the source of truth. Edit use cases, business rules, entities, systems and autonomy rules there, never their generated copies: the `UC-xx:` requirements, `specs/business-rules/`, the diagrams, or the generated sections of `design.md` and `tasks.md`. A comment on a generated part is about its source. Follow [FORMAT.md](${CLAUDE_PLUGIN_ROOT}/FORMAT.md) and [the method](${CLAUDE_PLUGIN_ROOT}/skills/spec-draft/references/method.md). A new `UC-xx`, `BR-xx` or `AR-xx` takes the next number from `counters` in `product.json`.
     - **Use case files.** Follow the project's use case template if it has one, and never change a `UC-xx` or `BR-xx` identifier. A new business rule takes the next number not used by any use case in the project, archive included. If the project keeps a list or diagram of use cases, keep it in agreement.
   - **Question or ambiguous request** → do not edit; answer in a reply. If the answer suggests a small edit, offer it in the reply instead of making it. The user's reply reopens the comment, and their answer becomes the request.
   - Ask in the chat only when a decision is truly the user's to make and it blocks several comments.
4. Record the outcome in `comments.json`: append `{"author": "claude", "body": "<what changed, or the answer>", "at": "<timestamp>"}` to `replies`, set `status` to `"addressed"`, and set `updated` to the same timestamp. Timestamps are UTC in the server's format, `YYYY-MM-DDTHH:MM:SS+00:00` (e.g. `2026-11-27T10:30:53+00:00`). Never set `"resolved"`; only the user resolves. Write valid JSON, keep all other fields and comments unchanged, and replace the file atomically (write a temporary file next to it, then rename it), because the page may add a comment at any time. Use 2-space indentation and a trailing newline, as the server does.
5. Validate from the project folder:
   - **Product spec:** run `node "${CLAUDE_PLUGIN_ROOT}/scripts/specs.mjs" build`, then `node "${CLAUDE_PLUGIN_ROOT}/scripts/specs.mjs" check`. This also runs `openspec validate --strict`. Fix what your edits broke, and mention the rest in the summary.
   - **Otherwise:** if the OpenSpec CLI is installed, run `openspec validate <change> --strict` for each change you touched and fix any errors.
6. Summarize in the chat: how many comments were addressed, which were answered without edits, and which files changed. The open page picks up replies within a few seconds; the user clicks **Reload files** to see the edited text. Comments whose block text changed appear under "Comments on text that has since changed" at the top of the file, which is expected.

## Stopping

When the user is done reviewing, stop the background server (kill the task, or the `review_server.py` process).

## Notes

- The server binds to 127.0.0.1 only, reads only `openspec/`, and writes only `openspec/review/comments.json`.
- Whether `openspec/review/` is committed is the user's choice. Mention it the first time comments are created in a repo, and suggest adding it to `.gitignore` if they want reviews kept local.

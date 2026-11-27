# OpenSpec skills for Claude Code

**Read, review and improve your specs in the browser, and let Claude do the editing.**

![A change open in spec-review: the affected capabilities, a comment on a requirement and Claude's answer in the thread](docs/images/review-thread.png)

[OpenSpec](https://github.com/Fission-AI/OpenSpec) puts the plan in front of the code:
a proposal, a design, requirement specs and tasks, written before anything is built.
That only pays off if people actually read the plan and say what's wrong with it.
In practice that's hard:

- A change is spread over a proposal, a design, tasks and one spec file per affected capability.
- A spec delta says `MODIFIED Requirement: X`, but you can't see what X said before.
- Feedback ends up in chat, a PR thread or someone's head, and the spec never hears about it.
- The person who knows the product best is often not the one comfortable reading Markdown in a terminal.

These skills give your OpenSpec folder a readable, commentable page that runs on your machine.
They also close the loop: you comment, Claude edits the specs, and you check the result.

| Skill | What it does | Status |
| --- | --- | --- |
| [`spec-review`](#spec-review) | Read every change and spec as a page, comment on any paragraph, and have Claude address the comments | Available |
| `spec-edit` | Edit change artifacts directly in the same page, validated as you save | Planned |
| `spec-share` | Turn a change into a single read-only HTML file for people who don't have the repo | Planned |

---

## spec-review

Ask Claude Code to *"open the spec review"*. A page opens in your browser with your project's
`openspec/` folder, organised the way the specs connect, not the way the files sit on disk.

### What you see

- **Every pending change on one page**, with the capabilities it touches and the open comments.
- **One page per change** with Proposal, Design, Specs and Tasks tabs. The Specs tab maps the
  affected capabilities: `+` added, `~` modified, `−` removed requirements.
- **What actually changes.** Each modified requirement shows a word-by-word diff against the
  current spec. A removed requirement shows the text that goes away.

  ![A modified requirement with a word-by-word diff against the current spec](docs/images/requirement-diff.png)

- **Mistakes before OpenSpec rejects them.** You get a warning when a delta modifies or removes a
  requirement that doesn't exist, or adds one that already does.
- **Capabilities as they stand today**, with which pending changes will modify, remove or rename
  each requirement.
- **Use cases, if your project has them** (`use-cases/UC-xx-<slug>.md`). A map of every use case
  by actor highlights those a change affects and outlines those linked to them by a shared
  business rule. Each use case page shows how it changed and every requirement that cites it.

  ![The use case map: changed use cases highlighted, one sharing a business rule outlined, the rest dimmed](docs/images/use-case-map.png)

### How you give feedback

Hover any paragraph, requirement, scenario or task and click **+** to comment. Comments are
threads: you can reply, resolve, reopen or delete them. They're saved in
`openspec/review/comments.json`, next to the specs they're about.

When you're done, tell Claude *"address my review comments"*. For each open comment, Claude:

- **makes the edit** when the comment is a clear request. It keeps OpenSpec's format and keeps
  the proposal, design, specs and tasks consistent with each other;
- **answers in the thread** when the comment is a question or is ambiguous, and changes nothing;
- replies with what it did and marks the comment *addressed*. Only you mark it *resolved*.

Then it runs `openspec validate --strict` on what it touched. The page shows Claude's replies
within seconds, and **Reload files** shows the edited text.

### Workflows it enables

**Review the plan before any code is written.** Run the review between proposing a change and
applying it. A wrong assumption caught in a proposal costs a comment. Caught in a pull request,
it costs a rewrite.

**Bring the product person into the loop.** Someone who would never open `specs/auth/spec.md`
can read a clean page, comment in plain words ("this should also cover invited users") and see
the spec change in response. The engineer doesn't have to translate.

**Iterate in rounds, not in chat.** Comment on ten things, hand them over in one go, check the
replies, push back in the thread where Claude got it wrong, and repeat. Every decision stays
attached to the paragraph it's about, instead of scrolling away in a conversation.

**Understand the blast radius of a change.** Before you approve it, see every capability it
touches, the exact wording that changes, and which use cases are affected, directly or through
a shared business rule.

**Check before you archive.** Once you archive, a change's deltas are merged into the main specs.
A last pass on the diffs and warnings makes sure what lands in `specs/` is what you meant.

### What you get out of it

- Fewer misunderstandings reach the code, because the plan is actually read.
- Feedback that turns into edits, with a written trace of why each one was made.
- Specs that stay valid OpenSpec after every round of changes.
- Review that includes the people who know what the product should do, not only the people who
  write the code.

### Private by design

- The page runs on `127.0.0.1` only and refuses requests made under any other host name.
- It reads only `openspec/` and writes only `openspec/review/comments.json`.
- No account, no cloud, no telemetry. Nothing leaves your machine.
- Whether to commit `openspec/review/` is up to you: commit it to keep the review history, or
  add it to `.gitignore` to keep reviews local.

---

## Install

You need [Claude Code](https://claude.com/claude-code), Python 3.9 or later (standard library
only, nothing to install), and a project with an `openspec/` folder. The `openspec` CLI is
optional; with it, Claude validates its edits.

```bash
git clone https://github.com/<owner>/openspec-skills.git
cp -R openspec-skills/skills/spec-review ~/.claude/skills/
```

Then, in any OpenSpec project, ask Claude Code:

- *"Open the spec review"*, or *"Let me review the specs in the browser"*.
- *"Address my review comments"* once you've commented.
- *"Include archived changes"* to review past changes too.
- *"Stop the spec review"* when you're done.

The page uses port 4321, or the next free one.

## Try it on the demo

[`examples/toolshed`](examples/toolshed) is a small fictional OpenSpec project: a neighbourhood
tool-lending app with an archived first release and two pending changes. It has added, modified
and removed requirements, a new capability, and use cases linked by shared business rules.

```bash
cd openspec-skills/examples/toolshed
claude
```

Then ask *"open the spec review"*. One comment is already answered by Claude. Another one
("Cap deposits at 200 euros…") is still open: ask *"address my review comments"* and watch the
proposal, spec and tasks change. `git checkout examples/toolshed` puts the demo back.

## Roadmap

- **`spec-edit`**: click into a proposal, design, task list or spec delta and edit it in the
  page. Each save is written to the file and validated. The current specs stay read-only,
  because OpenSpec changes them only when you archive.
- **`spec-share`**: one self-contained HTML file of a change, with its diffs, to send to a
  stakeholder, attach to a ticket or post in a channel. It's read-only and needs no install.

## Contributing

Issues and pull requests are welcome. The server's tests run with the standard library:

```bash
python3 -m unittest discover -s skills/spec-review/tests -v
```

## License

MIT

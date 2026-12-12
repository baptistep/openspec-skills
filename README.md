# OpenSpec skills

**Turn a product document into specs a coding agent can build from, check them without AI, and review them in the browser while Claude does the editing.**

![A change open in spec-review: the affected capabilities, a comment on a requirement and Claude's answer in the thread](docs/images/review-thread.png)

[OpenSpec](https://github.com/Fission-AI/OpenSpec) puts the plan in front of the code:
a proposal, a design, requirement specs and tasks, written before anything is built.
That only pays off if people actually read the plan and say what's wrong with it.
In practice that's hard:

- A change is spread over a proposal, a design, tasks and one spec file per affected capability.
- A spec delta says `MODIFIED Requirement: X`, but you can't see what X said before.
- Feedback ends up in chat, a PR thread or someone's head, and the spec never hears about it.
- The person who knows the product best is often not the one comfortable reading Markdown in a terminal.

And before any of that, someone has to write the plan. A product brief says what people want, but
not the use cases, the rules, the data or the requirements a coding agent needs. Writing those by
hand is slow; asking an AI in one go gives you a confident wall of text that drifts from the brief.

Three [Agent Skills](https://agentskills.io) for Claude Code that work together. Install all three or only the ones you need:

| Skill | What it does |
| --- | --- |
| [`spec-draft`](#spec-draft) | Turns a brief, PRD, notes or call transcript into a full spec, level by level, each level checked before the next |
| [`spec-check`](#spec-check) | Checks a spec with a script, not a model: gaps, broken links between levels, technology that crept into the "what" |
| [`spec-review`](#spec-review) | Opens every change and spec as a page in your browser, where you comment and Claude edits |

They share one [format](FORMAT.md): a product described for people in `docs/product/`, next to a
standard OpenSpec change for the coding agent. No custom schema, so stock `openspec validate` and
`/opsx:apply` work on it as they are. `spec-review` also works on any OpenSpec project, in this
format or not.

The method comes from [Specline](https://specline.app), where it was built and tuned on real
product documents, and is now open source here.

---

## spec-draft

Ask Claude Code to *"draft the spec from docs/brief.pdf"*. It reads the document, asks you the few
things it doesn't say (who exactly it's for, the smallest first release worth using, whether and how
far it uses AI), then writes the spec top down:

| Level | What gets written | Checked for |
| --- | --- | --- |
| 1. Direction | Brief and proposal: who it's for, their problem, why they'd switch, success measures, the outcomes it delivers | Every part filled; inferences marked for you to confirm |
| 2. Behaviour | Use cases with flows, business rules, a release plan and the journey | Every outcome delivered by a use case, every use case serving an outcome, Release 1 not empty |
| 3. Data | Entities, external systems, what the product may do on its own | Every entity, system and rule serving a use case |
| 4. Engineering | OpenSpec requirement specs, each citing the use cases and rules it implements | `openspec validate --strict` and more |
| 5. Design and tasks | Technology decisions, and implementation tasks under each use case | Generated parts left intact |

Each level runs in its own subagent and follows the levels above it exactly. After each one, a script
checks it and the subagent fixes what's wrong before the next level starts, so a gap in the use cases
doesn't silently turn into a gap in the requirements.

The first four levels stay **technology-neutral**: no languages, frameworks or AI models, only what
the product must do. A person who isn't a developer can read and sign them off. Technology choices
come last, in `design.md`, where the team can see them as choices.

`design.md` and `tasks.md` are written in two layers. A script writes what follows from the spec:
the data model and its diagram, the systems, one task group per use case in release order. The AI
adds what a script can't: the stack and architecture decisions, and the implementation tasks. When
the spec changes, the script regenerates its layer and keeps the AI's, along with every ticked task.

See [`examples/repair-cafe`](examples/repair-cafe): a one-page brief, and the spec `spec-draft`
wrote from it.

## spec-check

Ask *"check the spec"*, or run the script yourself from your project folder:

```bash
node ~/.claude/skills/spec-check/scripts/specs.mjs check
```

It reports, level by level:

- **Gaps:** a brief that doesn't say who it's for, a use case without a main flow, a rule cited but
  never defined, a requirement without a scenario.
- **Broken traces:** an outcome no use case delivers, an entity nothing uses.
- **Named technologies** in the "what" (a database, a framework, an AI model).
- **Generated files** that no longer match what they're generated from.

Then it runs `openspec validate --strict`. The same files always give the same report, so it's
safe in CI. Claude explains the report and offers to fix it.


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

In a project in the [product spec format](FORMAT.md), the change gets a **Product** tab with the
brief, release plan, rules, entities and systems, and comments on them are addressed in
`docs/product/`, then rebuilt and checked.

### Private by design

- The page runs on `127.0.0.1` only and refuses requests made under any other host name.
- It reads only `openspec/` and writes only `openspec/review/comments.json`.
- No account, no cloud, no telemetry. Nothing leaves your machine.
- Whether to commit `openspec/review/` is up to you: commit it to keep the review history, or
  add it to `.gitignore` to keep reviews local.

---

## Install

You need [Claude Code](https://claude.com/claude-code), Node 20 or later (for `spec-draft` and
`spec-check`; nothing to install) and Python 3.9 or later (for `spec-review`; standard library
only). The [OpenSpec CLI](https://github.com/Fission-AI/OpenSpec) is optional: with it, every
check also runs `openspec validate --strict`.

With the [skills CLI](https://github.com/vercel-labs/skills), which lets you pick the skills and
whether they go in your project or in `~/.claude/skills/`:

```bash
npx skills add baptistep/openspec-skills
```

Or by hand: copy the folders under [`skills/`](skills) into `~/.claude/skills/` (for all your
projects) or `.claude/skills/` (for one). Each skill folder is complete on its own.

Then, in your project, ask:

- *"Draft the spec from docs/brief.pdf"* to write a new spec.
- *"Check the spec"* after editing it.
- *"Open the spec review"* to read and comment in the browser, then *"address my review
  comments"*. Add *"include archived changes"* to review past changes too, and *"stop the spec
  review"* when you're done.

## Choosing models

`spec-draft` starts each level with its own model, so a draft costs what each level needs and no more:

| Work | Model | Effort | Why |
| --- | --- | --- | --- |
| Direction, use cases, business rules, release plan | Claude Opus 5.5 | high | Everything below follows from these. A vague outcome or a missing rule here turns into missing requirements and wrong code later. |
| Data model, systems, requirement specs | Claude Sonnet 5.5 | medium | Mostly structured work that follows decided levels closely, and the check catches what it misses. |
| Design decisions and implementation tasks | Claude Opus 5.5 | high | Architecture trade-offs, and reading an existing codebase. |
| Addressing review comments | Your session's model | — | Sonnet 5.5 is fine for wording and local edits; switch to Opus 5.5 when a comment reshapes use cases or the direction. |
| `spec-check`, `build`, the review page | None | — | Plain scripts. They cost nothing and give the same answer every time. |

- **Long or messy sources** (a 60-page PRD, contradictory notes, several call transcripts):
  run the session on **Claude Fable 5.2**, and change `opus` to `fable` for the direction and
  behaviour levels in the table at the top of `spec-draft/SKILL.md`. It costs more, and it's worth it when
  Opus misses the point of the document.
- **Don't draft with Haiku.** It's fine for quick questions about a spec, but it loses the
  thread between levels.
- **What a draft costs:** the [`repair-cafe`](examples/repair-cafe) example (a one-page brief, 10 use
  cases, 31 requirements, 162 tasks) took about 30 minutes and about $3.50 of API usage, all five
  levels included.
- **To spend less**, skip the design level and let the team write the decisions, or draft
  levels 1 to 3 only and add the requirement specs later.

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

- **`spec-update`**: change the direction or a use case and cascade the edit down the levels, keeping
  identifiers and what still holds.
- **`spec-book`**: the whole product spec as one readable page, with the use case map and diagrams.

- **`spec-edit`**: click into a proposal, design, task list or spec delta and edit it in the
  page. Each save is written to the file and validated. The current specs stay read-only,
  because OpenSpec changes them only when you archive.
- **`spec-share`**: one self-contained HTML file of a change, with its diffs, to send to a
  stakeholder, attach to a ticket or post in a channel. It's read-only and needs no install.

## Contributing

Issues and pull requests are welcome.

- Each skill is installed on its own, so it carries its own copy of what it shares with the
  others: `scripts/specs.mjs`, `references/format.md` and `references/method.md`. Don't edit the
  copies. `specs.mjs` is generated from [`tooling/`](tooling), `format.md` from
  [FORMAT.md](FORMAT.md) and `method.md` from `skills/spec-draft/references/method.md`. In
  `tooling/`, run `npm install`, `npm test` and `npm run typecheck`, then `npm run build` to
  regenerate every copy, and commit them. CI fails when a copy is out of date.
- The review server's tests use only the standard library:

  ```bash
  python3 -m unittest discover -s skills/spec-review/tests -v
  ```
- A change to [FORMAT.md](FORMAT.md) needs a matching change in `tooling/`. Its sample is checked
  against what the scripts write.

## License

MIT

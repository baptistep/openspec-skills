---
name: spec-draft
description: Draft a complete product spec from a document (brief, PRD, notes, call transcript) or a description, in four levels (direction, then use cases and business rules with a release plan, then data and systems, then OpenSpec requirement specs), each checked without AI before the next, then add design decisions and implementation tasks. Use when the user wants to turn a product idea or document into specs, write use cases and requirements for a new product, or start an OpenSpec project from a document.
---

# spec-draft

Turns a product document into a spec in the [product spec format](${CLAUDE_PLUGIN_ROOT}/FORMAT.md): `docs/product/` for people to read, plus one OpenSpec change for a coding agent to build from. The spec is written top down, one level at a time. Each level follows the ones above it and is checked by a script before the next one starts.

| Level | Writes | Agent | Model |
| --- | --- | --- | --- |
| 1. direction | brief, proposal | `spec-direction` | Opus, effort high |
| 2. behaviour | use cases, business rules, release plan | `spec-behaviour` | Opus, effort high |
| 3. data | entities, systems, autonomy rules | `spec-data` | Sonnet, effort medium |
| 4. engineering | requirement specs | `spec-engineering` | Sonnet, effort medium |
| 5. design and tasks | Decisions in design.md, implementation tasks | `spec-design` | Opus, effort high |

The levels everything else follows get the strongest model. The agents are this plugin's, so call them by their plugin name, for example `openspec-skills:spec-direction`.

The script is `node "${CLAUDE_PLUGIN_ROOT}/scripts/specs.mjs"` (Node 20 or later). Give its full path to each agent.

## 1. Gather the input

- **Source.** Get the document's path, or the idea in the user's own words. Read it yourself. You read PDFs, Word files and images directly; for a Word file you can't open, ask for a PDF or pasted text.
- **Existing spec.** If `docs/product/product.json` already exists, stop. This skill starts a spec, it doesn't rewrite one. Offer `spec-check` instead, or editing the spec directly.
- **Questions.** Check the source against [questions.md](references/questions.md). Ask what it doesn't answer, in one message, each with your best guess, so the user can confirm in one reply. Always settle the first release, who it's for, and whether and how far it uses AI.
- **Change name.** Suggest `create-<product-name>` (lowercase, dashes) and use it unless the user objects.

Save the user's answers to `docs/product/answers.md`, so every agent reads the same thing. It isn't part of the format, and the user may delete it at the end.

## 2. Start the spec

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/specs.mjs" init <change-name>
```

This writes every file of the format, empty, with its headings.

## 3. Write the levels, in order

For each level in turn (direction, behaviour, data, engineering), launch its agent. Run them one after another, never in parallel. Give each agent:

- the project folder and the change name;
- the source document's path and `docs/product/answers.md`;
- the full path to `specs.mjs`;
- for levels below direction, a line saying the levels above are decided and must be followed.

Each agent writes its files, runs `build` and `check --level <its level>`, fixes what the check reports once, and returns a report. After each one:

- Run `check --level <level>` yourself. If problems remain at that level or above, fix the clear ones directly (the rules are in [method.md](references/method.md)), or send them back to the agent once. Don't move on with a broken level: everything below would inherit it.
- Keep the agent's list of inferences for the summary.

**Optional checkpoint.** If the user asked to review as you go, stop after direction and after behaviour. Show them what was written and wait. The direction and use cases are where a person's judgement matters most.

## 4. Design and tasks

When `check` (all levels, with `openspec validate --strict`) is clean, launch `spec-design`. It writes the Decisions in `design.md` and the implementation tasks in `tasks.md`, reading the codebase if there is one. Then run `build` and `check` one last time.

## 5. Hand over

Tell the user, briefly:

- what the spec holds: the number of use cases per release, business rules, entities and capabilities, and where to start reading (`docs/product/brief.md`, then `releases.md`);
- what was inferred and needs their confirmation: the `assumed` parts in `product.json` and the agents' inferences;
- the use cases left To confirm, in `docs/product/work-in-progress/`;
- anything `check` still reports;
- next steps:
  - review it in the browser with `spec-review` ("open the spec review"), where they can comment and have you edit;
  - re-run `spec-check` after any hand edit;
  - build it with OpenSpec's apply workflow (`/opsx:apply`) when they're happy.

## Notes

- **Cost.** A full draft runs five agents, two of them on Opus at high effort. For a short idea, offer to skip the design level and let the team write the Decisions.
- **Partial drafts.** If the user only wants the product docs (levels 1 to 3), stop after data and say that the engineering level can come later.
- **If an agent can't run** (for example, its model isn't available to the user), write that level in the main conversation instead, following the agent's file in `${CLAUDE_PLUGIN_ROOT}/agents/` as instructions.

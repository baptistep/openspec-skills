---
name: spec-check
description: Check a product spec (docs/product/ plus its OpenSpec change) for gaps, named technologies, broken traceability and out-of-date generated files, with no AI, then explain and fix what it finds. Use when the user asks to check, validate or lint the product spec, asks whether the spec is ready to build, or after editing use cases, business rules, entities or requirement specs by hand.
---

# spec-check

Checks a spec in the [product spec format](${CLAUDE_PLUGIN_ROOT}/FORMAT.md): `docs/product/` (brief, releases, use cases, business rules, entities, systems, autonomy rules) and one OpenSpec change built from it. The check is a script, not a judgement: the same files always give the same report.

## Run it

From the project folder (the one holding `docs/product/`):

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/specs.mjs" check
```

Add `--level direction|behaviour|data|engineering` to check only up to that level, `--json` for a machine-readable report, `--no-validate` to skip `openspec validate --strict` (it runs at the engineering level when the `openspec` CLI is installed). Exit code 0 means nothing to fix.

If it says there is no `docs/product/product.json`, the project has no product spec yet: offer the `spec-draft` skill instead.

## Read the report

Problems are grouped by level, each with where it is and what's wrong:

- **direction**: the brief or proposal misses who it's for, why they'd choose it, a name, a why, or the outcomes in What Changes; or the vision isn't one sentence.
- **behaviour**: a confirmed use case lacks an actor or main flow, cites a business rule that doesn't exist, or Release 1 is empty; an outcome no use case delivers, or a use case that delivers none (from `traces.delivers` in `product.json`).
- **data**: a use case uses an entity that isn't defined, an entity name is duplicated, a system doesn't say what's needed from it, an autonomy rule is missing for a product that drafts or acts; an entity, system or autonomy rule that serves no confirmed use case (from `traces.serves`).
- **engineering**: a requirement without SHALL or MUST, over 500 characters, without a scenario or a WHEN/THEN, a duplicate requirement name, a purpose under 50 characters; then whatever `openspec validate --strict` reports.
- **Names technologies** at any level: a language, framework, data store, host or AI model outside `systems.md` and `autonomy.md`. The spec says what, never how. Technology choices go in the Decisions section of `design.md`, which isn't checked.
- **Text build would drop**: lines a person wrote outside the sections the format reads (a paragraph after a list, an unknown section, an `AND` line in a scenario). `build` refuses until they're placed. Show each line to the user and offer to move it into the section it belongs to, or to delete it; never run `build --force` unless they ask to drop it.
- **Out of date**: generated files that don't match what they're generated from. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/specs.mjs" build`, then check again. Validation waits until nothing is out of date.

## Fix it

Report the problems to the user in plain words, grouped the same way, then offer to fix them. When they agree:

- Edit the files people edit: `docs/product/*.md` and the capability specs under `openspec/changes/<change>/specs/` (except `business-rules/` and the `UC-xx:` requirements, which are generated from `docs/product/`). Follow [FORMAT.md](${CLAUDE_PLUGIN_ROOT}/FORMAT.md) and the rules in [the method](${CLAUDE_PLUGIN_ROOT}/skills/spec-draft/references/method.md).
- Never change a `UC-xx`, `BR-xx` or `AR-xx` identifier. A new one takes the next free number from `counters` in `product.json`.
- Fix the top level first: a problem in the direction can change everything below it.
- A missing trace usually means a real gap (an outcome nobody delivers, an entity nothing uses). Ask the user whether to add what's missing or remove what's unused, rather than editing `traces` to make the check pass.
- Then run `build` and `check` again, and say what's left.

# The four levels

Write one level at a time, top down. Each level follows the levels above it exactly: never contradict them, and make everything you write follow from them. If a level above is wrong, say so instead of working around it.

Every file already exists with its headings (`specs.mjs init` creates them). Replace `_None._` with content where there is some, and keep the headings and field lines exactly as [FORMAT.md](../../../FORMAT.md) shows them.

After writing a level, run `specs.mjs build`, then `specs.mjs check --level <level>`, from the project folder. `specs.mjs` is in the skill's `scripts/` folder; the skill or the prompt you're following gives its full path.

`build` regenerates the derived files (diagrams, folded requirements, design, tasks) and normalises what you wrote, so read a file again before editing it after a build. If it refuses because it would drop text, that text is outside the sections the format reads: move it into one (or into a scenario of its own), then build again. Never use `--force` to get past it.

## 1. direction

Files:
- `docs/product/brief.md`
- `docs/product/product.json`: `product.idea`, `product.ai.effect` when part of the product uses AI (`answers`, `drafts` or `acts`; leave `ai` out otherwise), `kind`, and `assumed`
- `openspec/changes/<change>/proposal.md`: its `# Proposal: <name>` title, and the Why, Vision, Current Situation and Alternatives, Success Measures, What Changes and Impact sections

Leave the proposal's Capabilities and Releases sections to the build.

What Changes lists the outcomes the product delivers, one per item. Every level below must deliver each of them, so list every outcome the product is for, and nothing it isn't.

## 2. behaviour

Files:
- `docs/product/use-cases/UC-xx-<slug>.md`, one per use case. Use the next free number from `counters.nextUseCase` in `product.json`. The build renames the file to the right slug and moves use cases To confirm into `work-in-progress/`.
- `docs/product/business-rules.md`, numbered from `counters.nextBusinessRule`.
- `docs/product/releases.md`: the `## Journey` steps, then one `## Release N: <headline>` per release with Objectives, Reasoning and Use Cases.
- `traces.delivers` in `product.json`.

Rules:
- Every use case delivers at least one outcome from What Changes, and every outcome is delivered by at least one use case. Record this in `traces.delivers`: one entry per What Changes item, with its exact wording and the ids of the use cases that deliver it.
- Plan the releases. Give each use case:
  - its `**Status:**`;
  - its `**Release:**`: `Release N`, or `Not planned`. A use case To confirm is never planned.
  - its `**Step:**`: the journey step's name, word for word;
  - its `**Depends on:**`: the use cases it depends on.
- Release 1 follows what the person said about the smallest first release worth using, and holds at least one Core use case. No use case is planned before one it depends on.
- Name the entities each use case uses, as plain singular business nouns. The data level defines them.

## 3. data

Files:
- `docs/product/entities.md`: one `## <Entity>` per entity, with a description and `**Attributes:**`, then `## Relationships`. The build writes the diagram.
- `docs/product/systems.md`
- `docs/product/autonomy.md`
- `traces.serves` in `product.json`

Rules:
- Define exactly the entities the use cases name, with those exact names. Add only the systems and autonomy rules the use cases need.
- Record in `traces.serves` one entry per entity (`"kind": "entity"`, by name), system (`"kind": "system"`, by name) and autonomy rule (`"kind": "autonomy"`, by id), each with the ids of the use cases it serves.
- Autonomy rules depend on `product.ai.effect`:
  - **drafts or acts:** write a rule for each action the product may take in another system, numbered from `counters.nextAutonomyRule`.
  - **otherwise:** leave the file as `_None._ This product takes no actions in other systems.`

## 4. engineering

Files: `openspec/changes/<change>/specs/<capability>/spec.md`, one per capability:

```markdown
# Spec Delta

## Purpose

<one or two sentences, at least 50 characters>

## ADDED Requirements

### Requirement: <name>
The product SHALL ... (UC-01, BR-02).

#### Scenario: <name>
- **WHEN** ...
- **THEN** ...
```

Rules:
- Write the requirements that make the use cases and business rules work, each citing the UC, BR and AR ids it implements.
- Don't write `specs/business-rules/` or `UC-xx:` requirements: the build adds them.

## 5. design and tasks

This level isn't technology-neutral: it's where the team's building choices go. It comes after a clean `check` at the engineering level. `check` doesn't look for technology names in `design.md` or `tasks.md`, so name technologies freely there. Name current versions, for example the AI model you'd use today, and say they're a choice to revisit.

- **`design.md`:** the build writes every section except **Decisions**. Write Decisions as a list of choices, each with its reason and the alternative set aside: architecture, languages and frameworks, data storage, hosting, AI models, and how each external system in `systems.md` is reached.
  - **Existing codebase:** read it first and follow what's already chosen.
  - **New project:** propose a stack and mark each choice as a proposal for the team to confirm.
  - **Extra sections:** add `## Risks / Trade-offs` or `## Open Questions` when there's something to say. The build keeps sections it doesn't write.
- **`tasks.md`:** the build writes one group per use case, in release order, with a task per requirement and rule and an end-to-end check. Under each group's generated tasks, add the implementation tasks a developer needs (data, screens, integrations, tests), as `- [ ] N.M <task>` lines. Add a group for shared work, such as "Project setup", before the Checks group. The build renumbers the tasks, and keeps the added ones and every tick.
- Then run `build` and a full `check`.

# The product spec format

The skills write, check and read one format: a product described for people in `docs/product/`, and the same product as an [OpenSpec](https://github.com/Fission-AI/OpenSpec) change that a coding agent builds from.

- `docs/product/`: the product as people read it (the brief, the release plan, use cases, business rules, entities, systems and autonomy rules) and `product.json`. **This folder is the source of truth.** Edit the product here.
- `openspec/`: one change in OpenSpec's default `spec-driven` schema, with every artifact written (proposal, specs, design, tasks), so `openspec status` reports it ready to apply. No custom schema: stock `openspec validate --strict` accepts it.

Only **confirmed** use cases (Core, Optional or Later) are in `openspec/`. Use cases still to confirm are kept apart, in `docs/product/work-in-progress/`.

`scripts/specs.mjs` reads both folders and rewrites what is generated from them (see [Generated parts](#generated-parts)). The format is versioned by `formatVersion` in `product.json`; this document describes version **5**. Tested against OpenSpec **2.0.0**.

## Layout

```
openspec/
  config.yaml                     schema: spec-driven
  specs/                          empty until the change is archived
  changes/
    archive/
    <change-name>/
      .openspec.yaml              schema + creation date
      proposal.md
      specs/<capability>/spec.md  one per capability, as ADDED requirements
      specs/business-rules/spec.md  generated from docs/product/business-rules.md
      design.md                   generated, plus the team's Decisions
      tasks.md                    generated, plus implementation tasks
docs/product/
  product.json                    metadata and traces (see below)
  brief.md                        product brief
  releases.md                     the release plan
  use-cases/diagram.md            generated from the confirmed use cases
  use-cases/UC-01-<slug>.md       one file per confirmed use case
  work-in-progress/UC-04-<slug>.md  one file per use case still to confirm
  business-rules.md
  entities.md
  systems.md                      external systems the product connects to
  autonomy.md                     what it may do in other systems on its own
```

The format describes one product as one change: the first release and the ones after it, planned together before anything is built. Once the change is archived, its requirements live in `openspec/specs/` and later work is ordinary OpenSpec changes.

## The four levels

The spec is written top down. Each level follows the levels above it exactly, and every item traces to an item above it.

| Level | Files | Traces |
| --- | --- | --- |
| 1. Direction | `brief.md`, the proposal's Why, Vision, Current Situation, Success Measures and What Changes | — |
| 2. Behaviour | use cases, `business-rules.md`, `releases.md` | each use case delivers an outcome listed in What Changes, and each outcome is delivered |
| 3. Data and systems | `entities.md`, `systems.md`, `autonomy.md` | each entity, system and autonomy rule serves a confirmed use case |
| 4. Engineering | `openspec/changes/<change>/specs/<capability>/spec.md` | each requirement cites the `UC-xx`, `BR-xx` and `AR-xx` it implements |

The traces of levels 2 and 3 are not visible in the Markdown, so `product.json` records them under `traces` (see below).

## Generated parts

`node scripts/specs.mjs build` rewrites these from the files people edit, with no AI and no dates, so the same input always gives the same files. It also rewrites the files people edit in a standard layout, so it refuses, writing nothing, when that would drop text outside the sections this document describes (a paragraph after a list, an unknown section, an `AND` line in a scenario), and names each line. Move the text into a section the format reads, or delete it; `build --force` drops it.

- `docs/product/use-cases/diagram.md`, the `erDiagram` in `entities.md`, and `product.json` (its counters, the use case order and the release and step ids);
- the use cases moved between `use-cases/` and `work-in-progress/` to match their status;
- `specs/business-rules/spec.md`, and one `UC-xx: <name>` requirement per confirmed use case, folded into the capability whose requirements cite it most, or into `specs/use-cases/` when none does. Its scenarios are the main flow and each alternate flow. When it depends on other use cases, its text ends with `It depends on UC-xx.` Edit the use cases and rules in `docs/product/`, not these requirements;
- the proposal's Capabilities and Releases sections;
- `design.md` and `tasks.md`, as below.

**Design and tasks** are written in two layers. The script writes the part that follows from the specs; the AI, or the team, writes the rest, and the script keeps it:

- `design.md` holds the context, goals and non-goals, the data model with its diagram, the systems by role and the autonomy rules, all generated. The **Decisions** section, and any section the script doesn't write, are kept as they are: that is where the technology choices go (stack, architecture, trade-offs).
- `tasks.md` has one group per confirmed use case, release by release (each heading names its release), then the use cases not planned, then the requirements no use case covers, then the checks. Within a release, use cases follow the journey's order and then the map's order, except that a use case comes after those it depends on. Each generated task is an unchecked box that says how it is verified. Tasks added to a group are kept after its generated tasks, a group the script doesn't write is kept before the checks, and every box keeps its tick. A group of a use case that no longer exists is dropped, and the script names the tasks it drops.

`brief.md` is the product brief: **Idea**, **Kind** ("Internal tool, for our own team." or "Product for customers."), **Who It Is For**, **Stakeholders** (a bullet list), **Their Problem**, **Value Proposition**, **Why Us** (**Why Build, Not Buy** for an internal tool), **Scope** and **Non-Goals**. The idea is also kept in `product.json`; the one in `brief.md` wins when they differ.

`releases.md` is the release plan. It starts with `## Journey`, the steps people go through, numbered in order and shared by every user. Then comes one `## Release N: <headline>` section per release, in order (Release 1 is the next release), each with `### Objectives` (a bullet list), `### Reasoning` and `### Use Cases` (in the map's order); then `## Not Planned` (confirmed use cases in no release) and `## Work in Progress`. Each use case file says where it stands, and is the source of truth on import:

- `**Status:**` Core, Optional, Later, To confirm or To delete (To delete marks a use case to remove at the next build);
- `**Release:**` `Release N` or `Not planned`;
- `**Step:**` the name of its journey step, or `Unsorted`;
- `**Depends on:**` the use cases it depends on, or `_None._`.

`autonomy.md` has one `## AR-xx: <action>` section per rule, with `**System:**`, `**Level:**` (On its own, After a person approves, Never), `**Limits:**` and `**Can be undone:**` lines and an optional note. A product that neither drafts nor acts says `_None._ This product takes no actions in other systems.`

`product.json` records the product (its idea and, when part of it uses AI, how far that AI goes: `answers`, `drafts` or `acts`), its `kind` (`internal` or `customers`; the Kind in `brief.md` wins when they differ), the change's name, the next free identifiers, `useCaseOrder` (the map's order of the use cases), `releases` and `journey` (the release and step ids in order, which the markdown names by number and by name), and `assumed`: the parts of the product direction that were inferred and that the person hasn't confirmed (`forWhom`, `problem`, `successMeasures`, `valueProp`, `currentSituation`, `whyUs`, `stakeholders`, `vision`).

It may also hold `traces`, written by whoever writes levels 2 and 3 and checked by `specs.mjs check`:

```json
"traces": {
  "delivers": [{ "outcome": "<a What Changes item, word for word>", "useCases": ["UC-01"] }],
  "serves": [{ "item": "Policy Document", "kind": "entity", "useCases": ["UC-01"] }]
}
```

`serves` has one entry per entity (by name), system (by name) and autonomy rule (by id, `kind: "autonomy"`). When `traces` is absent, those two checks are skipped.

`proposal.md` has OpenSpec's sections (Why, What Changes, Capabilities, Impact) plus three of its own after Why: **Vision** (one sentence), **Current Situation and Alternatives**, and **Success Measures** (a bullet list), and ends with **Releases**: each release's headline, objectives and use cases.

## Earlier formats

The scripts only read `formatVersion` 5. Earlier layouts, including `product-spec` and `agent-spec` changes, are refused with an explanation.

## Rules

- **Identifiers.** Use cases are `UC-xx`, business rules `BR-xx`, autonomy rules `AR-xx`, releases `REL-xx` and journey steps `STEP-xx` (in `product.json` only). An identifier never changes once assigned and is never reused after deletion; `docs/product/product.json` keeps the next free number.
- **Technology-neutral.** No languages, frameworks, hosting providers or AI models anywhere in these files.
- **Named systems.** The one exception: `docs/product/systems.md` names the external systems the product connects to (for example SharePoint or Microsoft Teams) as the business knows them, because they are context rather than build choices. Each has a role (`Where it starts`, `Where knowledge lives`, `Where it acts`, `Sign-in`, `Payments` or `Other system`) and says what the product needs from it.
- **Traceability.** Requirements mention the `UC-xx`, `BR-xx` and `AR-xx` they implement, the tasks name the use cases they build, and tests in the built project name them too.
- **Diagrams** are Mermaid, generated from the structured content: a flowchart linking actors to confirmed use cases, and an `erDiagram` for entities.
- **Escaping.** A line of user text that starts with `#` is written as `\#` so it can't open a heading.
- **Empty sections** are written as `_None._`.

## Completeness

`specs.mjs check` reports every gap below (`tooling/src/what/completeness.ts`). A spec is ready to build when it reports none:

- the brief says who the product is for and why they would choose it, and Release 1 holds at least one confirmed use case (non-goals are optional);
- every confirmed use case has a name, a primary actor and at least one main flow step (use cases to confirm don't count);
- every `BR-xx` a use case refers to exists, and so does every entity it uses;
- every business rule has a name and a description; entity names are unique;
- every system has a name and says what the product needs from it;
- requirement specs pass `openspec validate --strict`: at least one spec, at least one requirement per spec, SHALL or MUST wording, at most 500 characters, at least one scenario, no duplicate requirement names;
- additionally, each capability's purpose is at least 50 characters (OpenSpec warns about this when archiving) and each scenario has a name, a WHEN and a THEN.

It also reports named technologies outside `systems.md` and `autonomy.md`, and broken traces. `tooling/test/openspec-parity.test.ts` checks that it never accepts specs the OpenSpec CLI rejects.

## Sample

These files come from the HR Policy Assistant sample (`tooling/test/fixtures/sample-what.ts`); the second `autonomy.md` comes from a sales assistant whose AI drafts and sends emails (`sample-autonomy.ts`). `tooling/test/export-format-doc.test.ts` checks that they match what the scripts write and that they validate.

File: `docs/product/product.json`

~~~~json
{
  "formatVersion": 5,
  "product": {
    "idea": "Employees ask HR policy questions and get answers from the HR handbook, with the source shown.",
    "ai": {
      "effect": "answers"
    }
  },
  "kind": "internal",
  "change": "create-hr-policy-assistant",
  "counters": {
    "nextUseCase": 3,
    "nextBusinessRule": 4,
    "nextAutonomyRule": 1,
    "nextRelease": 2,
    "nextStep": 3
  },
  "assumed": [],
  "useCaseOrder": [
    "UC-01",
    "UC-02"
  ],
  "releases": [
    "REL-01"
  ],
  "journey": [
    "STEP-01",
    "STEP-02"
  ]
}
~~~~

File: `docs/product/brief.md`

~~~~markdown
# Product Brief

## Idea

Employees ask HR policy questions and get answers from the HR handbook, with the source shown.

## Kind

Internal tool, for our own team.

## Who It Is For

Employees of a mid-sized company, and the HR team that answers their questions today.

## Stakeholders

- HR director: fewer repeated questions to the team.
- Legal: no answer that reads as legal advice.

## Their Problem

Employees can't find policy answers quickly, so they email HR, who answer the same questions every week.

## Value Proposition

A trustworthy answer in seconds, taken only from the company's own HR documents, with the source shown.

## Why Build, Not Buy

Off-the-shelf HR assistants can't answer from our own policies, and they charge per employee.

## Scope

- Answering HR policy questions from the HR handbook.
- Keeping the documents up to date.

## Non-Goals

- Giving legal advice.
- Answering questions about individual salaries.
~~~~

File: `docs/product/releases.md`

~~~~markdown
# Release Plan

## Journey

1. Get an answer
2. Keep the documents current

## Release 1: Employees get policy answers without emailing HR

### Objectives
- Employees ask a policy question and get an answer with its sources.

### Reasoning
Answering questions is the value; HR updates documents by hand for now.

### Use Cases
- UC-01: Ask a policy question

## Not Planned

- UC-02: Update policy documents

## Work in Progress

_None._
~~~~

File: `docs/product/use-cases/UC-01-ask-a-policy-question.md`

~~~~markdown
# UC-01: Ask a policy question

**Primary actor:** Employee
**Status:** Core
**Release:** Release 1
**Step:** Get an answer
**Depends on:** _None._

## Preconditions
- At least one policy document is available.

## Main Flow
1. The employee asks a question in plain language.
2. The agent finds the relevant passages in the policy documents.
3. The agent answers and lists the documents it used.

## Alternate Flows
### 2a. No relevant passage is found
1. The agent says it cannot answer from the documents and suggests contacting HR.

## Postconditions
- The employee has an answer with its sources, or knows to contact HR.

## Business Rules
- BR-01
- BR-02

## Entities
- Policy Document
- Passage
~~~~

File: `docs/product/business-rules.md`

~~~~markdown
# Business Rules

## BR-01: Answers come only from the documents
The agent answers only with information found in the policy documents.

## BR-02: Answers cite their sources
Every answer lists the documents it is based on.

## BR-03: Only HR manages documents
Only HR staff can add, replace or remove policy documents.
~~~~

File: `docs/product/entities.md`

~~~~markdown
# Entity Model

```mermaid
erDiagram
  POLICY_DOCUMENT["Policy Document"] {
    string title
    string last_updated
  }
  PASSAGE["Passage"] {
    string text
  }
  POLICY_DOCUMENT ||--o{ PASSAGE : "contains"
```

## Policy Document
A document from the HR handbook.

**Attributes:**
- title: The document's title.
- last updated: When HR last changed it.

## Passage
A part of a policy document that can answer a question.

**Attributes:**
- text: The content of the passage.

## Relationships
- Policy Document -> Passage (one-to-many): contains
~~~~

File: `docs/product/systems.md`

~~~~markdown
# Systems and Connections

## Microsoft Teams
**Role:** Where it starts

Employees ask their questions in a Teams chat and get the answer there.

## SharePoint
**Role:** Where knowledge lives

The agent reads the HR policy documents from the HR SharePoint site.
~~~~

File: `docs/product/autonomy.md`

~~~~markdown
# Autonomy Rules

_None._ This product takes no actions in other systems.
~~~~

File: `docs/product/autonomy.md` (a product whose AI drafts or acts)

~~~~markdown
# Autonomy Rules

## AR-01: Send a follow-up email
**System:** Gmail
**Level:** On its own
**Limits:** Up to 50 a day
**Can be undone:** No

Only to prospects who already replied once.

## AR-03: Send a first email
**System:** Gmail
**Level:** After a person approves
**Limits:** _None._
**Can be undone:** No
~~~~

File: `openspec/changes/create-hr-policy-assistant/proposal.md`

~~~~markdown
# Proposal: HR Policy Assistant

## Why

Employees spend time searching the HR handbook and asking HR the same questions.

## Vision

Employees get a trustworthy answer to any HR policy question in seconds, and HR spends its time on people instead of repeated emails.

## Current Situation and Alternatives

Employees email HR or search the intranet, and answers take days.

A longer FAQ page was considered but goes out of date quickly; a dedicated HR helpdesk person was too costly.

## Success Measures

- Half as many policy emails to HR within three months.
- Employees rate answers useful.

## What Changes

- Employees can ask questions about HR policies in plain language.
- HR staff can keep the policy documents the agent answers from up to date.

## Capabilities

### New Capabilities
- `policy-answers`: Lets employees get answers to HR policy questions grounded in the official policy documents.
- `policy-documents`: Lets HR staff manage the set of policy documents the agent answers from.
- `business-rules`: The business rules the product must always respect, each checked where a use case applies it.

### Modified Capabilities
_None._

## Impact

Fewer repetitive questions to the HR team.

## Releases

### Release 1: Employees get policy answers without emailing HR

- Employees ask a policy question and get an answer with its sources.

Use cases: UC-01
~~~~

File: `openspec/changes/create-hr-policy-assistant/specs/policy-answers/spec.md`

~~~~markdown
# Spec Delta

## Purpose

Lets employees get answers to HR policy questions grounded in the official policy documents.

## ADDED Requirements

### Requirement: Answer from documents only
The agent SHALL answer policy questions only with information found in the policy documents (UC-01, BR-01).

#### Scenario: Question covered by a document
- **WHEN** an employee asks a question covered by a policy document
- **THEN** the agent answers using that document

#### Scenario: Question not covered
- **WHEN** an employee asks a question no document covers
- **THEN** the agent says it cannot answer and suggests contacting HR

### Requirement: Cite sources
Every answer SHALL list the policy documents it is based on (UC-01, BR-02).

#### Scenario: Answer with sources
- **WHEN** the agent answers a question
- **THEN** the answer lists the titles of the documents used

### Requirement: UC-01: Ask a policy question
The product SHALL let Employee ask a policy question (UC-01, BR-01, BR-02).

#### Scenario: Main flow
- **WHEN** at least one policy document is available, and the employee asks a question in plain language
- **THEN** the employee has an answer with its sources, or knows to contact HR

#### Scenario: 2a. No relevant passage is found
- **WHEN** no relevant passage is found
- **THEN** the agent says it cannot answer from the documents and suggests contacting HR
~~~~

File: `openspec/changes/create-hr-policy-assistant/specs/business-rules/spec.md`

~~~~markdown
# Spec Delta

## Purpose

The business rules the product must always respect, each checked where a use case applies it.

## ADDED Requirements

### Requirement: BR-01: Answers come only from the documents
The product MUST respect this rule: The agent answers only with information found in the policy documents.

#### Scenario: Rule applies
- **WHEN** UC-01 (Ask a policy question) runs
- **THEN** the agent answers only with information found in the policy documents.

### Requirement: BR-02: Answers cite their sources
The product MUST respect this rule: Every answer lists the documents it is based on.

#### Scenario: Rule applies
- **WHEN** UC-01 (Ask a policy question) runs
- **THEN** every answer lists the documents it is based on.

### Requirement: BR-03: Only HR manages documents
The product MUST respect this rule: Only HR staff can add, replace or remove policy documents.

#### Scenario: Rule applies
- **WHEN** UC-02 (Update policy documents) runs
- **THEN** only HR staff can add, replace or remove policy documents.
~~~~

File: `openspec/changes/create-hr-policy-assistant/tasks.md`

~~~~markdown
# Tasks: HR Policy Assistant

## 1. UC-01: Ask a policy question (Release 1)

- [ ] 1.1 Implement "Answer from documents only" (policy-answers) and verify its scenarios pass as tests
- [ ] 1.2 Implement "Cite sources" (policy-answers) and verify its scenarios pass as tests
- [ ] 1.3 Implement "UC-01: Ask a policy question" (policy-answers) and verify its scenarios pass as tests
- [ ] 1.4 Enforce BR-01 where UC-01 applies it and verify a test named after BR-01 passes
- [ ] 1.5 Enforce BR-02 where UC-01 applies it and verify a test named after BR-02 passes
- [ ] 1.6 Verify the UC-01 main flow end to end

## 2. UC-02: Update policy documents (Not planned)

- [ ] 2.1 Implement "Only HR manages documents" (policy-documents) and verify its scenarios pass as tests
- [ ] 2.2 Implement "UC-02: Update policy documents" (policy-documents) and verify its scenarios pass as tests
- [ ] 2.3 Enforce BR-03 where UC-02 applies it and verify a test named after BR-03 passes
- [ ] 2.4 Verify the UC-02 main flow end to end

## 3. Checks

- [ ] 3.1 Run `openspec validate create-hr-policy-assistant --strict` and verify it passes
- [ ] 3.2 Run the tests and verify they all pass
- [ ] 3.3 When the repository has `scripts/check-coverage.mjs`, run it and verify every UC, BR and AR has a test
~~~~

File: `openspec/changes/create-hr-policy-assistant/design.md`

~~~~markdown
# Design: HR Policy Assistant

## Context

Employees ask HR policy questions and get answers from the HR handbook, with the source shown.

For: Employees of a mid-sized company, and the HR team that answers their questions today.

Uses AI that answers.

The product brief, use cases and business rules are in `docs/product/`; the requirements are in this change's `specs/`.

## Goals / Non-Goals

**Goals:**
- Answering HR policy questions from the HR handbook.
- Keeping the documents up to date.

**Non-Goals:**
- Giving legal advice.
- Answering questions about individual salaries.

## Data Model

```mermaid
erDiagram
  POLICY_DOCUMENT["Policy Document"] {
    string title
    string last_updated
  }
  PASSAGE["Passage"] {
    string text
  }
  POLICY_DOCUMENT ||--o{ PASSAGE : "contains"
```

### Policy Document
A document from the HR handbook.

- title: The document's title.
- last updated: When HR last changed it.

### Passage
A part of a policy document that can answer a question.

- text: The content of the passage.

### Relationships
- Policy Document -> Passage (one-to-many): contains

## Systems and Connections

### Where it starts
- **Microsoft Teams:** Employees ask their questions in a Teams chat and get the answer there.

### Where knowledge lives
- **SharePoint:** The agent reads the HR policy documents from the HR SharePoint site.

## Autonomy

_None._ The product takes no actions in other systems.

## Decisions

Technology choices (languages, frameworks, data stores, hosting, AI models) go here, each with its reason, before building. This section is kept when the design is regenerated.
~~~~

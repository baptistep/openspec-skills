# Spec Delta

## Purpose

Drafts a repair note for the neighbour from the fixer's own notes and sends it only after the fixer has approved it.

## ADDED Requirements

### Requirement: Draft a note from the fixer's account
When a Fixer asks, the product SHALL draft a short note covering what was wrong, what was done and tips, using only the booking, the outcome and the fixer's notes (UC-09, BR-11).

#### Scenario: Draft requested
- **WHEN** a fixer asks for a note on a recorded outcome with notes
- **THEN** a draft is shown that mentions no cause or repair absent from the fixer's notes

### Requirement: Ask for detail when unsure
When the fixer's notes are too thin, the product SHALL ask the Fixer for more detail instead of drafting guesses (UC-09, BR-11).

#### Scenario: Thin notes
- **WHEN** a fixer asks for a draft and the notes are too thin
- **THEN** the product asks for more detail and produces no invented cause

### Requirement: General safety tips for electrical items
For an electrical item the draft's tips MUST stay general and MUST NOT suggest opening a mains-powered device (UC-09, BR-12).

#### Scenario: Electrical item
- **WHEN** a note is drafted for an electrical item type
- **THEN** the tips contain no advice to open the device

### Requirement: Send only after fixer approval
The product MUST email a repair note to the neighbour only after the fixer who did the repair has approved it, and SHALL let the fixer edit the draft first (UC-09, BR-10, AR-01).

#### Scenario: Approved
- **WHEN** the fixer approves the note
- **THEN** it is emailed to that repair's neighbour

#### Scenario: Not approved
- **WHEN** the fixer does not approve
- **THEN** the note stays an unsent draft and is never sent

### Requirement: List unsent drafts
The product SHALL list unsent drafts for the Coordinator after the Saturday (UC-09).

#### Scenario: Unsent drafts
- **WHEN** the coordinator opens the list after a Saturday
- **THEN** every unapproved draft is shown

### Requirement: UC-09: Send a repair note
The product SHALL let Fixer send a repair note (UC-09, BR-10, BR-11, BR-12). It depends on UC-08.

#### Scenario: Main flow
- **WHEN** the fixer has recorded the repair's outcome with quick notes, and the fixer asks for a repair note
- **THEN** the neighbour has received a repair note their fixer approved, or the note stays an unsent draft

#### Scenario: 2a. The fixer's notes are too thin for a useful note
- **WHEN** the fixer's notes are too thin for a useful note
- **THEN** the product asks the fixer to add detail instead of guessing what was wrong

#### Scenario: 2b. The item is electrical
- **WHEN** the item is electrical
- **THEN** the product keeps the safety tips general and never suggests the neighbour open a mains-powered device

#### Scenario: 5a. The fixer does not approve the note
- **WHEN** the fixer does not approve the note
- **THEN** the note stays an unsent draft and is never sent on its own; The product lists the unsent drafts for the coordinator after the Saturday

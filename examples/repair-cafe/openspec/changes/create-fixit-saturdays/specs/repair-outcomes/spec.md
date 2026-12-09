# Spec Delta

## Purpose

Lets fixers record exactly one outcome for every repair they see, so the café keeps complete numbers from the first Saturday.

## ADDED Requirements

### Requirement: Record one outcome per repair
The product SHALL let the Fixer record exactly one outcome (fixed, partly fixed, not fixable or needs a part) with optional quick notes, against the booking and item type (UC-08, BR-09).

#### Scenario: Outcome recorded
- **WHEN** a fixer records an outcome for a checked-in booking
- **THEN** it is stored once for that booking and the neighbour leaves the waiting list

#### Scenario: Second outcome
- **WHEN** a fixer tries to record a second outcome for the same booking
- **THEN** the existing outcome is updated, not duplicated

### Requirement: Needs-a-part notes
The product SHALL let the Fixer name the needed part and store it in the notes when the outcome is needs a part (UC-08, BR-09).

#### Scenario: Part needed
- **WHEN** a fixer chooses needs a part and names the part
- **THEN** the outcome and the part are stored

### Requirement: Outcome without notes
The product SHALL accept an outcome with no notes (UC-08).

#### Scenario: No time for notes
- **WHEN** a fixer records an outcome and leaves notes empty
- **THEN** the outcome is saved

### Requirement: UC-08: Record a repair outcome
The product SHALL let Fixer record a repair outcome (UC-08, BR-09). It depends on UC-06.

#### Scenario: Main flow
- **WHEN** the neighbour is checked in and the fixer is signed in by email link, and the fixer opens the booking of the neighbour at their table
- **THEN** the repair has exactly one recorded outcome, which counts towards the council report

#### Scenario: 2a. The item needs a part
- **WHEN** the item needs a part
- **THEN** the fixer notes which part is needed; The product records the outcome as needs a part, with the part in the notes

#### Scenario: 3a. The fixer has no time for notes
- **WHEN** the fixer has no time for notes
- **THEN** the product records the outcome without notes

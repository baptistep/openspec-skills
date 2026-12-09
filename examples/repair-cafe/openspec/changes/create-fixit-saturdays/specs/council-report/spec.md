# Spec Delta

## Purpose

Lets the coordinator produce and download the yearly council report of items seen, items repaired and kilos saved from landfill.

## ADDED Requirements

### Requirement: Count items seen and repaired
The product SHALL count items seen as repairs with a recorded outcome, by item type, and items repaired as those fixed or partly fixed, for the chosen year (UC-10, BR-13).

#### Scenario: Counts
- **WHEN** the coordinator chooses a year
- **THEN** items seen by type and items repaired are shown

### Requirement: Compute kilos saved
The product SHALL compute kilos saved as the sum of the average weights of the repaired items' types and list item types missing a weight, leaving them out until a weight is added (UC-10, UC-01, BR-07).

#### Scenario: Missing weight
- **WHEN** a repaired item's type has no average weight
- **THEN** the type is listed as missing and excluded from the kilos

### Requirement: Download the report
The product SHALL let the Coordinator download the report (UC-10).

#### Scenario: Download
- **WHEN** the coordinator downloads the shown report
- **THEN** a file with the items seen, items repaired and kilos saved is provided

### Requirement: UC-01: Manage item types
The product SHALL let Coordinator manage item types (UC-01, BR-03, BR-07).

#### Scenario: Main flow
- **WHEN** the coordinator is signed in by email link, and the coordinator opens the list of item types
- **THEN** the item type can be chosen by fixers as a skill and by neighbours when they book; The item type carries the average weight used for kilos saved from landfill

#### Scenario: 2a. The item type already exists
- **WHEN** the item type already exists
- **THEN** the product shows the existing item type so the coordinator can edit it instead

#### Scenario: 4a. The average weight is not known yet
- **WHEN** the average weight is not known yet
- **THEN** the product saves the item type without a weight and lists it as missing a weight

### Requirement: UC-10: Produce the council report
The product SHALL let Coordinator produce the council report (UC-10, BR-07, BR-13). It depends on UC-01, UC-08.

#### Scenario: Main flow
- **WHEN** repair outcomes have been recorded during the year; The coordinator is signed in by email link, and the coordinator chooses the year to report on
- **THEN** the coordinator has the year's report for the city council: items seen, items repaired and kilos saved from landfill

#### Scenario: 4a. A repaired item's type has no average weight
- **WHEN** a repaired item's type has no average weight
- **THEN** the product lists the item types missing a weight and leaves them out of the kilos until the coordinator adds the weight

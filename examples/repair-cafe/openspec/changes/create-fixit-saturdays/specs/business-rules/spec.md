# Spec Delta

## Purpose

The business rules the product must always respect, each checked where a use case applies it.

## ADDED Requirements

### Requirement: BR-01: Only slots with a skilled fixer are offered
The product MUST respect this rule: A time slot is offered for an item only when a fixer who is present that Saturday, can repair that item type and is free at that time.

#### Scenario: Rule applies
- **WHEN** UC-04 (Give availability and skills) runs
- **THEN** a time slot is offered for an item only when a fixer who is present that Saturday, can repair that item type and is free at that time.

### Requirement: BR-02: One booking per household per Saturday
The product MUST respect this rule: A household can hold at most one booking for a given Saturday, so everyone gets a chance. A household is identified by its postal address.

#### Scenario: Rule applies
- **WHEN** UC-05 (Book a repair) runs
- **THEN** a household can hold at most one booking for a given Saturday, so everyone gets a chance. A household is identified by its postal address.

### Requirement: BR-03: Electrical items need a certified fixer
The product MUST respect this rule: An item of an electrical item type can only be booked with, or moved to, a fixer who holds the electrical safety certificate.

#### Scenario: Rule applies
- **WHEN** UC-01 (Manage item types) runs
- **THEN** an item of an electrical item type can only be booked with, or moved to, a fixer who holds the electrical safety certificate.

### Requirement: BR-04: One neighbour per fixer per time slot
The product MUST respect this rule: A fixer takes at most one booking in each time slot.

#### Scenario: Rule applies
- **WHEN** UC-05 (Book a repair) runs
- **THEN** a fixer takes at most one booking in each time slot.

### Requirement: BR-05: Phone numbers are deleted at season end
The product MUST respect this rule: A neighbour's phone number is never kept after the season it was given in ends; the product deletes it on the season's end date.

#### Scenario: Rule applies
- **WHEN** UC-02 (Plan the season) runs
- **THEN** a neighbour's phone number is never kept after the season it was given in ends; the product deletes it on the season's end date.

### Requirement: BR-06: Repairs are free
The product MUST respect this rule: Repairs never cost anything. Donations are welcome but never required, and the product never asks for a payment or makes a donation a condition of a booking.

#### Scenario: Rule applies
- **WHEN** UC-05 (Book a repair) runs
- **THEN** repairs never cost anything. Donations are welcome but never required, and the product never asks for a payment or makes a donation a condition of a booking.

### Requirement: BR-07: Kilos saved use average weights
The product MUST respect this rule: Kilos saved from landfill are the sum, over the items repaired, of the average weight recorded for each item's type.

#### Scenario: Rule applies
- **WHEN** UC-01 (Manage item types) runs
- **THEN** kilos saved from landfill are the sum, over the items repaired, of the average weight recorded for each item's type.

### Requirement: BR-08: Sign-in by email link only
The product MUST respect this rule: Everyone signs in with a link sent to their email address; there are no passwords.

#### Scenario: Rule applies
- **WHEN** UC-03 (Manage fixers) runs
- **THEN** everyone signs in with a link sent to their email address; there are no passwords.

### Requirement: BR-09: One outcome per repair
The product MUST respect this rule: Every repair seen has exactly one outcome: fixed, partly fixed, not fixable or needs a part.

#### Scenario: Rule applies
- **WHEN** UC-08 (Record a repair outcome) runs
- **THEN** every repair seen has exactly one outcome: fixed, partly fixed, not fixable or needs a part.

### Requirement: BR-10: Nothing reaches a neighbour without fixer approval
The product MUST respect this rule: A repair note is sent to a neighbour only after the fixer who did the repair has read and approved it. An unapproved draft is never sent.

#### Scenario: Rule applies
- **WHEN** UC-09 (Send a repair note) runs
- **THEN** a repair note is sent to a neighbour only after the fixer who did the repair has read and approved it. An unapproved draft is never sent.

### Requirement: BR-11: Repair notes stick to the fixer's account
The product MUST respect this rule: A drafted repair note uses only the booking, the recorded outcome and the fixer's notes, and never invents a cause or a repair the fixer did not describe.

#### Scenario: Rule applies
- **WHEN** UC-09 (Send a repair note) runs
- **THEN** a drafted repair note uses only the booking, the recorded outcome and the fixer's notes, and never invents a cause or a repair the fixer did not describe.

### Requirement: BR-12: Safety tips stay general for electrical items
The product MUST respect this rule: Tips in a repair note for an electrical item stay general and never suggest the neighbour open a mains-powered device.

#### Scenario: Rule applies
- **WHEN** UC-09 (Send a repair note) runs
- **THEN** tips in a repair note for an electrical item stay general and never suggest the neighbour open a mains-powered device.

### Requirement: BR-13: What the report counts
The product MUST respect this rule: Items seen are the repairs with a recorded outcome. Items repaired are those recorded as fixed or partly fixed.

#### Scenario: Rule applies
- **WHEN** UC-10 (Produce the council report) runs
- **THEN** items seen are the repairs with a recorded outcome. Items repaired are those recorded as fixed or partly fixed.

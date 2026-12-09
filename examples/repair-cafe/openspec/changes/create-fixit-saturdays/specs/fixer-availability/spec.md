# Spec Delta

## Purpose

Lets the coordinator manage the volunteer fixers and lets fixers declare the item types they can repair and the Saturdays they attend, with electrical safety enforced.

## ADDED Requirements

### Requirement: Manage fixers
The product SHALL let the Coordinator add a fixer with name, email address and electrical safety certificate status, mark a fixer inactive, and email a sign-in link to a new fixer (UC-03, BR-08, AR-02).

#### Scenario: Add a fixer
- **WHEN** the coordinator adds a fixer
- **THEN** the fixer is saved and receives a sign-in link by email

#### Scenario: Fixer becomes inactive
- **WHEN** the coordinator marks a fixer inactive
- **THEN** the fixer's slots are no longer offered and the fixer's upcoming bookings are listed for the coordinator

### Requirement: Electrical items only with certified fixers
The product MUST match electrical item types only to fixers holding the electrical safety certificate, and SHALL list a fixer's upcoming electrical bookings when the certificate is removed (UC-03, UC-04, UC-05, UC-07, BR-03).

#### Scenario: Certificate removed
- **WHEN** the coordinator removes a fixer's certificate
- **THEN** the fixer is no longer matched to electrical items and their upcoming electrical bookings are listed

#### Scenario: Uncertified fixer picks electrical skill
- **WHEN** an uncertified fixer picks an electrical item type
- **THEN** the skill is saved with a message that no electrical items will be matched until the certificate is recorded

### Requirement: Record skills and attendance
The product SHALL let a Fixer choose item types they can fix and the season Saturdays they attend, and then offer their free time slots for matching items (UC-04, BR-01).

#### Scenario: Availability saved
- **WHEN** a fixer saves skills and Saturdays
- **THEN** their time slots on those Saturdays become bookable for matching item types

### Requirement: Handle withdrawal from a Saturday
The product SHALL list the bookings affected when a Fixer withdraws from a Saturday, ask for confirmation, stop offering that fixer's slots and tell the Coordinator which bookings need another fixer (UC-04).

#### Scenario: Withdraw with bookings
- **WHEN** a fixer withdraws from a Saturday where neighbours are booked with them
- **THEN** after confirmation the slots are withdrawn and the coordinator is told which bookings need reassigning

### Requirement: UC-03: Manage fixers
The product SHALL let Coordinator manage fixers (UC-03, BR-03, BR-08).

#### Scenario: Main flow
- **WHEN** the coordinator is signed in by email link, and the coordinator adds a fixer with their name and email address
- **THEN** the fixer can sign in and say which Saturdays they come and what they can fix; The product knows which fixers may repair electrical items

#### Scenario: 1a. A fixer stops volunteering
- **WHEN** a fixer stops volunteering
- **THEN** the coordinator marks the fixer as inactive; The product stops offering the fixer's slots to neighbours and lists the fixer's upcoming bookings for the coordinator

#### Scenario: 2a. A fixer's certificate is no longer valid
- **WHEN** a fixer's certificate is no longer valid
- **THEN** the coordinator removes the certificate from the fixer; The product stops matching the fixer to electrical items and lists the fixer's upcoming electrical bookings for the coordinator

### Requirement: UC-04: Give availability and skills
The product SHALL let Fixer give availability and skills (UC-04, BR-01, BR-03). It depends on UC-01, UC-02, UC-03.

#### Scenario: Main flow
- **WHEN** the fixer has been added by the coordinator and is signed in by email link; The season's Saturdays exist, and the fixer picks the item types they can fix
- **THEN** the fixer's skills and the Saturdays they attend are recorded; Neighbours can book the fixer's slots for the item types they can fix

#### Scenario: 1a. The fixer picks an electrical item type without holding the electrical safety certificate
- **WHEN** the fixer picks an electrical item type without holding the electrical safety certificate
- **THEN** the product saves the skill but explains that the fixer will not be matched to electrical items until the coordinator records the certificate

#### Scenario: 2a. The fixer withdraws from a Saturday on which neighbours are booked with them
- **WHEN** the fixer withdraws from a Saturday on which neighbours are booked with them
- **THEN** the product lists the affected bookings and asks the fixer to confirm; The product stops offering the fixer's slots on that Saturday and tells the coordinator which bookings need another fixer

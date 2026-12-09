# Spec Delta

## Purpose

Lets the coordinator set up item types, seasons, repair Saturdays and time slots, and makes sure neighbours' phone numbers do not outlive the season.

## ADDED Requirements

### Requirement: Maintain item types
The product SHALL let the Coordinator add and edit item types with an electrical flag and an optional average weight, and list those missing a weight (UC-01, BR-03, BR-07).

#### Scenario: Add an item type without weight
- **WHEN** the coordinator saves an item type with no average weight
- **THEN** it is saved, offered to fixers and neighbours, and listed as missing a weight

#### Scenario: Duplicate item type
- **WHEN** the coordinator adds an item type that already exists
- **THEN** the existing item type is shown for editing

### Requirement: Generate Saturdays and time slots within a season
The product SHALL only accept repair Saturdays inside the season's dates and SHALL create the time slots from each Saturday's opening hours and slot length (UC-02).

#### Scenario: Slots created
- **WHEN** the coordinator sets opening hours 10:00-13:00 and a 30-minute slot length
- **THEN** six time slots are created for that Saturday

#### Scenario: Saturday outside the season
- **WHEN** the coordinator picks a date outside the season
- **THEN** the product refuses it and asks for a date within the season

### Requirement: Protect bookings when hours change
The product SHALL list the bookings falling outside new opening hours and require confirmation before applying the change (UC-02).

#### Scenario: Hours shortened
- **WHEN** the coordinator shortens the hours of a Saturday with bookings in the removed period
- **THEN** the affected bookings are listed and the change waits for confirmation

### Requirement: Delete phone numbers at season end
The product MUST delete every neighbour phone number given during a season on that season's end date, and SHALL tell the coordinator this when planning the season (UC-02, UC-05, BR-05).

#### Scenario: Season ends
- **WHEN** a season's end date passes
- **THEN** all phone numbers given during that season are deleted

#### Scenario: Notice while planning
- **WHEN** the coordinator sets the season dates
- **THEN** the product shows that phone numbers will be deleted at the end date

### Requirement: UC-02: Plan the season
The product SHALL let Coordinator plan the season (UC-02, BR-05).

#### Scenario: Main flow
- **WHEN** the coordinator is signed in by email link, and the coordinator enters the season's start and end dates
- **THEN** the season's Saturdays and their time slots exist, so fixers can say when they come; When the season's end date passes, the product deletes the phone numbers neighbours gave during the season

#### Scenario: 2a. A Saturday falls outside the season's dates
- **WHEN** a Saturday falls outside the season's dates
- **THEN** the product refuses the Saturday and asks the coordinator to pick a date within the season

#### Scenario: 3a. The coordinator changes the hours of a Saturday that already has bookings
- **WHEN** the coordinator changes the hours of a Saturday that already has bookings
- **THEN** the product lists the bookings outside the new hours and asks the coordinator to confirm before changing them

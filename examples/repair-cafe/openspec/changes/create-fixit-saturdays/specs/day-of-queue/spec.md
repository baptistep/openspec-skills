# Spec Delta

## Purpose

Lets the coordinator check neighbours in on the day and follow who is waiting for which fixer, replacing the paper list.

## ADDED Requirements

### Requirement: Check in by name
The product SHALL let the Coordinator find a day's booking by the neighbour's name, check the neighbour in, record the arrival time and add them to the fixer's waiting list (UC-06).

#### Scenario: Check in
- **WHEN** the coordinator checks in a neighbour
- **THEN** the arrival time is recorded and the neighbour appears on their fixer's waiting list

#### Scenario: No booking today
- **WHEN** no booking is found for that day
- **THEN** any booking the neighbour has on another Saturday is shown

### Requirement: Live queue per fixer
The product SHALL show each present fixer's waiting neighbours in booked-time order with waiting time since the booked time, and the booked neighbours not yet arrived (UC-07).

#### Scenario: Queue view
- **WHEN** the coordinator opens the queue
- **THEN** waiting neighbours per fixer, their waiting times and the absent neighbours are shown

### Requirement: Move a waiting neighbour
The product SHALL let the Coordinator move a waiting neighbour only to a present fixer who can repair the item type, holding the electrical certificate for electrical items, and update both waiting lists (UC-07, BR-01, BR-03).

#### Scenario: Reassign
- **WHEN** a fixer has left and the coordinator moves a waiting neighbour to a qualified present fixer
- **THEN** both waiting lists are updated

#### Scenario: Unqualified target
- **WHEN** the coordinator picks a fixer who cannot repair the item type
- **THEN** the move is refused

### Requirement: UC-06: Check in a neighbour
The product SHALL let Coordinator check in a neighbour (UC-06). It depends on UC-05.

#### Scenario: Main flow
- **WHEN** it is a repair Saturday and the coordinator is signed in by email link, and the coordinator opens the day's bookings
- **THEN** the neighbour is waiting for their fixer, and the coordinator can see it

#### Scenario: 2a. No booking is found for the neighbour that day
- **WHEN** no booking is found for the neighbour that day
- **THEN** the product shows any booking the neighbour has on another Saturday, so the coordinator can tell them when to come

### Requirement: UC-07: Follow the queue
The product SHALL let Coordinator follow the queue (UC-07, BR-01, BR-03). It depends on UC-06.

#### Scenario: Main flow
- **WHEN** it is a repair Saturday and the coordinator is signed in by email link, and the coordinator opens the day's queue
- **THEN** the coordinator knows who is waiting for which fixer and for how long

#### Scenario: 2a. A fixer is absent or has left
- **WHEN** a fixer is absent or has left
- **THEN** the coordinator moves a waiting neighbour to another present fixer who can repair the item type; The product updates both fixers' waiting lists

# Spec Delta

## Purpose

Lets neighbours book a repair slot with a fixer who has the right skill, with one booking per household per Saturday and free repairs.

## ADDED Requirements

### Requirement: Offer only matching slots
The product SHALL show a Neighbour only time slots where a present, free fixer can repair the chosen item type, and when none exist SHALL show the next Saturdays that have one (UC-05, BR-01, BR-03).

#### Scenario: Matching slots shown
- **WHEN** a neighbour chooses an item type and a Saturday
- **THEN** only slots with a present, free, qualified fixer are listed

#### Scenario: No free slot
- **WHEN** no slot is free for that item type that Saturday
- **THEN** the product says so and shows the next Saturdays with a free slot

### Requirement: One neighbour per fixer per slot
The product MUST assign a booking to a matching fixer and MUST NOT give one fixer more than one booking in the same time slot, even when two neighbours book at once (UC-05, BR-04).

#### Scenario: Simultaneous booking
- **WHEN** two neighbours try to take the last slot of a fixer
- **THEN** one booking succeeds and the other neighbour is asked to choose another slot

### Requirement: One booking per household per Saturday
The product MUST refuse a booking when the household, identified by postal address, already has one for that Saturday and SHALL show the existing booking (UC-05, BR-02).

#### Scenario: Second booking refused
- **WHEN** a household with a booking for a Saturday tries to book again
- **THEN** the booking is refused and the existing booking is shown

### Requirement: Booking details and optional data
The product SHALL collect item type, description, household address and an optional photo and phone number, and keep the phone number only until the season ends (UC-05, BR-05).

#### Scenario: Booking without photo or phone
- **WHEN** a neighbour books without a photo or phone number
- **THEN** the booking is accepted

### Requirement: Repairs stay free
The product MUST NOT ask for payment or make a donation a condition of booking, and SHALL state in the confirmation that repairs are free and donations welcome but never required (UC-05, BR-06, AR-02).

#### Scenario: Confirmation wording
- **WHEN** a booking is confirmed
- **THEN** the emailed confirmation says the repair is free and donations are never required

### Requirement: Mobile-friendly web use
The product SHALL be usable on the web on phones and on laptops for neighbours, fixers and the coordinator (UC-05, UC-06, UC-07, UC-08).

#### Scenario: Booking on a phone
- **WHEN** a neighbour books from a phone browser
- **THEN** every booking step can be completed

### Requirement: UC-05: Book a repair
The product SHALL let Neighbour book a repair (UC-05, BR-01, BR-02, BR-03, BR-04, BR-05, BR-06, BR-08). It depends on UC-04.

#### Scenario: Main flow
- **WHEN** at least one upcoming Saturday has a fixer present, and the neighbour enters their email address
- **THEN** the neighbour has a booked time with a fixer who can repair their item; The neighbour's phone number, if given, is kept only until the season ends

#### Scenario: 7a. No time slot is free for that item type on the chosen Saturday
- **WHEN** no time slot is free for that item type on the chosen Saturday
- **THEN** the product says so and shows the next Saturdays with a free slot for that item type

#### Scenario: 9a. The household already has a booking for that Saturday
- **WHEN** the household already has a booking for that Saturday
- **THEN** the product refuses the booking and shows the household's existing booking

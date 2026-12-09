# Spec Delta

## Purpose

Provides passwordless sign-in by emailed link for everyone and the emails the product sends through the café's email service.

## ADDED Requirements

### Requirement: Sign in by email link only
The product MUST let neighbours, fixers and the coordinator sign in only through a link emailed to their address, and MUST NOT use passwords (UC-03, UC-05, BR-08, AR-02).

#### Scenario: Request a link
- **WHEN** a person enters their email address to sign in
- **THEN** a sign-in link is emailed to that address

#### Scenario: No password option
- **WHEN** a person views the sign-in page
- **THEN** no password field is offered

### Requirement: Send fixed emails on its own
The product SHALL send sign-in links and booking confirmations without approval, only to the sign-in address or the booking neighbour (UC-05, AR-02).

#### Scenario: Confirmation
- **WHEN** a booking is made
- **THEN** the confirmation goes to the booking neighbour's email address

### Requirement: Report email failures
The product SHALL learn whether each email was sent and SHALL tell the person or coordinator when it was not (UC-05, UC-09, AR-01, AR-02).

#### Scenario: Send fails
- **WHEN** the email service reports a failure for a repair note
- **THEN** the note stays unsent and the fixer is told

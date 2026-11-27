# accounts Specification

## Purpose
Who can use Toolshed and which neighbourhood they belong to.

## Requirements

### Requirement: Members sign up with an email
A person SHALL sign up with an email address and confirm it before borrowing or lending.

#### Scenario: Unconfirmed email
- **WHEN** a person who hasn't confirmed their email asks to borrow a tool
- **THEN** they are asked to confirm their email first

### Requirement: Members belong to one neighbourhood
A member SHALL belong to exactly one neighbourhood, chosen by an organiser's invite (UC-04).

#### Scenario: Joining by invite
- **WHEN** a person signs up from an organiser's invite link
- **THEN** they join that organiser's neighbourhood

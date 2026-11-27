## MODIFIED Requirements

### Requirement: Borrowers get a reminder before a loan ends
The borrower SHALL get an email the day before the loan ends and another on the day it ends (UC-01).

#### Scenario: Day before
- **WHEN** a loan ends tomorrow
- **THEN** the borrower gets an email naming the tool and the lender

#### Scenario: Last day
- **WHEN** a loan ends today
- **THEN** the borrower gets an email asking them to return the tool today

## ADDED Requirements

### Requirement: Both members are told when a loan is overdue
When a loan is one day overdue, the borrower and the lender SHALL each get an email, and the lender's email SHALL offer to message the borrower (UC-01, UC-02).

#### Scenario: One day late
- **WHEN** a loan ended yesterday and the lender hasn't confirmed the return
- **THEN** both members get an overdue email

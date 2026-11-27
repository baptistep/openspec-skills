# lending Specification

## Purpose
How neighbours list their tools and borrow each other's.

## Requirements

### Requirement: Lenders list a tool
A member SHALL be able to list a tool they own with a name, a photo and a short description, so neighbours can find it (UC-02).

#### Scenario: Listing a drill
- **WHEN** a member lists "Cordless drill" with a photo
- **THEN** the drill appears in the neighbourhood's tool list as available

### Requirement: Members borrow an available tool
A member SHALL be able to ask to borrow an available tool, and the loan SHALL start when the lender accepts (UC-01).

#### Scenario: Lender accepts
- **WHEN** a member asks to borrow the drill and the lender accepts
- **THEN** the drill is marked as lent to that member

#### Scenario: Tool already lent
- **WHEN** a member opens a tool that is already lent
- **THEN** the borrow button is unavailable and the expected return date is shown

### Requirement: Loans last up to 7 days
A loan SHALL end no later than 7 days after it starts.

#### Scenario: Eighth day
- **WHEN** a loan reaches its eighth day
- **THEN** the loan is shown as overdue to the borrower and the lender

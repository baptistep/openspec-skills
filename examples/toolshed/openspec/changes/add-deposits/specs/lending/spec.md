## ADDED Requirements

### Requirement: Lenders can ask for a deposit
A lender SHALL be able to set a refundable deposit when listing a tool, and the borrower SHALL see it before asking to borrow (UC-02, UC-03).

#### Scenario: Chainsaw with a deposit
- **WHEN** a lender lists a chainsaw with a 100-euro deposit
- **THEN** borrowers see "Deposit: 100 euros, refunded on return" on the tool

### Requirement: Lenders set the loan length
A lender SHALL choose how many days a loan of their tool lasts, from 1 to 30 days (UC-02).

#### Scenario: Weekend tool
- **WHEN** a lender sets a loan length of 2 days for a tile cutter
- **THEN** each loan of the tile cutter ends 2 days after it starts

## MODIFIED Requirements

### Requirement: Members borrow an available tool
A member SHALL be able to ask to borrow an available tool, and the loan SHALL start when the lender accepts and any deposit is held (UC-01, UC-03).

#### Scenario: Lender accepts
- **WHEN** a member asks to borrow the drill and the lender accepts
- **THEN** the drill is marked as lent to that member

#### Scenario: Deposit can't be held
- **WHEN** the lender accepts but the borrower's card refuses the deposit
- **THEN** the loan doesn't start and the borrower is asked for another card

#### Scenario: Tool already lent
- **WHEN** a member opens a tool that is already lent
- **THEN** the borrow button is unavailable and the expected return date is shown

## REMOVED Requirements

### Requirement: Loans last up to 7 days
**Reason**: Replaced by "Lenders set the loan length".
**Migration**: Existing tools keep a loan length of 7 days until their lender changes it.

## ADDED Requirements

### Requirement: Deposits are held, not charged
A deposit SHALL be held on the borrower's card when the loan starts and released when the lender confirms the return, without the money leaving the borrower's account (UC-03).

#### Scenario: Returned in good shape
- **WHEN** the lender confirms the chainsaw is back in good shape
- **THEN** the 100-euro hold is released the same day

### Requirement: Damage disputes end after 14 days
If the lender reports damage, the deposit SHALL stay held until both members agree on an amount, and SHALL be released to the borrower after 14 days without agreement (UC-03).

#### Scenario: No agreement
- **WHEN** a lender reports damage and the members haven't agreed 14 days later
- **THEN** the hold is released and both members are told why

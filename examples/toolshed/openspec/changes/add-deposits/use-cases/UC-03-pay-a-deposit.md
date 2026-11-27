# UC-03: Pay a deposit

**Primary actor:** Borrower

## Goal
Borrow a valuable tool by leaving a deposit that comes back when the tool does.

## Main flow
1. The borrower sees the deposit on the tool before asking.
2. When the lender accepts, the deposit is held on the borrower's card.
3. The lender confirms the return, and the hold is released.

## Alternative flows
- 3a. The lender reports damage: the deposit stays held until the members agree, or 14 days at most.

## Business Rules
- BR-02: A loan with a deposit starts only once the deposit is held.
- BR-03: A disputed deposit is released after 14 days without agreement.

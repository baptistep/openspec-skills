# Proposal

## Why

Lenders keep their best tools off Toolshed: nobody wants to lend a 400-euro chainsaw to a stranger for free. Letting lenders ask for a refundable deposit, and choose how long a loan lasts, would bring the valuable tools onto the shelf.

## What Changes

- A lender can ask for a deposit when listing a tool. The borrower pays it when the loan starts and gets it back when the lender confirms the tool is returned in good shape.
- The lender sets the loan length per tool, instead of the fixed 7 days.
- If the lender reports damage, the deposit is held until the two of them agree, or for 14 days at most.

## Capabilities

### New Capabilities
- `payments`: holding and returning deposits.

### Modified Capabilities
- `lending`: deposits on borrow requests, and loan length set by the lender.

## Impact

- A payment provider is needed to hold deposits.
- Members must add a payment card before borrowing a tool with a deposit.

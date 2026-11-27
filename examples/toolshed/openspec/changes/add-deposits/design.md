# Design

## Context

Toolshed has never handled money. Deposits are the first time it does, so the design keeps Toolshed out of the money flow as much as possible.

## Decisions

### Hold deposits with the payment provider, not Toolshed
The deposit is an authorisation on the borrower's card, captured only if the lender reports damage. Toolshed never stores card numbers.

**Alternative considered:** charge and refund. Rejected: refunds take days, and borrowers would wait for money that was never really spent.

### Disputes end after 14 days
Card authorisations expire. If the two members haven't agreed after 14 days, the deposit is released to the borrower.

## Risks

- Lenders may ask for deposits higher than the tool is worth. → Show the average deposit for similar tools when listing.

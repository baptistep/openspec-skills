# UC-03: Manage fixers

**Primary actor:** Coordinator
**Status:** Core
**Release:** Release 1
**Step:** Prepare the season
**Depends on:** _None._

## Preconditions
- The coordinator is signed in by email link.

## Main Flow
1. The coordinator adds a fixer with their name and email address.
2. The coordinator records whether the fixer holds the electrical safety certificate.
3. The product saves the fixer.
4. The product emails the fixer a sign-in link.

## Alternate Flows
### 1a. A fixer stops volunteering
1. The coordinator marks the fixer as inactive.
2. The product stops offering the fixer's slots to neighbours and lists the fixer's upcoming bookings for the coordinator.

### 2a. A fixer's certificate is no longer valid
1. The coordinator removes the certificate from the fixer.
2. The product stops matching the fixer to electrical items and lists the fixer's upcoming electrical bookings for the coordinator.

## Postconditions
- The fixer can sign in and say which Saturdays they come and what they can fix.
- The product knows which fixers may repair electrical items.

## Business Rules
- BR-03
- BR-08

## Entities
- Fixer

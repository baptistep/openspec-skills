# UC-08: Record a repair outcome

**Primary actor:** Fixer
**Status:** Core
**Release:** Release 1
**Step:** Repair and record
**Depends on:** UC-06

## Preconditions
- The neighbour is checked in and the fixer is signed in by email link.

## Main Flow
1. The fixer opens the booking of the neighbour at their table.
2. The fixer chooses the outcome: fixed, partly fixed, not fixable or needs a part.
3. The fixer adds quick notes on what was wrong and what was done.
4. The product records the outcome against the booking and the item type.
5. The product removes the neighbour from the fixer's waiting list.

## Alternate Flows
### 2a. The item needs a part
1. The fixer notes which part is needed.
2. The product records the outcome as needs a part, with the part in the notes.

### 3a. The fixer has no time for notes
1. The product records the outcome without notes.

## Postconditions
- The repair has exactly one recorded outcome, which counts towards the council report.

## Business Rules
- BR-09

## Entities
- Repair Outcome
- Booking
- Item Type
- Fixer

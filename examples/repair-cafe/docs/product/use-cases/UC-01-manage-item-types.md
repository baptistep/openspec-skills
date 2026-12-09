# UC-01: Manage item types

**Primary actor:** Coordinator
**Status:** Core
**Release:** Release 1
**Step:** Prepare the season
**Depends on:** _None._

## Preconditions
- The coordinator is signed in by email link.

## Main Flow
1. The coordinator opens the list of item types.
2. The coordinator adds an item type, such as lamp, toaster, bike, clothes or laptop.
3. The coordinator marks whether the item type is electrical.
4. The coordinator enters the item type's average weight in kilos.
5. The product saves the item type and offers it to fixers and neighbours.

## Alternate Flows
### 2a. The item type already exists
1. The product shows the existing item type so the coordinator can edit it instead.

### 4a. The average weight is not known yet
1. The product saves the item type without a weight and lists it as missing a weight.

## Postconditions
- The item type can be chosen by fixers as a skill and by neighbours when they book.
- The item type carries the average weight used for kilos saved from landfill.

## Business Rules
- BR-03
- BR-07

## Entities
- Item Type

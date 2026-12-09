# UC-10: Produce the council report

**Primary actor:** Coordinator
**Status:** Core
**Release:** Release 2
**Step:** Report to the council
**Depends on:** UC-01, UC-08

## Preconditions
- Repair outcomes have been recorded during the year.
- The coordinator is signed in by email link.

## Main Flow
1. The coordinator chooses the year to report on.
2. The product counts the items seen, by item type.
3. The product counts the items repaired.
4. The product works out the kilos saved from landfill from the average weight of each repaired item's type.
5. The product shows the report.
6. The coordinator downloads the report to send to the city council.

## Alternate Flows
### 4a. A repaired item's type has no average weight
1. The product lists the item types missing a weight and leaves them out of the kilos until the coordinator adds the weight.

## Postconditions
- The coordinator has the year's report for the city council: items seen, items repaired and kilos saved from landfill.

## Business Rules
- BR-07
- BR-13

## Entities
- Council Report
- Repair Outcome
- Item Type

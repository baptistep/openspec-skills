# UC-04: Give availability and skills

**Primary actor:** Fixer
**Status:** Core
**Release:** Release 1
**Step:** Say when fixers come
**Depends on:** UC-01, UC-02, UC-03

## Preconditions
- The fixer has been added by the coordinator and is signed in by email link.
- The season's Saturdays exist.

## Main Flow
1. The fixer picks the item types they can fix.
2. The fixer picks the Saturdays of the season they will come to.
3. The product saves the fixer's skills and availability.
4. The product offers the fixer's time slots on those Saturdays to neighbours with matching items.

## Alternate Flows
### 1a. The fixer picks an electrical item type without holding the electrical safety certificate
1. The product saves the skill but explains that the fixer will not be matched to electrical items until the coordinator records the certificate.

### 2a. The fixer withdraws from a Saturday on which neighbours are booked with them
1. The product lists the affected bookings and asks the fixer to confirm.
2. The product stops offering the fixer's slots on that Saturday and tells the coordinator which bookings need another fixer.

## Postconditions
- The fixer's skills and the Saturdays they attend are recorded.
- Neighbours can book the fixer's slots for the item types they can fix.

## Business Rules
- BR-01
- BR-03

## Entities
- Fixer
- Item Type
- Availability
- Saturday

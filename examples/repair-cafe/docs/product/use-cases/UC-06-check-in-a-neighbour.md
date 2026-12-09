# UC-06: Check in a neighbour

**Primary actor:** Coordinator
**Status:** Core
**Release:** Release 1
**Step:** Check in and wait
**Depends on:** UC-05

## Preconditions
- It is a repair Saturday and the coordinator is signed in by email link.

## Main Flow
1. The coordinator opens the day's bookings.
2. The coordinator finds the neighbour's booking by name.
3. The coordinator checks the neighbour in.
4. The product records the arrival time and adds the neighbour to the fixer's waiting list.

## Alternate Flows
### 2a. No booking is found for the neighbour that day
1. The product shows any booking the neighbour has on another Saturday, so the coordinator can tell them when to come.

## Postconditions
- The neighbour is waiting for their fixer, and the coordinator can see it.

## Business Rules
_None._

## Entities
- Booking
- Check-in
- Neighbour
- Fixer

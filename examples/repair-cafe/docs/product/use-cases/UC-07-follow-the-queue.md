# UC-07: Follow the queue

**Primary actor:** Coordinator
**Status:** Core
**Release:** Release 1
**Step:** Check in and wait
**Depends on:** UC-06

## Preconditions
- It is a repair Saturday and the coordinator is signed in by email link.

## Main Flow
1. The coordinator opens the day's queue.
2. The product shows each fixer present with the neighbours checked in and waiting for them, in order of booked time.
3. The product shows how long each neighbour has been waiting since their booked time.
4. The product shows booked neighbours who have not arrived yet.

## Alternate Flows
### 2a. A fixer is absent or has left
1. The coordinator moves a waiting neighbour to another present fixer who can repair the item type.
2. The product updates both fixers' waiting lists.

## Postconditions
- The coordinator knows who is waiting for which fixer and for how long.

## Business Rules
- BR-01
- BR-03

## Entities
- Check-in
- Booking
- Fixer
- Saturday

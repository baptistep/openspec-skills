# UC-05: Book a repair

**Primary actor:** Neighbour
**Status:** Core
**Release:** Release 1
**Step:** Book a repair
**Depends on:** UC-04

## Preconditions
- At least one upcoming Saturday has a fixer present.

## Main Flow
1. The neighbour enters their email address.
2. The product emails the neighbour a sign-in link.
3. The neighbour signs in with the link.
4. The neighbour chooses the item type and writes a short description of what is broken.
5. The neighbour adds a photo of the item if they want.
6. The neighbour chooses a Saturday.
7. The product shows only the time slots where a fixer who can repair that item type is present and free.
8. The neighbour picks a time slot and gives their household's address and, if they want, a phone number.
9. The product books the slot with a matching fixer.
10. The product emails a confirmation that says the repair is free and donations are welcome but never required.

## Alternate Flows
### 7a. No time slot is free for that item type on the chosen Saturday
1. The product says so and shows the next Saturdays with a free slot for that item type.

### 9a. The household already has a booking for that Saturday
1. The product refuses the booking and shows the household's existing booking.

## Postconditions
- The neighbour has a booked time with a fixer who can repair their item.
- The neighbour's phone number, if given, is kept only until the season ends.

## Business Rules
- BR-01
- BR-02
- BR-03
- BR-04
- BR-05
- BR-06
- BR-08

## Entities
- Neighbour
- Household
- Booking
- Item Type
- Saturday
- Time Slot
- Fixer

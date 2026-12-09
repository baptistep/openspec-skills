# UC-02: Plan the season

**Primary actor:** Coordinator
**Status:** Core
**Release:** Release 1
**Step:** Prepare the season
**Depends on:** _None._

## Preconditions
- The coordinator is signed in by email link.

## Main Flow
1. The coordinator enters the season's start and end dates.
2. The coordinator picks the repair Saturdays within the season.
3. The coordinator sets the opening hours and the length of a time slot for each Saturday.
4. The product creates the time slots of each Saturday.
5. The product shows that neighbours' phone numbers will be deleted when the season ends.

## Alternate Flows
### 2a. A Saturday falls outside the season's dates
1. The product refuses the Saturday and asks the coordinator to pick a date within the season.

### 3a. The coordinator changes the hours of a Saturday that already has bookings
1. The product lists the bookings outside the new hours and asks the coordinator to confirm before changing them.

## Postconditions
- The season's Saturdays and their time slots exist, so fixers can say when they come.
- When the season's end date passes, the product deletes the phone numbers neighbours gave during the season.

## Business Rules
- BR-05

## Entities
- Season
- Saturday
- Time Slot
- Neighbour

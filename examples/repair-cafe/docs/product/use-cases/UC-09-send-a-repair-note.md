# UC-09: Send a repair note

**Primary actor:** Fixer
**Status:** Core
**Release:** Release 2
**Step:** Get the repair note
**Depends on:** UC-08

## Preconditions
- The fixer has recorded the repair's outcome with quick notes.

## Main Flow
1. The fixer asks for a repair note.
2. The product drafts a short note for the neighbour from the booking, the outcome and the fixer's quick notes: what was wrong, what was done and tips to avoid it happening again.
3. The fixer reads the draft.
4. The fixer edits the draft if needed.
5. The fixer approves the note.
6. The product emails the note to the neighbour.

## Alternate Flows
### 2a. The fixer's notes are too thin for a useful note
1. The product asks the fixer to add detail instead of guessing what was wrong.

### 2b. The item is electrical
1. The product keeps the safety tips general and never suggests the neighbour open a mains-powered device.

### 5a. The fixer does not approve the note
1. The note stays an unsent draft and is never sent on its own.
2. The product lists the unsent drafts for the coordinator after the Saturday.

## Postconditions
- The neighbour has received a repair note their fixer approved, or the note stays an unsent draft.

## Business Rules
- BR-10
- BR-11
- BR-12

## Entities
- Repair Note
- Repair Outcome
- Booking
- Neighbour
- Fixer

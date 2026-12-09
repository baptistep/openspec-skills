# Entity Model

```mermaid
erDiagram
  ITEM_TYPE["Item Type"] {
    string name
    string electrical
    string average_weight
  }
  SEASON["Season"] {
    string start_date
    string end_date
  }
  SATURDAY["Saturday"] {
    string date
    string opening_hours
    string slot_length
  }
  TIME_SLOT["Time Slot"] {
    string start_time
    string end_time
  }
  NEIGHBOUR["Neighbour"] {
    string name
    string email_address
    string phone_number
  }
  HOUSEHOLD["Household"] {
    string postal_address
  }
  FIXER["Fixer"] {
    string name
    string email_address
    string electrical_safety_certificate
    string active
  }
  AVAILABILITY["Availability"] {
    string skills
    string saturdays_attended
  }
  BOOKING["Booking"] {
    string item_description
    string photo
    string status
  }
  CHECK_IN["Check-in"] {
    string arrival_time
  }
  REPAIR_OUTCOME["Repair Outcome"] {
    string outcome
    string quick_notes
  }
  REPAIR_NOTE["Repair Note"] {
    string text
    string state
  }
  COUNCIL_REPORT["Council Report"] {
    string year
    string items_seen
    string items_repaired
    string kilos_saved
  }
  SEASON ||--o{ SATURDAY : "includes"
  SATURDAY ||--o{ TIME_SLOT : "is divided into"
  HOUSEHOLD ||--o{ NEIGHBOUR : "has members"
  NEIGHBOUR ||--o{ BOOKING : "makes"
  HOUSEHOLD ||--o{ BOOKING : "holds"
  ITEM_TYPE ||--o{ BOOKING : "is the type of"
  TIME_SLOT ||--o{ BOOKING : "is reserved by"
  FIXER ||--o{ BOOKING : "repairs for"
  FIXER ||--o{ AVAILABILITY : "gives"
  AVAILABILITY }o--o{ SATURDAY : "covers"
  AVAILABILITY }o--o{ ITEM_TYPE : "lists skills in"
  BOOKING ||--|| CHECK_IN : "is checked in by"
  BOOKING ||--|| REPAIR_OUTCOME : "ends with"
  REPAIR_OUTCOME ||--|| REPAIR_NOTE : "leads to"
  COUNCIL_REPORT ||--o{ REPAIR_OUTCOME : "counts"
```

## Item Type
A kind of item people bring to be repaired, such as lamp, toaster, bike, clothes or laptop.

**Attributes:**
- name: The item type's name.
- electrical: Whether the item type is electrical.
- average weight: The average weight in kilos, used for kilos saved from landfill. May be missing.

## Season
A period during which the repair café runs.

**Attributes:**
- start date: The first day of the season.
- end date: The last day of the season, when neighbours' phone numbers are deleted.

## Saturday
A repair day within a season.

**Attributes:**
- date: The date of the Saturday.
- opening hours: When the café is open that day.
- slot length: The length of a time slot that day.

## Time Slot
A bookable period on a Saturday.

**Attributes:**
- start time: When the slot begins.
- end time: When the slot ends.

## Neighbour
A person who books and brings an item to be repaired.

**Attributes:**
- name: The neighbour's name.
- email address: Where sign-in links, confirmations and repair notes are sent.
- phone number: Optional. Deleted when the season it was given in ends.

## Household
The home a neighbour belongs to, identified by its postal address.

**Attributes:**
- postal address: The address that identifies the household.

## Fixer
A volunteer who repairs items.

**Attributes:**
- name: The fixer's name.
- email address: Where the fixer's sign-in link is sent.
- electrical safety certificate: Whether the fixer holds the certificate.
- active: Whether the fixer is still volunteering.

## Availability
The Saturdays a fixer will come to, and the item types they can fix.

**Attributes:**
- skills: The item types the fixer can fix.
- Saturdays attended: The Saturdays the fixer will come to.

## Booking
A neighbour's reserved time slot with a fixer for one item.

**Attributes:**
- item description: A short description of what is broken.
- photo: Optional photo of the item.
- status: Whether the booking is upcoming, checked in or done.

## Check-in
The arrival of a neighbour on the day, which puts them on their fixer's waiting list.

**Attributes:**
- arrival time: When the neighbour was checked in.

## Repair Outcome
The result of one repair, recorded by the fixer.

**Attributes:**
- outcome: Fixed, partly fixed, not fixable or needs a part.
- quick notes: What was wrong, what was done and any part needed. Optional.

## Repair Note
A short note to the neighbour about their repair, drafted from the fixer's notes and sent only once the fixer approves it.

**Attributes:**
- text: The note's content: what was wrong, what was done and tips.
- state: Draft, approved or sent.

## Council Report
The yearly report for the city council.

**Attributes:**
- year: The year reported on.
- items seen: Number of repairs with a recorded outcome, by item type.
- items repaired: Number of items fixed or partly fixed.
- kilos saved: Kilos saved from landfill.

## Relationships
- Season -> Saturday (one-to-many): includes
- Saturday -> Time Slot (one-to-many): is divided into
- Household -> Neighbour (one-to-many): has members
- Neighbour -> Booking (one-to-many): makes
- Household -> Booking (one-to-many): holds
- Item Type -> Booking (one-to-many): is the type of
- Time Slot -> Booking (one-to-many): is reserved by
- Fixer -> Booking (one-to-many): repairs for
- Fixer -> Availability (one-to-many): gives
- Availability -> Saturday (many-to-many): covers
- Availability -> Item Type (many-to-many): lists skills in
- Booking -> Check-in (one-to-one): is checked in by
- Booking -> Repair Outcome (one-to-one): ends with
- Repair Outcome -> Repair Note (one-to-one): leads to
- Council Report -> Repair Outcome (one-to-many): counts

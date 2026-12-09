# Design: Fixit Saturdays

## Context

Fixit Saturdays lets neighbours book a repair at the repair café before the Saturday, only in slots where a volunteer fixer with the right skill is present, and lets the volunteers run the day and record every repair outcome.

For: The volunteers who run the neighbourhood repair café and the neighbours who use it. Neighbours book a repair and get a repair note afterwards. Fixers, the volunteer repairers, say which Saturdays they come and what they can fix, record the outcome of each repair and approve the repair note. The Coordinator manages the fixers, checks neighbours in on the day, follows the queue and produces the yearly report for the city council.

Uses AI that drafts for a person to approve.

The product brief, use cases and business rules are in `docs/product/`; the requirements are in this change's `specs/`.

## Goals / Non-Goals

**Goals:**
- Neighbours book a repair for a Saturday, describing the item type, the problem and an optional photo.
- Only slots where a present fixer has the matching skill are offered.
- Fixers declare the Saturdays they attend and what they can fix.
- The coordinator manages the fixers, including who holds the electrical safety certificate.
- Check-in on the day, with a view of who is waiting for which fixer.
- Fixers record the outcome of each repair: fixed, partly fixed, not fixable or needs a part.
- A repair note for the neighbour, drafted from the fixer's quick notes and sent only after the fixer approves it.
- The yearly report for the city council: items seen, items repaired and kilos saved from landfill.
- Sign-in by email link, without passwords.

**Non-Goals:**
- Payments, including donations, which stay outside the app.
- A parts shop.
- Home visits.
- Anything for other repair cafés.
- Passwords.

## Data Model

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

### Item Type
A kind of item people bring to be repaired, such as lamp, toaster, bike, clothes or laptop.

- name: The item type's name.
- electrical: Whether the item type is electrical.
- average weight: The average weight in kilos, used for kilos saved from landfill. May be missing.

### Season
A period during which the repair café runs.

- start date: The first day of the season.
- end date: The last day of the season, when neighbours' phone numbers are deleted.

### Saturday
A repair day within a season.

- date: The date of the Saturday.
- opening hours: When the café is open that day.
- slot length: The length of a time slot that day.

### Time Slot
A bookable period on a Saturday.

- start time: When the slot begins.
- end time: When the slot ends.

### Neighbour
A person who books and brings an item to be repaired.

- name: The neighbour's name.
- email address: Where sign-in links, confirmations and repair notes are sent.
- phone number: Optional. Deleted when the season it was given in ends.

### Household
The home a neighbour belongs to, identified by its postal address.

- postal address: The address that identifies the household.

### Fixer
A volunteer who repairs items.

- name: The fixer's name.
- email address: Where the fixer's sign-in link is sent.
- electrical safety certificate: Whether the fixer holds the certificate.
- active: Whether the fixer is still volunteering.

### Availability
The Saturdays a fixer will come to, and the item types they can fix.

- skills: The item types the fixer can fix.
- Saturdays attended: The Saturdays the fixer will come to.

### Booking
A neighbour's reserved time slot with a fixer for one item.

- item description: A short description of what is broken.
- photo: Optional photo of the item.
- status: Whether the booking is upcoming, checked in or done.

### Check-in
The arrival of a neighbour on the day, which puts them on their fixer's waiting list.

- arrival time: When the neighbour was checked in.

### Repair Outcome
The result of one repair, recorded by the fixer.

- outcome: Fixed, partly fixed, not fixable or needs a part.
- quick notes: What was wrong, what was done and any part needed. Optional.

### Repair Note
A short note to the neighbour about their repair, drafted from the fixer's notes and sent only once the fixer approves it.

- text: The note's content: what was wrong, what was done and tips.
- state: Draft, approved or sent.

### Council Report
The yearly report for the city council.

- year: The year reported on.
- items seen: Number of repairs with a recorded outcome, by item type.
- items repaired: Number of items fixed or partly fixed.
- kilos saved: Kilos saved from landfill.

### Relationships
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

## Systems and Connections

### Other system
- **Brevo:** The café's existing Brevo account sends every email the product needs: sign-in links, booking confirmations and approved repair notes. The product needs to hand an email to Brevo and learn whether it was sent.

## Autonomy

| Rule | Action | System | Level | Limits | Can be undone |
|---|---|---|---|---|---|
| AR-01 | Send an approved repair note | Brevo | After a person approves | Only the repair note the fixer who did the repair has read and approved, sent only to that repair's neighbour. An unapproved draft is never sent. | No |
| AR-02 | Send sign-in links and booking confirmations | Brevo | On its own | Only sign-in links to the address given for signing in, and booking confirmations to the booking neighbour. A confirmation says the repair is free and donations are welcome but never required. | No |

Check every action against its rule before it runs: refuse actions no rule allows, and actions past a limit.

## Risks / Trade-offs

- **Single server, single database file.** One small machine with an embedded database is the cheapest and simplest option, but it has no failover. If the machine is down on a Saturday morning, check-in falls back to paper. Mitigations: continuous backups (D5), a restore drill before the first Saturday, and a printable day sheet (task in UC-06). At ~60 bookings a fortnight, the scale doesn't justify anything bigger.
- **Backups can outlive the phone-number promise (BR-05).** A deleted phone number survives in any backup taken before the purge. Backup retention is capped at 7 days (D5), so the last copy is gone within a week of the season's end. The privacy notice should say "deleted at season end, and from backups within 7 days". The team should confirm that the council accepts this wording.
- **Sign-in links and email scanners.** Some mail providers open links to scan them, which would use up a single-use sign-in link. The link opens a page with a "Sign in" button, and only that button press (a POST) uses up the token (D7).
- **Email volume against the Brevo plan.** Expected volume is about 60 sign-in links, 60 confirmations and (Release 2) 60 notes per Saturday, plus fixers. That fits a free tier, but the burst after booking opens, or someone abusing the sign-in form, could hit a daily cap. Sign-in requests are rate-limited per address and per IP (D7). The café's current Brevo plan and daily limit need checking (Open Questions).
- **AI drafting quality (Release 2).** A language model can still invent a cause (BR-11) or give unsafe advice (BR-12). Three safeguards apply: thin notes never reach the model, electrical tips go through a deterministic filter, and the fixer approval gate (BR-10, AR-01) means nothing unreviewed is sent. A small evaluation set has to pass whenever the prompt or the model changes. What's left is fixers approving without reading. The note screen shows the fixer's own notes next to the draft to make checking quick.
- **Kilos use today's average weights (BR-07).** The report recomputes kilos from the weights recorded at report time. So when a weight is corrected, past years' kilos change too. This matches the spec (missing weights count once they are added). If the council needs frozen figures, keep each year's downloaded file as the record.
- **Polling, not push, for the live queue.** Queue pages refresh every 15 seconds. That is simpler and more robust on venue wifi than a live connection, but a check-in can take up to 15 seconds to appear.

## Open Questions

- **Stack confirmation.** Every Decision below is a proposal. Does any volunteer developer already know a different TypeScript web framework well enough to justify switching? Familiarity matters more than the framework.
- **Hosting account and budget.** Who owns the hosting and backup-storage accounts (ideally a café-owned email address, not a person's), and is about 5 per month acceptable? Must the hosting be in the EU?
- **Brevo.** Which plan does the café have and what is its daily sending limit? Can we authenticate a sending domain (SPF, DKIM) and create a dedicated API key?
- **AI provider (Release 2).** Is a US-based model provider acceptable if no personal data is sent (D11), or does the council require EU processing? If so, use the EU-hosted alternative named in D11.
- **Bookings displaced before the day.** When a fixer withdraws, becomes inactive or loses their certificate, or the hours are shortened, the product lists the affected bookings for the coordinator (UC-02, UC-03, UC-04). The spec has no way to reassign a booking before the day, and no email to tell a neighbour (AR-02 only allows sign-in links and confirmations). Is moving them on the day (UC-07) plus a phone call enough, or should we add "reassign a booking" and a "your booking changed" email, which needs a new autonomy rule?
- **Neighbour cancellations.** Neighbours can't cancel, so a no-show blocks a slot that someone else could have used. Should Release 1 add "cancel my booking"?
- **Other personal data.** Only phone numbers have a deletion promise. How long should we keep neighbours' names, emails, addresses and item photos? Proposal: delete photos at the season's end along with phone numbers, and keep the rest until a retention period is agreed. Outcomes are designed so they can be anonymised without losing report counts (D4).
- **Report year.** Is the council's "year" the calendar year (assumed) or a funding year with other dates?
- **Language.** Which language or languages should the interface and emails use? Proposal: one language at launch, with all text kept in one module so a translation can be added later.
- **Coordinators.** Is there one coordinator or several? The design allows several, marked by a flag (D8).

## Decisions

**Status: proposal awaiting team confirmation.** There is no codebase yet. Every choice below is proposed for the team to confirm before building, and each gives its reason and the alternative set aside. The guiding constraints are a volunteer-run non-profit with a low budget, a small scale (about 15 fixers, about 60 neighbours every second Saturday), maintenance by whichever volunteer developer is around, mobile-first use, and TypeScript.

1. **D1. Architecture: one server-rendered TypeScript web app, a single deployable (proposal).**
   - Choice: a single full-stack app that serves pages, form actions and a few JSON endpoints, plus an in-process scheduler for the season-end purge. There is no separate API service or front-end build to keep in sync.
   - Why: it's the fewest moving parts for a part-time volunteer team, and server-rendered forms work on cheap phones and patchy venue wifi.
   - Set aside: a separate SPA plus API (two deployables, duplicated validation) and microservices (no need at this scale).

2. **D2. Language and framework: TypeScript (strict) with SvelteKit on Node.js 24 LTS (proposal).**
   - Why: SvelteKit form actions give progressive enhancement, so forms work before JavaScript loads. The routing is simple, there's little boilerplate, and it has first-class TypeScript and Vitest support.
   - Set aside: Next.js (largest talent pool, but React Server Components and caching add complexity, and its smoothest hosting has terms awkward for an organisation's use) and React Router or Remix (good fit, but more set-up for the same result). If a regular volunteer already knows Next.js well, that familiarity outweighs this choice (Open Questions).

3. **D3. Data storage: SQLite (WAL mode, foreign keys on) through Drizzle ORM and better-sqlite3, with versioned migrations (proposal).**
   - Why: there's no database server to run or pay for, and it handles this load easily. Writes are serialised, which makes BR-04 (one neighbour per fixer per slot) and BR-02 (one booking per household per Saturday) straightforward. Each booking runs in one immediate transaction and is backed by unique indexes on (time slot, fixer) and (household, Saturday), so two simultaneous bookings can't both succeed. Drizzle gives typed queries and plain SQL migrations.
   - Set aside: managed PostgreSQL (more robust and allows several app instances, but costs money or relies on free tiers that change, and isn't needed for one instance). Switching later is possible because Drizzle supports both.

4. **D4. Data model details beyond the entity model (proposal).**
   - Every entity in the Data Model becomes a table. Availability becomes two join tables: fixer skills (fixer, item type) and fixer attendance (fixer, Saturday).
   - A booking keeps its Saturday in its own column, so the household-per-Saturday unique index works.
   - The household key is the normalised postal address (case, accents, spaces and punctuation folded) plus the postcode, entered as separate fields.
   - Each phone number is stored with the season it was given in, which drives the BR-05 purge.
   - Moving a waiting neighbour (UC-07) changes the fixer on the check-in (who they are waiting for), not the booking's fixer and slot, so BR-04 stays true for bookings.
   - The repair outcome records the fixer who did the repair. That fixer is the only one who can approve the repair note (BR-10, AR-01).
   - Average weights are stored as whole grams to avoid rounding drift.
   - Lists that need the coordinator's attention are computed by queries, not stored as status flags. These include bookings whose fixer has withdrawn, gone inactive or lost their certificate, bookings outside changed hours, unsent drafts, and checked-in repairs without an outcome.
   - Report counts depend only on outcome, item type and Saturday date, so neighbour details can later be anonymised without changing the numbers.

5. **D5. Hosting and backups: one small container on Fly.io in an EU region with a persistent volume, and continuous Litestream backups to S3-compatible object storage with 7-day retention (proposal).**
   - Expected cost: about 3 to 5 per month for the machine and volume. Backup storage should fit a free tier.
   - Why: there's no server OS to patch (unlike a bare VPS), it supports a persistent volume for SQLite, EU hosting suits the data-protection promise, and deploys are one command from CI. The 7-day retention keeps BR-05 meaningful (see Risks / Trade-offs).
   - Set aside: a bare EU VPS (cheapest, but a volunteer has to keep the OS patched), and serverless hosting with a managed database (no volume for SQLite, a scheduled job has to be bolted on, and free tiers are usually for non-commercial personal use only).

6. **D6. Email: Brevo's transactional email API with a dedicated API key, behind an `EmailSender` interface (proposal).**
   - Every send goes through one module and is logged in an `email_log` table (kind, recipient, outcome, Brevo message id, error). The log never contains phone numbers.
   - A send counts as sent when Brevo accepts it. On failure the person is told on screen. For repair notes the note stays unsent and the fixer sees the error and can retry, as "Report email failures" requires.
   - Email texts are templates in the codebase, not in Brevo's template editor. That way the confirmation's "free, donations welcome but never required" wording (BR-06, AR-02) is versioned and tested, and can't drift.
   - No Brevo contacts or marketing lists are created.
   - Tests use a fake sender.
   - Set aside: SMTP relay (no structured result per message) and Brevo-hosted templates (editable outside review). Bounce webhooks are left for later unless the team wants delivery failures tracked as well.

7. **D7. Sign-in: our own email-link sign-in, with no passwords anywhere (BR-08) (proposal).**
   - The link token is 32 random bytes and only its hash is stored. It expires after 15 minutes and can be used once.
   - The link opens a page with a "Sign in" button, so email scanners can't use up the token.
   - Sessions are kept server-side behind an HttpOnly, Secure, SameSite=Lax cookie and last 30 days, extended while in use.
   - Link requests are rate-limited per address and per IP.
   - All sign-in links go through the email module under AR-02.
   - Why: it's about 150 lines of code that a volunteer can read end to end, with no third-party auth service or library upgrades to chase.
   - Set aside: an auth library or hosted auth service (less code to write, but more configuration and dependency churn for a small feature, and personal data held by another processor).

8. **D8. Roles: worked out from the signed-in email address (proposal).**
   - A coordinator flag marks coordinators. It allows several, and the first one is set with a command-line bootstrap script.
   - An active fixer record makes a person a fixer.
   - Anyone else is a neighbour. The neighbour record is created at their first booking.
   - Every page and form action checks the role on the server.
   - Set aside: separate sign-in pages per role (more surface, and confusing for a fixer who also books a repair).

9. **D9. Autonomy guard: one `authorise(action)` module that every outgoing email passes through (proposal).**
   - It knows AR-01 and AR-02 and nothing else, so it refuses any other kind of action.
   - It checks the limits:
     - Sign-in links go only to the address that asked.
     - Confirmations go only to the booking neighbour.
     - A repair note must be in the approved state, approved by the fixer recorded on the outcome, and addressed to that booking's neighbour.
   - Each decision is written to an `action_log` table.
   - Why: this applies the design's "Check every action against its rule before it runs" rule in one tested place, not scattered checks.

10. **D10. Day-of screens and the scheduler (proposal).**
    - The queue and fixer-table pages refresh by polling every 15 seconds.
    - Times are stored as local dates and times, in the café's time zone (set in configuration).
    - The phone-number purge runs every day at 23:30 local time and also at start-up. It deletes phone numbers for every season whose end date is today or earlier (BR-05), so a missed run catches up.
    - Set aside: live push connections (more infrastructure for a 15-second gain) and an external cron service (another account to manage).

11. **D11. AI drafting (Release 2 only): a hosted language model API behind a `NoteDrafter` interface (proposal).**
    - Default model: a small, low-cost model, for example Anthropic's Claude Haiku 4.5, pinned by model id in configuration. The expected cost is cents per Saturday.
    - The model receives only the item type, the electrical flag, the neighbour's description, the outcome and the fixer's notes. It never receives a name, email, address or phone number.
    - It returns structured output: either a draft or a request for more detail.
    - Safeguards:
      - Notes that are empty or very short skip the model and ask the fixer for detail (BR-11, UC-09 2a).
      - For electrical items, a deterministic filter rejects tips that suggest opening, unscrewing or taking apart the device, and puts a fixed general safety tip in their place (BR-12).
      - The draft is saved in the draft state and can only be sent through the approval gate (BR-10, AR-01).
      - The model id and prompt version are stored with each note.
      - A spending cap is set on the provider account.
    - Tests use a fake drafter, and a small evaluation set is run by hand on real anonymised notes.
    - Set aside: Mistral's EU-hosted models (a good alternative if EU processing is required, see Open Questions; the interface makes the switch a one-file change) and a self-hosted model (too costly to run for about 60 notes a fortnight).

12. **D12. Photos: optional upload of JPEG, PNG or WebP up to 10 MB (proposal).**
    - Photos are resized on the server with sharp to at most 1280 px.
    - EXIF and location metadata are always stripped.
    - Photos are stored as a separate table in the same database, so one backup covers everything. That's roughly 300 MB a year.
    - Set aside: object storage (cheaper per GB, but one more account and a second thing to back up and purge).

13. **D13. Mobile-first interface: hand-written responsive CSS in Svelte components, with no UI kit (proposal).**
    - Tap targets are large, outcome buttons are big enough to use at the repair table, and nothing needs a hover.
    - Every flow is tested at a phone viewport.
    - Set aside: a component library (more weight and upgrades than these dozen screens need).
    - The council report downloads as a CSV file with a byte-order mark so it opens correctly in spreadsheets. There's also a print-friendly page, which can be saved as PDF from the browser, so no PDF library is needed.

14. **D14. Testing and traceability (proposal).**
    - Unit tests (Vitest) cover the pure rules: slot generation, slot matching, household key, kilos and counts, and the purge date logic.
    - Integration tests run against a real temporary SQLite file. They cover constraints, simultaneous bookings and the autonomy guard.
    - Playwright end-to-end tests cover each use case's main flow at phone and laptop sizes.
    - Test names include the `UC-xx`, `BR-xx` and `AR-xx` they verify.
    - `scripts/check-coverage.mjs` fails when an id in the specs has no test.
    - Brevo and the model are always faked in automated tests.
    - CI (GitHub Actions) runs type-check, lint, unit, integration and end-to-end tests on every pull request, and deploys `main`.

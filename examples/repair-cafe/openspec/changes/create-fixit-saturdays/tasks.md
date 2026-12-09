# Tasks: Fixit Saturdays

## 1. UC-01: Manage item types (Release 1)

- [ ] 1.1 Implement "Compute kilos saved" (council-report) and verify its scenarios pass as tests
- [ ] 1.2 Implement "UC-01: Manage item types" (council-report) and verify its scenarios pass as tests
- [ ] 1.3 Implement "Maintain item types" (season-setup) and verify its scenarios pass as tests
- [ ] 1.4 Enforce BR-03 where UC-01 applies it and verify a test named after BR-03 passes
- [ ] 1.5 Enforce BR-07 where UC-01 applies it and verify a test named after BR-07 passes
- [ ] 1.6 Verify the UC-01 main flow end to end
- [ ] 1.7 Add the `item_type` table (name unique ignoring case, electrical flag, average weight in whole grams, nullable) as a migration; verify the migration test applies it to an empty database and rejects a duplicate name
- [ ] 1.8 Build the coordinator item type list and add/edit form (name, electrical, weight in kg converted to grams); verify an integration test named "UC-01" saves a type and shows it in the list
- [ ] 1.9 Open the existing item type for editing when a duplicate name is entered; verify an integration test named "UC-01 2a"
- [ ] 1.10 Show a "missing weight" marker and filter on the item type list; verify an integration test named "UC-01 4a / BR-07" lists a type saved without a weight
- [ ] 1.11 Write an idempotent seed script for the starter item types (lamp, toaster, bike, clothes, laptop, electrical flags set); verify a test runs it twice and finds five types

## 2. UC-02: Plan the season (Release 1)

- [ ] 2.1 Implement "Generate Saturdays and time slots within a season" (season-setup) and verify its scenarios pass as tests
- [ ] 2.2 Implement "Protect bookings when hours change" (season-setup) and verify its scenarios pass as tests
- [ ] 2.3 Implement "Delete phone numbers at season end" (season-setup) and verify its scenarios pass as tests
- [ ] 2.4 Implement "UC-02: Plan the season" (season-setup) and verify its scenarios pass as tests
- [ ] 2.5 Enforce BR-05 where UC-02 applies it and verify a test named after BR-05 passes
- [ ] 2.6 Verify the UC-02 main flow end to end
- [ ] 2.7 Add the `season`, `saturday` (unique date) and `time_slot` (unique Saturday and start time) tables; verify the migration test and a test that a Saturday can't be inserted twice
- [ ] 2.8 Write a pure `generateSlots(openingHours, slotLength)` function; verify unit tests: 10:00-13:00 with 30 minutes gives six slots, a length that doesn't divide the hours drops the partial last slot, and invalid hours are refused
- [ ] 2.9 Build the season form (start and end dates) showing the notice that phone numbers are deleted on the end date; verify an integration test named "BR-05 notice" finds the notice text
- [ ] 2.10 Build the Saturday picker with server-side refusal of dates outside the season; verify an integration test named "UC-02 2a"
- [ ] 2.11 Make an hours change two steps: a preview listing bookings outside the new hours, then confirm and regenerate the slots; verify an integration test named "UC-02 3a" that nothing changes before confirmation
- [ ] 2.12 Write `purgeExpiredPhoneNumbers(now)`, which clears every phone number whose season's end date is today or earlier in local time; verify tests named "BR-05" with a fixed clock the day before, on, and after the end date
- [ ] 2.13 Register the purge on the scheduler (daily 23:30 local time and at start-up) and log the season and the count, never the numbers; verify a test that the start-up run catches up a season that ended while the app was down

## 3. UC-03: Manage fixers (Release 1)

- [ ] 3.1 Implement "Sign in by email link only" (email-sign-in) and verify its scenarios pass as tests
- [ ] 3.2 Implement "Manage fixers" (fixer-availability) and verify its scenarios pass as tests
- [ ] 3.3 Implement "Electrical items only with certified fixers" (fixer-availability) and verify its scenarios pass as tests
- [ ] 3.4 Implement "UC-03: Manage fixers" (fixer-availability) and verify its scenarios pass as tests
- [ ] 3.5 Enforce BR-03 where UC-03 applies it and verify a test named after BR-03 passes
- [ ] 3.6 Enforce BR-08 where UC-03 applies it and verify a test named after BR-08 passes
- [ ] 3.7 Verify the UC-03 main flow end to end
- [ ] 3.8 Add the `fixer` table (name, unique email, certificate flag, active flag); verify the migration test
- [ ] 3.9 Build the coordinator fixer list and add/edit form, sending a sign-in link to a new fixer through the email module (AR-02); verify an integration test named "UC-03" that the fake sender received one sign-in email for the fixer's address
- [ ] 3.10 Build the coordinator "Needs attention" panel from a query listing upcoming bookings whose fixer is inactive, has withdrawn from that Saturday, or lacks the certificate for an electrical item; verify one integration test per cause, named "UC-03 1a", "UC-03 2a" and "UC-04 2a"
- [ ] 3.11 Make marking a fixer inactive and removing a certificate take effect immediately in slot matching (they share the `availableSlots` query built in the UC-04 group); verify integration tests that the fixer's slots disappear from the booking offer

## 4. UC-04: Give availability and skills (Release 1)

- [ ] 4.1 Implement "Electrical items only with certified fixers" (fixer-availability) and verify its scenarios pass as tests
- [ ] 4.2 Implement "Record skills and attendance" (fixer-availability) and verify its scenarios pass as tests
- [ ] 4.3 Implement "Handle withdrawal from a Saturday" (fixer-availability) and verify its scenarios pass as tests
- [ ] 4.4 Implement "UC-04: Give availability and skills" (fixer-availability) and verify its scenarios pass as tests
- [ ] 4.5 Enforce BR-01 where UC-04 applies it and verify a test named after BR-01 passes
- [ ] 4.6 Enforce BR-03 where UC-04 applies it and verify a test named after BR-03 passes
- [ ] 4.7 Verify the UC-04 main flow end to end
- [ ] 4.8 Add the `fixer_skill` (fixer, item type) and `fixer_attendance` (fixer, Saturday) join tables; verify the migration test
- [ ] 4.9 Build the fixer "My availability" page with item type and Saturday checklists; verify a Playwright test at a phone viewport that a fixer saves skills and Saturdays
- [ ] 4.10 Save an electrical skill for an uncertified fixer and show the "not matched until certified" message; verify an integration test named "UC-04 1a"
- [ ] 4.11 Make withdrawing from a Saturday two steps: list the affected bookings, then confirm and remove the attendance, so the bookings appear on "Needs attention"; verify an integration test named "UC-04 2a"
- [ ] 4.12 Write the one slot-matching query `availableSlots(itemType, saturday)`, used by booking, the next-Saturdays search and the queue move; verify integration tests named "BR-01" and "BR-03" for each exclusion: fixer absent, inactive, without the skill, uncertified for an electrical type, or already booked in the slot

## 5. UC-05: Book a repair (Release 1)

- [ ] 5.1 Implement "Sign in by email link only" (email-sign-in) and verify its scenarios pass as tests
- [ ] 5.2 Implement "Send fixed emails on its own" (email-sign-in) and verify its scenarios pass as tests
- [ ] 5.3 Implement "Report email failures" (email-sign-in) and verify its scenarios pass as tests
- [ ] 5.4 Implement "Electrical items only with certified fixers" (fixer-availability) and verify its scenarios pass as tests
- [ ] 5.5 Implement "Offer only matching slots" (repair-booking) and verify its scenarios pass as tests
- [ ] 5.6 Implement "One neighbour per fixer per slot" (repair-booking) and verify its scenarios pass as tests
- [ ] 5.7 Implement "One booking per household per Saturday" (repair-booking) and verify its scenarios pass as tests
- [ ] 5.8 Implement "Booking details and optional data" (repair-booking) and verify its scenarios pass as tests
- [ ] 5.9 Implement "Repairs stay free" (repair-booking) and verify its scenarios pass as tests
- [ ] 5.10 Implement "Mobile-friendly web use" (repair-booking) and verify its scenarios pass as tests
- [ ] 5.11 Implement "UC-05: Book a repair" (repair-booking) and verify its scenarios pass as tests
- [ ] 5.12 Implement "Delete phone numbers at season end" (season-setup) and verify its scenarios pass as tests
- [ ] 5.13 Enforce BR-01 where UC-05 applies it and verify a test named after BR-01 passes
- [ ] 5.14 Enforce BR-02 where UC-05 applies it and verify a test named after BR-02 passes
- [ ] 5.15 Enforce BR-03 where UC-05 applies it and verify a test named after BR-03 passes
- [ ] 5.16 Enforce BR-04 where UC-05 applies it and verify a test named after BR-04 passes
- [ ] 5.17 Enforce BR-05 where UC-05 applies it and verify a test named after BR-05 passes
- [ ] 5.18 Enforce BR-06 where UC-05 applies it and verify a test named after BR-06 passes
- [ ] 5.19 Enforce BR-08 where UC-05 applies it and verify a test named after BR-08 passes
- [ ] 5.20 Verify the UC-05 main flow end to end
- [ ] 5.21 Add the `household` (unique normalised key), `neighbour` (account, name, phone, phone season), `booking` (with its Saturday, status, and unique indexes on time slot + fixer and household + Saturday) and `booking_photo` tables; verify the migration test that both unique indexes exist
- [ ] 5.22 Write `householdKey(street, postcode)`, which folds case, accents, spaces and punctuation; verify unit tests named "BR-02" that equivalent spellings match and different numbers don't
- [ ] 5.23 Build the booking flow pages (item type and description, optional photo, Saturday, matching slots, address and optional phone, confirm), with no payment or donation field; verify a Playwright test named "UC-05" at a phone viewport
- [ ] 5.24 Write `createBooking` as one immediate transaction: re-check the match, pick the matching fixer with the fewest bookings that Saturday, insert, and turn unique-index violations into "slot just taken" or "household already booked"; verify an integration test named "BR-04" that runs two bookings for a fixer's last slot at the same time and gets exactly one success
- [ ] 5.25 When no slot is free, say so and list the next Saturdays with a free slot for that item type; verify an integration test named "UC-05 7a"
- [ ] 5.26 Refuse a second booking for the household on the same Saturday and show the existing one; verify an integration test named "UC-05 9a / BR-02"
- [ ] 5.27 Store a given phone number with the season of the booked Saturday; verify an integration test named "BR-05" that the purge later clears it
- [ ] 5.28 Handle photo upload (JPEG, PNG or WebP up to 10 MB), resized to at most 1280 px with EXIF and location metadata stripped; verify integration tests that an oversized file is refused and a stored photo has no metadata
- [ ] 5.29 Write the booking confirmation template (date, time, item, address of the café, "the repair is free; donations are welcome but never required") and send it through the email module under AR-02; verify a test named "BR-06 / AR-02" that the rendered text contains the wording and goes only to the booking neighbour
- [ ] 5.30 Keep the booking when the confirmation fails to send, and tell the neighbour on screen; verify an integration test with the fake sender set to fail

## 6. UC-06: Check in a neighbour (Release 1)

- [ ] 6.1 Implement "Check in by name" (day-of-queue) and verify its scenarios pass as tests
- [ ] 6.2 Implement "UC-06: Check in a neighbour" (day-of-queue) and verify its scenarios pass as tests
- [ ] 6.3 Implement "Mobile-friendly web use" (repair-booking) and verify its scenarios pass as tests
- [ ] 6.4 Verify the UC-06 main flow end to end
- [ ] 6.5 Add the `check_in` table (unique booking, arrival time, fixer waited for, initially the booking's fixer); verify the migration test
- [ ] 6.6 Build the coordinator "Today" page: the day's bookings with a name search that ignores case and accents, and a check-in button; verify a Playwright test named "UC-06" at phone and laptop viewports
- [ ] 6.7 Make check-in idempotent, so a double tap records one arrival; verify an integration test
- [ ] 6.8 When no booking is found today, show the neighbour's bookings on other Saturdays; verify an integration test named "UC-06 2a"
- [ ] 6.9 Add a print view of the day's bookings by time and fixer, as a paper fallback if the app is down; verify a Playwright test that the print view lists every booking

## 7. UC-07: Follow the queue (Release 1)

- [ ] 7.1 Implement "Live queue per fixer" (day-of-queue) and verify its scenarios pass as tests
- [ ] 7.2 Implement "Move a waiting neighbour" (day-of-queue) and verify its scenarios pass as tests
- [ ] 7.3 Implement "UC-07: Follow the queue" (day-of-queue) and verify its scenarios pass as tests
- [ ] 7.4 Implement "Electrical items only with certified fixers" (fixer-availability) and verify its scenarios pass as tests
- [ ] 7.5 Implement "Mobile-friendly web use" (repair-booking) and verify its scenarios pass as tests
- [ ] 7.6 Enforce BR-01 where UC-07 applies it and verify a test named after BR-01 passes
- [ ] 7.7 Enforce BR-03 where UC-07 applies it and verify a test named after BR-03 passes
- [ ] 7.8 Verify the UC-07 main flow end to end
- [ ] 7.9 Write the queue query: for each present fixer, the checked-in neighbours without an outcome in booked-time order, minutes since the booked time, and booked neighbours not yet arrived; verify unit tests named "UC-07" with a fixed clock, including an early arrival
- [ ] 7.10 Build the queue page with a 15-second refresh; verify a Playwright test that a check-in made in another session appears without a manual reload
- [ ] 7.11 Build "move to another fixer", offering only present fixers who pass the matching rules (skill, and certificate for electrical items) and updating the check-in's fixer; verify integration tests named "UC-07 2a / BR-03": a valid move updates both lists and an unqualified target is refused with a reason

## 8. UC-08: Record a repair outcome (Release 1)

- [ ] 8.1 Implement "Mobile-friendly web use" (repair-booking) and verify its scenarios pass as tests
- [ ] 8.2 Implement "Record one outcome per repair" (repair-outcomes) and verify its scenarios pass as tests
- [ ] 8.3 Implement "Needs-a-part notes" (repair-outcomes) and verify its scenarios pass as tests
- [ ] 8.4 Implement "Outcome without notes" (repair-outcomes) and verify its scenarios pass as tests
- [ ] 8.5 Implement "UC-08: Record a repair outcome" (repair-outcomes) and verify its scenarios pass as tests
- [ ] 8.6 Enforce BR-09 where UC-08 applies it and verify a test named after BR-09 passes
- [ ] 8.7 Verify the UC-08 main flow end to end
- [ ] 8.8 Add the `repair_outcome` table (unique booking, outcome limited to the four values, notes, the fixer who did the repair, time recorded); verify the migration test that a fifth value and a second row for the same booking are rejected
- [ ] 8.9 Build the fixer "My table" page: the fixer's waiting list, open a booking, four large outcome buttons, notes, and a part field shown for "needs a part"; verify a Playwright test named "UC-08" at a phone viewport
- [ ] 8.10 Save outcomes as an upsert on the booking, mark the booking done and take it off the waiting list; verify an integration test named "BR-09" that saving twice leaves one outcome with the second value
- [ ] 8.11 Store a named part in the notes as "Part needed: <part>"; verify an integration test named "UC-08 2a"
- [ ] 8.12 Add an end-of-day list for the coordinator of checked-in bookings without an outcome, so 100% are recorded; verify an integration test that it lists exactly those bookings

## 9. UC-09: Send a repair note (Release 2)

- [ ] 9.1 Implement "Report email failures" (email-sign-in) and verify its scenarios pass as tests
- [ ] 9.2 Implement "Draft a note from the fixer's account" (repair-notes) and verify its scenarios pass as tests
- [ ] 9.3 Implement "Ask for detail when unsure" (repair-notes) and verify its scenarios pass as tests
- [ ] 9.4 Implement "General safety tips for electrical items" (repair-notes) and verify its scenarios pass as tests
- [ ] 9.5 Implement "Send only after fixer approval" (repair-notes) and verify its scenarios pass as tests
- [ ] 9.6 Implement "List unsent drafts" (repair-notes) and verify its scenarios pass as tests
- [ ] 9.7 Implement "UC-09: Send a repair note" (repair-notes) and verify its scenarios pass as tests
- [ ] 9.8 Enforce BR-10 where UC-09 applies it and verify a test named after BR-10 passes
- [ ] 9.9 Enforce BR-11 where UC-09 applies it and verify a test named after BR-11 passes
- [ ] 9.10 Enforce BR-12 where UC-09 applies it and verify a test named after BR-12 passes
- [ ] 9.11 Verify the UC-09 main flow end to end
- [ ] 9.12 Add the `repair_note` table (unique outcome, text, state draft/approved/sent, approved by, approved at, sent at, Brevo message id, last error, model id, prompt version); verify the migration test
- [ ] 9.13 Define the `NoteDrafter` interface with a fake for tests and the provider implementation (model id, API key and spending cap from configuration, structured output: a draft or a request for detail); verify a unit test that the fake is wired in tests and the app refuses to start Release 2 features without a key
- [ ] 9.14 Build the model input from only the item type, the electrical flag, the description, the outcome and the fixer's notes; verify a unit test named "BR-11" that the payload holds no name, email, address or phone number
- [ ] 9.15 Ask the fixer for detail, without calling the model, when notes are empty or below the minimum length, and also when the model asks for detail; verify unit tests named "UC-09 2a / BR-11"
- [ ] 9.16 For electrical items, filter the tips against a list of opening or dismantling phrases and replace them with the fixed general safety tip when one matches; verify unit tests named "BR-12" with sample unsafe and safe tips
- [ ] 9.17 Build the fixer note screen showing the fixer's notes next to the editable draft, with "Approve and send"; verify a Playwright test named "UC-09" at a phone viewport using the fake drafter and the fake sender
- [ ] 9.18 Send only through the autonomy guard (state approved, approver is the outcome's fixer, recipient is the booking's neighbour); on a send failure, keep the note unsent and show the error with a retry; verify integration tests named "AR-01" for a send that is allowed and for each refusal
- [ ] 9.19 Build the coordinator list of unsent drafts for past Saturdays; verify an integration test named "UC-09 5a"
- [ ] 9.20 Create an evaluation set of 15 to 20 anonymised real fixer notes with expected properties (no invented cause, asks for detail on thin notes, no opening advice for electrical items) and an `eval:notes` script; verify every case passes against the chosen model before Release 2 goes live and after any change to the prompt or the model
- [ ] 9.21 Open the model provider account under a café-owned address with a monthly spending cap and a data-processing agreement; verify the cap is visible in the provider console and the key is stored only as a deployment secret

## 10. UC-10: Produce the council report (Release 2)

- [ ] 10.1 Implement "Count items seen and repaired" (council-report) and verify its scenarios pass as tests
- [ ] 10.2 Implement "Compute kilos saved" (council-report) and verify its scenarios pass as tests
- [ ] 10.3 Implement "Download the report" (council-report) and verify its scenarios pass as tests
- [ ] 10.4 Implement "UC-10: Produce the council report" (council-report) and verify its scenarios pass as tests
- [ ] 10.5 Enforce BR-07 where UC-10 applies it and verify a test named after BR-07 passes
- [ ] 10.6 Enforce BR-13 where UC-10 applies it and verify a test named after BR-13 passes
- [ ] 10.7 Verify the UC-10 main flow end to end
- [ ] 10.8 Write the report query for a calendar year (by Saturday date): items seen by item type, items repaired, kilos from whole grams rounded to one decimal, and item types missing a weight; verify unit tests named "BR-07" and "BR-13" on fixture outcomes
- [ ] 10.9 Build the report page with a year selector, and missing-weight types linking to their edit form; verify a Playwright test named "UC-10" and an integration test named "UC-10 4a"
- [ ] 10.10 Add the CSV download (UTF-8 with a byte-order mark) and a print stylesheet; verify an integration test that parses the downloaded CSV and finds the same totals as the page
- [ ] 10.11 Run the report for the first season next to the shared spreadsheet's totals; verify any difference is explained to the coordinator before the spreadsheet is retired

## 11. Project setup (Release 1, do first)

Shared foundations used by every use case. Do this group before group 1, even though the build lists it after the use cases.

- [ ] 11.1 Scaffold a SvelteKit app in strict TypeScript on Node.js 24 LTS with ESLint, Prettier, Vitest and Playwright; verify `npm run check`, `npm run lint` and `npm test` pass on the empty app
- [ ] 11.2 Set up Drizzle with better-sqlite3 (WAL mode, foreign keys on), a migrations folder and a test helper that creates a fresh temporary database; verify a migration test applies all migrations to an empty database
- [ ] 11.3 Add a configuration module that validates environment variables at start-up (app URL, café time zone, Brevo API key and sender, database path); verify a test that start-up fails with a clear message when a variable is missing
- [ ] 11.4 Add an injectable clock and local-time helpers for the café's time zone; verify unit tests across a daylight-saving change
- [ ] 11.5 Build the email module: the `EmailSender` interface, the Brevo transactional implementation, a fake for tests and the `email_log` table; verify an integration test with the fake, and one manual send from staging to a test inbox
- [ ] 11.6 Build the autonomy guard `authorise(action)` with AR-01 and AR-02, which refuses unknown actions and writes `action_log`; verify unit tests named "AR-01" and "AR-02" for each limit and a test that an unknown action is refused
- [ ] 11.7 Build email-link sign-in: a request page with no password field, a hashed single-use token valid for 15 minutes, a confirmation page whose button uses up the token, 30-day server-side sessions and rate limits per address and IP; verify integration tests named "BR-08" for expired, reused and rate-limited links
- [ ] 11.8 Derive roles from the signed-in email (coordinator flag, active fixer, otherwise neighbour), guard every route and form action on the server, and add a bootstrap script for the first coordinator; verify integration tests that a neighbour and a fixer are refused on coordinator pages
- [ ] 11.9 Add the in-process scheduler that runs registered jobs on a schedule and at start-up; verify a unit test with the fake clock
- [ ] 11.10 Build the mobile-first layout, navigation by role and base styles; verify a Playwright test at a 375 px viewport that no page scrolls sideways
- [ ] 11.11 Write `scripts/check-coverage.mjs`, which lists every UC, BR and AR id in the specs that no test name mentions; verify it fails when a test is renamed and passes on the full suite
- [ ] 11.12 Set up CI (GitHub Actions) to run type-check, lint, unit, integration, end-to-end and coverage-script checks on every pull request; verify a pull request shows a green run

## 12. Release 1 launch

Do this group after groups 1 to 8 and before the first booked Saturday.

- [ ] 12.1 Create the Fly.io app in an EU region with a persistent volume, secrets and a health check, deployed from CI on `main`; verify the health check passes after a deploy
- [ ] 12.2 Set up Litestream backups to S3-compatible storage with 7-day retention; verify a restore drill rebuilds a working database on a fresh machine
- [ ] 12.3 Authenticate the café's sending domain in Brevo (SPF, DKIM, DMARC) and create a dedicated API key; verify a sign-in link and a confirmation reach a Gmail and an Outlook inbox, not spam
- [ ] 12.4 Publish a short privacy notice (what is kept, phone numbers deleted at season end and from backups within 7 days, repairs free); verify the coordinator approves the wording
- [ ] 12.5 Add uptime monitoring and error alerts to a café-owned address; verify a test alert arrives
- [ ] 12.6 Run a rehearsal Saturday with the coordinator and two or three fixers on their phones: set up, book, check in, move, record outcomes; verify UC-01 to UC-08 complete without help and fix anything that blocks them

## 13. Checks

- [ ] 13.1 Run `openspec validate create-fixit-saturdays --strict` and verify it passes
- [ ] 13.2 Run the tests and verify they all pass
- [ ] 13.3 When the repository has `scripts/check-coverage.mjs`, run it and verify every UC, BR and AR has a test

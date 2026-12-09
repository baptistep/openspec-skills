# Proposal: Fixit Saturdays

## Why

Every second Saturday, around 60 neighbours queue from 9 am to see one of about 15 volunteer fixers, first come, first served. Some wait three hours, and about a third leave without being seen because no fixer who can repair their kind of item is there that day. Names are taken on paper and repairs are tracked in a shared spreadsheet, so the yearly report the city council expects, as the funder of the room, relies on hand-copied numbers that are easily lost.

## Vision

Every neighbour who brings something broken meets a fixer who can repair it, without queueing all morning, and every repair counts towards the café's future.

## Current Situation and Alternatives

- Today: a first come, first served queue on the day, names on paper, and a shared spreadsheet of repairs kept mostly for the yearly council report.
- Generic booking tool (tried last year): it booked time slots but didn't know which fixer could handle a bike versus a laptop, so the queue moved online and neighbours still met fixers who couldn't help them. Set aside.
- Keeping the paper list and spreadsheet: costs nothing, but doesn't stop the waits or the unseen neighbours, and outcomes are lost whenever nobody writes them down.

## Success Measures

- Share of neighbours who leave without being seen drops from about a third to under 10%.
- Median wait between a neighbour's booked time and reaching a fixer is under 30 minutes.
- 100% of repairs seen on a Saturday have an outcome recorded.
- The yearly council report is produced from the app, without the shared spreadsheet.
- Share of repairs whose neighbour receives a fixer-approved repair note (target to set after the first season).

## What Changes

- Neighbours book a repair before the Saturday, only in slots where a fixer with the right skill is present.
- Fixers say in advance which Saturdays they come and what they can fix.
- The coordinator checks neighbours in on the day and sees who is waiting for which fixer.
- Fixers record the outcome of every repair.
- Neighbours receive a repair note drafted from the fixer's notes and approved by the fixer before it is sent.
- The coordinator produces the yearly report for the city council: items seen, items repaired and kilos saved from landfill.

## Capabilities

### New Capabilities
- `council-report`: Lets the coordinator produce and download the yearly council report of items seen, items repaired and kilos saved from landfill.
- `day-of-queue`: Lets the coordinator check neighbours in on the day and follow who is waiting for which fixer, replacing the paper list.
- `email-sign-in`: Provides passwordless sign-in by emailed link for everyone and the emails the product sends through the café's email service.
- `fixer-availability`: Lets the coordinator manage the volunteer fixers and lets fixers declare the item types they can repair and the Saturdays they attend, with electrical safety enforced.
- `repair-booking`: Lets neighbours book a repair slot with a fixer who has the right skill, with one booking per household per Saturday and free repairs.
- `repair-notes`: Drafts a repair note for the neighbour from the fixer's own notes and sends it only after the fixer has approved it.
- `repair-outcomes`: Lets fixers record exactly one outcome for every repair they see, so the café keeps complete numbers from the first Saturday.
- `season-setup`: Lets the coordinator set up item types, seasons, repair Saturdays and time slots, and makes sure neighbours' phone numbers do not outlive the season.
- `business-rules`: The business rules the product must always respect, each checked where a use case applies it.

### Modified Capabilities
_None._

## Impact

- Neighbours: book from home, arrive at a set time and are seen by someone who can repair their item, instead of queueing for hours.
- Fixers: know in advance what is coming to their table, and spend less effort on follow-up because the repair note is drafted for them.
- Coordinator: replaces the paper list and the spreadsheet, runs the day from one view, and gets the council's numbers without manual counting.
- City council: receives a yearly report built from every recorded repair.
- Data protection: neighbours' phone numbers are removed when the season ends, as promised to the council.
- Email: sign-in links, booking confirmations and repair notes go out through the café's existing email account.

## Releases

### Release 1: Every neighbour books a fixer who can repair their item, and every outcome is recorded

- Neighbours book ahead, only in slots where a fixer with the right skill is present, instead of queueing from 9 am.
- Fixers say in advance which Saturdays they come and what they can fix.
- The coordinator checks neighbours in and sees who is waiting for which fixer.
- Every repair's outcome is recorded from the first Saturday, so no numbers are lost.

Use cases: UC-01, UC-02, UC-03, UC-04, UC-05, UC-06, UC-07, UC-08

### Release 2: Neighbours get a fixer-approved repair note and the council gets its report

- Neighbours receive a short repair note drafted from the fixer's notes, sent only once the fixer approves it.
- The coordinator produces the yearly council report from the app, without the shared spreadsheet.

Use cases: UC-09, UC-10

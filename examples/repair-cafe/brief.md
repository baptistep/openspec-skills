# Fixit Saturdays: brief

*A one-page brief written by the volunteer coordinator of a neighbourhood repair café. It's the input `spec-draft` turned into the spec in this folder.*

## What we do today

Every second Saturday, around 15 volunteer fixers repair what neighbours bring in: lamps, toasters, bikes, clothes, laptops. About 60 people come each time. Today it's first come, first served: people queue from 9 am, some wait three hours, and about a third leave without being seen because nobody who fixes their kind of item is there that day. We take names on paper, and a shared spreadsheet tracks what was repaired, mostly for our yearly report to the city council, which funds the room.

We tried a generic booking tool last year. It booked time slots but had no idea which fixer could handle a bike versus a laptop, so the queue just moved online.

## What we want

A small web app where neighbours book a repair before the Saturday: they say what's broken (item type, a short description, a photo if they want) and pick a time. The app should only offer slots where a fixer with the right skill is present. Fixers say in advance which Saturdays they come and what they can fix.

On the day, the coordinator checks people in and sees who is waiting for whom. After each repair the fixer records the outcome: fixed, partly fixed, not fixable, or needs a part.

We'd like some AI help in one place: after a repair, the app should draft a short repair note for the neighbour (what was wrong, what was done, tips to avoid it happening again) from the fixer's quick notes. The fixer reads it, edits it if needed, and sends it. Nothing goes to a neighbour without a fixer approving it.

The coordinator also needs the yearly numbers for the council: items seen, repaired, kilos saved from landfill (we use a table of average weights per item type).

## Rules we already follow

- One booking per household per Saturday, so everyone gets a chance.
- Electrical items need a fixer with the electrical safety certificate.
- We never keep a neighbour's phone number after the season ends (data protection; we promised this to the council).
- Repairs are free; donations are welcome but never required.

## Must have for the first season

Booking with skill-matched slots, fixers' availability, check-in on the day, and recording outcomes. The AI repair notes and the council report can come after, but the outcomes must be recorded from day one or the numbers are lost.

## Not in scope

Payments, a parts shop, home visits, and anything for other repair cafés. Sign-in is by email link; we don't want passwords.

Notes go out by email, through the café's existing Brevo account.

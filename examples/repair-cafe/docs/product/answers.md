# Answers

Non-interactive run: the person asked not to be questioned. The source is `brief.md` (project root). Every answer below that the brief doesn't state outright is **inferred** and must be marked as assumed in the spec.

| Question | Answer | Source |
| --- | --- | --- |
| Own team or customers? | Both sides of one community: volunteers (coordinator, fixers) run it, neighbours (the public) book through it. Treat as an internal tool for a non-profit with a public-facing booking side. | Inferred (assumed) |
| Who is it for? | Neighbour (books a repair), Fixer (volunteer repairer: availability, skills, outcomes, repair notes), Coordinator (check-in, queue, council report). | Brief |
| Problem today | First come first served queue from 9 am, waits up to three hours, about a third leave unseen because no fixer with the right skill is present. Names on paper, outcomes in a shared spreadsheet. | Brief |
| Why over today / generic tool | Only offers slots where a fixer with the right skill is present; generic booking tool ignored skills. | Brief |
| First release | Booking with skill-matched slots, fixer availability, day-of check-in, recording outcomes (from day one). AI repair notes and the council report come in Release 2. | Brief |
| Out of scope | Payments, parts shop, home visits, anything for other repair cafés, passwords. | Brief |
| Success measures | Share of visitors leaving unseen drops from ~1/3 to under 10%; median wait under 30 minutes; 100% of repairs have an outcome recorded; council report produced from the app without the spreadsheet. | Inferred (assumed) from the problems the brief describes |
| AI? How far? | Yes, drafts only: drafts a repair note from the fixer's quick notes; the fixer reviews, edits and sends. Nothing reaches a neighbour without fixer approval. | Brief |
| AI: what starts it | The fixer recording an outcome with quick notes (fixer asks for a draft). | Inferred (assumed) |
| AI: what it needs to know | Only the booking (item type, description) and the fixer's notes and outcome. No external documents or web. | Inferred (assumed) |
| AI: when nobody reviews a draft | It stays an unsent draft; never sent automatically. Coordinator can see unsent notes after the Saturday. | Inferred (assumed) |
| AI: when unsure | If notes are too thin, the draft says so / asks the fixer to add detail rather than invent causes; safety tips for electrical items stay generic and never suggest the neighbour open mains devices. | Inferred (assumed) |
| Where used | Web, mobile-friendly (neighbours on phones; fixers/coordinator on phones or a laptop at the venue). | Inferred (assumed) |
| Accounts | Sign-in by email link, no passwords. Neighbours, fixers and coordinator. Coordinator manages fixers (skills, electrical certificate). | Brief + inferred |
| Main things tracked | Saturdays (sessions), fixers and skills, availability, bookings, households, check-ins, repair outcomes, repair notes, item types with average weights. | Brief + inferred |
| Payments | None. Repairs free; donations welcome but never required (not handled in app). | Brief |
| Offline | Not required; venue assumed to have internet. | Inferred (assumed) |
| Household | Identified by postal address (or email when no address); one booking per household per Saturday. | Inferred (assumed) |
| Data retention | Neighbour phone numbers deleted at season end. Assume a season is defined by the coordinator (start and end dates). Outcomes kept anonymised for the report. | Brief + inferred |
| Email | Sent through the café's existing Brevo account (booking confirmations, sign-in links, repair notes). | Brief |
| Scale | ~15 fixers, ~60 neighbours per Saturday, every second Saturday. | Brief |
| Stakeholders | City council (funds the room, receives the yearly report). | Brief |
| Codebase / stack | None. The design level proposes a stack for the team to confirm. | Person's instruction |
| Change name | create-fixit-saturdays | Person's instruction |

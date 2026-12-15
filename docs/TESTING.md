# Testing

`npm test` runs the unit suites in `tests/` (Node's built-in `node:test`, part of
`npm run check`). This document is the manual matrix that must pass before a release, plus a
record of what has been verified against the running app.

---

## 1. Setup

```bash
npm install
cp .env.example .env.local        # fill MONGODB_URI and AUTH_SECRET
npm run create-admin -- --email you@example.com --name "Your Name"
npm run seed                      # sample settings, social links and trips
npm run dev                       # http://localhost:4500 (German at /, English at /en)
```

`npm run seed -- --reset` clears trips, social links and settings first. It never
touches admin accounts.

---

## 2. Public site

Run every row in **both** locales. German is the default and must be checked first.

| # | Check | Expected |
| --- | --- | --- |
| P1 | Visit `/` | German home, no redirect; `/de` and `/de/...` redirect permanently (308) to the unprefixed URL |
| P2 | `/ar` | `<html lang="ar" dir="rtl">`, layout mirrored |
| P3 | `/en` | `<html lang="en" dir="ltr">` |
| P4 | Locale switcher on a trip page | Stays on the same trip, keeps any query string |
| P5 | Homepage | Hero, featured, upcoming, why-us, past trips, gallery, contact band |
| P6 | Featured trip also upcoming | Appears once, not in both rails |
| P7 | `/ar/trips` filters | `all` / `upcoming` / `ongoing` / `completed` change the list and the URL |
| P8 | Filter with no matches | Empty state with a "clear filters" route out, not a blank grid |
| P9 | Trip detail | Cover, gallery, activities, included/excluded, transport, meeting point, notes, reservation info |
| P10 | Trip detail sidebar | Price, dates, duration with its unit, seats, reservation window |
| P11 | Completed trip | Shown as a memory with the "this trip has finished" notice, not as an unavailable product |
| P12 | Cancelled trip | Cancellation notice shown |
| P13 | Gallery carousel | Full width on trip page and homepage; arrow buttons and arrow keys move, swipe works on touch; counter and caption follow; no autoplay; photos of any shape keep the band's height |
| P14 | Floating WhatsApp button | Opens `wa.me` with the trip name prefilled |
| P15 | Floating social menu | Expands, `Escape` and outside-click collapse it |
| P16 | Burger menu at ≤1023px | Drawer fills the viewport height, all links reachable, `Escape` closes |
| P17 | Unknown URL | Localised 404 |
| P18 | No WhatsApp number in settings | Button and CTAs hide rather than linking nowhere |

## 3. Admin

| # | Check | Expected |
| --- | --- | --- |
| A1 | `/admin` signed out | Redirects to `/admin/login?next=…` |
| A2 | Wrong password | Generic "Incorrect email or password" — never "no such user" |
| A3 | Repeated wrong passwords | Rate limited with `429` and a `Retry-After` |
| A4 | Correct password | Lands on `/admin`; cookie is `HttpOnly` |
| A5 | Sign out | Returns to login; going back does not show cached admin data |
| A6 | Overview | Counts match the trips table |
| A7 | Trips table | Search, status filter, visibility filter, sorting all narrow the list |
| A8 | Publish toggle, no cover image | Refused with "Add a cover image before publishing this trip" |
| A9 | Publish toggle, with cover | Flips, confirmation shown, public site updates |
| A10 | Create trip, empty form | `422` with inline errors on title, destination, dates and capacity |
| A11 | Create trip, valid | Redirects to the edit page |
| A12 | Edit, change one field | Every other field survives the save |
| A13 | Status → `DRAFT` while published | Refused, naming the two settings that disagree |
| A14 | Status → `DRAFT`, unpublished | Saves; trip disappears from the public site |
| A15 | Status → `CANCELLED` | Persists and survives publication |
| A16 | Dates moved to the past | Status becomes `COMPLETED` without manual intervention |
| A17 | Delete trip | Confirmation dialog first; second delete returns `404` |
| A18 | Upload cover | Accepted; appears immediately |
| A19 | Upload a non-image renamed `.png` | Rejected by the magic-byte check |
| A20 | Gallery reorder | Order persists after save |
| A21 | Social link CRUD | Add, edit, hide, reorder, delete |
| A22 | Duplicate platform | `409` conflict |
| A23 | `javascript:` URL | `422` validation error |
| A24 | Settings save | WhatsApp number changes on the public site immediately |
| A25 | Admin at 390px | Sidebar drawer opens full height, forms usable |
| A26 | Image upload size | Below 1200 × 800 refused with the size named; recommended size shown; portrait, panorama and small photos show advice; thumbnails are 3:2 |

## 4. API

| # | Check | Expected |
| --- | --- | --- |
| I1 | Mutating request, no `Origin`/`Referer` | `403 FORBIDDEN` |
| I2 | Mutating request, foreign `Origin` | `403 FORBIDDEN` |
| I3 | Mutating request, same origin | Succeeds, whichever port the app is served on |
| I4 | Any admin endpoint, signed out | `401 UNAUTHORIZED` |
| I5 | `GET /api/trips` anonymously | Published trips only, even with `?published=false` |
| I6 | `GET /api/trips/:id` anonymously | `401` |
| I7 | Invalid body | `422` with `error.details` keyed by field |
| I8 | Duplicate slug | `409 SLUG_TAKEN` |
| I9 | Unknown id | `404 TRIP_NOT_FOUND` |
| I10 | Any failure | No stack trace in the response |

## 5. Verified automatically during development

These were run against the app in a real browser and a real MongoDB, and are worth
re-running after significant UI work:

- **Layout and accessibility sweep** — 10 pages × 6 widths (360→1920). Asserts no
  horizontal overflow, no `<img>` without `alt`, exactly one `<h1>` per page, no
  skipped heading levels, no unnamed interactive controls, and the correct
  `dir`/`lang` per locale. Last run: no issues across all 60 combinations.
- **Upload validation** — a text file renamed `.png`, a PNG declared as `image/jpeg`,
  and a disallowed extension are all rejected.
- **CSRF** — same-origin accepted, foreign origin and absent origin refused.
- **Status lifecycle** — DRAFT/CANCELLED/derived transitions, through the API and
  through the admin UI.

## 6. Relaunch checks (German, reservations, reviews)

| # | Check | Expected |
| --- | --- | --- |
| R1 | `/ar`, `/ar/trips/<slug>`, `/ar/about` | Permanent redirect to `/`, `/reisen/<slug>`, `/ueber-uns` |
| R2 | Switch language on a trip page | Same trip at `/en/trips/<slug>`; back again to `/reisen/<slug>` |
| R3 | View source of any page | `lang` matches; canonical + `hreflang` de, en, x-default |
| R4 | Submit the enquiry form empty | Summary message, an error under each field, focus on the first one |
| R5 | Submit with name, phone, consent | Success panel; request appears in `/admin/reservations` as *Neu* |
| R6 | Request for a completed trip (API) | `409 TRIP_NOT_BOOKABLE` |
| R7 | More travellers than free seats | Error "nicht genügend Plätze" under the field |
| R8 | Settings → *Reservierungen deaktiviert* + custom text | Form replaced by the text plus phone/WhatsApp; API `409 RESERVATIONS_UNAVAILABLE` |
| R9 | *Feste Zeiten* excluding today | Notice with next opening and hours in the business timezone; API 409 |
| R10 | *Feste Zeiten* including now | Form shown; submission succeeds |
| R11 | End time before start time / no days / bad timezone | `422` with a message on each field |
| R12 | Tripadvisor URL `http://…` or another domain | `422`, nothing saved |
| R13 | Enable Tripadvisor with a valid URL | Link in footer, homepage, contact; opens in a new tab |
| R14 | Disable it | Disappears everywhere |
| R15 | Inbox: change status, add note, save | Saved; badge and filter counts update after reload |
| R16 | Nine submissions within 10 minutes from one address | Ninth gets `429` |
| R17 | `npm run migrate:german` on an old database | Dry run writes nothing; `--apply` backs up, adds `de`, keeps `ar`; second run changes nothing |

| R18 | Trip form: switch *Feste Termine* off | Date fields disabled; site shows "Termin nach Vereinbarung", no duration |
| R19 | Switch *Begrenzte Plätze* off | No seat count on the site; a request for 30 travellers is accepted |
| R20 | Switch a part on without values (API or form) | `422` naming each missing field |
| R21 | Update only the price of a trip | Dates, seats and window unchanged |
| R22 | Undated trip, status *Abgeschlossen* | Moves to the archive |
| R23 | `/reisen` (all) | Upcoming by date, then trips by arrangement, then past trips |

| R24 | New request with SMTP configured | Office receives "Neue Reservierungsanfrage: …"; Reply-To is the customer |
| R25 | *Test-E-Mail senden* | Success message naming the address; sample arrives marked "[Test]" |
| R26 | Wrong app password / unreachable server | Test shows `MAIL_FAILED`; customer requests still succeed and are in the inbox |
| R27 | Name with line breaks / HTML in the message | Rendered as plain text in the e-mail; no extra headers |

R24–R27 were verified with a local Mailpit SMTP server (the build environment cannot reach
Gmail); run R24 and R25 once against the real mailbox after deploying.

All of R1–R23 were run against a production build, a real MongoDB 7 and Chromium during the
relaunch.

## 7. Next step: browser automation

Add **Playwright** for sections 2, 3 and 6 in both locales and wire it into `npm run check`.
New pure modules get a `tests/*.test.ts` suite (see CLAUDE.md §21).

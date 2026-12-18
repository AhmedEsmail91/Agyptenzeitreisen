# Implementation Plan — Agyptenzeitreisen

> Phases 0–10 built the original Arabic/English site ("Twin for Travel"). Phases 11–15 are
> the Agyptenzeitreisen relaunch.

Living document. Phase status is updated as work lands; it must always describe the **actual**
state of the repository, not the intended one.

Legend: `DONE` · `IN PROGRESS` · `PLANNED`

---

## PHASE 0 — Reference analysis & architecture — `DONE`

**Objective.** Establish the visual language, the data model and the module layout before any
application code is written.

**Tasks**
- [x] Analyse the logo and the transportation offer sheet
- [x] Derive the colour system, typography, shape/depth/motion tokens
- [x] Decide page, component, module, API, i18n and storage architecture
- [x] Record assumptions
- [x] `docs/BRAND_ANALYSIS.md`, `docs/IMPLEMENTATION_PLAN.md`, `CLAUDE.md`

**Files.** `docs/BRAND_ANALYSIS.md`, `docs/IMPLEMENTATION_PLAN.md`, `CLAUDE.md`

**Acceptance.** A developer can read the three documents and know what to build and why.

---

## PHASE 1 — Foundation — `DONE`

**Objective.** A running, type-checked, lint-clean Next.js application with the design system
and bidirectional i18n in place.

**Tasks**
- [x] Next.js 16 App Router + TypeScript (strict) + React 19
- [x] Tailwind CSS v4 with the brand tokens declared in `@theme`
- [x] `next-intl` with `/ar` (default) and `/en`, locale-aware `<html lang dir>`
- [x] Fonts: Cairo (Arabic), Playfair Display + Manrope (Latin), self-hosted via `next/font`
- [x] Environment configuration with fail-fast validation (`src/config/env.ts`)
- [x] Root + locale layouts, `not-found`, `error` boundaries
- [x] Base UI primitives (Button, Card, Badge, Input, Select, Textarea, Modal, Skeleton, …)
- [x] Brand assets (logo) placed in `public/brand`

**Dependencies.** none

**Acceptance.** `npm run check` passes; `npm run build` succeeds; `/` redirects to `/ar`;
`/en` renders LTR and `/ar` renders RTL.

---

## PHASE 2 — Database architecture — `DONE`

**Objective.** Mongoose models and a connection strategy that is safe under Next.js hot reload
and serverless invocation.

**Tasks**
- [x] Cached global connection (`src/lib/db/mongoose.ts`)
- [x] `User` (admin) model — email, passwordHash, role, timestamps
- [x] `Trip` model — bilingual fields, dates, pricing, capacity, status, media, ordering
- [x] `SocialLink` model — platform, url, label, enabled, order
- [x] `SiteSettings` model — singleton document, company/contact/SEO settings
- [x] Indexes: `trips.slug` (unique), `{published,status,startDate}`, `featured`, `displayOrder`
- [x] Shared `Localized` sub-schema for `{ ar, en }` fields

**Dependencies.** Phase 1

**Acceptance.** Models compile, register once under hot reload, and enforce their constraints.

---

## PHASE 3 — Authentication — `DONE`

**Objective.** Real, server-verified admin authentication.

**Tasks**
- [x] Password hashing with `scrypt` (node:crypto) — salted, timing-safe verify
- [x] Session as a signed JWT (`jose`, HS256) in an `HttpOnly`, `SameSite=Lax`, `Secure` cookie
- [x] `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- [x] `requireAdmin()` server guard used by every admin route handler and admin page
- [x] Middleware: locale routing + admin cookie gate (defence in depth, not the authority)
- [x] Login rate limiting (fixed window, per IP + email)
- [x] Same-origin check on all mutating API requests (CSRF)
- [x] `scripts/create-admin.mjs` to provision the first admin

**Dependencies.** Phase 2

**Acceptance.** Unauthenticated requests to `/admin/*` redirect; unauthenticated requests to
admin APIs return `401` with the standard error envelope.

---

## PHASE 4 — Trip module & API — `DONE`

**Objective.** Full trip CRUD behind a clean module boundary.

**Tasks**
- [x] `trip.types.ts`, `trip.schema.ts` (Zod), `trip.model.ts`
- [x] `trip.repository.ts` — every Mongoose query lives here
- [x] `trip.service.ts` — slug uniqueness, status derivation, publish rules, business errors
- [x] `trip.controller.ts` — request → validated input → service → response envelope
- [x] `GET|POST /api/trips`, `GET|PATCH|DELETE /api/trips/[id]`
- [x] Public read paths used directly by Server Components (no self-HTTP)

**Dependencies.** Phase 2, 3

**Acceptance.** Create/read/update/delete works through the API with validation errors
returned as `422` and duplicate slugs as `409`.

---

## PHASE 5 — Settings & social module — `DONE`

**Objective.** Every business-configurable value comes from the database.

**Tasks**
- [x] `SocialLink` module + `GET|POST /api/social`, `PATCH|DELETE /api/social/[id]`
- [x] `SiteSettings` module + `GET|PUT /api/settings`
- [x] `getSiteSettings()` server helper with request-level `cache()` and safe defaults
- [x] WhatsApp number, contact details and social URLs consumed from settings only

**Dependencies.** Phase 2, 3

**Acceptance.** Changing the WhatsApp number in `/admin/settings` changes the floating button
and every reservation CTA on the public site.

---

## PHASE 6 — Public website — `DONE`

**Objective.** The premium bilingual travel site.

**Tasks**
- [x] Header with logo, locale switcher, mobile menu
- [x] Hero, featured trips, upcoming trips, why-travel-with-us, previous trips, gallery, CTA
- [x] `/[locale]/trips` with status filtering, `/[locale]/trips/[slug]` detail page
- [x] `/[locale]/previous-trips`, `/[locale]/about`, `/[locale]/contact`
- [x] `TripCard`, `TripGrid`, `TripGallery` (full-width carousel since Phase 18), `TripStatusBadge`
- [x] Footer, floating WhatsApp button, expandable social menu
- [x] Loading / empty / error states for every async surface

**Dependencies.** Phase 4, 5

**Acceptance.** Every page renders correctly in both locales and both directions with no
horizontal overflow from mobile to large desktop.

---

## PHASE 7 — Admin dashboard — `DONE`

**Objective.** A practical internal management system.

**Tasks**
- [x] Admin shell — navy sidebar, header, responsive drawer
- [x] Login page, logout
- [x] Overview with real counts (total / upcoming / completed / draft / featured)
- [x] Trip table — search, status/published/featured filters, sorting, pagination
- [x] Trip create & edit form — bilingual tabs, dates, pricing, capacity, services, gallery
- [x] Delete with confirmation, publish/unpublish, feature toggle
- [x] Social link management, site settings form

**Dependencies.** Phase 4, 5

**Acceptance.** An admin can run the whole business from `/admin` without touching the database.

---

## PHASE 8 — Image management — `DONE`

**Objective.** Provider-agnostic media handling.

**Tasks**
- [x] `StorageProvider` interface (`upload`, `delete`, `getUrl`)
- [x] `LocalStorageProvider` (development) and `CloudinaryStorageProvider` (production)
- [x] Provider selected by `STORAGE_PROVIDER`; business code never imports a provider directly
- [x] Upload validation: extension, declared MIME, **magic-byte sniffing**, size, dimensions
- [x] `POST /api/uploads`, `DELETE /api/uploads`
- [x] Cover image + gallery management with reordering in the admin trip form

**Dependencies.** Phase 3, 4

**Acceptance.** Swapping `STORAGE_PROVIDER` requires no change to trip or admin code.

---

## PHASE 9 — SEO, accessibility, performance — `DONE`

**Objective.** Production polish.

**Tasks**
- [x] Per-page metadata, dynamic trip metadata, Open Graph, canonical + `hreflang` alternates
- [x] `robots.ts`, `sitemap.ts` (includes published trips in both locales)
- [x] JSON-LD (`TravelAgency`, `TouristTrip`) on the relevant pages
- [x] Semantic landmarks, heading hierarchy, skip link, visible focus rings, labelled controls
- [x] `next/image` everywhere with sizes; `Suspense` boundaries around data sections
- [x] Security headers (CSP-adjacent set, HSTS, referrer, frame, nosniff)

**Dependencies.** Phase 6, 7

**Acceptance.** Contrast passes AA, keyboard traversal reaches every control, metadata is
locale-correct.

---

## PHASE 10 — Verification & hardening — `PARTIAL`

**Objective.** Prove the definition of done.

**Tasks**
- [x] `npm run typecheck` clean
- [x] `npm run lint` clean
- [x] `npm run build` succeeds
- [x] `scripts/seed.mjs` — settings, social links and sample bilingual trips for smoke-testing
- [x] Manual test matrix recorded in `docs/TESTING.md`
- [x] `.env.example` documented
- [x] `CLAUDE.md` reflects the delivered architecture
- [x] Verified against a real MongoDB and a real browser: auth, CSRF, trip CRUD,
      validation, upload rejection, status lifecycle, settings propagation
- [x] Layout/accessibility sweep — 10 pages × 6 widths, no issues
- [x] Unit tests wired into `npm run check` — delivered in Phase 15 with `node:test`
- [ ] Browser end-to-end automation (Playwright) — tracked in CLAUDE.md §26

**Dependencies.** all

**Acceptance.** A new developer can clone, configure, seed and run the project from the README.

---

## PHASE 11 — German/English languages — `DONE`

- [x] Locales `de` (default) and `en`; Arabic removed from routing, messages and fonts
- [x] Localised German pathnames (`/de/reisen`, `/de/ueber-uns`, `/de/kontakt`, `/de/anfrage`, …)
- [x] Language switcher with full words that keeps the current page and its parameters
- [x] `lang`, canonical, `hreflang` (de/en/x-default) on every page and in the sitemap
- [x] Permanent redirects from the old `/ar/...` URLs
- [x] All UI copy, validation, errors, success messages and SEO texts in both languages
- [x] Admin dashboard language toggle switched to de/en (default German)
- [x] `Localized` content shape `{ de, en }`, slugs from German titles

## PHASE 12 — Bright redesign for older travellers — `DONE`

- [x] Palette: primary copper `#b1652a` + secondary night blue `#243556`, blended neutrals (replaced by orange and navy in Phase 19)
- [x] 18px body text, larger controls (≥ 44px; form fields 56px), 3px focus outline
- [x] White header with phone and language switch, visible "Jetzt anfragen" button
- [x] Split hero, "So reservieren Sie Ihre Reise" steps, trust section, readable trip cards
- [x] Placeholder pictogram instead of the previous brand's logo (see `public/brand/README.md`)

## PHASE 13 — Reservation requests and availability settings — `DONE`

- [x] `ReservationRequest` module (model, schema, repository, service, controller, routes)
- [x] Public form `/de/anfrage` and `/de/reisen/<slug>/anfrage`, with honeypot and rate limit
- [x] Admin inbox `/admin/reservations` with status filter, status workflow and internal notes
- [x] Settings → Reservierungseinstellungen: Always open / Scheduled / Disabled, days, hours,
      timezone, custom message; enforced on the server in the business timezone
- [x] Overview shows new requests and the current reservation mode

## PHASE 14 — Review platforms — `DONE`

- [x] Settings → Bewertungsplattformen: Tripadvisor and HolidayCheck, URL + on/off each
- [x] Server-side URL validation (https, platform domain, no credentials)
- [x] Footer, homepage trust section and contact page; hidden when off or invalid
- [x] No ratings, counts or quotes; no trademark logos

## PHASE 15 — Migration, tests and verification — `DONE`

- [x] `scripts/migrate-to-german.mjs` — dry run, backup, idempotent, keeps Arabic values;
      verified against data created by the previous seed script
- [x] Seed rewritten in German/English with EUR prices
- [x] `node:test` suites (availability, review URLs, slugs) in `npm run check`
- [x] `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` clean
- [x] Verified against a real MongoDB and a real browser: localised routes and redirects,
      hreflang, language switch, form validation and success, honeypot, rate limit, all three
      reservation modes, review-URL validation, admin auth, inbox status updates
- [ ] Playwright automation of the above

## PHASE 16 — Optional trip dates, seats and request window — `DONE`

- [x] Per-trip switches `hasFixedDates`, `hasSeatLimit`, `hasReservationWindow` (CLAUDE.md §30)
- [x] Form: fields disabled while a switch is off; server clears them and validates the merged trip
- [x] Public cards, detail page, enquiry page and JSON-LD handle trips without dates or seat limits
- [x] Undated trips sort after dated ones; manual `COMPLETED` for undated trips
- [x] Verified against the running app: create/update with each switch, partial updates, validation,
      unlimited-seat requests, list order

## PHASE 17 — E-mail notification of reservation requests — `DONE`

- [x] SMTP mailer (`nodemailer`), configured only through `SMTP_*` environment variables
- [x] Office e-mail for every new request, sent after the response; failures never affect the request
- [x] Recipient setting with fallbacks, test-e-mail button and endpoint
- [x] `GET /api/settings` made admin-only (it now holds an internal address)
- [x] Verified with Mailpit: delivery, Reply-To, escaping, header-injection attempt, failure path
- [ ] Verify once against the real Gmail account after deployment

## PHASE 18 — Logo, galleries and image sizes — `DONE`

- [x] Logo redrawn as SVG from the business card, recoloured to the brand palette; full logo and
      mark, each with a dark-surface variant; PNG raster; ankh favicon (CLAUDE.md §33)
- [x] Full-width `ImageCarousel` for the trip page gallery and the homepage gallery (§32)
- [x] Trip card photo frame fixed (cannot shrink), titles clamped to two lines
- [x] Upload minimum 1200 × 800; recommended 2400 × 1600 shown in the admin with per-photo advice
- [x] Unit tests for the size rules; typecheck, lint, build
- [x] Verified in a browser on a preview page (carousel buttons, arrow keys, captions, 1440 and
      390 px; cards with portrait/panorama/small photos; admin advice; login logo)
- [ ] Verify the header, footer, homepage and trip page against a running MongoDB

## PHASE 19 — Orange and navy palette, header — `DONE`

- [x] Palette changed to the logo's orange `#fe5b02` and navy `#042370`; tints, neutrals,
      shadows, scrim and the notification e-mail re-derived (CLAUDE.md §13)
- [x] Orange buttons carry navy text (white on this orange is only 3.1:1)
- [x] Logo recoloured after the reference artwork (orange eyes, navy ankh, bold lettering);
      compact header lockup; favicon re-made
- [x] Header: logo with the name under it, slogan from Settings under that, compact enquiry
      button; full navigation from 1024px instead of 1280px
- [x] Fixed: the header enquiry button was never hidden on phones and pushed the menu button
      off-screen at 390px
- [x] Verified in a browser on a preview page at 390, 1024, 1280 and 1440px (no overflow, long
      slogan clamps to two lines); typecheck, lint, tests, build
- [ ] Verify against a running MongoDB with the real settings

## PHASE 20 — German at the root URL — `DONE`

- [x] `localePrefix: 'as-needed'`: German at `/`, `/reisen`, …; English at `/en/...`
- [x] Permanent redirects `/de/*` → `/*`; `/ar/*` straight to the unprefixed German pages
- [x] Hardcoded `/de` links (admin "view site", admin trip preview, notification e-mail) built from routing
- [x] Verified: every route, redirects with query strings, canonical/hreflang, sitemap, language switch both ways

## PHASE 21 — Logo revamp — `DONE`

- [x] Eyes and ankh traced from the company's newer artwork (no longer mirrored copies of one eye)
- [x] Name written as one word, "ÄgyptenZeitreisen", with a large Ä and Z; "Ägypten" navy,
      "Zeitreisen" orange; full, compact and mark variants, light variants, PNG and favicon re-made
- [x] Outlines smoothed between their corners (the source is a 613px screenshot), so curves are
      clean and the eye tips and ankh corners stay sharp
- [x] `SITE.logo` sizes updated; header checked at 390 and 1024px

---

## Deliberately out of scope

Documented so nobody mistakes them for gaps:

- Online payment. Explicitly excluded. Reservation requests are confirmed personally.
- A booking engine with seat holds. A request never changes `availableSeats`; staff adjust
  seats by hand after confirming.
- Displaying review scores or testimonials. Only links to the real platforms are shown.
- Multi-admin roles beyond `admin`. The `role` field exists; no second role is used yet.

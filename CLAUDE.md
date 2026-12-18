# CLAUDE.md — Agyptenzeitreisen

Governing document for this repository. Read it before changing anything. If an architectural
decision changes, **update this file in the same commit**.

---

## 1. Project purpose

A production website and admin dashboard for **Agyptenzeitreisen** (spelled exactly so), a
travel company offering journeys in Egypt to a mainly **older, German-speaking audience**. The
site showcases the trips with schedules, pricing and activities, takes **reservation requests**
through a short form, and makes reaching the company by phone or WhatsApp effortless. The
dashboard lets non-technical staff run all of that content. (The project was previously the
Arabic/English site "Twin for Travel"; see §27 for what changed.)

## 2. Business overview

- Customers browse trips, read the details, and **send a reservation request** (or call /
  WhatsApp). Staff work through the requests in the dashboard inbox by hand.
- There is **no online payment and no booking engine**. A request holds no seat and charges
  nothing; seat counts are adjusted manually. Do not build payments or seat-holding without a
  request.
- When requests are accepted is an admin setting (§28): always open, scheduled hours, or off.
- Content is bilingual. **German is the default language**; English is secondary. Both are
  authored by the admin — never machine-translated at runtime.
- Usability for older visitors comes first: large type, high contrast, simple navigation,
  clearly visible reservation buttons, short forgiving forms.
- Trips have a lifecycle driven mostly by dates, with an admin override for exceptions.

## 3. Tech stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16, App Router, React 19 |
| Language | TypeScript, `strict: true` |
| Styling | Tailwind CSS v4 (CSS-first `@theme` tokens) |
| Data | MongoDB + Mongoose 9 |
| API | Next.js Route Handlers (no Express, no separate backend) |
| Validation | Zod 4 |
| i18n | `next-intl` 4 |
| Auth | `scrypt` password hashing + `jose` HS256 session cookie |
| Media | `StorageProvider` abstraction — local (dev) / Cloudinary (prod) |
| Mail | `nodemailer` over SMTP (Node has no SMTP client) — optional, env-configured |

Adding a dependency requires a reason that Next.js, React, the browser, Node's standard
library or an existing dependency cannot satisfy.

## 4. Architecture

```
HTTP request
  → Route Handler (app/api/**/route.ts)   thin: auth, parse, delegate, respond
    → Controller (modules/*/x.controller.ts)   validate input, map result → envelope
      → Service (modules/*/x.service.ts)       business rules, invariants, domain errors
        → Repository (modules/*/x.repository.ts)  the ONLY place Mongoose is queried
          → Model (modules/*/x.model.ts)
            → MongoDB
```

Server Components on the **public** site call the **service** layer directly. They never fetch
the application's own HTTP API. Client components (admin forms, interactive filters) use the
HTTP API.

## 5. Folder structure

```
src/
├── app/
│   ├── [locale]/            public site (de | en), locale layout sets lang
│   ├── admin/               dashboard, no URL locale segment, bilingual UI via a cookie toggle
│   ├── api/                 route handlers: auth, trips, reservations, social, settings, uploads
│   ├── globals.css          design tokens + base layer
│   └── layout.tsx           root shell
├── components/
│   ├── ui/                  primitives (Button, Card, Badge, Input, Modal, …)
│   ├── layout/              Header, Footer, MobileMenu, LocaleSwitcher
│   ├── home/                homepage sections
│   ├── trips/               TripCard, TripGrid, TripGallery (→ ui/ImageCarousel), TripStatusBadge, …
│   ├── reservations/        ReservationForm, EnquiryPageBody, ReservationUnavailableNotice
│   ├── reviews/             ReviewPlatformLinks
│   ├── social/              WhatsAppButton, SocialMenu
│   └── admin/               AdminSidebar, TripForm, TripTable, SettingsForm, …
├── modules/
│   ├── auth/                model, schema, service, controller, session, password
│   ├── trips/               model, types, schema, repository, service, controller
│   ├── reservations/        reservation requests: model, schema, repository, service, controller
│   ├── social/              …
│   ├── settings/            … plus reservation-availability.ts and review-platforms.ts (pure)
│   └── media/               upload validation + service on top of lib/storage
├── lib/
│   ├── db/                  mongoose connection
│   ├── http/                response envelope, error classes, handler wrapper
│   ├── storage/             StorageProvider interface + providers
│   ├── security/            csrf origin check, rate limiter
│   └── utils/               slug, dates, cn, formatting
├── i18n/                    routing, request config, navigation helpers, admin locale cookie
├── messages/                de.json, en.json
├── types/                   shared cross-module types
├── config/                  env validation, site constants, navigation
└── proxy.ts                locale routing + admin cookie gate (Next 16 middleware)
```

Do not add folders for symmetry. Add one when something real lives in it.

## 6. Module conventions

Every backend feature is a folder in `src/modules/<feature>/` with, as needed:

| File | Responsibility |
| --- | --- |
| `<x>.types.ts` | Domain types and DTOs. No Mongoose imports leak out of the module. |
| `<x>.schema.ts` | Zod schemas for create/update/query. Single source of validation truth. |
| `<x>.model.ts` | Mongoose schema + model, guarded against hot-reload re-registration. |
| `<x>.repository.ts` | Every query. Returns plain objects, never Mongoose documents. |
| `<x>.service.ts` | Business rules. Throws `AppError` subclasses. Knows nothing about HTTP. |
| `<x>.controller.ts` | Validates with Zod, calls the service, returns `ApiResponse`. |

Rules:
- No business logic in `route.ts`.
- No Mongoose query outside a repository.
- No database access inside a React component.
- Admin and public paths share the same service — logic is never duplicated.

## 7. API conventions

Success:

```json
{ "success": true, "data": {} }
```

Failure:

```json
{ "success": false, "error": { "code": "TRIP_NOT_FOUND", "message": "Trip not found" } }
```

Validation failures add `error.details` — a field → messages map. Status codes: `200`, `201`,
`400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`. Internal errors are logged server-side
and returned as a generic `INTERNAL_ERROR`; stack traces never reach the client.

Every handler is wrapped by `withApiHandler` (`src/lib/http/handler.ts`), which performs the
same-origin check on mutating methods, catches `AppError`s, and normalises unknown errors.

## 8. Database conventions

- One cached connection per process (`src/lib/db/mongoose.ts`), safe under hot reload.
- Translatable content uses the shared `Localized` shape `{ de: string; en: string }`. One
  document per trip — never one per language. Documents migrated from the Arabic site may still
  carry an `ar` key; it is preserved by the migration and ignored by the application.
- Dates are stored as UTC `Date`. Trip *day* boundaries are treated as calendar days in the
  company's timezone (`SITE_TIMEZONE`, default `Africa/Cairo`) and formatted per locale with
  `Intl.DateTimeFormat`. No manual date-string arithmetic.
- `SiteSettings` is a singleton (`key: "site"`), upserted, never duplicated.
- Indexes exist only where a query needs them — see `docs/IMPLEMENTATION_PLAN.md` Phase 2.
- Image **binaries are never stored in MongoDB**; only URLs and metadata.

## 9. Authentication conventions

- Passwords: `scrypt` (N=2^15, r=8, p=1) with a 16-byte random salt, stored as
  `scrypt$N$r$p$salt$hash`, verified with `timingSafeEqual`. Chosen over bcrypt because Node's
  standard library provides a native, memory-hard KDF — no extra dependency. Never store or
  log plaintext.
- Session: JWT (HS256, `jose`) signed with `AUTH_SECRET`, 7-day expiry, in cookie
  `tft_session` — `HttpOnly`, `SameSite=Lax`, `Secure` in production, `Path=/`.
- **Authorisation is always server-side.** `requireAdmin()` runs in every admin route handler
  and at the top of every admin page. Middleware only redirects early; it is not the authority.
- Login is rate limited per IP+email. Failures are generic (`INVALID_CREDENTIALS`) so the
  endpoint does not disclose which accounts exist.

## 10. Internationalisation rules

- Locales: `de` (default) and `en`, configured in `src/i18n/routing.ts`. Routing is prefix-based
  with the **`as-needed`** prefix: German, the default, is served at the root (`/`, `/reisen`,
  `/kontakt`), English under `/en`. Old `/de/...` URLs are permanently redirected (308) to the
  unprefixed ones in `next.config.ts`. Browser language detection is off — the
  visitor chooses with the language switcher (full words "Deutsch" / "English"), which keeps
  the current page, its parameters and its query.
- **Pathnames are localised** (`PATHNAMES` in `routing.ts`): `/reisen`, `/reisen/<slug>`,
  `/reisen/<slug>/anfrage`, `/vergangene-reisen`, `/ueber-uns`, `/kontakt`, `/anfrage`;
  English keeps `/en/trips`, `/en/about`, … . Always link with the typed `Link`
  / `getPathname` from `src/i18n/navigation.ts` using the *internal* key (`'/trips'`,
  `{ pathname: '/trips/[slug]', params }`), never a hand-written localised string.
- SEO: every public page sets `alternates` via `buildAlternates()` (`src/lib/seo/metadata.ts`):
  canonical plus `hreflang` de/en and `x-default` → German, all absolute on the production
  domain (§34). The sitemap emits the same.
- Old Arabic URLs (`/ar/...`) are permanently redirected (308) straight to their German
  equivalents in `next.config.ts`. next-intl's own `Link` alternate headers are off
  (`alternateLinks: false`): `hreflang` comes only from page metadata, on the canonical domain.
- Never write a literal `/de/...` path: German has no prefix. Build paths with
  `localizedPath()` / `canonicalUrl()` or the typed `Link`.
- UI strings live in `src/messages/{de,en}.json` (identical key sets). No hard-coded
  user-facing copy in components. Public validation errors are returned by the server as
  *keys* and translated in the browser (`reservation.errors.<key>`).
- Database content is bilingual per document; `pickLocale(value, locale)` resolves it, falling
  back to the other language when one side is empty rather than rendering nothing.
- Slugs are **shared across locales** — one Latin, kebab-case, unique slug per trip, used by
  both `/reisen/<slug>` and `/en/trips/<slug>`. Generated from the German title (umlauts
  spelled out: ä → ae, ß → ss), falling back to English, and editable by the admin.
- The admin dashboard UI is bilingual (de/en) and **not** locale-prefixed. Staff toggle its
  language with a cookie (`tft_admin_locale`, scoped to `/admin`, set via the Server Action in
  `src/i18n/admin-locale.actions.ts`, which validates the value). `getAdminLocale()` defaults
  to `de`; a leftover `ar` cookie also resolves to `de`. `src/app/admin/layout.tsx` sets `lang`
  and wraps the tree in `NextIntlClientProvider` with the `admin` message namespace. Admin-only
  API validation messages remain English.

## 11. Direction and logical properties

- Both locales are left-to-right; the locale layout sets `<html lang dir>` from
  `LOCALE_DIRECTION`. Nothing else decides direction.
- Keep using **logical properties only** (`ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`,
  `text-start`/`text-end`, `border-s`/`border-e`), so a future right-to-left language needs no
  layout rewrite. The lint rule against `ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`,
  `text-left`, `text-right` stays on.
- Any layout change must be checked in German first — it is the default locale, and German
  words are long.

## 12. UI / design system

Tokens live in `src/app/globals.css` under `@theme`. Consume them as Tailwind utilities
(`bg-secondary`, `text-primary-dark`, `rounded-lg`, `shadow-card`). Never paste a hex literal
into a component. Background in `docs/BRAND_ANALYSIS.md`.

- Public site: bright and white. Light bands alternate between an orange-warm tint
  (`surface-warm`) and a navy-cool tint (`surface-cool`); the navy `secondary` is used for the
  closing contact band and headings; a 4px orange rule runs under the header and page titles.
- Header: the compact logo (name under the symbols) with the slogan from Settings under it
  (fallback `common.brandTagline`, at most two lines), five links and a small "Jetzt anfragen"
  button. The full navigation shows from 1024px (`lg`); below that, the drawer.
- Accessibility for older visitors: body text 18px, nothing a visitor must read below 15px,
  controls at least 44px tall (public form controls 56px), 3px focus outline, every field with
  a visible label, errors written out in full.
- Admin: navy sidebar, white page, orange active states, white data surfaces.
- Motion: 150ms `ease-out` for feedback, 400ms `cubic-bezier(.16,1,.3,1)` for entrances.
  Everything respects `prefers-reduced-motion`.

## 13. Brand colours

Two brand colours, used together as in the logo: **primary orange `#fe5b02`** for action and
**secondary navy `#042370`** for structure. Every neutral is blended from the two.

The orange is bright: white text on it reaches only 3.1:1, so **text on orange is navy**
(4.5:1, AA at every size) and orange *text* on light surfaces uses `primary-dark`.

| Token | Hex | Role |
| --- | --- | --- |
| `primary` | `#fe5b02` | Main call to action (button background with bold navy text), rules, accents |
| `primary-dark` | `#b83f00` | Orange text and icons on light surfaces (5.6:1 on white) |
| `primary-light` | `#ff9a5f` | Orange text/icons on `secondary` (6.8:1); hover of the orange button |
| `primary-muted` | `#f9a46f` | Decoration only — rules, frames, icons |
| `secondary` | `#042370` | Headings, secondary buttons, dark bands, text on orange (14.2:1 on white) |
| `secondary-light` | `#163a94` | Hover, raised dark surfaces |
| `secondary-dark` | `#021a54` | Deepest overlays |
| `cream` | `#fff4ec` | Text on `secondary` (13.1:1) |
| `sand` | `#e6e1e2` | Borders, dividers |
| `sand-muted` | `#858292` | Hairlines, non-essential icons |
| `ink` | `#0c1631` | Body text (17.9:1) |
| `ink-soft` | `#4a4d5f` | Secondary text (8.3:1) |
| `page` / `surface` | `#ffffff` | Page and cards |
| `surface-sunk` | `#faf7f5` | Inputs, quiet bands |
| `surface-warm` | `#fff1e7` | Orange-tinted band |
| `surface-cool` | `#eef2fb` | Navy-tinted band |
| `success` / `warning` / `danger` | `#2f6d4f` / `#8a5a1f` / `#a23b2c` | Status |

Button variants follow the same names: `primary` (orange CTA, navy text, lighter orange on
hover), `secondary` (navy), `outline`, `ghost`, `onDark`, `danger`. Do not introduce hues
outside this table. Never put white text on `primary`. No purple/neon gradients, no
glassmorphism.

## 14. Component conventions

- **Server Components by default.** `"use client"` only for state, effects, event handlers,
  browser APIs or interactive widgets — and as far down the tree as possible.
- One component per file, named export matching the filename (`TripCard.tsx` → `TripCard`).
- Props are explicit interfaces; no `any`; no prop-spreading of unknown objects onto DOM nodes.
- Variants use a small `cn()` + lookup-map pattern, not a styling dependency.
- A component earns its file when it is reused or non-trivial. Do not wrap single elements.
- Public client components receive only the props they need — never the whole
  `SiteSettings` — and only the message namespaces listed in `CLIENT_MESSAGE_NAMESPACES`
  (`src/app/[locale]/layout.tsx`) reach the browser. Add a namespace there when a new client
  component needs one.

## 15. Image / storage architecture

`src/lib/storage/` exports a `StorageProvider` interface (`upload`, `delete`, `getUrl`) and
`getStorageProvider()`, which resolves from `STORAGE_PROVIDER` (`local` | `cloudinary`).
Business code imports only the interface. `src/modules/media/` validates uploads before they
reach a provider:

extension allow-list → declared MIME allow-list → **magic-byte sniff** → size limit →
dimension bounds parsed from the file header. The minimum size (1200 × 800, long × short
side) and the recommended size (landscape 3:2, 2400 × 1600) live in
`src/modules/media/image-guidelines.ts`; see §32.

Local provider writes under `UPLOAD_DIR` (default `public/uploads`) and is for development
only — a serverless deployment must use Cloudinary or another object store.

## 16. Security rules

- Validate every input with Zod on the server, always. Client validation is UX only.
- Never interpolate user input into a Mongo query object; repositories build typed filters.
- Mutating API requests must pass the same-origin check — `Origin`/`Referer` compared against
  the origin the request **actually arrived on** (from `Host`), with `NEXT_PUBLIC_APP_URL`
  also accepted for proxied deployments. Combined with `SameSite=Lax` cookies this is our
  CSRF defence. Deriving the expected origin from the request rather than from configuration
  alone means a port mismatch cannot silently 403 every admin save.
- Never render untrusted HTML. `dangerouslySetInnerHTML` is used **only** for JSON-LD built
  from our own data.
- Security headers are set in `next.config.ts`.
- Never expose `MONGODB_URI`, `AUTH_SECRET`, or storage credentials to the client. Only
  `NEXT_PUBLIC_*` variables may be read in client components.
- Never commit `.env.local`.
- The public reservation endpoint is unauthenticated by design. It is protected by the
  same-origin check, a per-IP rate limit (8 per 10 minutes; a site-wide 120 when no client IP
  is reported), a honeypot field (`website`; a filled honeypot gets a fake success and nothing
  is stored), Zod validation, and the server-side availability gate (§28).
- `GET /api/settings` is admin-only: the document holds internal values (the notification
  address). Public pages read settings through the service, never over HTTP.
- SMTP credentials live only in the environment (`SMTP_*`), never in the database, the code
  or the dashboard. Notification e-mails escape every customer value; single-line fields
  (name, phone) have whitespace collapsed so they cannot fake lines or headers.
- Review-platform URLs are accepted only as `https` on the platform's own domain, without
  embedded credentials (`checkReviewPlatformUrl`), and rendered with
  `target="_blank" rel="noopener noreferrer"`.

## 17. Error handling

- Domain errors are `AppError` subclasses (`NotFoundError`, `ValidationError`, `ConflictError`,
  `UnauthorizedError`, `ForbiddenError`, `RateLimitError`) carrying `code`, `status`, `message`.
- Route handlers do not try/catch; `withApiHandler` does it once, centrally.
- Unknown errors are logged with context and returned as `INTERNAL_ERROR`.
- The UI renders `error.tsx` boundaries and explicit empty states; nothing fails silently.

## 18. Environment variables

See `.env.example` for the documented list. Validated at import time by `src/config/env.ts`,
which throws a readable error naming the missing variable rather than failing deep in a query.
During `next build` only (`NEXT_PHASE=phase-production-build`), missing `MONGODB_URI` /
`AUTH_SECRET` are replaced by inert placeholders with a warning, because hosts such as Vercel
may not expose runtime secrets to the build and no route touches them while building. The
running server validates strictly. Never read the database or a secret at build time (no
static pages that query data) — that would hit the placeholder.

## 19. Naming conventions

| Thing | Convention |
| --- | --- |
| Component files | `PascalCase.tsx` |
| Module files | `kebab-or-lower.role.ts` (`trip.service.ts`) |
| Hooks | `useThing.ts` |
| Types / interfaces | `PascalCase`, no `I` prefix |
| Constants | `SCREAMING_SNAKE_CASE` |
| Mongo collections | plural lower-case (`trips`, `sociallinks`) |
| API error codes | `SCREAMING_SNAKE_CASE` |
| Branches | `claude/<topic>` |

## 20. Development commands

```bash
npm install
cp .env.example .env.local     # then fill MONGODB_URI and AUTH_SECRET
npm run create-admin           # provision the first admin user
npm run seed                   # optional sample settings, social links and trips (de/en)
npm run migrate:german         # dry run of the Arabic → German migration (§27); add -- --apply
npm run dev                    # http://localhost:4500  (German at /, English at /en)
npm run typecheck
npm run lint
npm test                       # node:test unit suites in tests/
npm run check                  # typecheck + lint + test
npm run build
```

## 21. Testing strategy

Unit tests use Node's built-in **`node:test`** runner with native TypeScript type stripping —
no test dependency. They live in `tests/*.test.ts`, import source files with an explicit `.ts`
extension, and are part of `npm run check`. Only pure, import-free modules are tested this way
(reservation availability, review-platform URLs, slugs), so modules meant to be tested must
avoid `@/` runtime imports and non-erasable TypeScript syntax (enums, parameter properties).
`docs/TESTING.md` holds the manual matrix (both locales, admin, API) that must pass before a
release. Browser end-to-end automation (Playwright) is the next step; wire it into
`npm run check` when added.

## 22. Git conventions

- Work on `claude/<topic>` branches; never commit directly to `main`.
- Conventional-commit style subjects (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`).
- One phase or one coherent concern per commit; keep `CLAUDE.md` and
  `docs/IMPLEMENTATION_PLAN.md` truthful in the same commit that changes behaviour.

## 23. Important architectural decisions

1. **No self-HTTP.** Public Server Components import services directly. Calling our own API
   over HTTP from the same server would add a round trip and a serialisation boundary for
   nothing.
2. **Repository/service/controller split.** Chosen so the reservation system, a second
   storage provider or a different transport can be added without rewriting business rules.
3. **`scrypt` over `bcrypt`.** Native, memory-hard, in Node's standard library; one fewer
   dependency with no security loss.
4. **JWT session cookie over a session collection.** Stateless, edge-verifiable in middleware,
   and the admin population is tiny. If session revocation becomes a requirement, add a
   `sessionVersion` on the user and compare it in `requireAdmin()`.
5. **One shared slug across locales** (see §10) — one canonical URL per trip.
6. **Status is derived, then overridden.** `deriveStatus()` computes `UPCOMING`/`ONGOING`/
   `COMPLETED` from dates; `DRAFT` and `CANCELLED` are explicit admin states that always win.
   Staff never have to shuffle trips between "past" and "upcoming" by hand.
   A trip without fixed dates (§30) has nothing to derive from: it is `UPCOMING` until the
   admin sets `COMPLETED` by hand.
7. **Public pages render dynamically.** Content is admin-editable and must appear immediately
   after a save; per-request `cache()` dedupes reads within a render. No stale ISR windows.
8. **Tailwind v4 CSS-first tokens.** The design system is declared once in `globals.css`, so
   tokens are available to both utilities and raw CSS without a JS config file.
9. **No icon library.** The brand's pictograms are a small, fixed set; they live as inline SVG
   in `src/components/ui/Icon.tsx`, keeping the bundle and the visual language under control.
10. **Reservation requests, not bookings.** The brief asked for reservation settings, but the
    site had no reservation submission at all (only a WhatsApp hand-off). The safest compatible
    solution was a `ReservationRequest` entity with a manual status workflow
    (`NEW → CONTACTED → CONFIRMED / DECLINED / CANCELLED`) and an admin inbox. It never charges,
    never holds seats and never deletes; phone and WhatsApp stay available beside the form.
11. **One `mode` instead of an on/off switch plus a schedule.** Reservation availability is a
    single enum — `ALWAYS_OPEN` (default), `SCHEDULED`, `DISABLED` — so the states can't
    contradict each other ("enabled but disabled"). `DISABLED` is the off switch.
12. **Availability is a pure function.** `evaluateReservationAvailability()` has no imports, is
    unit-tested, and is enforced on the server for every submission (`assertReservationsOpen`
    reads the settings straight from the database). The UI only mirrors it.
13. **Settings updates are partial.** `PUT /api/settings` changes only the fields it receives;
    an omitted field is never blanked. A field sent as `''` clears it.
14. **No trademark logos.** Tripadvisor and HolidayCheck are named in plain text with a neutral
    icon; their marks have their own usage rules. No ratings, counts or quotes are shown.

## 24. Things Claude MUST NOT do

- Create an Express server or any backend outside Next.js.
- Put Mongoose queries in React components, or business logic in `route.ts`.
- Hard-code the WhatsApp number, social URLs, review-platform URLs or contact details
  anywhere. They come from `SiteSettings`/`SocialLink`.
- Show fabricated reviews, ratings, star scores or review counts.
- Store image binaries in MongoDB.
- Store plaintext passwords, or invent placeholder/fake authentication.
- Expose secrets to the browser, or commit `.env.local`.
- Sprinkle `"use client"` across the tree.
- Ship mock data or stubbed endpoints where a real implementation is expected.
- Leave core functionality as `TODO`.
- Use physical direction utilities (`ml-`, `pr-`, `left-`, `text-left`, …).
- Treat German as secondary, or ship an English-only layout with translated strings.
- Delete existing customer, reservation or trip data, or remove legacy `ar` values in a
  migration.
- Introduce colours outside §13, purple/neon gradients, or heavy glassmorphism.
- Distort a configured logo's aspect ratio, or present the old "Twin for Travel" badge as the
  Agyptenzeitreisen logo (see `public/brand/README.md`).
- Build payments or a booking engine without an explicit request.
- Add dependencies that the platform already covers.

## 25. Current implementation status

Phases 0–10 of the original build plus the relaunch phases 11–15 (German/English, redesign,
reservation requests and availability settings, review platforms, migration and tests) are
delivered. They were verified against a real MongoDB and a real browser; see
`docs/IMPLEMENTATION_PLAN.md` (the authoritative status board) and `docs/TESTING.md`.

Open items: browser end-to-end automation, the logo's original artwork (the current one is
traced from a screenshot of it, §33), and German
translations of any Arabic-only content reported by the migration.

## 26. Future planned work

- Playwright end-to-end tests wired into `npm run check`.
- E-mail notification to the office when a new reservation request arrives.
- A second admin role (`editor`) once more than one person manages content.
- Cloudinary transformation presets for responsive gallery derivatives.
- Structured audit logging of admin mutations.

## 27. Migration from the Arabic/English site

`scripts/migrate-to-german.mjs` (`npm run migrate:german`, dry run by default,
`-- --apply` to write):

1. Backs up `trips` and `sitesettings` to `trips_backup_pre_de` / `sitesettings_backup_pre_de`
   (never overwrites an existing backup).
2. Adds an empty `de` value to every bilingual field that lacks one. English stays and is shown
   in German pages until German text is written. **Arabic values are kept.**
3. Drops the old text index on the Arabic trip fields.
4. Renames the company from "Twin for Travel" (or an empty name) to "Agyptenzeitreisen".
5. Reports fields that only have Arabic text, which need a German or English translation.

It is idempotent. Reservation and review settings need no migration: missing values read as
their defaults. Note that saving a trip or the settings in the dashboard writes `{ de, en }`
objects, which drops that field's legacy `ar` value — the backup collections keep the
original. Cookie names (`tft_session`, `tft_admin_locale`), the session issuer and the default
database name are unchanged on purpose, so nobody is logged out and no data is orphaned.

## 28. Reservation requests and availability

- **Entity:** `ReservationRequest` (`src/modules/reservations/`, collection
  `reservationrequests`): trip snapshot (id, slug, German title), name, phone (required),
  e-mail (optional), travellers, preferred date (general enquiries), message, locale, status,
  internal note.
- **API:** `POST /api/reservations` (public), `GET /api/reservations?status=&page=` and
  `PATCH /api/reservations/:id` (`status`, `adminNote`) — both admin-only. Errors:
  `RESERVATIONS_UNAVAILABLE` (409), `TRIP_NOT_BOOKABLE` (409), `TRIP_NOT_FOUND` (404),
  `RESERVATION_NOT_FOUND` (404), `VALIDATION_ERROR` (422, details are message keys),
  `RATE_LIMITED` (429).
- **Pages:** `/anfrage` (general) and `/reisen/<slug>/anfrage` (per trip, `noindex`);
  admin `/admin/reservations`.
- **Settings → Reservierungseinstellungen** (`SiteSettings.reservation`): `mode`
  (`ALWAYS_OPEN` | `SCHEDULED` | `DISABLED`), `days` (ISO 1 = Monday … 7 = Sunday),
  `startTime` (inclusive) / `endTime` (exclusive), `HH:mm`, same day only, `timezone` (IANA;
  empty = `SITE_TIMEZONE`), `unavailableMessage` (`Localized`, optional custom text).
- The setting controls **only when requests can be submitted** — never trip dates, seats or a
  trip's own reservation window (which still applies on top: a trip outside its window shows
  "not bookable"). Changes apply immediately; no redeploy.
- Every submission passes, in order: same-origin → rate limit → honeypot → Zod → availability
  gate → trip checks (published, bookable, enough seats).

## 29. Review platforms

- **Settings → Bewertungsplattformen** (`SiteSettings.reviewPlatforms`): `tripadvisor` and
  `holidaycheck`, each `{ enabled, url }`. Enabling a platform requires a valid URL (§16).
- Shown only when enabled **and** valid (`visibleReviewPlatforms`): in the footer, a homepage
  section ("Lesen Sie, was unsere Gäste sagen") and the contact page. Hidden otherwise — no
  empty or dead links. Both are off by default.

## 30. Optional trip parts

Three parts of a trip sit behind switches in the trip form (section "Termine & Preise").
Price is always required.

| Switch (field) | Off | On |
| --- | --- | --- |
| Feste Termine (`hasFixedDates`, default on) | `startDate`/`endDate` are `null`; the site shows "Termin nach Vereinbarung"; no duration; status manual (`COMPLETED` by hand) | Departure and return date required |
| Begrenzte Plätze (`hasSeatLimit`, default on) | `capacity`/`availableSeats` are `null`; no seat count shown; never sold out; requests not checked against seats | Capacity and free seats required |
| Anfragezeitraum (`hasReservationWindow`) | Requests accepted for as long as the trip is bookable | At least one of "requests from" / "requests until" required |

- Fields of a switched-off part are disabled in the form, sent as `null`, and cleared by the
  service, so the site never shows a stale value.
- The "required when on" rules are enforced in `resolveOptionalParts()` (trip service) against
  the trip *as it will be saved*, so a partial update is judged correctly. The Mongoose model
  has no conditional `required` (it cannot see the switch inside an update query).
- Older trips have no switch fields: they read as dates on, seats on, and the window on when
  either window date is set. No migration is needed.
- Sorting by date places trips without dates after the dated ones (aggregation flag in the
  repository). The public "all trips" list shows upcoming trips soonest first, then trips by
  arrangement, then the archive.

## 31. E-mail notifications

- Every new reservation request is e-mailed to the office (`reservation.notify.ts`), sent via
  `after()` *after* the customer's response, so a slow or failing mail server never delays or
  fails a request. Failures are logged; the request is always in the dashboard inbox.
- **Recipient** (Settings → Reservierungseinstellungen → E-Mail-Benachrichtigung,
  `SiteSettings.notificationEmail`): that address → the public contact e-mail → `SMTP_USER`.
- **Sender / transport** (environment only): `SMTP_HOST`, `SMTP_PORT` (465 = TLS, 587 =
  STARTTLS), `SMTP_USER`, `SMTP_PASS`, optional `MAIL_FROM`. Without `SMTP_HOST` mail is off and
  the dashboard says so. Gmail needs an *app password* (Google account → Security → 2-step
  verification → App passwords), not the normal password.
- Reply-To is the customer's e-mail when given, so "Reply" answers the customer directly.
- `POST /api/settings/test-email` (admin, the "Test-E-Mail senden" button) sends a marked
  sample through the same path and reports SMTP errors.
- The e-mail HTML uses inline hex colours from §13 — mail clients cannot read CSS variables.
  This is the one place hex literals are allowed.

## 32. Images and galleries

- **Fixed frames.** Every public photo frame has a fixed shape and crops with `object-cover`:
  trip cards and the trip header 3:2, the homepage hero 4:3, the galleries a full-width band
  (`min(max(16rem, 56vw), 78svh)` tall). A photo's own size never moves the layout.
- **Galleries** are one component, `ImageCarousel` (`src/components/ui/`): full width, native
  scroll-snap (touch swipe), 56px arrow buttons on solid white, a written "3 / 8" counter,
  arrow keys, captions *below* the photo, **no autoplay**. Used by the trip page (between the
  title band and the details; the alt text is the caption) and the homepage (`GalleryStrip`:
  up to 12 photos taken in turn from each trip, caption = trip title + link).
- **Upload sizes** (`image-guidelines.ts`, pure and unit-tested): recommended 2400 × 1600
  landscape 3:2; uploads below 1200 × 800 (long × short side) are refused by the server. The
  admin image manager shows the recommendation and, per photo, non-blocking advice: portrait,
  unusual ratio (outside 1.25–1.9), or narrower than 1920 px. Its thumbnails are 3:2, the crop
  the cards will show.

## 33. Logo

- Files in `public/brand/` (details in its README): `agyptenzeitreisen-logo.svg` (full logo with
  lettering), `agyptenzeitreisen-logo-compact.svg` (the same with smaller symbols, for the
  header), `agyptenzeitreisen-mark.svg` (eyes and ankh only), each with a `-light` variant for
  navy surfaces, and `agyptenzeitreisen-logo.png` (2000 px raster for JSON-LD and e-mail).
  Configured in `SITE.logo` (`src/config/site.ts`); `src/app/icon.svg` is the orange ankh on navy.
- Eyes and ankh are traced as vectors from the company's artwork: orange eyes, a navy ankh. The
  name is one word, "ÄgyptenZeitreisen" (large Ä and Z, small capitals between): "Ägypten" in
  navy, "Zeitreisen" in orange (on navy: the ankh and "Ägypten" turn `cream`). The lettering is
  Cinzel Bold converted to outlines.
- `<Logo>` variants: `compact` in the header and the mobile menu (the name under the symbols,
  large enough to read); `full` where it is shown large (footer, about page, hero fallback);
  `mark` (default) in tight spots on navy (admin sidebar, login), beside the name in type.
  Pass `onDark` on `secondary` surfaces, `decorative` when the name is written beside it, and
  `sizeClassName` (e.g. `h-12 w-auto sm:h-14`) for a height that changes by breakpoint.

<!-- BEGIN:nextjs-agent-rules -->

## 34. Canonical domain and SEO URLs

- The official domain is **`CANONICAL_ORIGIN = 'https://agyptenzeitreisen.de'`** in
  `src/config/site.ts` — the single source for every URL meant for search engines: canonical
  tags, `hreflang`, `metadataBase` (Open Graph image), JSON-LD, `sitemap.xml`, `robots.txt`.
  Build them only with `canonicalUrl(href, locale)` / `absoluteUrl(path)` /
  `hreflangAlternates(href)` from `src/lib/seo/metadata.ts`; never concatenate a host.
- It is **not** read from the environment, on purpose: the old domain reached the sitemap
  because SEO used `APP_URL` (`NEXT_PUBLIC_APP_URL`, with the previous deployment domain as a
  hardcoded fallback). Vercel previews therefore canonicalise to production — intended.
- `APP_URL` (`NEXT_PUBLIC_APP_URL`, falling back to `CANONICAL_ORIGIN`) is only the running
  deployment's own origin, for the same-origin check. Set it to the production domain on Vercel.
- The sitemap lists `listIndexableTrips()`: published, not draft, not cancelled, valid slug.
  Cancelled trip pages render with `noindex, follow`; drafts and unpublished trips 404. A test
  trip that is *published* is a content problem — unpublish or delete it in the dashboard and
  it leaves the sitemap on the next request.
- No `og:url` is set at layout level (it would be inherited by every page); crawlers use the
  canonical. `tests/seo-domain.test.ts` fails if the retired domain reappears in `src/`.

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

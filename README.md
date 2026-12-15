# Agyptenzeitreisen

Website and admin dashboard for **Agyptenzeitreisen**, a travel company offering journeys in
Egypt to a mainly older, German-speaking audience.

The public site presents upcoming and previous trips with their schedules, prices and
activities, and takes **reservation requests** through a short form. Phone and WhatsApp stay
one click away. There is no online payment and no automatic booking: staff work through the
requests in the dashboard and confirm each one personally.

German is the default language; English is secondary. Both are authored by the admin.

---

## Stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 ·
MongoDB + Mongoose · Zod · next-intl · `scrypt` + `jose` sessions

The API lives inside Next.js as Route Handlers. There is no separate backend.

## Getting started

```bash
npm install
cp .env.example .env.local     # then fill MONGODB_URI and AUTH_SECRET
npm run create-admin -- --email you@example.com --name "Your Name"
npm run seed                   # optional: sample settings, social links and trips
npm run dev                    # http://localhost:4500 (German at /, English at /en)
```

`create-admin` prints a generated password once if `ADMIN_PASSWORD` is unset. Store it — it
is not recoverable.

### Upgrading an existing (Arabic/English) database

```bash
npm run migrate:german                # dry run: shows what would change
npm run migrate:german -- --apply     # backs up, then migrates
```

The migration backs up `trips` and `sitesettings`, adds German fields, keeps every Arabic
value, and lists content that only exists in Arabic. Details in
[CLAUDE.md §27](./CLAUDE.md).

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server on port 4500 |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint, including the logical-properties rule |
| `npm test` | Unit tests (`node:test`, no extra dependency) |
| `npm run check` | typecheck + lint + test |
| `npm run create-admin` | Provision or reset an admin account |
| `npm run seed` | Seed content (`-- --reset` to start clean; refused in production) |
| `npm run migrate:german` | Arabic → German data migration (dry run unless `-- --apply`) |

## What staff can configure (no redeploy)

- **Trips** — bilingual content, dates, prices, seats, photos.
- **E-Mail-Benachrichtigung** — the address that receives an e-mail for every new request,
  with a test button.
- **Reservierungsanfragen** — the inbox of reservation requests with a manual status
  (Neu → Kontaktiert → Bestätigt / Abgelehnt / Storniert) and internal notes.
- **Einstellungen → Reservierungseinstellungen** — when the site accepts requests:
  *Immer geöffnet* (default), *Feste Zeiten* (weekdays + start/end time in the business
  timezone) or *Reservierungen deaktiviert* (with an optional custom message).
- **Einstellungen → Bewertungsplattformen** — links to the company's Tripadvisor and
  HolidayCheck profiles, each with an on/off switch. No ratings are shown on the site.
- Company details, WhatsApp, phone, e-mail, address, opening hours, SEO texts, social links.

## Before you change anything

Read **[CLAUDE.md](./CLAUDE.md)**. It is the governing document: architecture, module and API
conventions, the design system, the security rules, and the things not to do. If an
architectural decision changes, update it in the same commit.

- **[docs/BRAND_ANALYSIS.md](./docs/BRAND_ANALYSIS.md)** — the visual system and why.
- **[docs/IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md)** — the status board.
- **[docs/TESTING.md](./docs/TESTING.md)** — the manual matrix that must pass before a release.

## Rules that bite

**Link with route keys, not strings.** German URLs differ from English ones (`/reisen` vs
`/en/trips`). Use the typed `Link` from `@/i18n/navigation` with the internal key
(`href="/trips"`, `{ pathname: '/trips/[slug]', params }`) and the right URL is produced for
each language.

**Logical properties only.** Use `ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`,
`text-start`/`text-end`. A lint rule fails the build on `ml-`, `pr-`, `left-`, `text-left` and
friends.

**Nothing business-configurable is hard-coded.** The WhatsApp number, social and review URLs,
reservation hours and contact details come from the database, never from a component.

## Deployment notes

### Vercel

In *Project → Settings → Environment Variables* (Production, and Preview if used):

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string (in Atlas, allow access from `0.0.0.0/0` — Vercel has no fixed IPs) |
| `AUTH_SECRET` | 48+ random characters |
| `NEXT_PUBLIC_APP_URL` | `https://agyptenzeitreisen.de` — the deployment's own address (security check, links in e-mails). SEO URLs never use it: they come from `CANONICAL_ORIGIN` in `src/config/site.ts` |
| `SITE_TIMEZONE` | e.g. `Africa/Cairo` or `Europe/Berlin` |
| `STORAGE_PROVIDER` | `cloudinary` — plus `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Optional, for e-mail notifications |

Redeploy after changing variables. The build succeeds without the secrets (it prints a
warning), but the site needs them to run. Then, from your machine with the same `MONGODB_URI`,
run `npm run create-admin` once.

### General

- Set `NEXT_PUBLIC_APP_URL` to the real public origin — canonical URLs, `hreflang`, Open Graph
  tags and sitemap entries are built from it.
- Set `SITE_TIMEZONE` to the office's timezone (default `Africa/Cairo`). The reservation
  schedule can override it in the dashboard.
- Run behind a proxy that sets `X-Forwarded-For` (every common host does): the reservation
  form's rate limit is per client address.
- Set `STORAGE_PROVIDER=cloudinary` in production. The local provider writes to the instance
  filesystem and is for development only.
- For e-mail notifications of new reservation requests set `SMTP_HOST`, `SMTP_PORT`,
  `SMTP_USER`, `SMTP_PASS` (and optionally `MAIL_FROM`) in the host's environment, then enter
  the receiving address in the dashboard and press **Test-E-Mail senden**. Details in
  [CLAUDE.md §31](./CLAUDE.md).
- `AUTH_SECRET` must be at least 32 random characters. Rotating it signs everyone out.
- The header currently shows a placeholder pictogram, because the committed `logo.png` belongs
  to the previous brand — see [public/brand/README.md](./public/brand/README.md).

# Tripit home page

Next.js 15 (App Router) + TypeScript + Tailwind v4, with shadcn/ui, Motion, next/image and next/font.
Page content lives in **Supabase** (Postgres + Storage + Auth) and is edited by staff at **`/admin`**.

```bash
npm install
cp .env.example .env.local   # then fill in the Supabase values (see below)
npm run dev                  # http://localhost:3000  ·  admin at /admin
npm run build
npm run typecheck
```

## Project map

Three layers, each in its own folder: **routes** (`src/app`) decide what URL shows what, **components** draw it,
and **lib** fetches, validates and saves data. The database lives in `supabase/`; static files in `public/`.

```
src/
├── app/                        ROUTES (Next.js App Router: folder = URL)
│   ├── (site)/                 public website "/"  (the brackets mean: not part of the URL)
│   │   ├── page.tsx            the home page: puts the sections together
│   │   ├── loading.tsx         skeleton while it loads
│   │   └── error.tsx           "We hit a bump" screen with Try again
│   ├── admin/                  content dashboard "/admin"
│   │   ├── login/page.tsx      sign-in page
│   │   ├── (dashboard)/        everything behind sign-in
│   │   │   ├── page.tsx        overview (one card per content type)
│   │   │   ├── [resource]/page.tsx        list of trips, gallery items, …
│   │   │   └── [resource]/[id]/page.tsx   edit one item ("new" = add)
│   │   └── actions.ts          all saves, deletes, sign-in/out (runs on the server)
│   ├── layout.tsx              <html>, fonts, site-wide SEO + icons
│   └── not-found, global-error, manifest, robots, sitemap   app-wide special files
│
├── components/                 UI
│   ├── home/                   one file per home page section (hero, about, gallery, …)
│   ├── admin/                  dashboard UI (form, upload field, nav, …)
│   ├── shared/                 used by both (error screen)
│   ├── ui/                     basic building blocks (button, input, badge, sheet)
│   └── seo/, analytics/        JSON-LD tag, Google Analytics
│
├── lib/                        LOGIC (no UI)
│   ├── content/                reading the public content from Supabase (+ caching, formatting)
│   ├── admin/                  dashboard logic: what each content type's form has (resources.ts),
│   │                           server-side checks (validation.ts), sign-in check, photo uploads
│   ├── supabase/               Supabase connections (server, browser) and database types
│   ├── site.ts                 site name, SEO texts, social links, icon/share-image paths
│   ├── storage.ts              upload buckets and size/type limits
│   ├── structured-data.ts      Google structured data (JSON-LD)
│   └── utils.ts
├── middleware.ts               protects /admin (sends signed-out visitors to the login page)
├── styles/globals.css          colours, fonts, Tailwind theme
└── fonts/

public/                         files served as-is
├── brand/                      icon.png (browser tab, 512px), apple-icon.png (home screen, 180px)
├── social/share-image.jpg      picture shown when the site is shared (WhatsApp, Facebook, X)
├── logo/, photos/              logo and the original site photos
├── videos/                     optional fallback hero film
└── favicon.ico

supabase/                       DATABASE
├── migrations/                 tables, security rules, storage buckets (run in order)
├── seed.sql                    the original site content
└── tests/rls_checks.sql        security checks (changes nothing)
```

**Where do I change…?**
- Text, photos, trips, prices, numbers → the dashboard at `/admin` (not the code).
- The look of a section → `src/components/home/<section>.tsx`.
- Which fields a dashboard form has → `src/lib/admin/resources.ts`.
- Site name, SEO description, social links → `src/lib/site.ts`.
- Browser icon / share picture → replace the files in `public/brand/` or `public/social/` (same names and sizes).

### How it works

- **Public page (`/`)** is static and regenerated from Supabase. Every section is an async Server Component that reads its own data (`src/lib/content/queries.ts`); each query is cached under its own tag, and saving in `/admin` refreshes that tag, so the site updates right away. As a safety net the page also refreshes at least hourly.
- **Admin (`/admin`)**: Supabase Auth (email + password); every save is validated on the server and authorised twice: in the action and by Row Level Security in the database (`private.is_admin()`).
- **Uploads** go straight from the browser to Supabase Storage with real progress. Photos are resized in the browser first (max 2400 px, WebP), so phone photos upload fast and lose their GPS data. Replaced, deleted or abandoned uploads are removed from Storage.
- **Unsaved changes** are protected: leaving a form with edits asks first.
- **No service-role key** is used anywhere; RLS decides what each request can do.

### Content types (tables)

| Table | What it drives | Admin |
| --- | --- | --- |
| `hero_content` (1 row) | Headline, background photo/film, buttons, "Leaving soon" heading | Hero |
| `section_content` (7 fixed rows) | Eyebrow, heading, text, images, button of each section | Section copy |
| `statistics` (6 fixed keys) | 4,800 students, 5 years, 62 trips, 38 schools, 128 photos, 14 films | Statistics |
| `trips` | "Leaving soon" cards: the next 4 trips that have not started (Cairo time) | Trips |
| `destinations` | Destination cards | Destinations |
| `partner_schools` | Marquee of school names | Partner schools |
| `process_steps` | How it works (numbers follow the order) | How it works |
| `gallery_items` | Past trips grid: photos and films (films link out) | Gallery |
| `after_trip_cards` | After the trip cards | After the trip |
| `admin_users` | Who may edit (managed with SQL only). Policies check it through `private.is_admin()`, which is not exposed by the API. | – |

Headings support two tokens: `{1}`/`{2}` place the round photos in the *Who we are* heading, and `{count}` places the partner-schools number in the *For schools* heading. Rows with *Show on the site* unticked are hidden from visitors but stay editable.

## Supabase setup

> **Already done for project `wwpqcmedlggrzfhgeruz`** ("marc122005's Project"): all four migrations and the seed are applied, the RLS checks pass, Supabase's security advisor reports no issues, and `.env.local` in the project folder points at it. What is left is steps 3–4 (dashboard only) and running the app.

For a new or different project:

**1. Create the schema.** Either paste each file into *SQL Editor* and run them in this order:

1. `supabase/migrations/20261206013849_content_schema.sql`
2. `supabase/migrations/20261206013904_storage.sql`
3. `supabase/migrations/20261206014148_api_grants.sql` (newer Supabase projects don't expose new tables to the API automatically; this grants exactly what the app needs and removes the rest, including `TRUNCATE`)
4. `supabase/migrations/20261206014310_private_is_admin.sql`
5. `supabase/seed.sql`

…or use the CLI: `npx supabase link --project-ref <ref>` then `npx supabase db push`, and run `seed.sql` in the SQL Editor.

Check: run `supabase/tests/rls_checks.sql` in the SQL Editor. It ends with `ALL RLS CHECKS PASSED` and changes nothing.

**2. Check Storage.** *Storage* should list two public buckets: `site-images` (5 MB, JPG/PNG/WebP/AVIF) and `site-videos` (50 MB, MP4/WebM). Anyone can view files; only admins can upload, replace or delete.

**3. Lock down sign-ups.** *Authentication → Sign In / Providers*: keep the Email provider enabled and turn **off** "Allow new users to sign up". (Even if someone signs up, they cannot edit anything unless listed in `admin_users`, but there is no reason to allow it.)

**4. Create an admin.** *Authentication → Users → Add user → Create new user*: enter email + password and tick *Auto Confirm User*. Then in the SQL Editor:

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'you@example.com';
```

Remove access with `delete from public.admin_users where user_id = (select id from auth.users where email = '…');`.

**5. Environment variables.** From *Project Settings → API Keys* (or the *Connect* button):

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the **publishable** key (`sb_publishable_…`). The legacy anon key also works (as `NEXT_PUBLIC_SUPABASE_ANON_KEY`), but Supabase is retiring it by the end of 2026. |

Put them in `.env.local` for development and in your host's environment settings (e.g. Vercel → Project → Settings → Environment Variables) for production, then redeploy. **Never** add the service-role / secret key: the app does not need it.

Without these variables the build still succeeds, but the home page shows its error screen and `/admin` explains what is missing.

## SEO and other settings

Copy `.env.example` to `.env.local` and fill in what you have. These are optional and switch off cleanly when empty.

| Variable | What it does |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | **Required for production.** Canonical URLs, sitemap, robots, Open Graph. A build warning appears if missing. |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Search Console HTML-tag verification (paste only the `content` value). |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | GA4 (`G-XXXXXXXXXX`). Loaded in production builds only. |
| `NEXT_PUBLIC_WHATSAPP_URL` | Shows the WhatsApp buttons/links. Unset = hidden. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | "Request a trip" opens an email. Unset = opens Instagram. (A link set on the *Request a trip* section in /admin overrides both.) |

Where things live:
- Site-wide metadata: `src/app/layout.tsx`, values in `src/lib/site.ts`
- `src/app/robots.ts` (blocks `/admin`), `src/app/sitemap.ts` (add new public routes here), `src/app/manifest.ts`, `src/app/not-found.tsx`
- Structured data: `src/lib/structured-data.ts` (Organization, WebSite, WebPage; facts from the site only)
- Social image: `public/social/share-image.jpg` (1200×630); icons: `public/brand/icon.png`, `apple-icon.png`, `public/favicon.ico` (paths in `BRAND_ASSETS`, `src/lib/site.ts`)
- Hero film: upload it in */admin → Hero*. Files dropped in `public/videos/hero.mp4` / `hero.webm` still work as a fallback when nothing is uploaded.

## Notes

- **Types:** `src/lib/supabase/database.types.ts` is written by hand to match the migrations. After changing the schema you can regenerate it with `npx supabase gen types typescript --project-id <ref> > src/lib/supabase/database.types.ts`.
- **Next.js 15.5 workarounds** (remove after upgrading to Next.js 16): admin Server Actions revalidate the public cache in `after()` instead of during the request, and admin links (`AdminLink`) and the redirect after creating an item use full page loads. In 15.5, a Server Action response that carries a re-rendered page, or a client-side navigation right after an action or page load, intermittently never completed (the UI stayed on "Saving…" or the page didn't change). See the comments in `src/app/admin/actions.ts`, `src/components/admin/admin-form.tsx` and `src/components/admin/admin-link.tsx`.
- ESLint is not configured in this project; `npm run typecheck` and `npm run build` are the checks.

TODO: link Terms and Privacy in the footer once those pages exist, and add them to `sitemap.ts`.

## Online payments (Paymob)

Guest checkout: a visitor clicks a trip card → `/trips/<id>/book` → enters name, email, phone → **Pay now** →
Paymob Unified Checkout (Intention API) → back to `/booking/<id>`, which shows the status from the database.

- **Amount** always comes from `trips.price_egp` (copied to the booking); the browser can't change it.
- **Ownership**: the booking's random access token lives in an HttpOnly cookie; the database stores only its hash.
- **Paid** is set only by the webhook `POST /api/paymob/webhook` after HMAC-SHA512 verification (timing-safe),
  integration, reference, amount and currency checks, inside one DB function (`apply_paymob_transaction`)
  that is idempotent (unique Paymob transaction id + row lock). The return redirect is never trusted.
- Code: `src/lib/payments/` (config, Paymob client, HMAC, bookings, checkout), `POST /api/bookings` (new booking),
  `src/app/(site)/booking/actions.ts` (pay an existing booking),
  `src/app/api/paymob/webhook/route.ts`, `src/components/booking/`. Tables: `bookings`, `payments`
  (migration `20261207120000_bookings_payments.sql`), readable by admins only.
- Switched off automatically until all `PAYMOB_*`, `APP_URL` and `SUPABASE_SECRET_KEY` are set (see `.env.example`).
- `npm test` runs the HMAC unit tests.


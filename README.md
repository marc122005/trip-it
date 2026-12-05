# Tripit home page

Front-end only: Next.js (App Router) + TypeScript + Tailwind v4, with shadcn/ui, Motion (Framer Motion), next/image and next/font. No backend, no database.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build
```

- Page sections: `src/components/home/*`
- Copy, prices, dates, gallery: `src/data/content.ts`
- shadcn components: `src/components/ui/*`
- Theme tokens: `src/styles/globals.css`

## SEO setup

Copy `.env.example` to `.env.local` and fill in what you have. Everything is optional and switches off cleanly when empty.

| Variable | What it does |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | **Required for production.** Canonical URLs, sitemap, robots, Open Graph. A build warning appears if missing. |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Search Console HTML-tag verification (paste only the `content` value). |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | GA4 (`G-XXXXXXXXXX`). Loaded in production builds only. |
| `NEXT_PUBLIC_WHATSAPP_URL` | Shows the WhatsApp buttons/links. Unset = hidden. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | "Request a trip" opens an email. Unset = opens Instagram. |

Where things live:
- Site-wide metadata: `src/app/layout.tsx`, values in `src/lib/site.ts`
- `src/app/robots.ts`, `src/app/sitemap.ts` (add new public routes here), `src/app/manifest.ts`, `src/app/not-found.tsx`
- Structured data: `src/lib/schema.ts` (Organization, WebSite, WebPage; facts from the site only)
- Social images: `src/app/opengraph-image.jpg`, `twitter-image.jpg`; icons: `src/app/icon.png`, `apple-icon.png`, `public/favicon.ico`
- Hero film: put `hero.mp4` (and optionally `hero.webm`) in `public/videos/`, then restart the dev server. Until then the photo is shown.

TODO: link Terms and Privacy in the footer once those pages exist, and add them to `sitemap.ts`.

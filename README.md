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
- TODO: set the real WhatsApp number in `SOCIAL.whatsapp` (`src/data/content.ts`).
- Optional: set `NEXT_PUBLIC_SITE_URL` for absolute metadata URLs in production.

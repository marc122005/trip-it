/**
 * Site-wide settings: name, SEO values, social links and static asset paths.
 * Page content (copy, trips, photos, numbers) is NOT here: it lives in Supabase and is edited at /admin.
 * Everything optional is read from environment variables (see .env.example);
 * nothing here is invented: unset values simply switch the related feature off.
 */

const FALLBACK_URL = "http://localhost:3000";

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const raw = explicit ?? (vercel ? `https://${vercel}` : FALLBACK_URL);
  try {
    return new URL(raw).origin; // strips paths and trailing slashes -> one canonical origin
  } catch {
    return FALLBACK_URL;
  }
}

const clean = (v: string | undefined) => (v && v.trim() !== "" ? v.trim() : undefined);

export const SITE = {
  name: "Tripit",
  url: resolveSiteUrl(),
  title: "Tripit — Senior school trips in Egypt, made legendary",
  description:
    "Tripit plans senior trips for Egyptian schools end to end: buses, rooms, payments and the days themselves. Ain Sokhna, Fayoum, Ras Sudr and Galala.",
  locale: "en_US",
  parentOrganization: "MK Agency",
  /** Google Analytics 4 measurement ID, e.g. G-XXXXXXXXXX */
  gaId: clean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
  /** Content value of Google Search Console's HTML-tag verification */
  googleVerification: clean(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION),
  /** Public contact channels. Unset = the related buttons fall back or hide. */
  whatsappUrl: clean(process.env.NEXT_PUBLIC_WHATSAPP_URL),
  contactEmail: clean(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
} as const;

export const isProduction = process.env.NODE_ENV === "production";

if (isProduction && SITE.url === FALLBACK_URL) {
  console.warn(
    "[seo] NEXT_PUBLIC_SITE_URL is not set: canonical URLs, sitemap and robots will point to http://localhost:3000. Set it before deploying.",
  );
}

/** Social profiles. WhatsApp is optional (NEXT_PUBLIC_WHATSAPP_URL); unset = WhatsApp links are hidden. */
export const SOCIAL = {
  instagram: "https://www.instagram.com/tripit.eg/",
  tiktok: "https://www.tiktok.com/@tripit.eg",
  whatsapp: SITE.whatsappUrl ?? null,
} as const;

/** Images in /public used by the browser tab, home screen and link previews. */
export const BRAND_ASSETS = {
  icon: "/brand/icon.png", // 512x512
  appleIcon: "/brand/apple-icon.png", // 180x180
  shareImage: { url: "/social/share-image.jpg", width: 1200, height: 630, alt: "Two students riding a jet ski on a Tripit senior trip" },
} as const;

/**
 * Fallback hero film shipped with the site. A film uploaded in /admin/hero takes priority;
 * otherwise these files are used if present in public/videos.
 */
export const HERO_FILM = {
  mp4: "/videos/hero.mp4",
  webm: "/videos/hero.webm",
} as const;

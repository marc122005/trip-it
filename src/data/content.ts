/**
 * Static site settings. Page content (copy, trips, destinations, gallery, numbers) lives in Supabase
 * and is edited at /admin; see supabase/seed.sql for the initial values.
 */

export const SOCIAL = {
  instagram: "https://www.instagram.com/tripit.eg/",
  tiktok: "https://www.tiktok.com/@tripit.eg",
  /** Set NEXT_PUBLIC_WHATSAPP_URL (e.g. https://wa.me/20XXXXXXXXXX). Unset = WhatsApp links are hidden. */
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_URL?.trim() || null,
} as const;

/**
 * Fallback hero film shipped with the site. A film uploaded in /admin/hero takes priority;
 * otherwise these files are used if present in public/videos.
 */
export const HERO_FILM = {
  mp4: "/videos/hero.mp4",
  webm: "/videos/hero.webm",
} as const;

/** Home page content, taken from the Tripit desktop design. Edit copy, prices and dates here. */

export const SOCIAL = {
  instagram: "https://www.instagram.com/tripit.eg/",
  tiktok: "https://www.tiktok.com/@tripit.eg",
  /** Set NEXT_PUBLIC_WHATSAPP_URL (e.g. https://wa.me/20XXXXXXXXXX). Unset = WhatsApp links are hidden. */
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_URL?.trim() || null,
} as const;

/** Hero background film. Drop the video at public/videos/hero.mp4 (and optionally hero.webm). */
export const HERO_FILM = {
  mp4: "/videos/hero.mp4",
  webm: "/videos/hero.webm",
  instagram: "https://www.instagram.com/reel/Df438OtIOud/",
} as const;

export const leavingSoon = [
  { id: "fayoum", title: "Fayoum Desert Escape", dates: "12 – 14 Mar", priceEgp: 14500, image: "/photos/fayoum-crowd.jpg", alt: "Students gathered on the Fayoum dunes" },
  { id: "yacht", title: "Sokhna Yacht Weekend", dates: "2 – 4 Apr", priceEgp: 11800, image: "/photos/yacht.jpg", alt: "A student jumping off a yacht into the sea" },
  { id: "rassudr", title: "Ras Sudr Seniors", dates: "23 – 25 Apr", priceEgp: 9900, image: "/photos/jeep.jpg", alt: "A desert jeep on the sand at Ras Sudr" },
  { id: "seadays", title: "Sokhna Sea Days", dates: "7 – 8 May", priceEgp: 6400, image: "/photos/banana.jpg", alt: "Students on a banana boat in Ain Sokhna" },
] as const;

export const destinations = [
  { id: "sokhna", name: "Ain Sokhna", blurb: "Sea days, yachts and jet skis", fromEgp: 3100, image: "/photos/sokhna-jetski.jpg", alt: "Two students riding a jet ski", size: [1219, 2160] },
  { id: "fayoum", name: "Fayoum", blurb: "Dunes, a lake and a night camp", fromEgp: 14500, image: "/photos/fayoum-dunes.jpg", alt: "Aerial view of cars lined up on the Fayoum dunes", size: [1215, 2160] },
  { id: "rassudr", name: "Ras Sudr", blurb: "A beach resort and a desert run", fromEgp: 9900, image: "/photos/jeep.jpg", alt: "A desert jeep on the sand at Ras Sudr", size: [720, 1280] },
  { id: "galala", name: "Galala", blurb: "A day on the mountain road", fromEgp: 2200, image: "/photos/galala.jpg", alt: "A group of students posing at the Galala lookout", size: [1670, 1253] },
] as const;

export const schools = ["CES", "MES", "HAYAH", "Manhattan Elite", "Akhnaton"] as const;

export const steps = [
  { n: "01", title: "Request", body: "Tell us the school, the group size and the dates. A trip planner usually replies within 30 minutes." },
  { n: "02", title: "Plan", body: "You get a quote with the full itinerary, the rooms and the transport. Change what you like." },
  { n: "03", title: "Pay in parts", body: "Parents pay a deposit and then instalments through Ticket Tribe. Everyone sees every date." },
  { n: "04", title: "Go", body: "We run the buses, the rooms and the days. You get the trip." },
] as const;

export const stats = {
  students: "4,800",
  years: "5",
  trips: "62",
  schools: "38",
  photos: "128",
  films: "14",
} as const;

export type GalleryTile =
  | { kind: "photo"; src: string; alt: string; w: number; h: number; label?: string }
  | { kind: "film"; src: string; alt: string; w: number; h: number; duration: string; href: string };

export const gallery: GalleryTile[] = [
  { kind: "photo", src: "/photos/sokhna-jetski.jpg", alt: "Two students on a jet ski", w: 1219, h: 2160, label: "Ain Sokhna" },
  { kind: "photo", src: "/photos/girls.jpg", alt: "Friends laughing together on the last first day", w: 1080, h: 720 },
  { kind: "photo", src: "/photos/fayoum-crowd.jpg", alt: "The whole group on the Fayoum dunes", w: 1438, h: 532 },
  { kind: "photo", src: "/photos/galala.jpg", alt: "Students posing at the Galala lookout", w: 1670, h: 1253, label: "Galala" },
  { kind: "film", src: "/photos/yacht.jpg", alt: "Film: a jump off the yacht in Sokhna", w: 720, h: 1280, duration: "0:38", href: "https://www.instagram.com/tripit.eg/reel/Df438OtIOud/" },
  { kind: "photo", src: "/photos/fayoum-crowd-title.jpg", alt: "MES Fayoum 28 group photo", w: 1438, h: 1080, label: "Fayoum" },
  { kind: "photo", src: "/photos/banana.jpg", alt: "Students on a banana boat", w: 720, h: 540 },
  { kind: "film", src: "/photos/film-beach.jpg", alt: "Film: a beach day in Sokhna", w: 640, h: 1136, duration: "0:24", href: "https://www.instagram.com/tripit.eg/reel/De7Rm0Yoyhd/" },
  { kind: "film", src: "/photos/jeep.jpg", alt: "Film: the desert run in Ras Sudr", w: 720, h: 1280, duration: "0:52", href: "https://www.instagram.com/tripit.eg/reel/Df-CSgiIyK7/" },
  { kind: "photo", src: "/photos/fayoum-dunes.jpg", alt: "The Fayoum dunes from above", w: 1215, h: 2160 },
];

export const home = { leavingSoon, destinations, schools, steps, stats, gallery };

export type HomeData = typeof home;

import "~/styles/globals.css";

import { type Metadata, type Viewport } from "next";
import localFont from "next/font/local";

const geist = localFont({
  src: "../fonts/geist-latin-wght-normal.woff2",
  variable: "--font-geist",
  weight: "100 900",
  display: "swap",
});

const familjen = localFont({
  src: "../fonts/familjen-grotesk-latin-wght-normal.woff2",
  variable: "--font-familjen",
  weight: "400 700",
  display: "swap",
});

const title = "Tripit — Your senior trip, made legendary.";
const description =
  "Senior trips planned end to end: buses, rooms, payments and the days themselves. Ain Sokhna, Fayoum, Ras Sudr and Galala for Egypt's schools.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: title, template: "%s · Tripit" },
  description,
  applicationName: "Tripit",
  alternates: { canonical: "/" },
  icons: [{ rel: "icon", url: "/logo/tripit-logo.png", type: "image/png" }],
  openGraph: {
    type: "website",
    siteName: "Tripit",
    title,
    description,
    images: [{ url: "/photos/hero.jpg", width: 1280, height: 2272, alt: "Students riding a jet ski" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/photos/hero.jpg"] },
};

export const viewport: Viewport = {
  themeColor: "#0a0a09",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} ${familjen.variable} dark`}>
      <body suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}

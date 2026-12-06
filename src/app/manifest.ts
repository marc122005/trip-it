import type { MetadataRoute } from "next";

import { BRAND_ASSETS, SITE } from "~/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.name,
    short_name: SITE.name,
    description: SITE.description,
    start_url: "/",
    display: "standalone",
    background_color: "#0a0a09",
    theme_color: "#0a0a09",
    icons: [
      { src: BRAND_ASSETS.icon, sizes: "512x512", type: "image/png" },
      { src: BRAND_ASSETS.appleIcon, sizes: "180x180", type: "image/png" },
    ],
  };
}

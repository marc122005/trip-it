import type { MetadataRoute } from "next";

import { SITE } from "~/lib/site";

/** Add every new public route here. `lastModified` is left out on purpose: a build timestamp would be a false signal. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE.url, changeFrequency: "monthly", priority: 1 }];
}

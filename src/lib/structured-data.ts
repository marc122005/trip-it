import { BRAND_ASSETS, SITE, SOCIAL } from "~/lib/site";

/**
 * JSON-LD for the home page. Only facts that appear on the site or in the design:
 * no address, phone, ratings, reviews or opening hours.
 */
export function homeJsonLd() {
  const orgId = `${SITE.url}/#organization`;
  const siteId = `${SITE.url}/#website`;
  const pageId = `${SITE.url}/#webpage`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        name: SITE.name,
        url: SITE.url,
        logo: {
          "@type": "ImageObject",
          url: `${SITE.url}/logo/tripit-logo.png`,
          width: 503,
          height: 536,
        },
        description: SITE.description,
        sameAs: [SOCIAL.instagram, SOCIAL.tiktok],
        parentOrganization: { "@type": "Organization", name: SITE.parentOrganization },
      },
      {
        "@type": "WebSite",
        "@id": siteId,
        url: SITE.url,
        name: SITE.name,
        inLanguage: "en",
        publisher: { "@id": orgId },
      },
      {
        "@type": "WebPage",
        "@id": pageId,
        url: SITE.url,
        name: SITE.title,
        description: SITE.description,
        inLanguage: "en",
        isPartOf: { "@id": siteId },
        about: { "@id": orgId },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${SITE.url}${BRAND_ASSETS.shareImage.url}`,
          width: BRAND_ASSETS.shareImage.width,
          height: BRAND_ASSETS.shareImage.height,
        },
      },
    ],
  };
}

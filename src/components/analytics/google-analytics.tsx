import Script from "next/script";

import { isProduction, SITE } from "~/lib/site";

/** GA4. Renders nothing unless a valid NEXT_PUBLIC_GA_MEASUREMENT_ID is set, and only in production. */
export function GoogleAnalytics() {
  const id = SITE.gaId;
  if (!isProduction || !id || !/^G-[A-Z0-9]{4,}$/.test(id)) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');`}
      </Script>
    </>
  );
}

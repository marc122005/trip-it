import { Suspense } from "react";

import { About } from "~/components/home/about";
import { AfterTrip } from "~/components/home/after-trip";
import { Cta } from "~/components/home/cta";
import { Destinations } from "~/components/home/destinations";
import { Gallery } from "~/components/home/gallery";
import { Hero } from "~/components/home/hero";
import { HowItWorks } from "~/components/home/how-it-works";
import { Schools } from "~/components/home/schools";
import { SiteFooter } from "~/components/home/site-footer";
import { SiteHeader } from "~/components/home/site-header";
import { HeroSkeleton, SectionSkeleton } from "~/components/home/skeletons";
import { JsonLd } from "~/components/seo/json-ld";
import { homeJsonLd } from "~/lib/structured-data";

/**
 * Static page regenerated from Supabase. Content queries are cached per table with tags (see lib/content);
 * saving in /admin revalidates the affected tags immediately. This is the fallback refresh interval.
 */
export const revalidate = 3600;

export default function HomePage() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        {/* Each section loads its own data and streams in independently when rendered on demand. */}
        <Suspense fallback={<HeroSkeleton />}>
          <Hero />
        </Suspense>
        <Suspense fallback={<SectionSkeleton />}>
          <About />
        </Suspense>
        <Suspense fallback={<SectionSkeleton tone="surface" />}>
          <Destinations />
        </Suspense>
        <Suspense fallback={<SectionSkeleton tone="surface" />}>
          <Schools />
        </Suspense>
        <Suspense fallback={<SectionSkeleton />}>
          <HowItWorks />
        </Suspense>
        <Suspense fallback={<SectionSkeleton />}>
          <Gallery />
        </Suspense>
        <Suspense fallback={<SectionSkeleton />}>
          <AfterTrip />
        </Suspense>
        <Suspense fallback={null}>
          <Cta />
        </Suspense>
      </main>
      <SiteFooter />
      <JsonLd data={homeJsonLd()} />
    </>
  );
}

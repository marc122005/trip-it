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
import { JsonLd } from "~/components/seo/json-ld";
import { home } from "~/data/content";
import { homeJsonLd } from "~/lib/schema";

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
        <Hero trips={home.leavingSoon} />
        <About stats={home.stats} />
        <Destinations items={home.destinations} />
        <Schools schools={home.schools} count={home.stats.schools} />
        <HowItWorks steps={home.steps} />
        <Gallery tiles={home.gallery} stats={home.stats} />
        <AfterTrip />
        <Cta />
      </main>
      <SiteFooter />
      <JsonLd data={homeJsonLd()} />
    </>
  );
}

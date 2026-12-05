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
import { home } from "~/data/content";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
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
    </>
  );
}

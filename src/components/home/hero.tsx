import { existsSync } from "node:fs";
import { join } from "node:path";

import { ArrowRight, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "~/components/ui/button";
import { HERO_FILM } from "~/lib/site";
import { formatDateRange, formatEgp, linkProps } from "~/lib/content/format";
import { getHero, getUpcomingTrips } from "~/lib/content/queries";

import { Reveal } from "./reveal";

/** True when a hero film file exists in /public/videos (fallback when none is uploaded). Checked on the server. */
const hasFile = (publicPath: string) => existsSync(join(process.cwd(), "public", publicPath));

export async function Hero() {
  const [hero, trips] = await Promise.all([getHero(), getUpcomingTrips()]);

  if (!hero) {
    // The hero row is created by supabase/seed.sql. Without it the page has no headline, so fail loudly.
    throw new Error("Hero content is missing: run supabase/seed.sql or add the row in the dashboard.");
  }

  // Uploaded film (Supabase Storage) wins; otherwise fall back to files dropped in public/videos.
  const webm = hero.video_webm_url ?? (hasFile(HERO_FILM.webm) ? HERO_FILM.webm : null);
  const mp4 = hero.video_mp4_url ?? (hasFile(HERO_FILM.mp4) ? HERO_FILM.mp4 : null);

  return (
    <section className="relative isolate flex min-h-[44rem] flex-col justify-end overflow-hidden pt-28 pb-8 md:min-h-[min(100svh,62.5vw)]">
      <Image
        src={hero.image_url}
        alt={hero.image_alt}
        fill
        priority
        fetchPriority="high"
        sizes="100vw"
        className="-z-20 object-cover object-[70%_40%]"
      />
      {/* Background film. The photo above is the poster/fallback: it shows while the video loads,
          if there is no film, and for users who prefer reduced motion. */}
      {(webm || mp4) && (
        <video
          className="absolute inset-0 -z-[15] size-full object-cover object-[70%_40%] motion-reduce:hidden"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
        >
          {webm && <source src={webm} type="video/webm" />}
          {mp4 && <source src={mp4} type="video/mp4" />}
        </video>
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/65 via-black/25 to-transparent" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-transparent to-black/35" />

      <div className="container-x">
        <h1 className="display-1 max-w-[11ch] text-[clamp(3.1rem,9.4vw,8rem)] text-foreground">{hero.title}</h1>

        <Reveal delay={0.15} className="mt-8 flex flex-wrap items-center gap-3">
          <Button asChild size="lg">
            <a {...linkProps(hero.primary_button_link)}>
              {hero.primary_button_text} <ArrowRight />
            </a>
          </Button>
          {hero.secondary_button_text && hero.secondary_button_link && (
            <Button asChild size="lg" variant="outline">
              <a {...linkProps(hero.secondary_button_link)}>
                <span className="grid size-6 place-items-center rounded-full bg-foreground text-background">
                  <Play className="size-3 fill-current" />
                </span>
                {hero.secondary_button_text}
              </a>
            </Button>
          )}
        </Reveal>

        <div id="trips" className="mt-10 scroll-mt-24">
          {trips.length > 0 && (
            <>
              <p className="eyebrow mb-3">{hero.trips_heading}</p>
              <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
                {trips.map((t) => (
                  <li key={t.id} className="min-w-[17.5rem] snap-start lg:min-w-0">
                    <Link
                      href={`/trips/${t.id}/book`}
                      aria-label={`Book ${t.title}`}
                      className="flex h-full items-center gap-3 rounded-2xl border border-white/10 bg-black/45 p-2 backdrop-blur-md transition-colors outline-none hover:border-primary/60 focus-visible:ring-[3px] focus-visible:ring-ring/60"
                    >
                    <Image
                      src={t.image_url}
                      alt={t.image_alt}
                      width={126}
                      height={126}
                      sizes="63px"
                      className="size-[3.9rem] shrink-0 rounded-xl object-cover"
                    />
                    <div>
                      <p className="font-display text-[14px] leading-tight font-semibold tracking-tight">{t.title}</p>
                      <p className="mt-0.5 text-xs text-foreground/70">{formatDateRange(t.start_date, t.end_date)}</p>
                      <p className="mt-1.5 text-[13px] font-semibold">
                        {formatEgp(t.price_egp)}{" "}
                        <span className="text-[11px] font-normal text-foreground/60">per student</span>
                      </p>
                    </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

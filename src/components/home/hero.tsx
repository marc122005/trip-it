import { existsSync } from "node:fs";
import { join } from "node:path";

import { ArrowRight, Play } from "lucide-react";
import Image from "next/image";

import { Button } from "~/components/ui/button";
import { HERO_FILM } from "~/data/content";

import { Reveal } from "./reveal";
import type { HomeData } from "./types";

const egp = new Intl.NumberFormat("en-US");

/** True when the hero film has been added to /public/videos. Checked on the server, so no 404s before it exists. */
const hasFile = (publicPath: string) => existsSync(join(process.cwd(), "public", publicPath));

export function Hero({ trips }: { trips: HomeData["leavingSoon"] }) {
  const hasWebm = hasFile(HERO_FILM.webm);
  const hasMp4 = hasFile(HERO_FILM.mp4);
  return (
    <section className="relative isolate flex min-h-[44rem] flex-col justify-end overflow-hidden pt-28 pb-8 md:min-h-[min(100svh,62.5vw)]">
      <Image
        src="/photos/hero.jpg"
        alt="Two students riding a jet ski through the spray"
        fill
        priority
        fetchPriority="high"
        sizes="100vw"
        className="-z-20 object-cover object-[70%_40%]"
      />
      {/* Background film. The photo above is the poster/fallback: it shows while the video loads,
          if the file is missing, and for users who prefer reduced motion. */}
      {(hasWebm || hasMp4) && (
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
          {hasWebm && <source src={HERO_FILM.webm} type="video/webm" />}
          {hasMp4 && <source src={HERO_FILM.mp4} type="video/mp4" />}
        </video>
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/65 via-black/25 to-transparent" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-transparent to-black/35" />

      <div className="container-x">
        <h1 className="display-1 max-w-[11ch] text-[clamp(3.1rem,9.4vw,8rem)] text-foreground">
          Your senior trip, made legendary.
        </h1>

        <Reveal delay={0.15} className="mt-8 flex flex-wrap items-center gap-3">
          <Button asChild size="lg">
            <a href="#request">
              Request a trip <ArrowRight />
            </a>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href={HERO_FILM.instagram} target="_blank" rel="noopener noreferrer">
              <span className="grid size-6 place-items-center rounded-full bg-foreground text-background">
                <Play className="size-3 fill-current" />
              </span>
              Watch the film
            </a>
          </Button>
        </Reveal>

        <div id="trips" className="mt-10 scroll-mt-24">
          <p className="eyebrow mb-3">Leaving soon</p>
          <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
            {trips.map((t) => (
              <li
                key={t.id}
                className="flex min-w-[17.5rem] snap-start items-center gap-3 rounded-2xl border border-white/10 bg-black/45 p-2 backdrop-blur-md lg:min-w-0"
              >
                <Image
                  src={t.image}
                  alt={t.alt}
                  width={126}
                  height={126}
                  sizes="63px"
                  className="size-[3.9rem] shrink-0 rounded-xl object-cover"
                />
                <div>
                  <p className="font-display text-[14px] leading-tight font-semibold tracking-tight">{t.title}</p>
                  <p className="mt-0.5 text-xs text-foreground/70">{t.dates}</p>
                  <p className="mt-1.5 text-[13px] font-semibold">
                    EGP {egp.format(t.priceEgp)}{" "}
                    <span className="text-[11px] font-normal text-foreground/60">per student</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

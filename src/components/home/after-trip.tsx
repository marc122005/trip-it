import { Play } from "lucide-react";
import Image from "next/image";

import { Reveal } from "./reveal";

const CARDS = [
  {
    title: "The photo album",
    body: "Every moment from the trip, sorted by day and ready to download.",
    meta: "Sorted by day · Full resolution · Shared with parents",
    src: "/photos/fayoum-crowd.jpg",
    alt: "A whole school group on the Fayoum dunes",
    film: false,
  },
  {
    title: "The aftermovie",
    body: "A short film of your trip, cut by our team, to share and keep.",
    meta: "Cut by our team · Made for sharing · Yours to keep",
    src: "/photos/sokhna-jetski.jpg",
    alt: "Two students on a jet ski",
    film: true,
  },
] as const;

export function AfterTrip() {
  return (
    <section id="after" className="bg-background pb-20 sm:pb-28">
      <div className="container-x">
        <Reveal>
          <p className="eyebrow">06 · After the trip</p>
          <h2 className="display-1 mt-8 text-[clamp(2.2rem,5vw,3.6rem)] font-medium">
            It does not end at the coach.
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {CARDS.map((c, i) => (
            <Reveal key={c.title} delay={i * 0.1}>
              <article className="relative isolate flex min-h-[26rem] flex-col justify-end overflow-hidden rounded-[1.75rem] border border-white/10 p-6 sm:min-h-[29rem] sm:p-8">
                <Image
                  src={c.src}
                  alt={c.alt}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="-z-20 object-cover"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />
                {c.film && (
                  <span className="absolute top-5 right-5 grid size-12 place-items-center rounded-full border border-white/15 bg-black/60 backdrop-blur">
                    <Play className="size-4 fill-current" />
                    <span className="sr-only">Film</span>
                  </span>
                )}
                <h3 className="font-display text-[2rem] leading-none font-semibold tracking-[-0.04em]">{c.title}</h3>
                <p className="mt-3 max-w-[18rem] text-sm leading-relaxed text-foreground/85">{c.body}</p>
                <p className="mt-4 text-[11px] font-semibold text-primary">{c.meta}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

import { Play } from "lucide-react";
import Image from "next/image";

import { getAfterTripCards, getSection } from "~/lib/content/queries";

import { Reveal } from "./reveal";

export async function AfterTrip() {
  const [copy, cards] = await Promise.all([getSection("after_trip"), getAfterTripCards()]);
  if (!copy || cards.length === 0) return null;

  return (
    <section id="after" className="bg-background pb-20 sm:pb-28">
      <div className="container-x">
        <Reveal>
          {copy.eyebrow && <p className="eyebrow">{copy.eyebrow}</p>}
          <h2 className="display-1 mt-8 text-[clamp(2.2rem,5vw,3.6rem)] font-medium">{copy.title}</h2>
        </Reveal>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {cards.map((c, i) => (
            <Reveal key={c.id} delay={(i % 2) * 0.1}>
              <article className="relative isolate flex min-h-[26rem] flex-col justify-end overflow-hidden rounded-[1.75rem] border border-white/10 p-6 sm:min-h-[29rem] sm:p-8">
                <Image
                  src={c.image_url}
                  alt={c.image_alt}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="-z-20 object-cover"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />
                {c.is_film && (
                  <span className="absolute top-5 right-5 grid size-12 place-items-center rounded-full border border-white/15 bg-black/60 backdrop-blur">
                    <Play className="size-4 fill-current" />
                    <span className="sr-only">Film</span>
                  </span>
                )}
                <h3 className="font-display text-[2rem] leading-none font-semibold tracking-[-0.04em]">{c.title}</h3>
                <p className="mt-3 max-w-[18rem] text-sm leading-relaxed text-foreground/85">{c.body}</p>
                {c.meta && <p className="mt-4 text-[11px] font-semibold text-primary">{c.meta}</p>}
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

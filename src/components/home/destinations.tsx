import { ArrowRight } from "lucide-react";
import Image from "next/image";

import { Badge } from "~/components/ui/badge";
import { Separator } from "~/components/ui/separator";
import { formatEgp } from "~/lib/content/format";
import { getDestinations, getSection } from "~/lib/content/queries";

import { Reveal } from "./reveal";

export async function Destinations() {
  const [copy, items] = await Promise.all([getSection("destinations"), getDestinations()]);
  if (!copy || items.length === 0) return null;

  return (
    <section id="destinations" className="scroll-mt-16 bg-surface py-20 sm:py-28">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal>
            {copy.eyebrow && <p className="eyebrow">{copy.eyebrow}</p>}
            <h2 className="display-1 mt-8 max-w-[9ch] text-[clamp(2.75rem,6vw,4.4rem)] font-medium">{copy.title}</h2>
          </Reveal>
          {copy.body && (
            <Reveal delay={0.1}>
              <p className="max-w-xs text-[15px] leading-relaxed text-muted-foreground lg:mb-2">{copy.body}</p>
            </Reveal>
          )}
        </div>

        <ul className="mt-14 grid grid-cols-1 gap-x-4 gap-y-10 min-[520px]:grid-cols-2 lg:grid-cols-4 lg:pb-[4.5rem]">
          {items.map((d, i) => (
            <Reveal
              key={d.id}
              as="li"
              delay={(i % 4) * 0.08}
              className={i % 2 === 1 ? "lg:translate-y-[4.5rem]" : ""}
            >
              <a href="#request" className="group block">
                <div className="relative aspect-[0.685] overflow-hidden rounded-[1.6rem]">
                  <Image
                    src={d.image_url}
                    alt={d.image_alt}
                    fill
                    sizes="(min-width: 1024px) 25vw, (min-width: 520px) 50vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <Badge variant="glass" className="absolute top-3.5 left-3.5 text-[11px] font-semibold">
                    {String(i + 1).padStart(2, "0")}
                  </Badge>
                </div>
                <h3 className="font-display mt-5 text-[1.9rem] font-semibold leading-none tracking-[-0.04em]">
                  {d.name}
                </h3>
                <p className="mt-2 text-[13px] text-muted-foreground">{d.blurb}</p>
                <Separator className="my-4" />
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    from <span className="font-semibold text-foreground">{formatEgp(d.from_price_egp)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-primary">
                    Trips <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </a>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

import { ArrowRight } from "lucide-react";
import Image from "next/image";

import { Button } from "~/components/ui/button";
import { formatStat, linkProps } from "~/lib/content/format";
import { getPartnerSchools, getSection, getStats } from "~/lib/content/queries";

import { Reveal } from "./reveal";
import { RichTitle } from "./rich-title";

export async function Schools() {
  const [copy, schools, stats] = await Promise.all([getSection("schools"), getPartnerSchools(), getStats()]);
  if (!copy) return null;

  const count = formatStat(stats.schools);
  // The list is rendered twice for a seamless marquee loop; the copy is hidden from assistive tech
  // and, for reduced motion, from view.
  const row = [...schools, ...schools];

  return (
    <section id="schools" className="relative isolate flex min-h-[44rem] scroll-mt-16 flex-col overflow-hidden pt-20 sm:min-h-[48rem] sm:pt-24">
      {copy.image_url && (
        <Image
          src={copy.image_url}
          alt={copy.image_alt ?? ""}
          fill
          sizes="100vw"
          className="-z-20 object-cover object-[50%_80%]"
        />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#142235]/95 via-[#1c2b3d]/70 to-black/55" />

      <div className="container-x">
        {copy.eyebrow && <p className="eyebrow">{copy.eyebrow}</p>}
        <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:items-start">
          <Reveal>
            <h2 className="display-1 text-[clamp(2.4rem,5.4vw,4.2rem)] font-medium">
              <RichTitle text={copy.title} count={count && <span className="text-primary">{count}</span>} />
            </h2>
            {copy.cta_text && copy.cta_link && (
              <Button asChild size="lg" className="mt-8">
                <a {...linkProps(copy.cta_link)}>
                  {copy.cta_text} <ArrowRight />
                </a>
              </Button>
            )}
          </Reveal>
          {copy.body && (
            <Reveal delay={0.1}>
              <p className="max-w-md text-[15px] leading-relaxed text-foreground/90 lg:ml-auto lg:max-w-sm">{copy.body}</p>
            </Reveal>
          )}
        </div>
      </div>

      <div className="container-x mt-auto pt-48 pb-0 sm:pt-64">
        {schools.length > 0 && (
          <div
            className="overflow-hidden rounded-3xl border border-white/10 bg-black/55 backdrop-blur-md [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]"
            aria-label="Partner schools"
          >
            <ul className="flex w-max items-center gap-8 py-5 motion-safe:animate-[marquee_28s_linear_infinite] motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center sm:gap-12 sm:py-7">
              {row.map((s, i) => {
                const duplicate = i >= schools.length;
                return (
                  <li
                    key={`${s.id}-${i}`}
                    aria-hidden={duplicate}
                    className={`font-display flex shrink-0 items-center gap-8 text-3xl font-semibold tracking-[-0.04em] sm:gap-12 sm:text-5xl ${duplicate ? "motion-reduce:hidden" : ""}`}
                  >
                    {s.name}
                    <span className="size-1.5 rounded-full bg-primary" aria-hidden />
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
      <div className="h-12 sm:h-16" />
    </section>
  );
}

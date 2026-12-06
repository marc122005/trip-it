import { ArrowRight } from "lucide-react";

import { Button } from "~/components/ui/button";
import { linkProps } from "~/lib/content/format";
import { getProcessSteps, getSection } from "~/lib/content/queries";

import { Reveal } from "./reveal";

export async function HowItWorks() {
  const [copy, steps] = await Promise.all([getSection("how_it_works"), getProcessSteps()]);
  if (!copy || steps.length === 0) return null;

  return (
    <section id="how" className="bg-background py-20 sm:py-28 lg:py-32">
      <div className="container-x grid gap-12 lg:grid-cols-[0.78fr_1fr] lg:gap-20">
        <Reveal>
          {copy.eyebrow && <p className="eyebrow">{copy.eyebrow}</p>}
          <h2 className="display-1 mt-8 text-[clamp(2.5rem,5vw,3.6rem)] font-medium">{copy.title}</h2>
          {copy.body && (
            <p className="mt-6 max-w-[16rem] text-[15px] leading-relaxed text-muted-foreground">{copy.body}</p>
          )}
          {copy.cta_text && copy.cta_link && (
            <Button asChild className="mt-8">
              <a {...linkProps(copy.cta_link)}>
                {copy.cta_text} <ArrowRight />
              </a>
            </Button>
          )}
        </Reveal>

        <ol className="border-t border-white/10">
          {steps.map((s, i) => (
            <Reveal
              as="li"
              key={s.id}
              delay={i * 0.06}
              className="grid grid-cols-[4.5rem_1fr] gap-x-4 border-b border-white/10 py-7 sm:grid-cols-[6.75rem_1fr] sm:py-8"
            >
              <span
                className={`font-display text-5xl leading-none font-semibold tracking-[-0.05em] sm:text-[3.4rem] ${i === 0 ? "text-primary" : ""}`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="font-display text-[1.75rem] leading-none font-semibold tracking-[-0.04em]">{s.title}</h3>
                <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

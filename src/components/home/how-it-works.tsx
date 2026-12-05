import { ArrowRight } from "lucide-react";

import { Button } from "~/components/ui/button";

import { Reveal } from "./reveal";
import type { HomeData } from "./types";

export function HowItWorks({ steps }: { steps: HomeData["steps"] }) {
  return (
    <section id="how" className="bg-background py-20 sm:py-28 lg:py-32">
      <div className="container-x grid gap-12 lg:grid-cols-[0.78fr_1fr] lg:gap-20">
        <Reveal>
          <p className="eyebrow">04 · How it works</p>
          <h2 className="display-1 mt-8 text-[clamp(2.5rem,5vw,3.6rem)] font-medium">From hello to the coach.</h2>
          <p className="mt-6 max-w-[16rem] text-[15px] leading-relaxed text-muted-foreground">
            Four steps. One planner with you all the way.
          </p>
          <Button asChild className="mt-8">
            <a href="#request">
              Request a trip <ArrowRight />
            </a>
          </Button>
        </Reveal>

        <ol className="border-t border-white/10">
          {steps.map((s, i) => (
            <Reveal as="li" key={s.n} delay={i * 0.06} className="grid grid-cols-[4.5rem_1fr] gap-x-4 border-b border-white/10 py-7 sm:grid-cols-[6.75rem_1fr] sm:py-8">
              <span
                className={`font-display text-5xl leading-none font-semibold tracking-[-0.05em] sm:text-[3.4rem] ${i === 0 ? "text-primary" : ""}`}
              >
                {s.n}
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

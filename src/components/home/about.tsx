import Image from "next/image";

import { Reveal } from "./reveal";
import type { HomeData } from "./types";

function Pill({ src, alt }: { src: string; alt: string }) {
  return (
    <span className="relative mx-[0.12em] inline-block h-[0.82em] w-[1.9em] overflow-hidden rounded-full align-[-0.08em]">
      <Image src={src} alt={alt} fill sizes="240px" className="object-cover" />
    </span>
  );
}

export function About({ stats }: { stats: HomeData["stats"] }) {
  return (
    <section id="about" className="bg-background py-20 sm:py-28 lg:py-32">
      <div className="container-x">
        <Reveal>
          <p className="eyebrow">01 · Who we are</p>
          <h2 className="display-1 mt-8 text-[clamp(2.4rem,7.4vw,6.2rem)] font-medium">
            Senior trips <Pill src="/photos/fayoum-crowd.jpg" alt="Students on the Fayoum dunes" /> planned end to end{" "}
            <Pill src="/photos/sokhna-jetski.jpg" alt="A jet ski in Ain Sokhna" /> and remembered for years.
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.95fr_1fr] lg:gap-8">
          <Reveal>
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl lg:aspect-auto lg:h-full lg:min-h-[32rem]">
              <Image
                src="/photos/students.jpg"
                alt="Smiling students taking a group photo on the last first day"
                fill
                sizes="(min-width: 1024px) 62vw, 100vw"
                className="object-cover object-[40%_35%]"
              />
            </div>
          </Reveal>

          <Reveal delay={0.1} className="flex flex-col justify-between gap-12">
            <p className="max-w-sm text-lg leading-snug text-foreground/90">
              Tripit is the trips side of MK Agency. We run the schedule, the buses, the rooms and the
              payments, so the class can just go.
            </p>
            <div>
              <p className="font-display text-[clamp(4.5rem,13vw,7rem)] leading-none font-semibold tracking-[-0.05em] text-primary">
                {stats.students}
              </p>
              <p className="mt-2 text-sm font-semibold">students travelled since 2021</p>
            </div>
          </Reveal>
        </div>

        <dl className="mt-4 grid grid-cols-1 border-t border-white/10 sm:grid-cols-3">
          {(
            [
              [stats.years, "years on the road"],
              [stats.trips, "trips run"],
              [stats.schools, "partner schools"],
            ] as const
          ).map(([value, label], i) => (
            <div
              key={label}
              className={`py-8 sm:py-10 ${i > 0 ? "border-t border-white/10 sm:border-t-0 sm:border-l sm:pl-8" : ""}`}
            >
              <dt className="sr-only">{label}</dt>
              <dd>
                <span className="font-display text-6xl font-semibold tracking-[-0.05em] sm:text-7xl">{value}</span>
                <span className="mt-2 block text-[13px] text-muted-foreground">{label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

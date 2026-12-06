import Image from "next/image";

import { formatStat } from "~/lib/content/format";
import { getSection, getStats } from "~/lib/content/queries";
import type { StatKey } from "~/lib/supabase/database.types";

import { Reveal } from "./reveal";
import { RichTitle } from "./rich-title";

const ROW_STATS: StatKey[] = ["years", "trips", "schools"];

export async function About() {
  const [copy, stats] = await Promise.all([getSection("about"), getStats()]);
  if (!copy) return null;

  const students = stats.students;
  const row = ROW_STATS.flatMap((k) => {
    const s = stats[k];
    return s ? [{ key: k, value: formatStat(s), label: s.label }] : [];
  });

  return (
    <section id="about" className="bg-background py-20 sm:py-28 lg:py-32">
      <div className="container-x">
        <Reveal>
          {copy.eyebrow && <p className="eyebrow">{copy.eyebrow}</p>}
          <h2 className="display-1 mt-8 text-[clamp(2.4rem,7.4vw,6.2rem)] font-medium">
            <RichTitle text={copy.title} pills={copy.inline_image_urls} />
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.95fr_1fr] lg:gap-8">
          <Reveal>
            {copy.image_url && (
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl lg:aspect-auto lg:h-full lg:min-h-[32rem]">
                <Image
                  src={copy.image_url}
                  alt={copy.image_alt ?? ""}
                  fill
                  sizes="(min-width: 1024px) 62vw, 100vw"
                  className="object-cover object-[40%_35%]"
                />
              </div>
            )}
          </Reveal>

          <Reveal delay={0.1} className="flex flex-col justify-between gap-12">
            {copy.body && <p className="max-w-sm text-lg leading-snug text-foreground/90">{copy.body}</p>}
            {students && (
              <div>
                <p className="font-display text-[clamp(4.5rem,13vw,7rem)] leading-none font-semibold tracking-[-0.05em] text-primary">
                  {formatStat(students)}
                </p>
                <p className="mt-2 text-sm font-semibold">{students.label}</p>
              </div>
            )}
          </Reveal>
        </div>

        {row.length > 0 && (
          <dl className="mt-4 grid grid-cols-1 border-t border-white/10 sm:grid-cols-3">
            {row.map(({ key, value, label }, i) => (
              <div
                key={key}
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
        )}
      </div>
    </section>
  );
}

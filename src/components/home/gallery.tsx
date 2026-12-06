import { ArrowRight, Play } from "lucide-react";
import Image from "next/image";

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { SOCIAL } from "~/data/content";
import { formatStat, linkProps } from "~/lib/content/format";
import { getGalleryItems, getSection, getStats } from "~/lib/content/queries";
import type { StatKey } from "~/lib/supabase/database.types";

import { Reveal } from "./reveal";

type Tile = Awaited<ReturnType<typeof getGalleryItems>>[number];

function GalleryTile({ tile }: { tile: Tile }) {
  const img = (
    <Image
      src={tile.image_url}
      alt={tile.alt_text}
      width={tile.width}
      height={tile.height}
      sizes="(min-width: 1360px) 330px, (min-width: 1024px) 25vw, 50vw"
      className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
    />
  );

  if (tile.kind === "film" && tile.link_url) {
    return (
      <a
        href={tile.link_url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Film · ${tile.duration ?? ""} — ${tile.alt_text.replace(/^Film: /, "")} (opens Instagram)`}
        className="group relative block overflow-hidden rounded-2xl"
      >
        {img}
        {tile.duration && (
          <Badge variant="glass" className="absolute top-3 right-3 text-[11px] font-semibold">
            Film · {tile.duration}
          </Badge>
        )}
        <span className="absolute top-1/2 left-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform group-hover:scale-110 sm:size-[3.25rem]">
          <Play className="size-4 fill-current" />
        </span>
      </a>
    );
  }

  return (
    <div className="group relative overflow-hidden rounded-2xl">
      {img}
      {tile.label && (
        <Badge variant="glass" className="absolute bottom-3 left-3 text-[11px] font-semibold">
          {tile.label}
        </Badge>
      )}
    </div>
  );
}

const DESKTOP_OFFSETS = ["", "mt-16", "mt-5", "mt-24"] as const;

/** Splits tiles into 4 columns in order; leftover tiles go to columns 1, 3, 2, 4 (10 tiles -> 3/2/3/2). */
function desktopColumns<T>(items: readonly T[]) {
  const base = Math.floor(items.length / 4);
  const extra = items.length % 4;
  const sizes = [0, 1, 2, 3].map((c) => base + ([0, 2, 1, 3].indexOf(c) < extra ? 1 : 0));
  let i = 0;
  return sizes.map((n) => items.slice(i, (i += n)));
}

const HEADER_STATS: StatKey[] = ["photos", "films", "trips"];

export async function Gallery() {
  const [copy, tiles, stats] = await Promise.all([getSection("gallery"), getGalleryItems(), getStats()]);
  if (!copy || tiles.length === 0) return null;

  const desktopCols = desktopColumns(tiles);
  const mobileCols = [tiles.filter((_, i) => i % 2 === 0), tiles.filter((_, i) => i % 2 === 1)];
  const headerStats = HEADER_STATS.flatMap((k) => {
    const s = stats[k];
    return s ? [{ key: k, value: formatStat(s), label: s.short_label }] : [];
  });

  return (
    <section id="films" className="scroll-mt-16 bg-background pt-8 pb-16 sm:pb-24">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <Reveal>
            {copy.eyebrow && <p className="eyebrow">{copy.eyebrow}</p>}
            <h2 className="display-1 mt-8 max-w-[12ch] text-[clamp(2.75rem,7vw,5.8rem)] font-medium">{copy.title}</h2>
          </Reveal>
          {headerStats.length > 0 && (
            <dl className="flex gap-8">
              {headerStats.map(({ key, value, label }) => (
                <div key={key}>
                  <dd className="font-display text-4xl leading-none font-semibold tracking-[-0.04em] sm:text-[2.6rem]">{value}</dd>
                  <dt className="mt-1.5 text-xs text-muted-foreground">{label}</dt>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      <div className="container-x relative mt-12">
        <div className="max-h-[52rem] overflow-hidden sm:max-h-[58rem]">
          {/* 4 staggered columns on desktop */}
          <div className="hidden grid-cols-4 items-start gap-3 lg:grid">
            {desktopCols.map((col, i) => (
              <div key={i} className={`flex flex-col gap-3 ${DESKTOP_OFFSETS[i]}`}>
                {col.map((t) => (
                  <GalleryTile key={t.id} tile={t} />
                ))}
              </div>
            ))}
          </div>
          {/* 2 columns below lg */}
          <div className="grid grid-cols-2 items-start gap-2.5 sm:gap-3 lg:hidden">
            {mobileCols.map((col, i) => (
              <div key={i} className={`flex flex-col gap-2.5 sm:gap-3 ${i === 1 ? "mt-8" : ""}`}>
                {col.map((t) => (
                  <GalleryTile key={t.id} tile={t} />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-background via-background/90 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 px-4 pb-2 text-center">
          {copy.body && <p className="text-sm font-medium">{copy.body}</p>}
          <div className="flex flex-wrap justify-center gap-3">
            {copy.cta_text && copy.cta_link && (
              <Button asChild>
                <a {...linkProps(copy.cta_link)}>
                  {copy.cta_text} <ArrowRight />
                </a>
              </Button>
            )}
            <Button asChild variant="outline">
              <a href="#destinations">View all trips</a>
            </Button>
          </div>
          <a
            href={SOCIAL.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Every film on Instagram @tripit.eg →
          </a>
        </div>
      </div>
    </section>
  );
}

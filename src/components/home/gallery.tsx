import { ArrowRight, Play } from "lucide-react";
import Image from "next/image";

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";

import { Reveal } from "./reveal";
import type { HomeData } from "./types";

type Tile = HomeData["gallery"][number];

function GalleryTile({ tile }: { tile: Tile }) {
  const img = (
    <Image
      src={tile.src}
      alt={tile.alt}
      width={tile.w}
      height={tile.h}
      sizes="(min-width: 1360px) 330px, (min-width: 1024px) 25vw, 50vw"
      className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
    />
  );

  if (tile.kind === "film") {
    return (
      <a
        href={tile.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Film · ${tile.duration} — ${tile.alt.replace(/^Film: /, "")} (opens Instagram)`}
        className="group relative block overflow-hidden rounded-2xl"
      >
        {img}
        <Badge variant="glass" className="absolute top-3 right-3 text-[11px] font-semibold">
          Film · {tile.duration}
        </Badge>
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

function split<T>(items: readonly T[], sizes: number[]) {
  let i = 0;
  return sizes.map((n) => items.slice(i, (i += n)));
}

export function Gallery({ tiles, stats }: { tiles: HomeData["gallery"]; stats: HomeData["stats"] }) {
  const desktopCols = split(tiles, [3, 2, 3, 2]);
  const mobileCols = [tiles.filter((_, i) => i % 2 === 0), tiles.filter((_, i) => i % 2 === 1)];
  return (
    <section id="films" className="scroll-mt-16 bg-background pt-8 pb-16 sm:pb-24">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <Reveal>
            <p className="eyebrow">05 · Past trips</p>
            <h2 className="display-1 mt-8 max-w-[12ch] text-[clamp(2.75rem,7vw,5.8rem)] font-medium">
              Straight off the camera roll.
            </h2>
          </Reveal>
          <dl className="flex gap-8">
            {(
              [
                [stats.photos, "photos"],
                [stats.films, "films"],
                [stats.trips, "trips"],
              ] as const
            ).map(([v, l]) => (
              <div key={l}>
                <dd className="font-display text-4xl leading-none font-semibold tracking-[-0.04em] sm:text-[2.6rem]">{v}</dd>
                <dt className="mt-1.5 text-xs text-muted-foreground">{l}</dt>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="container-x relative mt-12">
        <div className="max-h-[52rem] overflow-hidden sm:max-h-[58rem]">
          {/* 4 staggered columns on desktop */}
          <div className="hidden grid-cols-4 items-start gap-3 lg:grid">
            {desktopCols.map((col, i) => (
              <div key={i} className={`flex flex-col gap-3 ${DESKTOP_OFFSETS[i]}`}>
                {col.map((t) => (
                  <GalleryTile key={t.src} tile={t} />
                ))}
              </div>
            ))}
          </div>
          {/* 2 columns below lg */}
          <div className="grid grid-cols-2 items-start gap-2.5 sm:gap-3 lg:hidden">
            {mobileCols.map((col, i) => (
              <div key={i} className={`flex flex-col gap-2.5 sm:gap-3 ${i === 1 ? "mt-8" : ""}`}>
                {col.map((t) => (
                  <GalleryTile key={t.src} tile={t} />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-background via-background/90 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 px-4 pb-2 text-center">
          <p className="text-sm font-medium">There’s more where these came from.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild>
              <a href="https://www.instagram.com/tripit.eg/" target="_blank" rel="noopener noreferrer">
                Open the full gallery <ArrowRight />
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href="#destinations">View all trips</a>
            </Button>
          </div>
          <a
            href="https://www.instagram.com/tripit.eg/"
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

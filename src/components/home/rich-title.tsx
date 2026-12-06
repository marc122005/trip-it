import Image from "next/image";
import type { ReactNode } from "react";

/** Small rounded photo set inline with heading text. */
export function Pill({ src }: { src: string }) {
  return (
    <span className="relative mx-[0.12em] inline-block h-[0.82em] w-[1.9em] overflow-hidden rounded-full align-[-0.08em]">
      <Image src={src} alt="" fill sizes="240px" className="object-cover" />
    </span>
  );
}

/**
 * Renders a heading stored in the database, replacing tokens:
 *   {1} {2} {3}  -> inline photo pills (from `pills`), dropped if that photo is missing
 *   {count}      -> `count` node, dropped if not provided
 * Text is rendered as text (never as HTML).
 */
export function RichTitle({ text, pills = [], count }: { text: string; pills?: string[]; count?: ReactNode }) {
  const parts = text.split(/(\{\d\}|\{count\})/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part === "{count}") return count ? <span key={i}>{count}</span> : null;
        const m = /^\{(\d)\}$/.exec(part);
        if (m) {
          const src = pills[Number(m[1]) - 1];
          return src ? <Pill key={i} src={src} /> : null;
        }
        return part;
      })}
    </>
  );
}

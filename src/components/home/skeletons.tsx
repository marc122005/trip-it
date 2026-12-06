import { cn } from "~/lib/utils";

/** Placeholder block in the site's surface colour. Pulses only when the user allows motion. */
export function Bone({ className }: { className?: string }) {
  return <div aria-hidden className={cn("rounded-2xl bg-surface motion-safe:animate-pulse", className)} />;
}

export function HeroSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading"
      className="relative flex min-h-[44rem] flex-col justify-end bg-surface pt-28 pb-8 md:min-h-[min(100svh,62.5vw)]"
    >
      <div className="container-x">
        <Bone className="h-[clamp(6rem,18vw,15rem)] max-w-[11ch] bg-muted text-[clamp(3.1rem,9.4vw,8rem)]" />
        <div className="mt-8 flex gap-3">
          <Bone className="h-12 w-44 rounded-full bg-muted" />
          <Bone className="h-12 w-44 rounded-full bg-muted" />
        </div>
        <div className="mt-10 grid gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Bone key={i} className={cn("h-[4.9rem] bg-muted", i > 0 && "hidden lg:block")} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function SectionSkeleton({ tone = "background" }: { tone?: "background" | "surface" }) {
  return (
    <section
      aria-busy="true"
      aria-label="Loading"
      className={cn("py-20 sm:py-28", tone === "surface" ? "bg-surface" : "bg-background")}
    >
      <div className="container-x">
        <Bone className={cn("h-3 w-32", tone === "surface" && "bg-muted")} />
        <Bone className={cn("mt-8 h-[clamp(5rem,12vw,9rem)] max-w-3xl", tone === "surface" && "bg-muted")} />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Bone key={i} className={cn("aspect-[0.8]", tone === "surface" && "bg-muted", i > 1 && "hidden lg:block")} />
          ))}
        </div>
      </div>
    </section>
  );
}

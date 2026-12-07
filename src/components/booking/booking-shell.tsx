import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

/** Minimal page frame for the booking pages: logo, back link, centred card. */
export function BookingShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-border">
        <div className="container-x flex h-16 items-center justify-between gap-4">
          <Link href="/" aria-label="Tripit home" className="shrink-0">
            <Image src="/logo/tripit-logo.png" alt="Tripit" width={503} height={536} priority className="h-9 w-auto" />
          </Link>
          <Link href="/#trips" className="inline-flex items-center gap-1.5 text-[13px] text-foreground/75 hover:text-foreground">
            <ArrowLeft className="size-4" /> All trips
          </Link>
        </div>
      </header>
      <main id="main" className="container-x py-12 sm:py-16">
        <div className="mx-auto max-w-xl">{children}</div>
      </main>
    </>
  );
}

export function TripSummary({
  title,
  dates,
  amount,
  image,
}: {
  title: string;
  dates: string;
  amount: string;
  image?: { src: string; alt: string };
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-3">
      {image && (
        <Image src={image.src} alt={image.alt} width={144} height={144} sizes="72px" className="size-[4.5rem] shrink-0 rounded-xl object-cover" />
      )}
      <div className="min-w-0">
        <p className="font-display text-base leading-tight font-semibold tracking-tight">{title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{dates}</p>
        <p className="mt-1.5 text-sm font-semibold">
          {amount} <span className="text-xs font-normal text-muted-foreground">per student</span>
        </p>
      </div>
    </div>
  );
}

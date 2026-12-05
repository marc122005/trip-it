import Image from "next/image";

import { Separator } from "~/components/ui/separator";
import { SOCIAL } from "~/data/content";


//SOCIAL links


const COLS = [
  {
    title: "Explore",
    links: [
      ["Trips", "#trips"],
      ["Destinations", "#destinations"],
      ["For schools", "#schools"],
      ["Films", "#films"],
    ],
  },
  {
    title: "Follow",
    links: [
      ["Instagram @tripit.eg", SOCIAL.instagram],
      ["TikTok @tripit.eg", SOCIAL.tiktok],
      ...(SOCIAL.whatsapp ? ([["WhatsApp", SOCIAL.whatsapp]] as const) : []),
    ],
  },
  {
    title: "Start",
    links: [
      ["Request a trip", "#request"],
      ...(SOCIAL.whatsapp ? ([["Talk to a planner", SOCIAL.whatsapp]] as const) : []),
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="bg-surface pt-14 sm:pt-16">
      <div className="container-x grid gap-12 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Image src="/logo/tripit-logo.png" alt="Tripit" width={503} height={536} className="h-9 w-auto" />
          <p className="font-display mt-5 text-[1.6rem] leading-tight font-semibold tracking-[-0.03em]">
            You name it, we trip it.
          </p>
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="eyebrow font-sans! tracking-[0.18em]!">{c.title}</p>
            <ul className="mt-5 space-y-2.5 text-[13px]">
              {c.links.map(([label, href]) => (
                <li key={label}>
                  <a
                    href={href}
                    {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="text-foreground/90 transition-colors hover:text-primary"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="container-x">
        <Separator className="mt-14" />
        <div className="flex flex-col justify-between gap-2 py-6 text-[11px] text-muted-foreground sm:flex-row">
          <p>© 2026 Tripit · Part of MK Agency</p>
          {/* TODO: link these once the Terms and Privacy pages exist (and add them to sitemap.ts). */}
          <p>Terms · Privacy</p>
        </div>
      </div>
    </footer>
  );
}

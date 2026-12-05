import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "~/components/ui/button";

// Override the site-wide "index, follow" so the 404 page is never indexed.
export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-svh place-items-center px-4 text-center">
      <div>
        <p className="eyebrow">Error 404</p>
        <h1 className="display-1 mt-6 text-[clamp(3rem,10vw,7rem)]">Wrong turn.</h1>
        <p className="mx-auto mt-5 max-w-sm text-[15px] text-muted-foreground">
          This page does not exist. The trip is still on the home page.
        </p>
        <Button asChild size="lg" className="mt-8">
          <Link href="/">
            <ArrowLeft /> Back to Tripit
          </Link>
        </Button>
      </div>
    </main>
  );
}

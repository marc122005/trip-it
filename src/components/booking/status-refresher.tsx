"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * While a payment is being confirmed by Paymob's webhook, re-reads the booking from the server
 * every few seconds (for up to ~1 minute). The status shown always comes from the database.
 */
export function StatusRefresher({ intervalMs = 3000, maxTries = 20 }: { intervalMs?: number; maxTries?: number }) {
  const router = useRouter();
  useEffect(() => {
    let tries = 0;
    const id = window.setInterval(() => {
      tries += 1;
      router.refresh();
      if (tries >= maxTries) window.clearInterval(id);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [router, intervalMs, maxTries]);
  return null;
}

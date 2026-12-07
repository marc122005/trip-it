"use client";

import { CreditCard, Loader2, TriangleAlert } from "lucide-react";
import { useState } from "react";

import { payExistingBooking } from "~/app/(site)/booking/actions";
import { Button } from "~/components/ui/button";

/** "Pay now" / "Try again" for an existing booking. The server re-checks ownership and the amount. */
export function PayButton({ bookingId, label }: { bookingId: string; label: string }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onClick() {
    if (pending) return;
    setMessage(null);
    setPending(true);
    try {
      const res = await payExistingBooking(bookingId);
      if (res.status === "redirect") {
        window.location.assign(res.url);
        return;
      }
      setMessage(res.message);
    } catch {
      setMessage("Network error. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <div className="space-y-3">
      <Button size="lg" className="w-full" disabled={pending} onClick={() => void onClick()}>
        {pending ? <Loader2 className="motion-safe:animate-spin" /> : <CreditCard />}
        {pending ? "Opening secure checkout…" : label}
      </Button>
      {message && (
        <p role="alert" className="inline-flex items-center gap-1.5 text-sm text-destructive">
          <TriangleAlert className="size-4" /> {message}
        </p>
      )}
    </div>
  );
}

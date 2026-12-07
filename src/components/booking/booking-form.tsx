"use client";

import { CreditCard, Loader2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import type { CheckoutResult } from "~/app/(site)/booking/actions";
import { Button } from "~/components/ui/button";
import { Input, Label } from "~/components/ui/input";

const FIELDS = [
  { name: "name", label: "Student's full name", type: "text", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "phone", label: "Mobile number", type: "tel", autoComplete: "tel", placeholder: "01012345678" },
] as const;

export function BookingForm({ tripId, amountLabel }: { tripId: string; amountLabel: string }) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const error = result?.status === "error" ? result : null;
  const errors = error?.fieldErrors ?? {};

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const formData = new FormData(e.currentTarget);
    setResult(null);
    setPending(true);
    try {
      // Plain fetch to a Route Handler (not a Server Action): no page re-render, so the jump to Paymob
      // is reliable on mobile browsers. The response sets the booking cookie.
      const response = await fetch("/api/bookings", { method: "POST", body: formData, credentials: "same-origin" });
      const res = (await response.json()) as CheckoutResult;
      if (res.status === "redirect") {
        // Off to Paymob's hosted checkout. The button stays disabled until the page changes.
        window.location.assign(res.url);
        return;
      }
      setResult(res);
    } catch {
      setResult({ status: "error", message: "Network error. Check your connection and try again." });
    }
    setPending(false);
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-5">
      <input type="hidden" name="tripId" value={tripId} />
      {FIELDS.map((f) => (
        <div key={f.name} className="space-y-2">
          <Label htmlFor={f.name}>{f.label}</Label>
          <Input
            id={f.name}
            name={f.name}
            type={f.type}
            autoComplete={f.autoComplete}
            placeholder={"placeholder" in f ? f.placeholder : undefined}
            required
            disabled={pending}
            aria-invalid={errors[f.name] ? true : undefined}
            aria-describedby={errors[f.name] ? `${f.name}-error` : undefined}
          />
          {errors[f.name] && (
            <p id={`${f.name}-error`} className="text-xs text-destructive">
              {errors[f.name]}
            </p>
          )}
        </div>
      ))}

      {error && !error.fieldErrors && (
        <div role="alert" className="space-y-1 text-sm text-destructive">
          <p className="inline-flex items-center gap-1.5">
            <TriangleAlert className="size-4" /> {error.message}
          </p>
          {error.bookingId && (
            <p>
              Your booking was saved.{" "}
              <Link href={`/booking/${error.bookingId}`} className="font-semibold underline underline-offset-4">
                Open it to try paying again
              </Link>
              .
            </p>
          )}
        </div>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="motion-safe:animate-spin" /> : <CreditCard />}
        {pending ? "Opening secure checkout…" : `Pay now · ${amountLabel}`}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        You&apos;ll pay on Paymob&apos;s secure page. Tripit never sees or stores your card details.
      </p>
    </form>
  );
}

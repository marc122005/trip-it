import { CircleCheck, CircleX, Clock, Loader2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { BookingShell, TripSummary } from "~/components/booking/booking-shell";
import { PayButton } from "~/components/booking/pay-button";
import { StatusRefresher } from "~/components/booking/status-refresher";
import { Button } from "~/components/ui/button";
import { formatDateRange, formatEgp } from "~/lib/content/format";
import { getOwnedBooking } from "~/lib/payments/bookings";
import { getPaymentsConfig } from "~/lib/payments/config";
import { createServiceClient } from "~/lib/supabase/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your booking",
  robots: { index: false, follow: false },
};

/**
 * Booking status + Paymob return page (Paymob's redirection_url points here).
 * Paid / not paid ALWAYS comes from the database, which only the verified webhook updates.
 * Paymob's query parameters (?success=...) only choose the wording while we wait for that webhook.
 */
export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const config = getPaymentsConfig();
  const owned = config ? await getOwnedBooking(createServiceClient(config), id) : null;

  if (!owned) {
    return (
      <BookingShell>
        <Status
          icon={<CircleX className="size-6 text-destructive" />}
          eyebrow="Booking"
          title="We can't show this booking."
          body="Bookings can only be opened on the device they were made on. If you've paid or need help, contact us with your name and phone number."
        />
        <Button asChild size="lg" className="mt-8">
          <Link href="/">Back to Tripit</Link>
        </Button>
      </BookingShell>
    );
  }

  const { booking, trip, latestPayment } = owned;
  const amount = formatEgp(booking.amount_cents / 100);
  const returnedFromPaymob = typeof query.success === "string";
  const paymobSaidFailed = query.success === "false";
  const awaitingWebhook = booking.status === "pending" && latestPayment?.status === "pending" && returnedFromPaymob;

  let content: ReactNode;
  if (booking.status === "paid") {
    content = (
      <Status
        icon={<CircleCheck className="size-6 text-success" />}
        eyebrow="Payment confirmed"
        title="You're going!"
        body={`We received your payment of ${amount}. Your seat is confirmed; keep the booking reference below.`}
      />
    );
  } else if (booking.status === "cancelled") {
    content = (
      <Status
        icon={<CircleX className="size-6 text-destructive" />}
        eyebrow="Booking cancelled"
        title="This booking was cancelled."
        body="Please contact us if you think this is a mistake."
      />
    );
  } else if (awaitingWebhook && !paymobSaidFailed) {
    content = (
      <>
        <StatusRefresher />
        <Status
          icon={<Loader2 className="size-6 text-primary motion-safe:animate-spin" />}
          eyebrow="Confirming payment"
          title="Almost there…"
          body="We're waiting for Paymob to confirm your payment. This page updates by itself; please don't pay again."
        />
      </>
    );
  } else if (latestPayment?.status === "failed" || paymobSaidFailed) {
    content = (
      <>
        {awaitingWebhook && <StatusRefresher />}
        <Status
          icon={<CircleX className="size-6 text-destructive" />}
          eyebrow="Payment not completed"
          title="Your payment didn't go through."
          body="No money was taken for this attempt. You can try again with the same or another payment method."
        />
        <div className="mt-8">
          <PayButton bookingId={booking.id} label={`Try again · ${amount}`} />
        </div>
      </>
    );
  } else {
    content = (
      <>
        <Status
          icon={<Clock className="size-6 text-muted-foreground" />}
          eyebrow="Awaiting payment"
          title="Your seat is waiting."
          body="Complete the payment to confirm your booking."
        />
        <div className="mt-8">
          <PayButton bookingId={booking.id} label={`Pay now · ${amount}`} />
        </div>
      </>
    );
  }

  return (
    <BookingShell>
      {content}
      {trip && (
        <div className="mt-10">
          <TripSummary title={trip.title} dates={formatDateRange(trip.start_date, trip.end_date)} amount={amount} />
        </div>
      )}
      <p className="mt-6 text-xs text-muted-foreground">
        Booking reference: <span className="font-mono">{booking.id.slice(0, 8).toUpperCase()}</span>
      </p>
    </BookingShell>
  );
}

function Status({ icon, eyebrow, title, body }: { icon: ReactNode; eyebrow: string; title: string; body: string }) {
  return (
    <div role="status" aria-live="polite">
      <p className="eyebrow inline-flex items-center gap-2">{eyebrow}</p>
      <div className="mt-5 flex items-start gap-3">
        <span className="mt-2 shrink-0">{icon}</span>
        <h1 className="display-1 text-[clamp(2.25rem,7vw,3.75rem)]">{title}</h1>
      </div>
      <p className="mt-5 text-[15px] text-muted-foreground">{body}</p>
    </div>
  );
}

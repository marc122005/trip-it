import { Info } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BookingForm } from "~/components/booking/booking-form";
import { BookingShell, TripSummary } from "~/components/booking/booking-shell";
import { Button } from "~/components/ui/button";
import { formatDateRange, formatEgp, linkProps } from "~/lib/content/format";
import { getBookableTrip } from "~/lib/payments/bookings";
import { getPaymentsConfig } from "~/lib/payments/config";
import { SITE, SOCIAL } from "~/lib/site";
import { createPublicClient } from "~/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book your trip",
  robots: { index: false, follow: false },
};

export default async function BookTripPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Public client: trips are public content (RLS returns active rows only).
  const trip = await getBookableTrip(createPublicClient(), id);
  if (!trip) notFound();

  const paymentsOn = getPaymentsConfig() !== null;
  const amount = formatEgp(trip.price_egp);
  const contact = SITE.contactEmail ? { href: `mailto:${SITE.contactEmail}?subject=Booking` } : linkProps(SOCIAL.instagram);

  return (
    <BookingShell>
      <p className="eyebrow">Book your seat</p>
      <h1 className="display-1 mt-5 text-[clamp(2.25rem,7vw,3.75rem)]">{trip.title}</h1>
      <div className="mt-8">
        <TripSummary
          title={trip.title}
          dates={formatDateRange(trip.start_date, trip.end_date)}
          amount={amount}
          image={{ src: trip.image_url, alt: trip.image_alt }}
        />
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        {paymentsOn ? (
          <BookingForm tripId={trip.id} amountLabel={amount} />
        ) : (
          <div className="space-y-4 text-sm">
            <p className="inline-flex items-start gap-2 text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0" /> Online payment isn&apos;t available yet. Get in touch and we&apos;ll
              book your seat for you.
            </p>
            <Button asChild size="lg" className="w-full">
              <a {...contact}>Contact us to book</a>
            </Button>
          </div>
        )}
      </div>
    </BookingShell>
  );
}

"use server";

import { z } from "zod";

import {
  bookingUrl,
  getBookableTrip,
  getOwnedBooking,
  hashToken,
  isUuid,
  newAccessToken,
  newPaymentReference,
  reusableCheckout,
  setBookingCookie,
  webhookUrl,
} from "~/lib/payments/bookings";
import { getPaymentsConfig, type PaymentsConfig } from "~/lib/payments/config";
import { createIntention, unifiedCheckoutUrl } from "~/lib/payments/paymob";
import type { BookingRow } from "~/lib/supabase/database.types";
import { createServiceClient } from "~/lib/supabase/service";

/**
 * Booking + payment actions (guest checkout). Like the admin actions, these never call redirect():
 * they return a URL and the client navigates to Paymob itself.
 *
 * The amount is ALWAYS read from the database (trips.price_egp, copied to the booking); nothing the
 * browser sends can change it.
 */

export type CheckoutResult =
  | { status: "redirect"; url: string; bookingId: string }
  | { status: "error"; message: string; fieldErrors?: Record<string, string>; bookingId?: string };

const fail = (message: string, fieldErrors?: Record<string, string>): CheckoutResult => ({
  status: "error",
  message,
  fieldErrors,
});

const UNAVAILABLE = "Online payment isn't available right now. Please contact us to book.";
const GENERIC = "We couldn't start the payment. Please try again in a moment.";

const bookingSchema = z.object({
  tripId: z.string().refine(isUuid, "Unknown trip."),
  name: z.string().trim().min(2, "Enter your full name.").max(80, "Use at most 80 characters."),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address.")),
  phone: z
    .string()
    .transform((v) => v.replace(/[\s()-]/g, ""))
    .pipe(z.string().regex(/^\+?[0-9]{8,15}$/, "Enter a valid mobile number, e.g. 01012345678.")),
});

/** Step 1: create a booking for a trip, then start the Paymob checkout for it. */
export async function createBookingAndCheckout(formData: FormData): Promise<CheckoutResult> {
  const config = getPaymentsConfig();
  if (!config) return fail(UNAVAILABLE);

  const parsed = bookingSchema.safeParse({
    tripId: formData.get("tripId"),
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return fail("Check the highlighted fields.", fieldErrors);
  }
  const input = parsed.data;
  const db = createServiceClient(config);

  try {
    const trip = await getBookableTrip(db, input.tripId);
    if (!trip) return fail("This trip can no longer be booked online.");

    const token = newAccessToken();
    const { data: booking, error } = await db
      .from("bookings")
      .insert({
        trip_id: trip.id,
        customer_name: input.name,
        customer_email: input.email,
        customer_phone: input.phone,
        amount_cents: trip.price_egp * 100, // price from the database, never from the form
        access_token_hash: hashToken(token),
      })
      .select("*")
      .single();
    if (error) throw error;

    await setBookingCookie(booking.id, token);
    return await startCheckout(config, db, booking, trip.title);
  } catch (error) {
    console.error("[booking] create failed:", error);
    return fail(GENERIC);
  }
}

/** Step 2 (retry / pay later): pay an existing booking that belongs to this browser. */
export async function payExistingBooking(bookingId: string): Promise<CheckoutResult> {
  const config = getPaymentsConfig();
  if (!config) return fail(UNAVAILABLE);
  if (!isUuid(bookingId)) return fail("Booking not found.");

  const db = createServiceClient(config);
  try {
    const owned = await getOwnedBooking(db, bookingId);
    // Same answer for "doesn't exist" and "not yours".
    if (!owned) return fail("We couldn't find this booking on this device. Please contact us.");

    const { booking, trip, latestPayment } = owned;
    if (booking.status === "paid") return fail("This booking is already paid.");
    if (booking.status === "cancelled") return fail("This booking was cancelled. Please contact us.");

    // Resume a checkout opened in the last 45 minutes rather than creating a second one that could also be paid.
    const openSecret = reusableCheckout(latestPayment);
    if (openSecret) return { status: "redirect", url: unifiedCheckoutUrl(config, openSecret), bookingId: booking.id };

    return await startCheckout(config, db, booking, trip?.title ?? "Tripit trip");
  } catch (error) {
    console.error("[booking] pay failed:", error);
    return fail(GENERIC);
  }
}

async function startCheckout(
  config: PaymentsConfig,
  db: ReturnType<typeof createServiceClient>,
  booking: BookingRow,
  tripTitle: string,
): Promise<CheckoutResult> {
  const reference = newPaymentReference();
  const { data: payment, error } = await db
    .from("payments")
    .insert({ booking_id: booking.id, reference, amount_cents: booking.amount_cents, currency: booking.currency })
    .select("id")
    .single();
  if (error) throw error;

  try {
    const intention = await createIntention(config, {
      reference,
      amountCents: booking.amount_cents,
      currency: booking.currency,
      itemName: tripTitle,
      customer: { name: booking.customer_name, email: booking.customer_email, phone: booking.customer_phone },
      notificationUrl: webhookUrl(config),
      redirectionUrl: bookingUrl(config, booking.id),
    });

    const { error: updateError } = await db
      .from("payments")
      .update({ paymob_intention_id: intention.id, paymob_client_secret: intention.clientSecret })
      .eq("id", payment.id);
    if (updateError) throw updateError;

    return { status: "redirect", url: unifiedCheckoutUrl(config, intention.clientSecret), bookingId: booking.id };
  } catch (error) {
    // The attempt never reached Paymob's page: close it so it isn't mistaken for an open checkout.
    await db
      .from("payments")
      .update({ status: "failed", failure_reason: "Could not create Paymob intention", processed_at: new Date().toISOString() })
      .eq("id", payment.id)
      .eq("status", "pending");
    console.error("[booking] checkout start failed:", error);
    // The booking exists; tell the client so it can offer "view booking / try again".
    return { status: "error", message: GENERIC, bookingId: booking.id };
  }
}

"use server";

import { payBookingCheckout, type CheckoutResult } from "~/lib/payments/checkout";

export type { CheckoutResult };

/**
 * "Pay now" / "Try again" on an existing booking. It only reads the booking cookie (never sets one), so the
 * response carries no re-rendered page. New bookings go through POST /api/bookings, which sets the cookie.
 */
export async function payExistingBooking(bookingId: string): Promise<CheckoutResult> {
  return payBookingCheckout(bookingId);
}

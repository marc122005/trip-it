import "server-only";

import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

import { todayInCairo } from "~/lib/content/format";
import type { BookingRow, PaymentRow, TripRow } from "~/lib/supabase/database.types";
import { createServiceClient } from "~/lib/supabase/service";

import type { PaymentsConfig } from "./config";

/**
 * Guest-checkout bookings. Ownership = holding the booking's random access token, which lives only in an
 * HttpOnly cookie on the customer's browser; the database keeps its SHA-256 hash.
 */

type Db = ReturnType<typeof createServiceClient>;

const COOKIE_PREFIX = "tripit_booking_";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 90; // 90 days
/** Paymob client secrets expire after an hour; reuse an open checkout only well inside that window. */
const CHECKOUT_REUSE_MS = 45 * 60 * 1000;

export const isUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

export const newAccessToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token, "utf8").digest("hex");
export const newPaymentReference = () => `TRIPIT-${randomUUID()}`;

function tokenMatches(token: string | undefined, storedHash: string) {
  if (!token) return false;
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function setBookingCookie(bookingId: string, token: string) {
  (await cookies()).set(`${COOKIE_PREFIX}${bookingId}`, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Lax: still sent when Paymob redirects the customer back (a top-level GET navigation).
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

async function bookingCookie(bookingId: string) {
  return (await cookies()).get(`${COOKIE_PREFIX}${bookingId}`)?.value;
}

export type BookableTrip = Pick<TripRow, "id" | "title" | "start_date" | "end_date" | "price_egp" | "image_url" | "image_alt">;

/** A trip can be booked online if it is active, has not started (Cairo time) and has a price. */
export async function getBookableTrip(db: Db, tripId: string): Promise<BookableTrip | null> {
  if (!isUuid(tripId)) return null;
  const { data, error } = await db
    .from("trips")
    .select("id, title, start_date, end_date, price_egp, image_url, image_alt")
    .eq("id", tripId)
    .eq("is_active", true)
    .gt("start_date", todayInCairo())
    .maybeSingle();
  if (error) throw error;
  if (!data || data.price_egp <= 0) return null;
  return data;
}

export type OwnedBooking = {
  booking: BookingRow;
  trip: Pick<TripRow, "id" | "title" | "start_date" | "end_date"> | null;
  latestPayment: PaymentRow | null;
};

/**
 * Loads a booking only if this browser holds its access token. Returns null for unknown ids and for
 * wrong/missing tokens alike, so a stranger can't tell whether a booking id exists.
 */
export async function getOwnedBooking(db: Db, bookingId: string): Promise<OwnedBooking | null> {
  if (!isUuid(bookingId)) return null;
  const token = await bookingCookie(bookingId);
  if (!token) return null;

  const { data: booking, error } = await db.from("bookings").select("*").eq("id", bookingId).maybeSingle();
  if (error) throw error;
  if (!booking || !tokenMatches(token, booking.access_token_hash)) return null;

  const [{ data: trip, error: tripError }, { data: payments, error: payError }] = await Promise.all([
    db.from("trips").select("id, title, start_date, end_date").eq("id", booking.trip_id).maybeSingle(),
    db.from("payments").select("*").eq("booking_id", booking.id).order("created_at", { ascending: false }).limit(1),
  ]);
  if (tripError) throw tripError;
  if (payError) throw payError;

  return { booking, trip, latestPayment: payments?.[0] ?? null };
}

/** An open checkout from the last 45 minutes that can be resumed instead of starting a second one. */
export function reusableCheckout(payment: PaymentRow | null): string | null {
  if (!payment || payment.status !== "pending" || !payment.paymob_client_secret) return null;
  const age = Date.now() - new Date(payment.created_at).getTime();
  return age >= 0 && age < CHECKOUT_REUSE_MS ? payment.paymob_client_secret : null;
}

export const bookingUrl = (config: PaymentsConfig, bookingId: string) => `${config.appUrl}/booking/${bookingId}`;
export const webhookUrl = (config: PaymentsConfig) => `${config.appUrl}/api/paymob/webhook`;

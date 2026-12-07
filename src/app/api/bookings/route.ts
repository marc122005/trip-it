import { NextResponse, type NextRequest } from "next/server";

import { createBookingCheckout, type CheckoutResult } from "~/lib/payments/checkout";

/**
 * POST /api/bookings: create a booking and start the Paymob checkout. Returns JSON (CheckoutResult).
 *
 * This is a Route Handler, not a Server Action, on purpose: it sets the booking's HttpOnly cookie, and a
 * Server Action that sets a cookie makes Next.js send a re-rendered page with its response, which can
 * break the hand-off to Paymob on mobile browsers (see the note in src/app/admin/actions.ts).
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Same-origin only (the protection Server Actions get automatically). */
function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

const json = (result: CheckoutResult, status = 200) =>
  NextResponse.json(result, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return json({ status: "error", message: "Request blocked." }, 403);

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return json({ status: "error", message: "Invalid request." }, 400);
  }

  // The booking cookie is set through next/headers cookies() inside, and is sent with this response.
  return json(await createBookingCheckout(formData));
}

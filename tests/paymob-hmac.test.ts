// Run: node --experimental-strip-types --test tests/   (Node 22.6+)
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";

import { computeTransactionHmac, transactionHmacString, verifyTransactionHmac } from "../src/lib/payments/hmac.ts";

const SECRET = "test_hmac_secret";

// Shape of a Paymob "Transaction Processed" callback obj (trimmed to the signed fields + a few extras).
const obj = {
  id: 192036465,
  pending: false,
  amount_cents: 1250000,
  success: true,
  is_auth: false,
  is_capture: false,
  is_standalone_payment: true,
  is_voided: false,
  is_refunded: false,
  is_3d_secure: true,
  integration_id: 4567,
  has_parent_transaction: false,
  order: { id: 217503754, merchant_order_id: "TRIPIT-0b8c9a3e-1111-4c2d-9a7b-123456789abc" },
  created_at: "2026-12-07T19:40:12.123456",
  currency: "EGP",
  source_data: { pan: "2346", type: "card", sub_type: "MasterCard" },
  error_occured: false,
  owner: 302852,
  data: { message: "Approved" },
};

test("concatenates the 20 fields in Paymob's order, booleans lowercase", () => {
  assert.equal(
    transactionHmacString(obj),
    "12500002026-12-07T19:40:12.123456EGPfalsefalse1920364654567truefalsefalsefalsetruefalse217503754302852false2346MasterCardcardtrue",
  );
});

test("null / missing values are signed as empty strings", () => {
  const wallet = { ...obj, source_data: { pan: null, type: "wallet", sub_type: "wallet" } };
  assert.match(transactionHmacString(wallet), /217503754302852falsewalletwallettrue$/);
});

test("valid signature passes (also uppercase hex)", () => {
  const hmac = createHmac("sha512", SECRET).update(transactionHmacString(obj)).digest("hex");
  assert.equal(computeTransactionHmac(obj, SECRET), hmac);
  assert.equal(verifyTransactionHmac(obj, hmac, SECRET), true);
  assert.equal(verifyTransactionHmac(obj, hmac.toUpperCase(), SECRET), true);
});

test("invalid signatures are rejected", () => {
  const hmac = computeTransactionHmac(obj, SECRET);
  assert.equal(verifyTransactionHmac(obj, hmac, "wrong-secret"), false, "wrong secret");
  assert.equal(verifyTransactionHmac({ ...obj, amount_cents: 100 }, hmac, SECRET), false, "tampered amount");
  assert.equal(verifyTransactionHmac({ ...obj, success: false }, hmac, SECRET), false, "tampered success");
  assert.equal(
    verifyTransactionHmac({ ...obj, order: { ...obj.order, id: 1 } }, hmac, SECRET),
    false,
    "tampered order",
  );
  assert.equal(verifyTransactionHmac(obj, null, SECRET), false, "missing");
  assert.equal(verifyTransactionHmac(obj, "abc", SECRET), false, "short");
  assert.equal(verifyTransactionHmac(obj, "z".repeat(128), SECRET), false, "not hex");
  assert.equal(verifyTransactionHmac(obj, hmac, ""), false, "no secret configured");
});

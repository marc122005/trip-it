import "server-only";

import { z } from "zod";

import { isAllowedMediaUrl } from "~/lib/storage";

import { fieldsForRow, type Field, type Resource } from "./resources";

/** Same rules as public.is_safe_link() in the migration. */
const SAFE_LINK = /^(#[A-Za-z0-9_-]+|\/[^/\\]|\/$|https:\/\/[^\s]+$)/;
const HTTPS_URL = /^https:\/\/[^\s]+$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const optionalText = (max: number, emptyAsBlank = false) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .transform((v) => (v === "" && !emptyAsBlank ? null : v));

const requiredText = (max: number) =>
  z.string().trim().min(1, "Required.").max(max, `Use at most ${max} characters.`);

function fieldSchema(field: Field): z.ZodType {
  const req = Boolean(field.required);
  switch (field.type) {
    case "text":
    case "textarea":
      return req ? requiredText(field.maxLength) : optionalText(field.maxLength, field.emptyAsBlank);
    case "number": {
      const n = z.coerce
        .number({ error: "Enter a number." })
        .int("Use a whole number.")
        .min(field.min ?? Number.MIN_SAFE_INTEGER, `Must be at least ${field.min}.`)
        .max(field.max ?? Number.MAX_SAFE_INTEGER, `Must be at most ${field.max}.`);
      return z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), req ? n : n.optional().nullable());
    }
    case "date": {
      const d = z
        .string()
        .regex(ISO_DATE, "Enter a date.")
        .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime()), "Enter a valid date.");
      return req ? d : z.preprocess((v) => (v === "" ? null : v), d.nullable());
    }
    case "checkbox":
      return z.boolean();
    case "select":
      return z.enum(field.options.map((o) => o.value) as [string, ...string[]], { error: "Choose an option." });
    case "link": {
      const s = z.string().trim().regex(SAFE_LINK, "Use #section, a /path or an https:// link.");
      return req ? s : z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), s.nullable());
    }
    case "url": {
      const s = z.string().trim().regex(HTTPS_URL, "Use a full https:// link.");
      return req ? s : z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), s.nullable());
    }
    case "media": {
      const s = z
        .string()
        .trim()
        .refine((v) => isAllowedMediaUrl(v, field.kind), "Upload the file again: this location is not allowed.");
      return req
        ? z.preprocess((v) => (v === "" ? undefined : v), s.optional()).refine((v) => v !== undefined, "Upload a file.")
        : z.preprocess((v) => (v === "" ? null : v), s.nullable());
    }
    case "media-list":
      return z
        .array(z.string().trim().refine((v) => isAllowedMediaUrl(v, field.kind), "Invalid image."))
        .max(field.max, `Add at most ${field.max}.`);
  }
}

function readField(field: Field, form: FormData): unknown {
  switch (field.type) {
    case "checkbox":
      return form.get(field.name) === "on";
    case "media-list":
      return form.getAll(field.name).filter((v): v is string => typeof v === "string" && v !== "");
    default: {
      const v = form.get(field.name);
      return typeof v === "string" ? v : "";
    }
  }
}

/** Cross-field rules that mirror the table constraints, so the editor sees a field-level message. */
function crossFieldRules(resource: Resource, values: Record<string, unknown>, errors: Record<string, string>) {
  if (resource.key === "trips") {
    const { start_date, end_date } = values as { start_date?: string; end_date?: string };
    if (start_date && end_date && end_date < start_date) errors.end_date = "Must be on or after the start date.";
  }
  if (resource.key === "gallery") {
    if (values.duration && !/^\d{1,2}:[0-5]\d$/.test(String(values.duration))) errors.duration = "Use m:ss, e.g. 0:38.";
    if (values.kind === "film") {
      if (!values.duration) errors.duration = "Films need a duration.";
      if (!values.link_url) errors.link_url = "Films need a link.";
    }
  }
  if (resource.key === "destinations" && typeof values.slug === "string" && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(values.slug)) {
    errors.slug = "Use lowercase letters, numbers and single dashes.";
  }
}

export type ValidationResult =
  | { ok: true; values: Record<string, unknown> }
  | { ok: false; fieldErrors: Record<string, string> };

/** Validates a submitted admin form on the server. Only fields that apply to this row are read. */
export function validateForm(resource: Resource, rowId: string | null, form: FormData): ValidationResult {
  const fields = fieldsForRow(resource, rowId);
  const values: Record<string, unknown> = {};
  const fieldErrors: Record<string, string> = {};

  for (const field of fields) {
    const parsed = fieldSchema(field).safeParse(readField(field, form));
    if (parsed.success) values[field.name] = parsed.data;
    else fieldErrors[field.name] = parsed.error.issues[0]?.message ?? "Invalid value.";
  }

  crossFieldRules(resource, values, fieldErrors);

  return Object.keys(fieldErrors).length > 0 ? { ok: false, fieldErrors } : { ok: true, values };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Checks the row id sent by the client matches the resource (no arbitrary filters reach the database). */
export function isValidRowId(resource: Resource, id: string) {
  switch (resource.mode) {
    case "singleton":
      return id === "1";
    case "fixed":
      return Boolean(resource.rows && Object.hasOwn(resource.rows, id));
    case "collection":
      return UUID.test(id);
  }
}

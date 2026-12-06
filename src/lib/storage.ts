/**
 * Storage buckets and upload rules. Shared by the browser uploader and the server-side validation.
 * The same limits are enforced by the buckets themselves (supabase/migrations/*_storage.sql).
 */

import { supabaseEnv } from "~/lib/supabase/env";

export const BUCKETS = {
  images: {
    id: "site-images",
    /** Largest file stored in the bucket. */
    maxBytes: 5 * 1024 * 1024,
    /** Largest file an editor may pick: bigger photos are resized in the browser before upload. */
    maxInputBytes: 25 * 1024 * 1024,
    types: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    accept: "image/jpeg,image/png,image/webp,image/avif",
    label: "JPG, PNG, WebP or AVIF, up to 25 MB (large photos are resized automatically)",
  },
  videos: {
    id: "site-videos",
    maxBytes: 50 * 1024 * 1024,
    maxInputBytes: 50 * 1024 * 1024,
    types: ["video/mp4", "video/webm"],
    accept: "video/mp4,video/webm",
    label: "MP4 or WebM, up to 50 MB",
  },
} as const;

export type BucketKind = keyof typeof BUCKETS;

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

/** Checks a file the editor picked, before any processing. */
export function validateSelection(kind: BucketKind, file: { type: string; size: number }): string | null {
  const b = BUCKETS[kind];
  if (!(b.types as readonly string[]).includes(file.type)) return `Unsupported file type. Use ${b.label}.`;
  if (file.size > b.maxInputBytes) return `File is too large. Use ${b.label}.`;
  if (file.size === 0) return "File is empty.";
  return null;
}

/** Checks the file that will actually be stored (same limits as the bucket). */
export function validateFile(kind: BucketKind, file: { type: string; size: number }): string | null {
  const b = BUCKETS[kind];
  if (!(b.types as readonly string[]).includes(file.type)) return `Unsupported file type. Use ${b.label}.`;
  if (file.size > b.maxBytes) {
    const mb = Math.round(b.maxBytes / 1024 / 1024);
    return kind === "images"
      ? `This photo is still over ${mb} MB after resizing. Try a smaller or less detailed image.`
      : `File is too large. Use ${b.label}.`;
  }
  if (file.size === 0) return "File is empty.";
  return null;
}

export function objectPathFor(folder: string, mime: string) {
  const ext = EXT[mime] ?? "bin";
  return `${folder}/${crypto.randomUUID()}.${ext}`;
}

export function publicUrlPrefix(kind: BucketKind) {
  if (!supabaseEnv) return null;
  return `${supabaseEnv.url}/storage/v1/object/public/${BUCKETS[kind].id}/`;
}

/** If `url` points at an object in one of our buckets, returns its bucket and path; otherwise null. */
export function parseStorageUrl(url: string | null | undefined): { kind: BucketKind; bucket: string; path: string } | null {
  if (!url) return null;
  for (const kind of Object.keys(BUCKETS) as BucketKind[]) {
    const prefix = publicUrlPrefix(kind);
    if (prefix && url.startsWith(prefix)) {
      const path = decodeURIComponent(url.slice(prefix.length));
      if (path && !path.includes("..")) return { kind, bucket: BUCKETS[kind].id, path };
    }
  }
  return null;
}

/** Media URLs the server accepts: our own bucket URLs, or files shipped in /public (the seed content). */
export function isAllowedMediaUrl(url: string, kind: BucketKind) {
  // Site-relative path like /photos/hero.jpg (a second leading "/" would be a protocol-relative external URL).
  if (/^\/[A-Za-z0-9._-][A-Za-z0-9._/-]*$/.test(url) && !url.includes("..")) return true;
  return parseStorageUrl(url)?.kind === kind;
}

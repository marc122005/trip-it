"use client";

import { createClient } from "~/lib/supabase/client";
import { requireSupabaseEnv } from "~/lib/supabase/env";
import { BUCKETS, objectPathFor, publicUrlPrefix, validateFile, type BucketKind } from "~/lib/storage";

export class UploadError extends Error {}

/**
 * Uploads a file straight from the browser to Supabase Storage as the signed-in admin.
 * Uses XMLHttpRequest against the Storage REST endpoint because fetch (and supabase-js) cannot report
 * upload progress. Storage policies only accept the request if the user is an admin (private.is_admin()).
 */
export async function uploadFile(options: {
  kind: BucketKind;
  folder: string;
  file: File;
  onProgress: (fraction: number) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const { kind, folder, file, onProgress, signal } = options;

  const invalid = validateFile(kind, file);
  if (invalid) throw new UploadError(invalid);

  const { url, key } = requireSupabaseEnv();
  const {
    data: { session },
  } = await createClient().auth.getSession();
  if (!session) throw new UploadError("Your session has ended. Sign in again to upload.");

  const bucket = BUCKETS[kind].id;
  const path = objectPathFor(folder, file.type);
  const endpoint = `${url}/storage/v1/object/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);
    xhr.setRequestHeader("Authorization", `Bearer ${session.access_token}`);
    xhr.setRequestHeader("apikey", key);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.setRequestHeader("x-upsert", "false");
    // Every upload gets a new random name, so files can be cached for a long time.
    xhr.setRequestHeader("cache-control", "31536000");

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(1);
        resolve();
        return;
      }
      reject(new UploadError(describeStorageError(xhr.status, xhr.responseText)));
    };
    xhr.onerror = () => reject(new UploadError("Network error. Check your connection and try again."));
    xhr.onabort = () => reject(new UploadError("Upload cancelled."));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });

    xhr.send(file);
  });

  return `${publicUrlPrefix(kind)}${path}`;
}

function describeStorageError(status: number, body: string) {
  let message = "";
  try {
    const parsed = JSON.parse(body) as { message?: string; error?: string };
    message = parsed.message ?? parsed.error ?? "";
  } catch {
    // not JSON
  }
  if (status === 413 || /size/i.test(message)) return "The file is larger than the bucket allows.";
  if (status === 415 || /mime|type/i.test(message)) return "This file type is not allowed.";
  if (status === 401 || status === 403 || /row-level security|unauthori[sz]ed/i.test(message))
    return "Not allowed to upload. Make sure you are signed in as an admin.";
  return `Upload failed (${status || "network"}). ${message}`.trim();
}

/** Longest edge of an uploaded photo. Plenty for full-width hero images on large screens. */
const MAX_EDGE = 2400;
/** Photos already this small (and within MAX_EDGE) are uploaded untouched. */
const SMALL_ENOUGH = 1.5 * 1024 * 1024;
const QUALITY = 0.85;

export type PreparedImage = {
  file: File;
  width: number;
  height: number;
  /** Original size in bytes, when the photo was resized/re-encoded. */
  originalBytes?: number;
};

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));
}

/**
 * Makes a photo web-ready in the browser before it is uploaded: scales it down to at most 2400 px on the
 * long edge and re-encodes it as WebP (JPEG where WebP encoding isn't supported). This turns 5-12 MB phone
 * photos into a few hundred KB, speeds up uploads, and strips EXIF metadata such as GPS location.
 * Small images, and PNGs that would lose transparency, are left as they are. Returns null if the browser
 * cannot read the image.
 */
export async function prepareImage(file: File): Promise<PreparedImage | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return null;
  }

  try {
    const { width, height } = bitmap;
    const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
    if (scale === 1 && file.size <= SMALL_ENOUGH) return { file, width, height };

    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { file, width, height };
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, w, h);

    let blob = await canvasToBlob(canvas, "image/webp");
    // Browsers without WebP encoding return PNG instead; fall back to JPEG unless transparency matters.
    if (!blob || blob.type !== "image/webp") {
      if (file.type === "image/png") return { file, width, height };
      blob = await canvasToBlob(canvas, "image/jpeg");
    }
    if (!blob) return { file, width, height };

    // Keep the original if re-encoding didn't help and it was already within the size limits.
    if (blob.size >= file.size && scale === 1) return { file, width, height };

    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    const name = `${file.name.replace(/\.[^.]+$/, "")}.${ext}`;
    return { file: new File([blob], name, { type: blob.type }), width: w, height: h, originalBytes: file.size };
  } finally {
    bitmap.close();
  }
}

export function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

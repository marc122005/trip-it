"use client";

import { CheckCircle2, ImagePlus, Loader2, Plus, Trash2, TriangleAlert, Upload, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";

import { discardUploads } from "~/app/admin/actions";
import { Button } from "~/components/ui/button";
import type { Field } from "~/lib/admin/resources";
import { formatBytes, prepareImage, UploadError, uploadFile } from "~/lib/admin/upload";
import { BUCKETS, validateFile, validateSelection, type BucketKind } from "~/lib/storage";
import { cn } from "~/lib/utils";

import { useUploadTracker } from "./upload-context";

type UploadState =
  | { status: "idle" }
  | { status: "preparing"; name: string }
  | { status: "uploading"; progress: number; name: string }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

/**
 * Upload one file with real progress. Shared by the single and multi-file fields.
 * Tracks "fresh" uploads (not yet saved) so they can be removed from Storage if replaced before saving.
 */
function useUploader(kind: BucketKind, folder: string) {
  const tracker = useUploadTracker();
  const [state, setState] = useState<UploadState>({ status: "idle" });
  const fresh = useRef(new Set<string>());
  const abort = useRef<AbortController | null>(null);

  // After a successful save, fresh uploads are in use: never discard them from here.
  useEffect(() => {
    fresh.current.clear();
  }, [tracker.savedVersion]);

  // Leaving the form: cancel an in-flight upload and delete uploads that were never saved.
  useEffect(() => {
    const pending = fresh.current;
    return () => {
      abort.current?.abort();
      const unsaved = [...pending];
      pending.clear();
      if (unsaved.length > 0) void discardUploads(unsaved).catch(() => {});
    };
  }, []);

  async function upload(picked: File) {
    const invalid = validateSelection(kind, picked);
    if (invalid) {
      setState({ status: "error", message: invalid });
      return null;
    }

    const controller = new AbortController();
    abort.current = controller;
    tracker.begin();
    try {
      // Photos: resize/compress in the browser first (also gives the pixel size gallery tiles need).
      let file = picked;
      let size: { width: number; height: number } | null = null;
      let note = "";
      if (kind === "images") {
        setState({ status: "preparing", name: picked.name });
        const prepared = await prepareImage(picked);
        if (!prepared) {
          setState({ status: "error", message: "Could not read this image. Try another file." });
          return null;
        }
        file = prepared.file;
        size = { width: prepared.width, height: prepared.height };
        if (prepared.originalBytes) note = ` (Resized ${formatBytes(prepared.originalBytes)} → ${formatBytes(file.size)})`;
      }
      const tooBig = validateFile(kind, file);
      if (tooBig) {
        setState({ status: "error", message: tooBig });
        return null;
      }
      if (controller.signal.aborted) throw new UploadError("Upload cancelled.");

      setState({ status: "uploading", progress: 0, name: picked.name });
      const url = await uploadFile({
        kind,
        folder,
        file,
        signal: controller.signal,
        onProgress: (p) => setState({ status: "uploading", progress: p, name: picked.name }),
      });
      fresh.current.add(url);
      tracker.addUnsaved(url);
      tracker.markDirty();
      setState({ status: "success", message: `Uploaded. Save to publish it.${note}` });
      return { url, size };
    } catch (error) {
      setState({ status: "error", message: error instanceof Error ? error.message : "Upload failed." });
      return null;
    } finally {
      tracker.end();
      abort.current = null;
    }
  }

  /** Remove a fresh (never saved) upload from Storage. Saved files are cleaned up by the save action. */
  function discard(url: string) {
    tracker.markDirty();
    tracker.removeUnsaved(url);
    if (fresh.current.delete(url)) void discardUploads([url]).catch(() => {});
  }

  return { state, upload, discard, cancel: () => abort.current?.abort() };
}

function UploadStatus({ state, onCancel }: { state: UploadState; onCancel: () => void }) {
  if (state.status === "idle") return null;
  if (state.status === "preparing") {
    return (
      <p role="status" aria-live="polite" className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 shrink-0 motion-safe:animate-spin" />
        Optimizing {state.name}…
      </p>
    );
  }
  if (state.status === "uploading") {
    const pct = Math.round(state.progress * 100);
    return (
      <div className="mt-3" role="status" aria-live="polite">
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Loader2 className="size-3.5 shrink-0 motion-safe:animate-spin" />
            <span className="truncate">Uploading {state.name}</span>
          </span>
          <span className="flex items-center gap-2 tabular-nums">
            {pct}%
            <button type="button" onClick={onCancel} className="rounded-full p-0.5 hover:bg-white/10" aria-label="Cancel upload">
              <X className="size-3.5" />
            </button>
          </span>
        </div>
        <div
          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Upload progress"
        >
          <div className="h-full bg-primary transition-[width] duration-150" style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  }
  const ok = state.status === "success";
  return (
    <p
      role={ok ? "status" : "alert"}
      className={cn("mt-3 inline-flex items-center gap-1.5 text-xs", ok ? "text-success" : "text-destructive")}
    >
      {ok ? <CheckCircle2 className="size-3.5" /> : <TriangleAlert className="size-3.5" />}
      {state.message}
    </p>
  );
}

function Preview({ url, kind, className }: { url: string; kind: BucketKind; className?: string }) {
  if (kind === "videos") {
    return <video src={url} className={cn("size-full object-cover", className)} muted loop playsInline controls preload="metadata" />;
  }
  return <Image src={url} alt="" fill sizes="320px" className={cn("object-cover", className)} />;
}

type MediaFieldProps = {
  field: Extract<Field, { type: "media" }>;
  defaultValue: string | null;
  defaultSize?: { width: number; height: number } | null;
  describedBy?: string;
  invalid?: boolean;
};

/** Single image/video: hidden input carries the URL; width/height inputs too when the field needs them. */
export function MediaField({ field, defaultValue, defaultSize, describedBy, invalid }: MediaFieldProps) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [size, setSize] = useState(defaultSize ?? null);
  const { state, upload, discard, cancel } = useUploader(field.kind, field.folder);
  const fileInput = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const busy = state.status === "uploading" || state.status === "preparing";
  const bucket = BUCKETS[field.kind];

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const result = await upload(file);
    if (!result) return;
    if (url) discard(url);
    setUrl(result.url);
    if (result.size) setSize(result.size);
  }

  function remove() {
    if (url) discard(url);
    setUrl("");
  }

  return (
    <div>
      <input type="hidden" name={field.name} value={url} />
      {field.dimensions && (
        <>
          <input type="hidden" name={field.dimensions.width} value={size?.width ?? ""} />
          <input type="hidden" name={field.dimensions.height} value={size?.height ?? ""} />
        </>
      )}

      <div
        className={cn(
          "flex flex-col gap-4 rounded-2xl border border-dashed border-input p-3 sm:flex-row sm:items-center",
          invalid && "border-destructive",
        )}
      >
        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:w-48">
          {url ? (
            <Preview url={url} kind={field.kind} />
          ) : (
            <div className="grid size-full place-items-center text-muted-foreground">
              <ImagePlus className="size-6" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">{bucket.label}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              ref={fileInput}
              id={inputId}
              type="file"
              accept={bucket.accept}
              className="sr-only"
              onChange={onChange}
              disabled={busy}
              aria-describedby={describedBy}
            />
            <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => fileInput.current?.click()}>
              <Upload /> {url ? "Replace" : "Upload"}
            </Button>
            {url && !field.required && (
              <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={remove}>
                <Trash2 /> Remove
              </Button>
            )}
          </div>
          <UploadStatus state={state} onCancel={cancel} />
        </div>
      </div>
    </div>
  );
}

type MediaListFieldProps = {
  field: Extract<Field, { type: "media-list" }>;
  defaultValue: string[];
  describedBy?: string;
};

/** Several images (e.g. the round photos in a heading). Each URL is submitted as a repeated form value. */
export function MediaListField({ field, defaultValue, describedBy }: MediaListFieldProps) {
  const [urls, setUrls] = useState(defaultValue);
  const { state, upload, discard, cancel } = useUploader(field.kind, field.folder);
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = state.status === "uploading" || state.status === "preparing";

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const result = await upload(file);
    if (result) setUrls((u) => [...u, result.url].slice(0, field.max));
  }

  function remove(i: number) {
    const url = urls[i];
    if (url) discard(url);
    setUrls((u) => u.filter((_, j) => j !== i));
  }

  return (
    <div className="rounded-2xl border border-dashed border-input p-3">
      <ol className="flex flex-wrap gap-3">
        {urls.map((url, i) => (
          <li key={url} className="relative">
            <input type="hidden" name={field.name} value={url} />
            <div className="relative h-16 w-28 overflow-hidden rounded-full bg-muted">
              <Preview url={url} kind={field.kind} />
            </div>
            <span className="absolute -top-1.5 -left-1.5 grid size-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {i + 1}
            </span>
            <button
              type="button"
              onClick={() => remove(i)}
              disabled={busy}
              className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-background ring-1 ring-white/15 hover:bg-accent"
              aria-label={`Remove photo ${i + 1}`}
            >
              <X className="size-3.5" />
            </button>
          </li>
        ))}
        {urls.length < field.max && (
          <li>
            <input
              ref={fileInput}
              type="file"
              accept={BUCKETS[field.kind].accept}
              className="sr-only"
              onChange={onChange}
              disabled={busy}
              aria-describedby={describedBy}
              aria-label={`Add ${field.label.toLowerCase()}`}
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={busy}
              className="grid h-16 w-28 place-items-center rounded-full border border-dashed border-input text-muted-foreground hover:bg-white/5 disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-1 text-xs font-semibold">
                <Plus className="size-3.5" /> Add
              </span>
            </button>
          </li>
        )}
      </ol>
      <UploadStatus state={state} onCancel={cancel} />
    </div>
  );
}

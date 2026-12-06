"use client";

import { CheckCircle2, Loader2, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { discardUploads, saveResource, type ActionResult } from "~/app/admin/actions";
import { Button } from "~/components/ui/button";
import { Input, Label, Select, Textarea } from "~/components/ui/input";
import { fieldsForRow, helpFor, RESOURCES, type Field, type ResourceKey } from "~/lib/admin/resources";
import { cn } from "~/lib/utils";

import { MediaField, MediaListField } from "./media-field";
import { UploadContext } from "./upload-context";

type Values = Record<string, unknown>;

type Props = {
  resourceKey: ResourceKey;
  /** Row id, or null to create a new row. */
  rowId: string | null;
  initial: Values;
};

const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");

/**
 * Generic editor for any admin resource. Inputs are uncontrolled, so whatever the editor typed stays in place
 * when a save fails. The server action re-validates everything; nothing here is trusted.
 */
export function AdminForm({ resourceKey, rowId, initial }: Props) {
  const resource = RESOURCES[resourceKey];
  const fields = fieldsForRow(resource, rowId);
  const isNew = rowId === null;

  // Saving is tracked with plain state (see onSubmit for why it is not a transition).
  const [saving, setSaving] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const pending = saving || createdId !== null;
  const [result, setResult] = useState<ActionResult | null>(null);
  const [uploads, setUploads] = useState(0);
  const [savedVersion, setSavedVersion] = useState(0);

  // Unsaved changes: anything typed, uploaded or removed since the last save.
  const [dirty, setDirty] = useState(false);
  const markDirty = useCallback(() => setDirty(true), []);

  // Uploads made in this form that are not saved yet (removed from Storage if the editor leaves).
  const unsaved = useRef(new Set<string>());
  const addUnsaved = useCallback((url: string) => void unsaved.current.add(url), []);
  const removeUnsaved = useCallback((url: string) => void unsaved.current.delete(url), []);

  const begin = useCallback(() => setUploads((n) => n + 1), []);
  const end = useCallback(() => setUploads((n) => Math.max(0, n - 1)), []);
  const tracker = useMemo(
    () => ({ begin, end, savedVersion, markDirty, addUnsaved, removeUnsaved }),
    [begin, end, savedVersion, markDirty, addUnsaved, removeUnsaved],
  );

  const discardUnsaved = useCallback(async () => {
    const urls = [...unsaved.current];
    unsaved.current.clear();
    if (urls.length === 0) return;
    // Don't hold the editor up for long if the network is slow; the files are only orphaned, not lost data.
    await Promise.race([discardUploads(urls).catch(() => {}), new Promise((r) => setTimeout(r, 2000))]);
  }, []);

  useLeaveGuard(dirty || uploads > 0, discardUnsaved);

  // After a create, load the list page. A full page load on purpose: in Next.js 15.5 a client-side
  // navigation started right after a Server Action intermittently never completes (fixed in Next.js 16,
  // vercel/next.js#95391). Switch to router.push() after upgrading.
  useEffect(() => {
    if (createdId !== null && !dirty) window.location.assign(`/admin/${resourceKey}?created=1`);
  }, [createdId, dirty, resourceKey]);

  const busy = pending || uploads > 0;
  const fieldErrors = result?.status === "error" ? (result.fieldErrors ?? {}) : {};

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return; // no double submits, and never save while a file is still uploading
    const formData = new FormData(e.currentTarget);
    setResult(null);
    setSaving(true);
    try {
      // The action is awaited outside a transition on purpose: wrapping it in an async startTransition
      // intermittently left the follow-up router update pending forever (Next.js 15.5 / React 19).
      const res = await saveResource(resourceKey, rowId, formData);
      setResult(res);
      if (res.status === "success") {
        unsaved.current.clear();
        setDirty(false);
        setSavedVersion((v) => v + 1);
        // Updates stay on the page (inputs keep what was typed); a new entry goes back to the list.
        if (isNew) setCreatedId(res.id ?? "");
      }
    } catch {
      setResult({ status: "error", message: "Network error: nothing was saved. Your changes are still here; try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <UploadContext.Provider value={tracker}>
      <form onSubmit={(e) => void onSubmit(e)} onInput={markDirty} onChange={markDirty} noValidate aria-busy={pending} className="space-y-6">
        {fields.map((field) =>
          field.type === "number" && field.hidden ? null : (
            <FieldRow
              key={field.name}
              field={field}
              help={helpFor(resource, rowId, field)}
              error={fieldErrors[field.name]}
              initial={initial}
            />
          ),
        )}

        <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-4 border-t border-white/10 bg-background/90 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
          <Button type="submit" size="lg" disabled={busy}>
            {pending && <Loader2 className="motion-safe:animate-spin" />}
            {createdId !== null ? "Opening…" : saving ? "Saving…" : uploads > 0 ? "Waiting for upload…" : isNew ? `Add ${resource.singular}` : "Save changes"}
          </Button>
          <FormStatus result={result} />
        </div>
      </form>
    </UploadContext.Provider>
  );
}

function FormStatus({ result }: { result: ActionResult | null }) {
  if (!result) return <span aria-live="polite" />;
  const ok = result.status === "success";
  return (
    <p
      role={ok ? "status" : "alert"}
      aria-live="polite"
      className={cn("inline-flex items-center gap-1.5 text-sm", ok ? "text-success" : "text-destructive")}
    >
      {ok ? <CheckCircle2 className="size-4" /> : <TriangleAlert className="size-4" />}
      {result.message}
    </p>
  );
}

function FieldRow({ field, help, error, initial }: { field: Field; help?: string; error?: string; initial: Values }) {
  const id = `f-${field.name}`;
  const helpId = help ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [helpId, errorId].filter(Boolean).join(" ") || undefined;
  const common = {
    id,
    name: field.name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    required: field.required,
  };
  const value = initial[field.name];

  let control: React.ReactNode;
  switch (field.type) {
    case "text":
      control = <Input {...common} type="text" maxLength={field.maxLength} placeholder={field.placeholder} defaultValue={str(value)} />;
      break;
    case "textarea":
      control = <Textarea {...common} maxLength={field.maxLength} rows={field.rows ?? 3} defaultValue={str(value)} />;
      break;
    case "number":
      control = <Input {...common} type="number" inputMode="numeric" min={field.min} max={field.max} step={1} defaultValue={str(value)} className="max-w-56" />;
      break;
    case "date":
      control = <Input {...common} type="date" defaultValue={str(value)} className="max-w-56" />;
      break;
    case "link":
    case "url":
      control = <Input {...common} type={field.type === "url" ? "url" : "text"} inputMode="url" placeholder={field.placeholder} defaultValue={str(value)} />;
      break;
    case "select":
      control = (
        <Select {...common} defaultValue={str(value) || field.options[0]?.value} className="max-w-72">
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      );
      break;
    case "checkbox":
      return (
        <div>
          <label className="inline-flex cursor-pointer items-center gap-3 text-sm font-semibold">
            <input
              {...common}
              type="checkbox"
              defaultChecked={value !== false}
              className="size-5 rounded accent-[var(--primary)]"
            />
            {field.label}
          </label>
          <Hint helpId={helpId} help={help} errorId={errorId} error={error} />
        </div>
      );
    case "media": {
      const dims = field.dimensions;
      const w = dims ? Number(initial[dims.width]) : NaN;
      const h = dims ? Number(initial[dims.height]) : NaN;
      control = (
        <MediaField
          field={field}
          defaultValue={typeof value === "string" ? value : null}
          defaultSize={w > 0 && h > 0 ? { width: w, height: h } : null}
          describedBy={describedBy}
          invalid={Boolean(error)}
        />
      );
      break;
    }
    case "media-list":
      control = <MediaListField field={field} defaultValue={Array.isArray(value) ? (value as string[]) : []} describedBy={describedBy} />;
      break;
  }

  const isGroup = field.type === "media" || field.type === "media-list";
  return (
    <div className="space-y-2">
      {isGroup ? (
        <p id={`${id}-label`} className="text-[13px] font-semibold">
          {field.label}
          {field.required && <span className="text-muted-foreground"> *</span>}
        </p>
      ) : (
        <Label htmlFor={id}>
          {field.label}
          {field.required && <span className="text-muted-foreground"> *</span>}
        </Label>
      )}
      {control}
      <Hint helpId={helpId} help={help} errorId={errorId} error={error} />
    </div>
  );
}

function Hint({ helpId, help, errorId, error }: { helpId?: string; help?: string; errorId?: string; error?: string }) {
  return (
    <>
      {help && (
        <p id={helpId} className="text-xs text-muted-foreground">
          {help}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </>
  );
}

const LEAVE_MESSAGE = "You have unsaved changes. Leave this page without saving?";

/**
 * While `active`, asks before the editor leaves the page: once for in-app links (with the editor's own
 * wording), and through the browser's standard prompt for reloads, closing the tab and typed URLs.
 */
function useLeaveGuard(active: boolean, beforeLeave: () => Promise<void>) {
  useEffect(() => {
    if (!active) return;

    let confirmedLeave = false;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (confirmedLeave) return; // already asked by the link handler below
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      e.preventDefault();
      e.stopPropagation(); // capture phase: runs before any link click handler
      if (!window.confirm(LEAVE_MESSAGE)) return;
      confirmedLeave = true;
      const href = link.href;
      void beforeLeave().finally(() => window.location.assign(href));
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active, beforeLeave]);
}

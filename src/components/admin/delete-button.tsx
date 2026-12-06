"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import { deleteResource } from "~/app/admin/actions";
import { Button } from "~/components/ui/button";

type Props = { resourceKey: string; id: string; label: string; className?: string; children: ReactNode };

/**
 * A list row with a two-step delete (no browser dialogs): first click asks, second click deletes.
 * The row removes itself as soon as the server confirms the delete, so the list is right immediately.
 */
export function DeletableRow({ resourceKey, id, label, className, children }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onDelete() {
    if (pending) return;
    setError(null);
    setPending(true);
    try {
      const res = await deleteResource(resourceKey, id);
      if (res.status === "error") {
        setError(res.message);
        setConfirming(false);
        return;
      }
      // Remove the row from the list right away; the page loads fresh data on the next visit.
      setDeleted(true);
    } catch {
      setError("Network error: nothing was deleted.");
      setConfirming(false);
    } finally {
      setPending(false);
    }
  }

  if (deleted) return null;

  return (
    <li className={className}>
      {children}
      {confirming ? (
        <div className="flex items-center gap-1.5" role="group" aria-label={`Confirm deleting ${label}`}>
          <Button
            type="button"
            size="sm"
            disabled={pending}
            onClick={() => void onDelete()}
            className="bg-destructive text-background hover:bg-destructive/90"
          >
            {pending ? <Loader2 className="motion-safe:animate-spin" /> : <Trash2 />}
            {pending ? "Deleting…" : "Delete"}
          </Button>
          <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => setConfirming(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-end gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(true)} aria-label={`Delete ${label}`}>
            <Trash2 />
          </Button>
          {error && (
            <p role="alert" className="max-w-48 text-right text-xs text-destructive">
              {error}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

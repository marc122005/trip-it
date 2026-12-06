"use client";

import { AdminLink as Link } from "~/components/admin/admin-link";
import { useEffect } from "react";

import { ErrorState } from "~/components/shared/error-state";
import { Button } from "~/components/ui/button";

/** Catches errors from the dashboard layout itself (e.g. Supabase Auth unreachable). */
export default function AdminLayoutError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main">
      <ErrorState
      error={error}
      reset={reset}
      title="Could not load this."
      message="The content could not be loaded from the database. Check your connection and try again. Nothing was changed."
    >
      <Button asChild size="lg" variant="outline">
        <Link href="/">Go to the site</Link>
      </Button>
      </ErrorState>
    </main>
  );
}

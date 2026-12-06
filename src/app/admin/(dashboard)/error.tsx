"use client";

import { AdminLink as Link } from "~/components/admin/admin-link";
import { useEffect } from "react";

import { ErrorState } from "~/components/shared/error-state";
import { Button } from "~/components/ui/button";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState
      error={error}
      reset={reset}
      title="Could not load this."
      message="The content could not be loaded from the database. Check your connection and try again. Nothing was changed."
    >
      <Button asChild size="lg" variant="outline">
        <Link href="/admin">Back to overview</Link>
      </Button>
    </ErrorState>
  );
}

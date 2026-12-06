"use client";

import { useEffect } from "react";

import { ErrorState } from "~/components/shared/error-state";
import { Button } from "~/components/ui/button";
import { SOCIAL } from "~/lib/site";

export default function HomeError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main">
      <ErrorState
        error={error}
        reset={reset}
        title="We hit a bump."
        message="The trips could not be loaded just now. Try again in a moment, or find us on Instagram."
      >
        <Button asChild size="lg" variant="outline">
          <a href={SOCIAL.instagram} target="_blank" rel="noopener noreferrer">
            Instagram @tripit.eg
          </a>
        </Button>
      </ErrorState>
    </main>
  );
}

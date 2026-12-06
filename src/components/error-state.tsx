"use client";

import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition, type ReactNode } from "react";

import { Button } from "~/components/ui/button";

type Props = {
  error: Error & { digest?: string };
  reset: () => void;
  eyebrow?: string;
  title: string;
  message: string;
  children?: ReactNode;
};

/**
 * Shared body for error.tsx boundaries, in the site's type and colours.
 * "Try again" refetches server data (router.refresh) and re-renders the segment (reset) in one transition,
 * which is what's needed when the failure came from a Server Component (e.g. Supabase was unreachable).
 */
export function ErrorState({ error, reset, eyebrow = "Something went wrong", title, message, children }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div role="alert" className="grid min-h-[60svh] place-items-center px-4 py-24 text-center">
      <div className="max-w-md">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display-1 mt-6 text-[clamp(2.5rem,8vw,5rem)]">{title}</h1>
        <p className="mx-auto mt-5 text-[15px] text-muted-foreground">{message}</p>
        {process.env.NODE_ENV === "development" && (
          <pre className="mt-5 overflow-auto rounded-xl bg-surface p-3 text-left text-xs text-muted-foreground">
            {error.message}
          </pre>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button
            size="lg"
            disabled={pending}
            onClick={() =>
              startTransition(() => {
                router.refresh();
                reset();
              })
            }
          >
            <RotateCcw className={pending ? "motion-safe:animate-spin" : undefined} />
            {pending ? "Trying again…" : "Try again"}
          </Button>
          {children}
        </div>
        {error.digest && <p className="mt-6 text-[11px] text-muted-foreground">Reference: {error.digest}</p>}
      </div>
    </div>
  );
}

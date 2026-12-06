"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";

import { signOut } from "~/app/admin/actions";
import { Button } from "~/components/ui/button";

/** Signs out on the server, then reloads into the login page so no signed-in state stays in memory. */
export function SignOutButton({ size = "sm", className }: { size?: "sm" | "lg"; className?: string }) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      type="button"
      variant={size === "lg" ? "default" : "outline"}
      size={size}
      className={className}
      disabled={pending}
      onClick={async () => {
        setPending(true);
        try {
          await signOut();
        } finally {
          window.location.assign("/admin/login");
        }
      }}
    >
      {pending && <Loader2 className="motion-safe:animate-spin" />}
      Sign out
    </Button>
  );
}

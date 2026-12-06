"use client";

import { Loader2, TriangleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";

import { signIn, type ActionResult } from "~/app/admin/actions";
import { Button } from "~/components/ui/button";
import { Input, Label } from "~/components/ui/input";

export function LoginForm({ next }: { next?: string }) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const errors = result?.status === "error" ? (result.fieldErrors ?? {}) : {};

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const formData = new FormData(e.currentTarget);
    setResult(null);
    setPending(true);
    try {
      const res = await signIn(formData);
      if (res.status === "success") {
        // Full page load into the admin, so every part of the app starts with the new session.
        // The button stays disabled until the new page replaces this one.
        window.location.assign(res.redirectTo ?? "/admin");
        return;
      }
      setResult(res);
    } catch {
      setResult({ status: "error", message: "Network error. Check your connection and try again." });
    }
    setPending(false);
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "email-error" : undefined}
        />
        {errors.email && (
          <p id="email-error" className="text-xs text-destructive">
            {errors.email}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={errors.password ? "password-error" : undefined}
        />
        {errors.password && (
          <p id="password-error" className="text-xs text-destructive">
            {errors.password}
          </p>
        )}
      </div>
      {result?.status === "error" && !result.fieldErrors && (
        <p role="alert" className="inline-flex items-center gap-1.5 text-sm text-destructive">
          <TriangleAlert className="size-4" /> {result.message}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="motion-safe:animate-spin" />}
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

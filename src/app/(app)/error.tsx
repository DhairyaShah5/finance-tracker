"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AlertTriangle, RotateCw } from "lucide-react";

// Module-scoped so it survives the boundary remounting on repeated errors. This
// caps auto-retries within one burst so a persistent error can't loop, while a
// fresh incident (>30s later) gets a clean set of retries.
let lastErrorAt = 0;
let burstRetries = 0;

export default function AppError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error("Page failed to render:", error, error.digest ? `(digest ${error.digest})` : "");
    // A failed load is usually a brief hiccup (cold start, momentary network
    // blip). Re-fetch the segment once or twice automatically before showing the
    // error screen; unstable_retry re-runs the server render, not just the client.
    const now = Date.now();
    if (now - lastErrorAt > 30_000) burstRetries = 0;
    lastErrorAt = now;
    if (burstRetries < 2) {
      burstRetries += 1;
      const t = setTimeout(() => unstable_retry(), 1200);
      return () => clearTimeout(t);
    }
  }, [error, unstable_retry]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="surface flex w-full max-w-sm flex-col items-center gap-4 p-8 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-negative/10 text-negative">
          <AlertTriangle className="size-6" />
        </span>
        <div className="space-y-1.5">
          <p className="text-base font-semibold">This page didn&apos;t load</p>
          <p className="text-sm text-muted-foreground">
            A brief hiccup fetching your data. It usually clears on a retry.
          </p>
        </div>
        <Button onClick={() => unstable_retry()} className="gap-2">
          <RotateCw className="size-4" />
          Try again
        </Button>
      </Card>
    </div>
  );
}

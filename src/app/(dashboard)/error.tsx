"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard error:", error);
  }, [error]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6 min-h-[60vh] text-center">
      <div className="flex size-14 items-center justify-center rounded-xl bg-destructive/10 text-destructive mb-4">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h2 className="font-heading text-2xl mb-2">Something went wrong</h2>
      <p className="text-sm text-muted-foreground max-w-md mb-6">
        We couldn&apos;t load this page. This might be a temporary connection
        issue. Try again — if it keeps happening, check the logs.
      </p>
      <Button onClick={reset} variant="outline">
        <RotateCcw className="h-4 w-4 mr-2" />
        Try again
      </Button>
    </div>
  );
}
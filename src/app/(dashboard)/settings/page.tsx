import { Suspense } from "react";
import { SettingsContent } from "./settings-content";
import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full pb-10">
      <div>
        <h1 className="text-3xl font-heading tracking-tight text-foreground mb-1">
          Settings
        </h1>
        <p className="text-muted-foreground text-sm">
          Personalize how DAYFORM plans and displays your time.
        </p>
      </div>

      <Suspense fallback={<Skeleton className="h-72 w-full rounded-xl" />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}
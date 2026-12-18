import { Suspense } from "react";
import { HabitsContent } from "./habits-content";
import { Skeleton } from "@/components/ui/skeleton";

export default function HabitsPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full pb-10">
      <div>
        <h1 className="text-3xl font-heading tracking-tight text-foreground mb-1">
          Habits
        </h1>
        <p className="text-muted-foreground text-sm">
          Build small, consistent routines. Track your daily progress.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        }
      >
        <HabitsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
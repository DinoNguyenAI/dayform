import { Suspense } from "react";
import { PlannerContent } from "./planner-content";
import { Skeleton } from "@/components/ui/skeleton";

export default function PlannerPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full pb-10">
      <div>
        <h1 className="text-3xl font-heading tracking-tight text-foreground mb-1">
          Planner
        </h1>
        <p className="text-muted-foreground text-sm">
          Plan your week and allocate time to what matters.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-7">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <Skeleton key={i} className="h-40 w-full rounded-xl" />
            ))}
          </div>
        }
      >
        <PlannerContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
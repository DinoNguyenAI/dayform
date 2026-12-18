import { Suspense } from "react";
import { GoalsContent } from "./goals-content";
import { Skeleton } from "@/components/ui/skeleton";

export default function GoalsPage() {
  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full pb-10">
      <div>
        <h1 className="text-3xl font-heading tracking-tight text-foreground mb-1">
          Goals
        </h1>
        <p className="text-muted-foreground text-sm">
          What are you working toward? Update progress manually as you make strides.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-36 w-full rounded-xl" />
            ))}
          </div>
        }
      >
        <GoalsContent />
      </Suspense>
    </div>
  );
}
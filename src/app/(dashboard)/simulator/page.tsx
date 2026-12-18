import { Suspense } from "react";
import { Sparkles } from "lucide-react";
import { SimulatorContent } from "./simulator-content";
import { Skeleton } from "@/components/ui/skeleton";

export default function SimulatorPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full pb-10">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="h-5 w-5 text-primary" />
          <h1 className="text-3xl font-heading tracking-tight text-foreground">
            What-if Simulator
          </h1>
        </div>
        <p className="text-muted-foreground text-sm">
          Preview how changes to your weekly plan affect capacity — before committing.
        </p>
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <SimulatorContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
import { Suspense } from "react";
import { TasksContent } from "./tasks-content";
import { Skeleton } from "@/components/ui/skeleton";

export default function TasksPage() {
  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto w-full pb-10">
      <div>
        <h1 className="text-3xl font-heading tracking-tight text-foreground mb-1">
          Projects &amp; Tasks
        </h1>
        <p className="text-muted-foreground text-sm">
          Organize your work into projects and track what needs to get done.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40 w-full rounded-xl" />
            ))}
          </div>
        }
      >
        <TasksContent />
      </Suspense>
    </div>
  );
}
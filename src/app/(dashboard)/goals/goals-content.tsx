import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Target } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { GoalCard } from "./goal-card";
import { CreateGoalDialog } from "./create-goal-dialog";

export async function GoalsContent() {
  await connection();

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const goals = await prisma.goal.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  if (goals.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-border bg-card/50 p-10 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
          <Target className="h-6 w-6" />
        </div>
        <h3 className="font-heading text-xl mb-1">No goals yet</h3>
        <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
          Start by defining something you are working toward. You can update
          progress manually at any time.
        </p>
        <CreateGoalDialog />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {goals.length} goal{goals.length === 1 ? "" : "s"}
        </p>
        <CreateGoalDialog />
      </div>

      <div className="grid gap-4">
        {goals.map((g) => (
          <GoalCard
            key={g.id}
            goal={{
              id: g.id,
              title: g.title,
              description: g.description,
              progress: g.progress,
              status: g.status,
            }}
          />
        ))}
      </div>
    </div>
  );
}
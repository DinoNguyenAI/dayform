import { connection } from "next/server";
import { redirect } from "next/navigation";
import { FolderKanban, Inbox } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CreateProjectDialog } from "./create-project-dialog";
import { CreateTaskDialog } from "./create-task-dialog";
import { ProjectCard } from "./project-card";
import { TaskRow } from "./task-row";

export async function TasksContent() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [projects, unassignedTasks, goals] = await Promise.all([
    prisma.project.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        tasks: { orderBy: { createdAt: "asc" } },
        goal: { select: { id: true, title: true } },
      },
    }),
    prisma.task.findMany({
      where: { userId: user.id, projectId: null },
      orderBy: { createdAt: "asc" },
    }),
    prisma.goal.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true },
    }),
  ]);

  const projectSummaries = projects.map((p) => ({ id: p.id, name: p.name }));
  const totalTasks =
    projects.reduce((s, p) => s + p.tasks.length, 0) + unassignedTasks.length;

  if (projects.length === 0 && unassignedTasks.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-border bg-card/50 p-10 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
          <FolderKanban className="h-6 w-6" />
        </div>
        <h3 className="font-heading text-xl mb-1">No projects yet</h3>
        <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
          Create a project to group your tasks, or add a standalone task to
          get started.
        </p>
        <div className="flex items-center justify-center gap-3">
          <CreateProjectDialog goals={goals} />
          <CreateTaskDialog projects={[]} variant="outline" label="Add Task" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {projects.length} project{projects.length === 1 ? "" : "s"} ·{" "}
          {totalTasks} task{totalTasks === 1 ? "" : "s"}
        </p>
        <div className="flex items-center gap-2">
          <CreateProjectDialog goals={goals} />
          <CreateTaskDialog projects={projectSummaries} />
        </div>
      </div>

      {projects.length > 0 && (
        <div className="grid gap-4">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={{
                id: project.id,
                name: project.name,
                description: project.description,
                goal: project.goal,
                tasks: project.tasks.map((t) => ({
                  id: t.id,
                  title: t.title,
                  status: t.status,
                })),
              }}
              availableProjects={projectSummaries}
            />
          ))}
        </div>
      )}

      {unassignedTasks.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Inbox className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="font-heading text-lg">Inbox</CardTitle>
              </div>
              <span className="text-xs text-muted-foreground">
                {unassignedTasks.length} task{unassignedTasks.length === 1 ? "" : "s"}
              </span>
            </div>
            <CardDescription>Tasks not assigned to any project.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 -mx-2">
            {unassignedTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={{ id: task.id, title: task.title, status: task.status }}
              />
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
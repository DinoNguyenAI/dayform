"use client";

import { useState, useTransition } from "react";
import { FolderKanban, Trash2, Target } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deleteProject } from "./actions";
import { TaskRow } from "./task-row";
import { CreateTaskDialog } from "./create-task-dialog";

export type ProjectCardData = {
  id: string;
  name: string;
  description: string | null;
  goal: { id: string; title: string } | null;
  tasks: { id: string; title: string; status: string }[];
};

export function ProjectCard({
  project,
  availableProjects,
}: {
  project: ProjectCardData;
  availableProjects: { id: string; name: string }[];
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const done = project.tasks.filter((t) => t.status === "DONE").length;
  const total = project.tasks.length;

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FolderKanban className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-heading text-lg leading-tight">
                {project.name}
              </h3>
              {project.description && (
                <p className="text-sm text-muted-foreground mt-1">
                  {project.description}
                </p>
              )}
              {project.goal && (
                <div className="flex items-center gap-1.5 mt-1.5 text-xs text-muted-foreground">
                  <Target className="h-3 w-3" />
                  <span>{project.goal.title}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge variant="outline" className="text-[10px] font-mono">
              {done}/{total}
            </Badge>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setConfirmOpen(true)}
              disabled={pending}
              aria-label="Delete project"
            >
              <Trash2 className="h-4 w-4 text-muted-foreground" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {project.tasks.length > 0 ? (
          <div className="space-y-1 -mx-2">
            {project.tasks.map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground py-2">
            No tasks yet. Add one to get started.
          </p>
        )}

        <div className="mt-3">
          <CreateTaskDialog
            projects={availableProjects}
            defaultProjectId={project.id}
            variant="dashed"
            label="Add Task"
          />
        </div>
      </CardContent>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this project?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{project.name}&quot; will be removed. Tasks inside it will
              remain but become unassigned.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                startTransition(async () => {
                  await deleteProject(project.id);
                  setConfirmOpen(false);
                })
              }
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
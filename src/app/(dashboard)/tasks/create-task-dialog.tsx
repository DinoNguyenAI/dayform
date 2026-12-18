"use client";

import { useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createTask } from "./actions";

export function CreateTaskDialog({
  projects,
  defaultProjectId,
  variant = "default",
  label,
}: {
  projects: { id: string; name: string }[];
  defaultProjectId?: string;
  variant?: "default" | "outline" | "dashed";
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const fd = new FormData(e.currentTarget);
    const res = await createTask(fd);

    setPending(false);
    if (res && "error" in res && res.error) {
      setError(res.error);
    } else {
      setOpen(false);
    }
  }

  return (
    <>
      {variant === "dashed" ? (
        <button
          type="button"
          onClick={() => {
            setError(null);
            setOpen(true);
          }}
          className="w-full flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border py-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-primary hover:border-primary/50 transition-all"
        >
          <Plus className="h-4 w-4" />
          {label || "Add Task"}
        </button>
      ) : (
        <Button
          size="sm"
          variant={variant === "outline" ? "outline" : "default"}
          onClick={() => {
            setError(null);
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-2" />
          {label || "Add Task"}
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">Add a task</DialogTitle>
            <DialogDescription>
              What needs to get done? You can assign it to a project.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="space-y-2">
              <Label htmlFor="task-title">Title</Label>
              <Input
                id="task-title"
                name="title"
                placeholder="e.g. Design landing page"
                required
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-project">Project</Label>
              <select
                id="task-project"
                name="projectId"
                defaultValue={defaultProjectId || ""}
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">Inbox (no project)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Task"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
import Link from "next/link";
import { createTask, updateTask } from "@/app/actions/tasks";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const statuses = [
  { value: "TODO", label: "To do" },
  { value: "INPROGRESS", label: "In progress" },
  { value: "REVIEW", label: "In review" },
  { value: "DONE", label: "Done" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function TaskForm({
  task,
  projects,
  users,
  defaultProjectId,
  forceAssigneeId,
}: {
  task?: {
    id: string;
    title: string;
    description: string | null;
    projectId: string;
    assigneeId: string | null;
    status: string;
    estimatedHours: number | null;
  };
  projects: Array<{ id: string; name: string; clientName: string }>;
  users: Array<{ id: string; name: string }>;
  defaultProjectId?: string;
  forceAssigneeId?: string;
}) {
  const action = task ? updateTask.bind(null, task.id) : createTask;
  const isEdit = Boolean(task);

  return (
    <form action={action} className="space-y-5 rounded-xl border p-6">
      <div className="space-y-2">
        <Label htmlFor="title">Task title *</Label>
        <Input
          id="title"
          name="title"
          defaultValue={task?.title}
          placeholder="Build the checkout flow"
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="projectId">Project *</Label>
          {isEdit && <input type="hidden" name="projectId" value={task?.projectId} />}
          <Select
            name="projectId"
            defaultValue={task?.projectId ?? defaultProjectId}
            disabled={isEdit}
          >
            <SelectTrigger id="projectId">
              <SelectValue placeholder="Select a project" />
            </SelectTrigger>
            <SelectContent>
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id}>
                  {project.clientName} · {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="assigneeId">Assignee</Label>
          {forceAssigneeId ? (
            <>
              <input type="hidden" name="assigneeId" value={forceAssigneeId} />
              <Input readOnly value={users.find((u) => u.id === forceAssigneeId)?.name ?? ""} className="bg-muted" />
            </>
          ) : (
            <Select name="assigneeId" defaultValue={task?.assigneeId ?? "unassigned"}>
              <SelectTrigger id="assigneeId">
                <SelectValue placeholder="Unassigned" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select name="status" defaultValue={task?.status ?? "TODO"}>
            <SelectTrigger id="status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {statuses.map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  {status.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="estimatedHours">Estimated hours</Label>
          <Input
            id="estimatedHours"
            name="estimatedHours"
            type="number"
            step="0.5"
            min="0"
            defaultValue={task?.estimatedHours ?? ""}
            placeholder="8"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={task?.description ?? ""}
          rows={4}
          placeholder="What needs to be done?"
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button asChild variant="ghost">
          <Link href="/tasks">Cancel</Link>
        </Button>
        <SubmitButton>{isEdit ? "Save changes" : "Create task"}</SubmitButton>
      </div>
    </form>
  );
}
import Link from "next/link";
import {
  createAssignment,
  updateAssignment,
} from "@/app/actions/assignments";
import { toDateInputValue } from "@/lib/format";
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

export function AssignmentForm({
  assignment,
  users,
  tasks,
  defaultUserId,
  defaultTaskId,
}: {
  assignment?: {
    id: string;
    taskId: string;
    userId: string;
    startDate: Date;
    endDate: Date;
    durationMinutes: number;
    notes: string | null;
  };
  users: Array<{ id: string; name: string }>;
  tasks: Array<{ id: string; title: string; projectName: string; clientName: string }>;
  defaultUserId?: string;
  defaultTaskId?: string;
}) {
  const action = assignment
    ? updateAssignment.bind(null, assignment.id)
    : createAssignment;
  const isEdit = Boolean(assignment);

  return (
    <form action={action} className="space-y-5 rounded-xl border p-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="userId">Teammate *</Label>
          <Select
            name="userId"
            defaultValue={assignment?.userId ?? defaultUserId}
          >
            <SelectTrigger id="userId">
              <SelectValue placeholder="Select a teammate" />
            </SelectTrigger>
            <SelectContent>
              {users.map((user) => (
                <SelectItem key={user.id} value={user.id}>
                  {user.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="hours">Planned hours *</Label>
          <Input
            id="hours"
            name="hours"
            type="number"
            step="0.5"
            min="0.5"
            defaultValue={
              assignment
                ? (assignment.durationMinutes / 60).toFixed(1)
                : undefined
            }
            placeholder="8"
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="taskId">Task *</Label>
        {isEdit && <input type="hidden" name="taskId" value={assignment?.taskId} />}
        <Select
          name="taskId"
          defaultValue={assignment?.taskId ?? defaultTaskId}
          disabled={isEdit}
        >
          <SelectTrigger id="taskId">
            <SelectValue placeholder="Select a task" />
          </SelectTrigger>
          <SelectContent>
            {tasks.map((task) => (
              <SelectItem key={task.id} value={task.id}>
                {task.clientName} · {task.projectName} · {task.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="startDate">Start date *</Label>
          <Input
            id="startDate"
            name="startDate"
            type="date"
            defaultValue={
              assignment ? toDateInputValue(assignment.startDate) : undefined
            }
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endDate">End date *</Label>
          <Input
            id="endDate"
            name="endDate"
            type="date"
            defaultValue={
              assignment ? toDateInputValue(assignment.endDate) : undefined
            }
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          name="notes"
          defaultValue={assignment?.notes ?? ""}
          rows={3}
          placeholder="Context for the assignee, e.g. focus areas or deadlines"
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button asChild variant="ghost">
          <Link href="/schedule">Cancel</Link>
        </Button>
        <SubmitButton>{isEdit ? "Save changes" : "Schedule hours"}</SubmitButton>
      </div>
    </form>
  );
}
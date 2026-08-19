import Link from "next/link";
import { createTimeEntry, updateTimeEntry } from "@/app/actions/time";
import { toDateInputValue, todayInputValue, minutesToHours } from "@/lib/format";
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

export function TimeEntryForm({
  entry,
  tasks,
}: {
  entry?: {
    id: string;
    taskId: string;
    date: Date;
    durationMinutes: number;
    notes: string | null;
    billable: boolean;
  };
  tasks: Array<{
    id: string;
    title: string;
    project: { name: string; client: { name: string } };
  }>;
}) {
  const action = entry ? updateTimeEntry.bind(null, entry.id) : createTimeEntry;
  const isEdit = Boolean(entry);

  return (
    <form action={action} className="space-y-5 rounded-xl border p-6">
      <div className="space-y-2">
        <Label htmlFor="taskId">Task *</Label>
        <Select name="taskId" defaultValue={entry?.taskId}>
          <SelectTrigger id="taskId">
            <SelectValue placeholder="Select a task" />
          </SelectTrigger>
          <SelectContent>
            {tasks.map((task) => (
              <SelectItem key={task.id} value={task.id}>
                {task.project.client.name} · {task.project.name} · {task.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="date">Date *</Label>
          <Input
            id="date"
            name="date"
            type="date"
            defaultValue={entry ? toDateInputValue(entry.date) : todayInputValue()}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hours">Hours *</Label>
          <Input
            id="hours"
            name="hours"
            type="number"
            step="0.25"
            min="0.25"
            max="24"
            defaultValue={entry ? minutesToHours(entry.durationMinutes).toFixed(2) : ""}
            placeholder="2.5"
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          name="notes"
          defaultValue={entry?.notes ?? ""}
          rows={3}
          placeholder="What did you work on?"
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="billable"
          defaultChecked={entry ? entry.billable : true}
          className="size-4 rounded border-input accent-primary"
        />
        Billable
      </label>
      <div className="flex justify-end gap-2">
        <Button asChild variant="ghost">
          <Link href="/time">Cancel</Link>
        </Button>
        <SubmitButton>{isEdit ? "Save changes" : "Log time"}</SubmitButton>
      </div>
    </form>
  );
}
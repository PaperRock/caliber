"use client";

import { useState, useTransition } from "react";
import { updateTaskStatus } from "@/app/actions/tasks";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const statuses = [
  { value: "TODO", label: "To do" },
  { value: "INPROGRESS", label: "In progress" },
  { value: "REVIEW", label: "In review" },
  { value: "DONE", label: "Done" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function TaskStatusChanger({
  taskId,
  status,
}: {
  taskId: string;
  status: string;
}) {
  const [value, setValue] = useState(status);
  const [, startTransition] = useTransition();

  function handleChange(next: string) {
    setValue(next);
    const formData = new FormData();
    formData.set("status", next);
    startTransition(async () => {
      await updateTaskStatus(taskId, formData);
    });
  }

  return (
    <Select value={value} onValueChange={handleChange}>
      <SelectTrigger size="sm" className="h-6 w-32 px-1.5 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {statuses.map((status) => (
          <SelectItem key={status.value} value={status.value}>
            {status.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
"use client";

import { useState, useTransition } from "react";
import { setUserRole } from "@/app/actions/users";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function RoleSelect({ userId, role }: { userId: string; role: string }) {
  const [value, setValue] = useState(role);
  const [, startTransition] = useTransition();

  function handleChange(next: string) {
    setValue(next);
    const formData = new FormData();
    formData.set("role", next);
    startTransition(async () => {
      await setUserRole(userId, formData);
    });
  }

  return (
    <Select value={value} onValueChange={handleChange}>
      <SelectTrigger size="sm" className="h-7 w-28">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="ADMIN">Admin</SelectItem>
        <SelectItem value="TEAM">Team</SelectItem>
      </SelectContent>
    </Select>
  );
}
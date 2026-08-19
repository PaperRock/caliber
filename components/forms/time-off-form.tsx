import Link from "next/link";
import { createTimeOff } from "@/app/actions/timeoff";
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

const labels = ["Vacation", "Sick", "Holiday", "Unavailable", "Other"];

export function TimeOffForm({
  users,
  currentUserId,
  isAdmin,
}: {
  users: Array<{ id: string; name: string }>;
  currentUserId: string;
  isAdmin: boolean;
}) {
  return (
    <form action={createTimeOff} className="space-y-4 rounded-xl border p-5">
      <p className="text-sm font-medium">Add time off</p>
      {isAdmin ? (
        <div className="space-y-2">
          <Label htmlFor="userId">Teammate *</Label>
          <Select name="userId" defaultValue={currentUserId}>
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
      ) : (
        <input type="hidden" name="userId" value={currentUserId} />
      )}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="startDate">Start *</Label>
          <Input id="startDate" name="startDate" type="date" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endDate">End *</Label>
          <Input id="endDate" name="endDate" type="date" required />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="label">Reason</Label>
        <Select name="label" defaultValue="Vacation">
          <SelectTrigger id="label">
            <SelectValue placeholder="Reason" />
          </SelectTrigger>
          <SelectContent>
            {labels.map((label) => (
              <SelectItem key={label} value={label}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex justify-end gap-2">
        <Button asChild variant="ghost">
          <Link href="/schedule">Cancel</Link>
        </Button>
        <SubmitButton>Add</SubmitButton>
      </div>
    </form>
  );
}
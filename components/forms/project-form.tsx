import Link from "next/link";
import { createProject, updateProject } from "@/app/actions/projects";
import { toDollars } from "@/lib/money";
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
import { format } from "date-fns";

const statuses = [
  { value: "ACTIVE", label: "Active" },
  { value: "ONHOLD", label: "On hold" },
  { value: "COMPLETED", label: "Completed" },
  { value: "ARCHIVED", label: "Archived" },
];

export function ProjectForm({
  project,
  clients,
  initialClientId,
}: {
  project?: {
    id: string;
    name: string;
    description: string | null;
    clientId: string;
    status: string;
    budgetAmount: number | null;
    budgetHours: number | null;
    billRate: number | null;
    costRate: number | null;
    startDate: Date | null;
    endDate: Date | null;
  };
  clients: Array<{ id: string; name: string }>;
  initialClientId?: string;
}) {
  const action = project ? updateProject.bind(null, project.id) : createProject;

  return (
    <form action={action} className="space-y-5 rounded-xl border p-6">
      <div className="space-y-2">
        <Label htmlFor="name">Project name *</Label>
        <Input
          id="name"
          name="name"
          defaultValue={project?.name}
          placeholder="Marketing Website"
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="clientId">Client *</Label>
          <Select name="clientId" defaultValue={project?.clientId ?? initialClientId}>
            <SelectTrigger id="clientId">
              <SelectValue placeholder="Select a client" />
            </SelectTrigger>
            <SelectContent>
              {clients.map((client) => (
                <SelectItem key={client.id} value={client.id}>
                  {client.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select name="status" defaultValue={project?.status ?? "ACTIVE"}>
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
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={project?.description ?? ""}
          rows={3}
          placeholder="Scope of work"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="budgetAmount">Budget amount ($)</Label>
          <Input
            id="budgetAmount"
            name="budgetAmount"
            type="number"
            step="0.01"
            min="0"
            defaultValue={
              project?.budgetAmount == null
                ? ""
                : toDollars(project.budgetAmount).toFixed(2)
            }
            placeholder="25000.00"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="budgetHours">Budget hours</Label>
          <Input
            id="budgetHours"
            name="budgetHours"
            type="number"
            step="0.5"
            min="0"
            defaultValue={project?.budgetHours ?? ""}
            placeholder="160"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="billRate">Bill rate ($/hr)</Label>
          <Input
            id="billRate"
            name="billRate"
            type="number"
            step="0.01"
            min="0"
            defaultValue={
              project?.billRate == null ? "" : toDollars(project.billRate).toFixed(2)
            }
            placeholder="150.00"
          />
          <p className="text-xs text-muted-foreground">
            Defaults to the client&apos;s rate.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="costRate">Cost rate ($/hr)</Label>
          <Input
            id="costRate"
            name="costRate"
            type="number"
            step="0.01"
            min="0"
            defaultValue={
              project?.costRate == null ? "" : toDollars(project.costRate).toFixed(2)
            }
            placeholder="60.00"
          />
          <p className="text-xs text-muted-foreground">
            Used to calculate profitability.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="startDate">Start date</Label>
          <Input
            id="startDate"
            name="startDate"
            type="date"
            defaultValue={
              project?.startDate ? format(project.startDate, "yyyy-MM-dd") : ""
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endDate">End date</Label>
          <Input
            id="endDate"
            name="endDate"
            type="date"
            defaultValue={
              project?.endDate ? format(project.endDate, "yyyy-MM-dd") : ""
            }
          />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button asChild variant="ghost">
          <Link href={project ? `/projects/${project.id}` : "/projects"}>
            Cancel
          </Link>
        </Button>
        <SubmitButton>
          {project ? "Save changes" : "Create project"}
        </SubmitButton>
      </div>
    </form>
  );
}
"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { createInvoice } from "@/app/actions/invoices";
import { formatMoney } from "@/lib/money";
import { SubmitButton, FormMessage } from "@/components/submit-button";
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
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";

export function InvoiceForm({
  clients,
  projects,
  initialClientId,
  initialProjectId,
  today,
  inThirtyDays,
  preview,
}: {
  clients: Array<{ id: string; name: string; defaultBillRate: number | null }>;
  projects: Array<{ id: string; name: string }>;
  initialClientId?: string;
  initialProjectId?: string;
  today: string;
  inThirtyDays: string;
  preview: {
    entryCount: number;
    hours: number;
    value: number;
    currency: string;
  } | null;
}) {
  const [state, formAction] = useActionState(createInvoice, null);
  const router = useRouter();
  const [clientId, setClientId] = useState(initialClientId ?? "");
  const [projectId, setProjectId] = useState(initialProjectId ?? "");

  function changeClient(value: string) {
    setClientId(value);
    const params = new URLSearchParams();
    if (value) params.set("client", value);
    router.replace(`/invoices/new${params.toString() ? `?${params}` : ""}`);
  }

  function changeProject(value: string) {
    setProjectId(value);
    const params = new URLSearchParams();
    if (clientId) params.set("client", clientId);
    if (value) params.set("project", value);
    router.replace(`/invoices/new${params.toString() ? `?${params}` : ""}`);
  }

  return (
    <>
      <Toaster />
      <form action={formAction} className="space-y-5 rounded-xl border p-6">
        <div className="space-y-2">
          <Label htmlFor="clientId">Client *</Label>
          <input type="hidden" name="clientId" value={clientId} />
          <Select value={clientId || undefined} onValueChange={changeClient}>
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
          {state?.errors?.clientId && (
            <p className="text-sm text-destructive">{state.errors.clientId[0]}</p>
          )}
        </div>

        {clientId && (
          <div className="space-y-2">
            <Label htmlFor="projectId">Project (optional)</Label>
            <input type="hidden" name="projectId" value={projectId} />
            <Select value={projectId || undefined} onValueChange={changeProject}>
              <SelectTrigger id="projectId">
                <SelectValue placeholder="All projects for this client" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All projects</SelectItem>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="issueDate">Issue date *</Label>
            <Input id="issueDate" name="issueDate" type="date" defaultValue={today} required />
            {state?.errors?.issueDate && (
              <p className="text-sm text-destructive">{state.errors.issueDate[0]}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="dueDate">Due date *</Label>
            <Input id="dueDate" name="dueDate" type="date" defaultValue={inThirtyDays} required />
            {state?.errors?.dueDate && (
              <p className="text-sm text-destructive">{state.errors.dueDate[0]}</p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="notes">Notes</Label>
          <Textarea
            id="notes"
            name="notes"
            rows={2}
            placeholder="Payment terms or thanks"
          />
        </div>

        <div className="rounded-lg border bg-muted/40 p-4 text-sm">
          {!clientId ? (
            <p className="text-muted-foreground">
              Select a client to preview the unbilled time.
            </p>
          ) : preview && preview.entryCount > 0 ? (
            <div className="space-y-1">
              <p>
                <strong>{preview.entryCount}</strong> unbilled time entries ·{" "}
                <strong>{preview.hours.toFixed(1)}h</strong>
              </p>
              <p className="text-lg font-semibold">
                {formatMoney(preview.value, preview.currency)}
              </p>
            </div>
          ) : (
            <p className="text-muted-foreground">
              No unbilled billable time for the selected scope.
            </p>
          )}
        </div>

        <FormMessage message={state?.message} />

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push("/invoices")}
          >
            Cancel
          </Button>
          <SubmitButton pendingText="Creating…" disabled={!clientId}>
            Create invoice
          </SubmitButton>
        </div>
      </form>
    </>
  );
}
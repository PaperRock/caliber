import Link from "next/link";
import { createClient, updateClient } from "@/app/actions/clients";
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

const currencies = ["USD", "EUR", "GBP", "CAD", "AUD"];

export function ClientForm({
  client,
}: {
  client?: {
    id: string;
    name: string;
    company: string | null;
    email: string | null;
    currency: string;
    defaultBillRate: number | null;
    active: boolean;
  };
}) {
  const action = client ? updateClient.bind(null, client.id) : createClient;

  return (
    <form action={action} className="space-y-5 rounded-xl border p-6">
      <div className="space-y-2">
        <Label htmlFor="name">Client name *</Label>
        <Input
          id="name"
          name="name"
          defaultValue={client?.name}
          placeholder="Acme Corp"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="company">Company</Label>
        <Input
          id="company"
          name="company"
          defaultValue={client?.company ?? ""}
          placeholder="Acme Corporation"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Billing email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          defaultValue={client?.email ?? ""}
          placeholder="billing@acme.com"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Select name="currency" defaultValue={client?.currency ?? "USD"}>
            <SelectTrigger id="currency">
              <SelectValue placeholder="Currency" />
            </SelectTrigger>
            <SelectContent>
              {currencies.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="defaultBillRate">Default bill rate ($/hr)</Label>
          <Input
            id="defaultBillRate"
            name="defaultBillRate"
            type="number"
            step="0.01"
            min="0"
            defaultValue={
              client?.defaultBillRate == null
                ? ""
                : toDollars(client.defaultBillRate).toFixed(2)
            }
            placeholder="150.00"
          />
        </div>
      </div>
      {client && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="active"
            defaultChecked={client.active}
            className="size-4 rounded border-input accent-primary"
          />
          Active
        </label>
      )}
      <div className="flex justify-end gap-2">
        <Button asChild variant="ghost">
          <Link href="/clients">Cancel</Link>
        </Button>
        <SubmitButton>{client ? "Save changes" : "Create client"}</SubmitButton>
      </div>
    </form>
  );
}
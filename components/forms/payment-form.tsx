"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { recordPayment } from "@/app/actions/payments";
import { toDollars } from "@/lib/money";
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
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";

const methods = [
  { value: "BANK_TRANSFER", label: "Bank transfer" },
  { value: "CHECK", label: "Check" },
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
  { value: "OTHER", label: "Other" },
];

export function PaymentForm({
  invoiceId,
  remainingBalance,
}: {
  invoiceId: string;
  remainingBalance: number;
}) {
  const [state, formAction] = useActionState(recordPayment, null);
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <Toaster />
      <form action={formAction} className="space-y-4 rounded-xl border p-5">
        <input type="hidden" name="invoiceId" value={invoiceId} />
        <h3 className="text-sm font-semibold">Record payment</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount ($)</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              max={toDollars(remainingBalance).toFixed(2)}
              placeholder={toDollars(remainingBalance).toFixed(2)}
              required
            />
            {state?.errors?.amount && (
              <p className="text-sm text-destructive">{state.errors.amount[0]}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input id="date" name="date" type="date" defaultValue={today} required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="method">Method</Label>
          <Select name="method" defaultValue="BANK_TRANSFER">
            <SelectTrigger id="method">
              <SelectValue placeholder="Method" />
            </SelectTrigger>
            <SelectContent>
              {methods.map((method) => (
                <SelectItem key={method.value} value={method.value}>
                  {method.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="reference">Reference</Label>
          <Input
            id="reference"
            name="reference"
            placeholder="Transfer ID or check number"
          />
        </div>
        <FormMessage message={state?.message} />
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push(`/invoices/${invoiceId}`)}
            className="mr-auto"
          >
            Cancel
          </Button>
          <SubmitButton pendingText="Recording…">Record payment</SubmitButton>
        </div>
      </form>
    </>
  );
}
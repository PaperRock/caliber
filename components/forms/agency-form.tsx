import Link from "next/link";
import { updateAgency } from "@/app/actions/agency";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function AgencyForm({
  agency,
}: {
  agency: {
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    taxId: string | null;
    terms: string | null;
  };
}) {
  return (
    <form action={updateAgency} className="space-y-5 rounded-xl border p-6">
      <div className="space-y-2">
        <Label htmlFor="name">Agency name *</Label>
        <Input
          id="name"
          name="name"
          defaultValue={agency.name}
          placeholder="Caliber Studio"
          required
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="email">Billing email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={agency.email ?? ""}
            placeholder="billing@caliber.studio"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            name="phone"
            defaultValue={agency.phone ?? ""}
            placeholder="+1 (555) 010-2030"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="address">Address</Label>
        <Textarea
          id="address"
          name="address"
          rows={2}
          defaultValue={agency.address ?? ""}
          placeholder={"400 Market Street, Suite 120\nPortland, OR 97201"}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="taxId">Tax ID / VAT number</Label>
        <Input
          id="taxId"
          name="taxId"
          defaultValue={agency.taxId ?? ""}
          placeholder="US-EIN 12-3456789"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="terms">Payment terms</Label>
        <Textarea
          id="terms"
          name="terms"
          rows={3}
          defaultValue={agency.terms ?? ""}
          placeholder="Payment due within 30 days of the invoice date."
        />
        <p className="text-xs text-muted-foreground">
          Printed at the bottom of every invoice you send.
        </p>
      </div>
      <div className="flex justify-end gap-2">
        <Button asChild variant="ghost">
          <Link href="/settings">Cancel</Link>
        </Button>
        <SubmitButton>Save settings</SubmitButton>
      </div>
    </form>
  );
}
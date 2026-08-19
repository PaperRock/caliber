import Link from "next/link";
import { FileText } from "lucide-react";
import { requireAdmin } from "@/lib/dal";
import { getAgency } from "@/lib/agency";
import { PageHeader } from "@/components/page-header";
import { AgencyForm } from "@/components/forms/agency-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = { title: "Settings | Caliber" };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string; error?: string }>;
}) {
  await requireAdmin();
  const { updated, error } = await searchParams;
  const agency = await getAgency();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Your agency profile appears on every invoice you print."
      />

      {updated && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          Settings saved.
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          Please check the form and try again.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AgencyForm agency={agency} />
        </div>
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <FileText className="size-4" />
                Invoice header
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <CardDescription>
                These details are used on the printable invoice view so you can
                send a professional invoice straight to a client.
              </CardDescription>
            </CardContent>
          </Card>
          <div className="rounded-xl border p-4 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">How printing works</p>
            <p className="mt-1">
              Open any invoice and choose{" "}
              <Button asChild variant="link" size="sm" className="h-auto p-0 text-sm">
                <Link href="/invoices">Print / PDF</Link>
              </Button>{" "}
              — the page renders a clean, client-ready invoice and your browser
              can save it as a PDF.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
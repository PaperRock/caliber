import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { minutesToHours, todayInputValue, daysFromTodayIso } from "@/lib/format";
import { InvoiceForm } from "@/components/forms/invoice-form";

export const metadata = { title: "New invoice | Caliber" };

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string; project?: string }>;
}) {
  await requireAdmin();

  const { client, project } = await searchParams;

  const clients = await prisma.client.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, currency: true, defaultBillRate: true },
  });

  const projects = await prisma.project.findMany({
    where: { clientId: client ?? undefined, status: { not: "ARCHIVED" } },
    orderBy: { name: "asc" },
    include: { client: true },
  });

  const today = todayInputValue();
  const inThirtyDays = daysFromTodayIso(30);

  let preview = null;
  if (client) {
    const unbilled = await prisma.timeEntry.findMany({
      where: {
        billable: true,
        invoiced: false,
        task: { project: project ? { id: project } : { clientId: client } },
      },
      include: {
        task: { include: { project: { include: { client: true } } } },
      },
    });

    const minutes = unbilled.reduce((sum, e) => sum + e.durationMinutes, 0);
    const byProject = new Map<string, { rate: number; minutes: number }>();
    for (const entry of unbilled) {
      const rate =
        entry.task.project.billRate ?? entry.task.project.client.defaultBillRate ?? 0;
      const group = byProject.get(entry.task.project.id) ?? { rate, minutes: 0 };
      group.minutes += entry.durationMinutes;
      byProject.set(entry.task.project.id, group);
    }
    const value = [...byProject.values()].reduce(
      (sum, group) => sum + minutesToHours(group.minutes) * group.rate,
      0,
    );

    preview = {
      entryCount: unbilled.length,
      hours: minutesToHours(minutes),
      value: Math.round(value),
      currency: unbilled[0]?.task.project.client.currency ?? "USD",
    };
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/invoices"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft />
        Back to invoices
      </Link>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">New invoice</h1>
        <p className="text-sm text-muted-foreground">
          Choose a scope and we&apos;ll snapshot the unbilled time as line items.
        </p>
      </div>
      <InvoiceForm
        clients={clients.map((c) => ({
          id: c.id,
          name: c.name,
          defaultBillRate: c.defaultBillRate,
        }))}
        projects={projects.map((p) => ({
          id: p.id,
          name: p.name,
        }))}
        initialClientId={client}
        initialProjectId={project}
        today={today}
        inThirtyDays={inThirtyDays}
        preview={preview}
      />
    </div>
  );
}
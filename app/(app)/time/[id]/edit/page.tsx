import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { TimeEntryForm } from "@/components/forms/time-entry-form";

export const metadata = { title: "Edit time | Caliber" };

export default async function EditTimeEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const entry = await prisma.timeEntry.findUnique({ where: { id } });
  if (!entry) notFound();
  if (!admin && entry.userId !== user.id) notFound();
  if (entry.invoiced) notFound();

  const tasks = await prisma.task.findMany({
    where: {
      OR: [{ assigneeId: user.id }, { assigneeId: null }, { assigneeId: entry.userId }],
    },
    include: { project: { include: { client: true } } },
    orderBy: { title: "asc" },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/time"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft />
        Back to time
      </Link>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Edit time entry</h1>
      </div>
      <TimeEntryForm
        entry={{
          id: entry.id,
          taskId: entry.taskId,
          date: entry.date,
          durationMinutes: entry.durationMinutes,
          notes: entry.notes,
          billable: entry.billable,
        }}
        tasks={tasks}
      />
    </div>
  );
}
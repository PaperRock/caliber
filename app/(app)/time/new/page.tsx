import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import { TimeEntryForm } from "@/components/forms/time-entry-form";

export const metadata = { title: "Log time | Caliber" };

export default async function NewTimeEntryPage() {
  const user = await getCurrentUser();

  const tasks = await prisma.task.findMany({
    where: {
      status: { not: "DONE" },
      OR: [{ assigneeId: user.id }, { assigneeId: null }],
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
        <h1 className="text-xl font-semibold tracking-tight">Log time</h1>
        <p className="text-sm text-muted-foreground">
          Record how long a task took today.
        </p>
      </div>
      <TimeEntryForm tasks={tasks} />
    </div>
  );
}
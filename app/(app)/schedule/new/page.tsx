import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { AssignmentForm } from "@/components/forms/assignment-form";

export const metadata = { title: "New assignment | Caliber" };

export default async function NewAssignmentPage({
  searchParams,
}: {
  searchParams: Promise<{ user?: string; task?: string }>;
}) {
  await requireAdmin();

  const { user, task } = await searchParams;

  const [users, tasks] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.task.findMany({
      where: { status: { not: "CANCELLED" }, project: { status: { not: "ARCHIVED" } } },
      orderBy: { createdAt: "desc" },
      include: { project: { include: { client: true } } },
      take: 200,
    }),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/schedule"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft />
        Back to schedule
      </Link>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">New assignment</h1>
        <p className="text-sm text-muted-foreground">
          Block out planned hours against a task across a date range.
        </p>
      </div>
      <AssignmentForm
        users={users}
        tasks={tasks.map((t) => ({
          id: t.id,
          title: t.title,
          projectName: t.project.name,
          clientName: t.project.client.name,
        }))}
        defaultUserId={user}
        defaultTaskId={task}
      />
    </div>
  );
}
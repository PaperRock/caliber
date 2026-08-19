import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { AssignmentForm } from "@/components/forms/assignment-form";

export const metadata = { title: "Edit assignment | Caliber" };

export default async function EditAssignmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

  const { id } = await params;

  const [assignment, users, tasks] = await Promise.all([
    prisma.assignment.findUnique({
      where: { id },
      include: { task: { include: { project: { include: { client: true } } } } },
    }),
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

  if (!assignment) notFound();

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
        <h1 className="text-xl font-semibold tracking-tight">Edit assignment</h1>
        <p className="text-sm text-muted-foreground">
          Adjust the range, hours, or teammate for this scheduled work.
        </p>
      </div>
      <AssignmentForm
        assignment={assignment}
        users={users}
        tasks={tasks.map((t) => ({
          id: t.id,
          title: t.title,
          projectName: t.project.name,
          clientName: t.project.client.name,
        }))}
      />
    </div>
  );
}
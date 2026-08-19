import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { TaskForm } from "@/components/forms/task-form";

export const metadata = { title: "Edit task | Caliber" };

export default async function EditTaskPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) notFound();
  if (!admin && task.assigneeId !== user.id) notFound();

  const projects = await prisma.project.findMany({
    include: { client: true },
    orderBy: { name: "asc" },
  });

  const users = await prisma.user.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/tasks"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft />
        Back to tasks
      </Link>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Edit task</h1>
      </div>
      <TaskForm
        task={{
          id: task.id,
          title: task.title,
          description: task.description,
          projectId: task.projectId,
          assigneeId: task.assigneeId,
          status: task.status,
          estimatedHours: task.estimatedHours,
        }}
        projects={projects.map((p) => ({
          id: p.id,
          name: p.name,
          clientName: p.client.name,
        }))}
        users={users}
        forceAssigneeId={admin ? undefined : user.id}
      />
    </div>
  );
}
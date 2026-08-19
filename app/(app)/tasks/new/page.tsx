import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { TaskForm } from "@/components/forms/task-form";

export const metadata = { title: "New task | Caliber" };

export default async function NewTaskPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { project } = await searchParams;
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const projects = await prisma.project.findMany({
    where: { status: { in: ["ACTIVE", "ONHOLD"] } },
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
        <h1 className="text-xl font-semibold tracking-tight">New task</h1>
        <p className="text-sm text-muted-foreground">
          Assign work to a teammate under a project.
        </p>
      </div>
      <TaskForm
        projects={projects.map((p) => ({
          id: p.id,
          name: p.name,
          clientName: p.client.name,
        }))}
        users={users}
        defaultProjectId={project}
        forceAssigneeId={admin ? undefined : user.id}
      />
    </div>
  );
}
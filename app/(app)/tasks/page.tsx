import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { formatDuration } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { TaskStatusChanger } from "@/components/task-status-changer";
import { DriftBadge } from "@/components/drift-badge";

const columns = [
  { status: "TODO", label: "To do", accent: "bg-muted" },
  { status: "INPROGRESS", label: "In progress", accent: "bg-sky-500" },
  { status: "REVIEW", label: "In review", accent: "bg-violet-500" },
  { status: "DONE", label: "Done", accent: "bg-emerald-500" },
] as const;

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default async function TasksPage() {
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const tasks = await prisma.task.findMany({
    where: admin ? undefined : { assigneeId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      project: { include: { client: true } },
      assignee: true,
      timeEntries: true,
    },
  });

  const allTasks = await prisma.task.findMany({
    include: { project: true, assignee: true, timeEntries: true },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        description="Assign work and track where it stands."
        actions={
          <Button asChild>
            <Link href="/tasks/new">
              <Plus />
              New task
            </Link>
          </Button>
        }
      />

      {allTasks.length === 0 ? (
        <EmptyState
          title="No tasks yet"
          description="Create a task and assign it to a teammate."
          action={
            <Button asChild>
              <Link href="/tasks/new">New task</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 overflow-x-auto pb-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((column) => {
            const columnTasks = tasks.filter((t) => t.status === column.status);
            return (
              <div key={column.status} className="flex min-w-[240px] flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className={`size-2 rounded-full ${column.accent}`} />
                  <h2 className="text-sm font-semibold">{column.label}</h2>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {columnTasks.length}
                  </span>
                </div>
                <div className="flex flex-col gap-2 rounded-xl bg-muted/40 p-2">
                  {columnTasks.length === 0 ? (
                    <p className="px-2 py-4 text-center text-xs text-muted-foreground">
                      Nothing here
                    </p>
                  ) : (
                    columnTasks.map((task) => {
                      const loggedMinutes = task.timeEntries.reduce(
                        (sum, e) => sum + e.durationMinutes,
                        0,
                      );
                      return (
                        <div
                          key={task.id}
                          className="rounded-lg border bg-background p-3"
                        >
                          <Link
                            href={`/tasks/${task.id}/edit`}
                            className="text-sm font-medium hover:underline"
                          >
                            {task.title}
                          </Link>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {task.project.client.name} · {task.project.name}
                          </p>
                          <div className="mt-3 flex items-center gap-2">
                            <TaskStatusChanger taskId={task.id} status={task.status} />
                            {task.assignee && (
                              <span className="ml-auto flex items-center gap-1.5">
                                <Avatar className="size-5">
                                  <AvatarFallback className="text-[9px]">
                                    {initials(task.assignee.name)}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-xs text-muted-foreground">
                                  {task.assignee.name.split(" ")[0]}
                                </span>
                              </span>
                            )}
                          </div>
                          <p className="mt-2 text-xs text-muted-foreground">
                            {formatDuration(loggedMinutes)} logged
                            {task.estimatedHours
                              ? ` · ${task.estimatedHours}h est`
                              : ""}
                            <span className="ml-1.5 inline-flex align-middle">
                              <DriftBadge
                                estimatedHours={task.estimatedHours}
                                loggedMinutes={loggedMinutes}
                              />
                            </span>
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
import { notFound } from "next/navigation";
import Link from "next/link";
import { Pencil, Plus, FileText } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { computeProjectStats, sumInvoicedAmount } from "@/lib/project-stats";
import { formatMoney } from "@/lib/money";
import { formatDate, formatDuration } from "@/lib/format";
import { PageHeader, EmptyState, StatusBadge } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DriftBadge } from "@/components/drift-badge";
import { computeEstimateDrift } from "@/lib/schedule";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      client: true,
      invoices: {
        include: { payments: true },
        orderBy: { issueDate: "desc" },
      },
      tasks: {
        include: { assignee: true, timeEntries: true },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      },
    },
  });

  if (!project) notFound();

  const stats = computeProjectStats({
    budgetAmount: project.budgetAmount,
    budgetHours: project.budgetHours,
    billRate: project.billRate ?? project.client.defaultBillRate,
    costRate: project.costRate,
    timeEntries: project.tasks.flatMap((task) => task.timeEntries),
    invoicedAmount: sumInvoicedAmount(project.invoices),
  });

  const allTime = project.tasks.flatMap((task) => task.timeEntries);
  const unbilledHours = allTime
    .filter((e) => e.billable && !e.invoiced)
    .reduce((sum, e) => sum + e.durationMinutes, 0);

  const burn = stats.budgetBurn;

  const totalEstimated = project.tasks.reduce(
    (sum, task) => sum + (task.estimatedHours ?? 0),
    0,
  );
  const totalLoggedMinutes = allTime.reduce(
    (sum, e) => sum + e.durationMinutes,
    0,
  );
  const estimateDrift = computeEstimateDrift({
    estimatedHours: totalEstimated > 0 ? totalEstimated : null,
    loggedMinutes: totalLoggedMinutes,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={project.name}
        description={
          <>
            {project.client.name}
            {project.description ? ` · ${project.description}` : ""}
          </>
        }
        actions={
          <>
            <StatusBadge kind="project" status={project.status} />
            {admin && (
              <>
                <Button asChild variant="outline">
                  <Link href={`/projects/${project.id}/edit`}>
                    <Pencil />
                    Edit
                  </Link>
                </Button>
                <Button asChild>
                  <Link href="/tasks/new">
                    <Plus />
                    Add task
                  </Link>
                </Button>
              </>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Budget
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {project.budgetAmount == null
                ? "—"
                : formatMoney(project.budgetAmount, project.client.currency)}
            </p>
            {project.budgetHours != null && (
              <p className="text-xs text-muted-foreground">
                {project.budgetHours} budgeted hours
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Hours logged
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {stats.loggedHours.toFixed(1)}
              <span className="text-sm font-normal text-muted-foreground">
                {" "}
                / {project.budgetHours ?? "∞"}h
              </span>
            </p>
            <div className="mt-2">
              <Progress
                value={burn == null ? 0 : Math.min(100, burn)}
                className={
                  burn != null && burn > 100
                    ? "[&>div]:bg-destructive"
                    : burn != null && burn > 75
                      ? "[&>div]:bg-amber-500"
                      : ""
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Billable value
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {stats.rate
                ? formatMoney(stats.potentialRevenue, project.client.currency)
                : "—"}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatDuration(unbilledHours)} unbilled ·{" "}
              {formatMoney(stats.unbilledValue, project.client.currency)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Profitability
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={`text-2xl font-semibold ${
                stats.profit < 0 ? "text-destructive" : ""
              }`}
            >
              {stats.rate
                ? formatMoney(stats.profit, project.client.currency)
                : "—"}
            </p>
            <p className="text-xs text-muted-foreground">
              {stats.margin.toFixed(0)}% margin ·{" "}
              {formatMoney(stats.cost, project.client.currency)} cost
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Tasks</h2>
            {estimateDrift.status && (
              <p className="text-xs text-muted-foreground">
                Estimates: {totalEstimated.toFixed(1)}h ·{" "}
                {stats.loggedHours.toFixed(1)}h logged ·{" "}
                {estimateDrift.driftPct?.toFixed(0)}%
              </p>
            )}
            {admin && (
              <Button asChild variant="outline" size="sm">
                <Link href="/tasks">View all</Link>
              </Button>
            )}
          </div>
          {project.tasks.length === 0 ? (
            <EmptyState title="No tasks yet" description="Assign work to get started." />
          ) : (
            <div className="rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    <TableHead>Assignee</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Hours</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {project.tasks.map((task) => {
                    const taskMinutes = task.timeEntries.reduce(
                      (sum, e) => sum + e.durationMinutes,
                      0,
                    );
                    return (
                      <TableRow key={task.id}>
                        <TableCell className="font-medium">
                          <Link href={`/tasks/${task.id}/edit`} className="hover:underline">
                            {task.title}
                          </Link>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {task.assignee?.name ?? "Unassigned"}
                        </TableCell>
                        <TableCell>
                          <StatusBadge kind="task" status={task.status} />
                        </TableCell>
                        <TableCell>
                          {formatDuration(taskMinutes)}
                          {task.estimatedHours && (
                            <span className="ml-1 text-xs text-muted-foreground">
                              / {task.estimatedHours}h est
                            </span>
                          )}
                          <span className="ml-2 inline-flex align-middle">
                            <DriftBadge
                              estimatedHours={task.estimatedHours}
                              loggedMinutes={taskMinutes}
                            />
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Invoices</h2>
            {admin && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/invoices/new?project=${project.id}`}>
                  <FileText />
                  New
                </Link>
              </Button>
            )}
          </div>
          {project.invoices.length === 0 ? (
            <EmptyState title="No invoices yet" description="Bill unbilled time from this project." />
          ) : (
            <div className="space-y-2">
              {project.invoices.map((invoice) => (
                <Link
                  key={invoice.id}
                  href={`/invoices/${invoice.id}`}
                  className="block rounded-xl border p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{invoice.number}</span>
                    <StatusBadge kind="invoice" status={invoice.status} />
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatDate(invoice.issueDate)} ·{" "}
                    {formatMoney(invoice.totalAmount, invoice.currency)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
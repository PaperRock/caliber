import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { computeProjectStats, sumInvoicedAmount } from "@/lib/project-stats";
import { formatMoney } from "@/lib/money";
import { formatDuration } from "@/lib/format";
import { PageHeader, EmptyState, StatusBadge } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string }>;
}) {
  const { client } = await searchParams;
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const projects = await prisma.project.findMany({
    where: client ? { clientId: client } : undefined,
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      client: true,
      invoices: { select: { status: true, totalAmount: true } },
      tasks: { include: { timeEntries: true } },
    },
  });

  const totalProjectValue = projects
    .filter((p) => p.status !== "ARCHIVED")
    .reduce(
      (sum, p) =>
        sum +
        computeProjectStats({
          budgetAmount: p.budgetAmount,
          budgetHours: p.budgetHours,
          billRate: p.billRate ?? p.client.defaultBillRate,
          costRate: p.costRate,
          timeEntries: p.tasks.flatMap((task) => task.timeEntries),
          invoicedAmount: sumInvoicedAmount(p.invoices),
        }).potentialRevenue,
      0,
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description={`${projects.length} projects · ${formatMoney(totalProjectValue)} billable pipeline`}
        actions={
          admin && (
            <Button asChild>
              <Link href="/projects/new">
                <Plus />
                New project
              </Link>
            </Button>
          )
        }
      />

      {projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Create a project under a client to assign work and track a budget."
          action={
            admin && (
              <Button asChild>
                <Link href="/projects/new">New project</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Hours logged</TableHead>
                <TableHead>Budget burn</TableHead>
                <TableHead>Billable value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => {
                const stats = computeProjectStats({
                  budgetAmount: project.budgetAmount,
                  budgetHours: project.budgetHours,
                  billRate: project.billRate ?? project.client.defaultBillRate,
                  costRate: project.costRate,
                  timeEntries: project.tasks.flatMap((task) => task.timeEntries),
                  invoicedAmount: sumInvoicedAmount(project.invoices),
                });
                return (
                  <TableRow key={project.id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/projects/${project.id}`}
                        className="hover:underline"
                      >
                        {project.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {project.client.name}
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="project" status={project.status} />
                    </TableCell>
                    <TableCell>{formatDuration(stats.loggedMinutes)}</TableCell>
                    <TableCell>
                      {stats.budgetBurn == null ? (
                        "—"
                      ) : (
                        <div className="flex w-24 flex-col gap-1">
                          <Progress
                            value={Math.min(100, stats.budgetBurn)}
                            className={
                              stats.budgetBurn > 100
                                ? "[&>div]:bg-destructive"
                                : stats.budgetBurn > 75
                                  ? "[&>div]:bg-amber-500"
                                  : ""
                            }
                          />
                          <span className="text-xs text-muted-foreground">
                            {Math.round(stats.budgetBurn)}%
                          </span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {project.billRate ?? project.client.defaultBillRate
                        ? formatMoney(
                            stats.potentialRevenue,
                            project.client.currency,
                          )
                        : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
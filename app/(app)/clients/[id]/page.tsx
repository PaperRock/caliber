import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  FileText,
  Timer,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { computeProjectStats } from "@/lib/project-stats";
import { computeInvoiceStatus } from "@/lib/invoice-math";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/format";
import {
  PageHeader,
  EmptyState,
  StatusBadge,
} from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata = { title: "Client | Caliber" };

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      projects: {
        orderBy: { name: "asc" },
        include: {
          invoices: { select: { status: true, totalAmount: true } },
          tasks: { include: { timeEntries: true } },
        },
      },
      invoices: {
        orderBy: { issueDate: "desc" },
        include: { payments: true, project: true },
      },
    },
  });

  if (!client) notFound();

  const activeInvoices = client.invoices.filter((i) => i.status !== "CANCELLED");
  const billed = activeInvoices.reduce((sum, i) => sum + i.totalAmount, 0);
  const collected = activeInvoices.reduce(
    (sum, i) => sum + i.payments.reduce((s, p) => s + p.amount, 0),
    0,
  );
  const outstanding = activeInvoices.reduce((sum, invoice) => {
    if (invoice.status === "PAID" || invoice.status === "DRAFT") return sum;
    const paid = invoice.payments.reduce((s, p) => s + p.amount, 0);
    return sum + Math.max(0, invoice.totalAmount - paid);
  }, 0);

  const projectRows = client.projects.map((project) => {
    const timeEntries = project.tasks.flatMap((task) => task.timeEntries);
    const stats = computeProjectStats({
      budgetAmount: project.budgetAmount,
      budgetHours: project.budgetHours,
      billRate: project.billRate ?? client.defaultBillRate,
      costRate: project.costRate,
      timeEntries,
      invoicedAmount: 0,
    });
    return { project, ...stats };
  });
  const unbilledValue = projectRows.reduce((sum, row) => sum + row.unbilledValue, 0);

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link href="/clients">
          <ArrowLeft />
          Back to clients
        </Link>
      </Button>

      <PageHeader
        title={client.name}
        description={[client.company, client.email, client.active ? null : "Inactive"]
          .filter(Boolean)
          .join(" · ")}
        actions={
          admin && (
            <Button asChild variant="outline">
              <Link href={`/clients/${client.id}/edit`}>Edit client</Link>
            </Button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <Wallet className="size-4" />
              Billed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {formatMoney(billed, client.currency)}
            </p>
            <p className="text-xs text-muted-foreground">
              {client.defaultBillRate
                ? `Default rate ${formatMoney(client.defaultBillRate, client.currency)}/hr`
                : "No default rate set"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <Banknote className="size-4" />
              Collected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
              {formatMoney(collected, client.currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <TrendingUp className="size-4" />
              Outstanding
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {formatMoney(outstanding, client.currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <Timer className="size-4" />
              Unbilled value
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {formatMoney(unbilledValue, client.currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Projects</h2>
          {projectRows.length === 0 ? (
            <EmptyState
              title="No projects yet"
              description="Create a project for this client to start tracking work."
              action={
                admin && (
                  <Button asChild>
                    <Link href={`/projects/new?client=${client.id}`}>
                      New project
                    </Link>
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-2">
              {projectRows.map(({ project, budgetBurn, unbilledHours, unbilledValue: value }) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="flex items-center gap-3 rounded-xl border p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{project.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {project.status.toLowerCase().replace("_", " ")}
                    </p>
                  </div>
                  <div className="w-24">
                    <Progress
                      value={budgetBurn == null ? 0 : Math.min(100, budgetBurn)}
                      className={
                        budgetBurn != null && budgetBurn > 100
                          ? "[&>div]:bg-destructive"
                          : budgetBurn != null && budgetBurn > 75
                            ? "[&>div]:bg-amber-500"
                            : ""
                      }
                    />
                  </div>
                  <span className="w-14 text-right text-sm font-medium">
                    {budgetBurn == null ? "—" : `${Math.round(budgetBurn)}%`}
                  </span>
                  <span className="w-28 text-right text-sm text-muted-foreground">
                    {unbilledHours > 0
                      ? `${formatMoney(value, client.currency)} unbilled`
                      : "No unbilled time"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold">Invoices</h2>
          {client.invoices.length === 0 ? (
            <div className="rounded-xl border p-4 text-sm text-muted-foreground">
              No invoices for this client yet.
            </div>
          ) : (
            <div className="rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Number</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {client.invoices.map((invoice) => {
                    const paid = invoice.payments.reduce((s, p) => s + p.amount, 0);
                    const status = computeInvoiceStatus(
                      invoice.status,
                      paid,
                      invoice.totalAmount,
                      invoice.dueDate,
                    );
                    return (
                      <TableRow key={invoice.id}>
                        <TableCell className="font-medium">
                          <Link
                            href={`/invoices/${invoice.id}`}
                            className="hover:underline"
                          >
                            {invoice.number}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(invoice.issueDate)}
                          </p>
                        </TableCell>
                        <TableCell className="text-right">
                          {formatMoney(invoice.totalAmount, client.currency)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge kind="invoice" status={status} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
          {admin && client.invoices.length > 0 && (
            <div className="mt-3 flex justify-end">
              <Button asChild variant="outline" size="sm">
                <Link href={`/invoices/new?client=${client.id}`}>
                  <FileText />
                  Invoice this client
                </Link>
              </Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
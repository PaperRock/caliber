import Link from "next/link";
import {
  startOfWeek,
  endOfWeek,
  differenceInCalendarDays,
  startOfMonth,
} from "date-fns";
import { Wallet, TrendingUp, Clock, AlertTriangle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { computeProjectStats } from "@/lib/project-stats";
import { computeWeekCapacity } from "@/lib/schedule";
import { formatMoney } from "@/lib/money";
import { formatDuration } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { RevenueChart } from "@/components/charts/revenue-chart";
import { ClientProfitChart } from "@/components/charts/client-profit-chart";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const activeUsers = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
  });
  const activeUserIds = activeUsers.map((u) => u.id);

  const [
    invoices,
    payments,
    timeEntries,
    weekEntries,
    projects,
    assignments,
    timeOff,
  ] = await Promise.all([
    prisma.invoice.findMany({
      include: {
        payments: true,
        client: true,
        _count: { select: { payments: true } },
      },
      orderBy: { issueDate: "asc" },
    }),
    prisma.payment.findMany(),
    prisma.timeEntry.findMany({
      include: { task: { include: { project: { include: { client: true } } } } },
    }),
    prisma.timeEntry.findMany({ where: { date: { gte: weekStart, lte: weekEnd } } }),
    prisma.project.findMany({
      where: { status: { in: ["ACTIVE", "ONHOLD"] } },
      include: {
        client: true,
        invoices: { select: { status: true, totalAmount: true } },
        tasks: { include: { timeEntries: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.assignment.findMany({
      where: {
        userId: { in: activeUserIds },
        startDate: { lte: weekEnd },
        endDate: { gte: weekStart },
      },
      select: { userId: true, startDate: true, endDate: true, durationMinutes: true },
    }),
    prisma.timeOff.findMany({
      where: {
        userId: { in: activeUserIds },
        startDate: { lte: weekEnd },
        endDate: { gte: weekStart },
      },
      select: { userId: true, startDate: true, endDate: true },
    }),
  ]);

  const activeInvoices = invoices.filter((i) => i.status !== "CANCELLED");
  const billed = activeInvoices.reduce((sum, i) => sum + i.totalAmount, 0);
  const collected = payments.reduce((sum, p) => sum + p.amount, 0);
  const outstanding = billed - collected;

  const weekMinutes = weekEntries.reduce((sum, e) => sum + e.durationMinutes, 0);

  const capacityRows = activeUsers.map((u) => {
    const week = computeWeekCapacity(
      { weekStart },
      {
        assignments: assignments
          .filter((a) => a.userId === u.id)
          .map((a) => ({
            startDate: a.startDate,
            endDate: a.endDate,
            durationMinutes: a.durationMinutes,
          })),
        timeOff: timeOff
          .filter((t) => t.userId === u.id)
          .map((t) => ({ startDate: t.startDate, endDate: t.endDate })),
      },
    );
    const logged = weekEntries
      .filter((e) => e.userId === u.id)
      .reduce((sum, e) => sum + e.durationMinutes, 0);
    return { user: u, week, logged };
  });
  const scheduledMinutes = capacityRows.reduce(
    (sum, row) => sum + row.week.totalScheduled,
    0,
  );
  const scheduleCapacity = capacityRows.reduce(
    (sum, row) => sum + row.week.totalCapacity,
    0,
  );
  const scheduledPct =
    scheduleCapacity > 0 ? (scheduledMinutes / scheduleCapacity) * 100 : 0;

  const billable = timeEntries.filter((e) => e.billable);

  const agingBuckets = [
    { label: "0–30 days", min: 0, max: 30 },
    { label: "31–60 days", min: 31, max: 60 },
    { label: "61–90 days", min: 61, max: 90 },
    { label: "90+ days", min: 91, max: Infinity },
  ];

  const aging = agingBuckets.map((bucket) => {
    let amount = 0;
    for (const invoice of activeInvoices) {
      if (["PAID", "DRAFT"].includes(invoice.status)) continue;
      const paid = invoice.payments.reduce((s, p) => s + p.amount, 0);
      const balance = Math.max(0, invoice.totalAmount - paid);
      if (balance === 0) continue;
      const days = differenceInCalendarDays(now, invoice.dueDate);
      if (days >= bucket.min && (days <= bucket.max || bucket.max === Infinity)) {
        amount += balance;
      }
    }
    return { label: bucket.label, amount };
  });

  const monthlyRevenue = new Map<string, { billed: number; collected: number }>();
  for (const invoice of activeInvoices) {
    const month = startOfMonth(invoice.issueDate).toISOString().slice(0, 7);
    const entry = monthlyRevenue.get(month) ?? { billed: 0, collected: 0 };
    entry.billed += invoice.totalAmount;
    monthlyRevenue.set(month, entry);
  }
  for (const payment of payments) {
    const month = startOfMonth(payment.date).toISOString().slice(0, 7);
    const entry = monthlyRevenue.get(month) ?? { billed: 0, collected: 0 };
    entry.collected += payment.amount;
    monthlyRevenue.set(month, entry);
  }
  const monthlyData = [...monthlyRevenue.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, values]) => ({ month, ...values }));

  const perClient = new Map<
    string,
    { name: string; currency: string; billed: number; cost: number }
  >();
  for (const invoice of activeInvoices) {
    const entry = perClient.get(invoice.client.name) ?? {
      name: invoice.client.name,
      currency: invoice.currency,
      billed: 0,
      cost: 0,
    };
    entry.billed += invoice.totalAmount;
    perClient.set(invoice.client.name, entry);
  }
  for (const entry of billable) {
    const clientName = entry.task.project.client.name;
    const existing = perClient.get(clientName);
    if (!existing) continue;
    existing.cost += Math.round(
      (entry.durationMinutes / 60) * (entry.task.project.costRate ?? 0),
    );
  }
  const clientData = [...perClient.values()].sort((a, b) => b.billed - a.billed);

  const projectRows = projects
    .map((project) => {
      const stats = computeProjectStats({
        budgetAmount: project.budgetAmount,
        budgetHours: project.budgetHours,
        billRate: project.billRate ?? project.client.defaultBillRate,
        costRate: project.costRate,
        timeEntries: project.tasks.flatMap((task) => task.timeEntries),
        invoicedAmount: 0,
      });
      return {
        project,
        unbilledHours: stats.unbilledHours,
        unbilledValue: stats.unbilledValue,
        burn: stats.budgetBurn,
        currency: project.client.currency,
      };
    })
    .sort((a, b) => {
      const burnA = a.burn ?? 0;
      const burnB = b.burn ?? 0;
      return burnB - burnA;
    });

  const unbilledRows = projectRows
    .filter((row) => row.unbilledHours > 0)
    .sort((a, b) => b.unbilledValue - a.unbilledValue);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Welcome back, ${user.name.split(" ")[0]}. Here's where things stand.`}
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
            <p className="text-2xl font-semibold">{formatMoney(billed)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <TrendingUp className="size-4" />
              Collected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatMoney(collected)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <AlertTriangle className="size-4" />
              Outstanding
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatMoney(outstanding)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <Clock className="size-4" />
              Scheduled utilization
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{scheduledPct.toFixed(0)}%</p>
            <p className="text-xs text-muted-foreground">
              {formatDuration(scheduledMinutes)} scheduled ·{" "}
              {formatDuration(scheduleCapacity)} capacity ·{" "}
              {formatDuration(weekMinutes)} logged
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Billed vs collected</CardTitle>
          </CardHeader>
          <CardContent>
            <RevenueChart data={monthlyData} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Client profitability</CardTitle>
          </CardHeader>
          <CardContent>
            <ClientProfitChart data={clientData} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Budget burn</h2>
          {projects.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active projects.</p>
          ) : (
            <div className="space-y-2">
              {projectRows.map(({ project, burn, currency }) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="flex items-center gap-3 rounded-xl border p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{project.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {project.client.name}
                    </p>
                  </div>
                  <div className="w-28">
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
                  <span className="w-14 text-right text-sm font-medium">
                    {burn == null ? "—" : `${Math.round(burn)}%`}
                  </span>
                  <span className="w-24 text-right text-sm text-muted-foreground">
                    {project.budgetAmount
                      ? formatMoney(project.budgetAmount, currency)
                      : "—"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold">Outstanding aging</h2>
          <div className="rounded-xl border">
            {aging.map((bucket, index) => (
              <div
                key={bucket.label}
                className={`flex items-center justify-between p-3 text-sm ${
                  index > 0 ? "border-t" : ""
                }`}
              >
                <span className="text-muted-foreground">{bucket.label}</span>
                <span className="font-medium">{formatMoney(bucket.amount)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Team capacity</h2>
          <Button asChild variant="outline" size="sm">
            <Link href="/schedule">Open schedule</Link>
          </Button>
        </div>
        {capacityRows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active teammates.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {capacityRows.map(({ user: person, week, logged }) => (
              <div key={person.id} className="rounded-xl border p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{person.name}</p>
                  <span
                    className={`text-xs font-medium ${
                      week.utilization > 100
                        ? "text-destructive"
                        : week.utilization > 80
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-muted-foreground"
                    }`}
                  >
                    {week.utilization.toFixed(0)}% scheduled
                  </span>
                </div>
                <Progress
                  value={Math.min(100, week.utilization)}
                  className={`mt-2 ${
                    week.utilization > 100
                      ? "[&>div]:bg-destructive"
                      : week.utilization > 80
                        ? "[&>div]:bg-amber-500"
                        : ""
                  }`}
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  {formatDuration(week.totalScheduled)} scheduled ·{" "}
                  {formatDuration(week.totalCapacity)} capacity ·{" "}
                  {formatDuration(logged)} logged
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Unbilled time</h2>
          {admin && (
            <Button asChild variant="outline" size="sm">
              <Link href="/invoices/new">Invoice it</Link>
            </Button>
          )}
        </div>
        {unbilledRows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing unbilled — everything&apos;s been invoiced.
          </p>
        ) : (
          <div className="space-y-2">
            {unbilledRows.map(({ project, unbilledHours, unbilledValue, currency }) => (
              <div
                key={project.id}
                className="flex items-center justify-between rounded-xl border p-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <Link href={`/projects/${project.id}`} className="font-medium hover:underline">
                    {project.name}
                  </Link>
                  <span className="text-muted-foreground">
                    {project.client.name}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-muted-foreground">
                    {unbilledHours.toFixed(1)}h
                  </span>
                  <span className="w-24 text-right font-medium">
                    {formatMoney(unbilledValue, currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
import Link from "next/link";
import { Plus, Trash2, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { deleteTimeEntry } from "@/app/actions/time";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { formatDate, formatDuration } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function TimePage() {
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const entries = await prisma.timeEntry.findMany({
    where: admin ? undefined : { userId: user.id },
    orderBy: { date: "desc" },
    take: 100,
    include: {
      task: { include: { project: { include: { client: true } } } },
      user: { select: { id: true, name: true } },
    },
  });

  const allEntries = await prisma.timeEntry.findMany({
    select: { durationMinutes: true, billable: true, invoiced: true },
  });

  const totalMinutes = allEntries.reduce((sum, e) => sum + e.durationMinutes, 0);
  const billableMinutes = allEntries
    .filter((e) => e.billable)
    .reduce((sum, e) => sum + e.durationMinutes, 0);
  const unbilledMinutes = allEntries
    .filter((e) => e.billable && !e.invoiced)
    .reduce((sum, e) => sum + e.durationMinutes, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Time tracking"
        description="Log the hours behind the work."
        actions={
          <Button asChild>
            <Link href="/time/new">
              <Plus />
              Log time
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total logged
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatDuration(totalMinutes)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Billable
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatDuration(billableMinutes)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Unbilled
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatDuration(unbilledMinutes)}</p>
          </CardContent>
        </Card>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          title="No time logged yet"
          description="Log your first time entry against a task."
          action={
            <Button asChild>
              <Link href="/time/new">Log time</Link>
            </Button>
          }
        />
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Task</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Billing</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => {
                const editable = admin || entry.userId === user.id;
                return (
                  <TableRow key={entry.id}>
                    <TableCell>{formatDate(entry.date)}</TableCell>
                    <TableCell className="font-medium">
                      {entry.task.title}
                      {entry.notes && (
                        <p className="max-w-[220px] truncate text-xs text-muted-foreground">
                          {entry.notes}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {entry.task.project.name}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {entry.user.name}
                    </TableCell>
                    <TableCell>{formatDuration(entry.durationMinutes)}</TableCell>
                    <TableCell>
                      {entry.invoiced ? (
                        <Badge variant="secondary">Invoiced</Badge>
                      ) : entry.billable ? (
                        <Badge variant="secondary">Billable</Badge>
                      ) : (
                        <Badge variant="outline">Non-billable</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {editable && !entry.invoiced && (
                        <div className="flex justify-end gap-1">
                          <Button asChild variant="ghost" size="icon-sm" aria-label="Edit">
                            <Link href={`/time/${entry.id}/edit`}>
                              <Pencil />
                            </Link>
                          </Button>
                          <form action={deleteTimeEntry.bind(null, entry.id)}>
                            <Button variant="ghost" size="icon-sm" type="submit" aria-label="Delete">
                              <Trash2 />
                            </Button>
                          </form>
                        </div>
                      )}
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
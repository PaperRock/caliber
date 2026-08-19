import Link from "next/link";
import {
  addWeeks,
  eachDayOfInterval,
  format,
  isValid,
  parseISO,
  startOfWeek,
  endOfWeek,
} from "date-fns";
import { ChevronLeft, ChevronRight, Plus, CalendarDays, Pencil, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { computeWeekCapacity } from "@/lib/schedule";
import { currentWeekStart, toDateInputValue, formatDate } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteAssignment } from "@/app/actions/assignments";

export const metadata = { title: "Schedule | Caliber" };

const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string; error?: string }>;
}) {
  const { week, error } = await searchParams;
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const parsed = week && isValid(parseISO(week)) ? parseISO(week) : null;
  const weekStart = startOfWeek(parsed ?? currentWeekStart(), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
  const prevWeek = toDateInputValue(addWeeks(weekStart, -1));
  const nextWeek = toDateInputValue(addWeeks(weekStart, 1));

  const users = await prisma.user.findMany({
    where: admin ? { isActive: true } : { id: user.id },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  const userIds = users.map((u) => u.id);

  const [assignments, timeOff, timeEntries] = await Promise.all([
    prisma.assignment.findMany({
      where: {
        userId: { in: userIds },
        startDate: { lte: weekEnd },
        endDate: { gte: weekStart },
      },
      include: {
        task: { include: { project: { include: { client: true } } } },
        user: true,
      },
      orderBy: { startDate: "asc" },
    }),
    prisma.timeOff.findMany({
      where: {
        userId: { in: userIds },
        startDate: { lte: weekEnd },
        endDate: { gte: weekStart },
      },
      include: { user: true },
      orderBy: { startDate: "asc" },
    }),
    prisma.timeEntry.findMany({
      where: { userId: { in: userIds }, date: { gte: weekStart, lte: weekEnd } },
      select: { userId: true, durationMinutes: true },
    }),
  ]);

  const loggedByUser = new Map<string, number>();
  for (const entry of timeEntries) {
    loggedByUser.set(
      entry.userId,
      (loggedByUser.get(entry.userId) ?? 0) + entry.durationMinutes,
    );
  }

  const rows = users.map((u) => {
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
    const logged = loggedByUser.get(u.id) ?? 0;
    return { user: u, week, logged };
  });

  const weekLabel = `${format(weekStart, "MMM d")} – ${format(weekEnd, "MMM d, yyyy")}`;
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Schedule"
        description={`Team capacity for ${weekLabel}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/time-off">
                <CalendarDays />
                Time off
              </Link>
            </Button>
            {admin && (
              <Button asChild>
                <Link href="/schedule/new">
                  <Plus />
                  Schedule hours
                </Link>
              </Button>
            )}
          </>
        }
      />

      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          Please check the form and try again.
        </div>
      )}

      <div className="flex items-center justify-between">
        <Button asChild variant="outline" size="sm">
          <Link href={`/schedule?week=${prevWeek}`}>
            <ChevronLeft />
            Previous week
          </Link>
        </Button>
        <span className="text-sm font-medium">{weekLabel}</span>
        <Button asChild variant="outline" size="sm">
          <Link href={`/schedule?week=${nextWeek}`}>
            Next week
            <ChevronRight />
          </Link>
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No active teammates to schedule.</p>
      ) : (
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[720px] space-y-3">
            <div className="grid grid-cols-[160px_repeat(7,1fr)] gap-1">
              <div />
              {days.map((day, index) => (
                <div
                  key={day.toISOString()}
                  className={`text-center text-xs font-medium ${
                    index >= 5 ? "text-muted-foreground" : ""
                  }`}
                >
                  {dayLabels[index]}
                  <p className="font-normal text-muted-foreground">
                    {format(day, "MMM d")}
                  </p>
                </div>
              ))}
            </div>

            {rows.map(({ user: person, week, logged }) => (
              <div key={person.id} className="rounded-xl border p-3">
                <div className="grid grid-cols-[160px_repeat(7,1fr)] items-center gap-1">
                  <div>
                    <p className="text-sm font-medium">{person.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(weekStart)} – {formatDate(weekEnd)}
                    </p>
                  </div>
                  {week.days.map((day) => (
                    <div
                      key={day.date.toISOString()}
                      className={`flex min-h-9 items-center justify-center rounded-md text-xs ${
                        day.off
                          ? "bg-muted text-muted-foreground"
                          : day.scheduled > 0
                            ? day.overAllocated
                              ? "bg-destructive/15 font-medium text-destructive"
                              : "bg-primary/10 font-medium"
                            : day.isWorkday
                              ? "bg-muted/50 text-muted-foreground"
                              : "bg-transparent"
                      }`}
                    >
                      {day.off
                        ? "Off"
                        : day.scheduled > 0
                          ? `${(day.scheduled / 60).toFixed(1)}h`
                          : day.isWorkday
                            ? "—"
                            : ""}
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-2 pl-[168px]">
                  <div className="h-1.5 w-40 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full ${
                        week.utilization > 100
                          ? "bg-destructive"
                          : week.utilization > 80
                            ? "bg-amber-500"
                            : "bg-primary"
                      }`}
                      style={{ width: `${Math.min(100, week.utilization)}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {week.utilization.toFixed(0)}% of{" "}
                    {(week.totalCapacity / 60).toFixed(1)}h capacity
                  </span>
                  <span className="text-xs text-muted-foreground">
                    · {(week.totalScheduled / 60).toFixed(1)}h scheduled
                  </span>
                  <span className="text-xs text-muted-foreground">
                    · {(logged / 60).toFixed(1)}h logged
                  </span>
                  {week.timeOffDays > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      {week.timeOffDays}d off
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {admin && assignments.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold">Assigned hours this week</h2>
          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Task</TableHead>
                  <TableHead>Teammate</TableHead>
                  <TableHead>Range</TableHead>
                  <TableHead className="text-right">Planned</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignments.map((assignment) => (
                  <TableRow key={assignment.id}>
                    <TableCell className="font-medium">
                      {assignment.task.title}
                      <p className="text-xs text-muted-foreground">
                        {assignment.task.project.client.name} ·{" "}
                        {assignment.task.project.name}
                      </p>
                    </TableCell>
                    <TableCell>{assignment.user.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(assignment.startDate)} – {formatDate(assignment.endDate)}
                    </TableCell>
                    <TableCell className="text-right">
                      {(assignment.durationMinutes / 60).toFixed(1)}h
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="icon-sm" aria-label="Edit assignment">
                          <Link href={`/schedule/${assignment.id}/edit`}>
                            <Pencil />
                          </Link>
                        </Button>
                        <form action={deleteAssignment.bind(null, assignment.id)}>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            type="submit"
                            aria-label="Delete assignment"
                          >
                            <Trash2 />
                          </Button>
                        </form>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
    </div>
  );
}
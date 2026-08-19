import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TimeOffForm } from "@/components/forms/time-off-form";
import { deleteTimeOff } from "@/app/actions/timeoff";

export const metadata = { title: "Time off | Caliber" };

export default async function TimeOffPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const where = admin ? {} : { userId: user.id };

  const [userList, entries] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.timeOff.findMany({
      where,
      include: { user: true },
      orderBy: { startDate: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link href="/schedule">
          <ArrowLeft />
          Back to schedule
        </Link>
      </Button>

      <PageHeader
        title="Time off"
        description="Non-work days reduce capacity on the schedule."
      />

      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          Please check the form and try again.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {entries.length === 0 ? (
            <EmptyState
              title="No time off recorded"
              description="Add vacation, sick days, and holidays so scheduling accounts for them."
            />
          ) : (
            <div className="space-y-2">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-xl border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{entry.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {admin ? `${entry.user.name} · ` : ""}
                      {formatDate(entry.startDate)} – {formatDate(entry.endDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{entry.label}</Badge>
                    {(admin || entry.userId === user.id) && (
                      <form action={deleteTimeOff.bind(null, entry.id)}>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          type="submit"
                          aria-label="Delete time off"
                        >
                          <Trash2 />
                        </Button>
                      </form>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <TimeOffForm users={userList} currentUserId={user.id} isAdmin={admin} />
      </div>
    </div>
  );
}
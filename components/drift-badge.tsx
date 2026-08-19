import { computeEstimateDrift } from "@/lib/schedule";
import { Badge } from "@/components/ui/badge";

const styles = {
  ON_TRACK: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  AT_RISK: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  OVER: "bg-destructive/15 text-destructive",
};

const labels = {
  ON_TRACK: "On track",
  AT_RISK: "At risk",
  OVER: "Over estimate",
};

export function DriftBadge({
  estimatedHours,
  loggedMinutes,
}: {
  estimatedHours: number | null;
  loggedMinutes: number;
}) {
  const drift = computeEstimateDrift({ estimatedHours, loggedMinutes });
  if (!drift.status) return null;

  return (
    <Badge variant="secondary" className={styles[drift.status]}>
      {labels[drift.status]}
    </Badge>
  );
}
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center",
        className,
      )}
    >
      {icon && <div className="mb-3 text-muted-foreground">{icon}</div>}
      <h3 className="text-sm font-semibold">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const projectStatusStyles: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: "Active", className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  ONHOLD: { label: "On hold", className: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  COMPLETED: { label: "Completed", className: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  ARCHIVED: { label: "Archived", className: "bg-muted text-muted-foreground" },
};

const taskStatusStyles: Record<string, { label: string; className: string }> = {
  TODO: { label: "To do", className: "bg-muted text-muted-foreground" },
  INPROGRESS: { label: "In progress", className: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  REVIEW: { label: "In review", className: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
  DONE: { label: "Done", className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  CANCELLED: { label: "Cancelled", className: "bg-muted text-muted-foreground" },
};

const invoiceStatusStyles: Record<string, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-muted text-muted-foreground" },
  SENT: { label: "Sent", className: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  PARTIAL: { label: "Partially paid", className: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  PAID: { label: "Paid", className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  OVERDUE: { label: "Overdue", className: "bg-destructive/10 text-destructive" },
  CANCELLED: { label: "Cancelled", className: "bg-muted text-muted-foreground" },
};

export function StatusBadge({
  kind,
  status,
}: {
  kind: "project" | "task" | "invoice";
  status: string;
}) {
  const map =
    kind === "project"
      ? projectStatusStyles
      : kind === "task"
        ? taskStatusStyles
        : invoiceStatusStyles;
  const style = map[status] ?? { label: status, className: "bg-muted text-muted-foreground" };
  return <Badge variant="secondary" className={style.className}>{style.label}</Badge>;
}

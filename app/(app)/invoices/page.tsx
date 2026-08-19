import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { computeInvoiceStatus } from "@/lib/invoice-math";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/format";
import { PageHeader, EmptyState, StatusBadge } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function InvoicesPage() {
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const invoices = await prisma.invoice.findMany({
    orderBy: [{ issueDate: "desc" }],
    include: {
      client: true,
      project: true,
      payments: true,
    },
  });

  const totalOutstanding = invoices
    .filter((invoice) => !["PAID", "CANCELLED", "DRAFT"].includes(invoice.status))
    .reduce((sum, invoice) => {
      const paid = invoice.payments.reduce((s, p) => s + p.amount, 0);
      return sum + Math.max(0, invoice.totalAmount - paid);
    }, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        description={`${invoices.length} invoices · ${formatMoney(totalOutstanding)} outstanding`}
        actions={
          admin && (
            <Button asChild>
              <Link href="/invoices/new">
                <Plus />
                New invoice
              </Link>
            </Button>
          )
        }
      />

      {invoices.length === 0 ? (
        <EmptyState
          title="No invoices yet"
          description="Turn unbilled time into an invoice for a client."
          action={
            admin && (
              <Button asChild>
                <Link href="/invoices/new">New invoice</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Number</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => {
                const paid = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
                const balance = Math.max(0, invoice.totalAmount - paid);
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
                      {invoice.project && (
                        <p className="text-xs text-muted-foreground">
                          {invoice.project.name}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>{invoice.client.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(invoice.issueDate)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(invoice.dueDate)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatMoney(invoice.totalAmount, invoice.currency)}
                    </TableCell>
                    <TableCell className="text-right">
                      {status === "PAID" ? (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Paid
                        </span>
                      ) : (
                        formatMoney(balance, invoice.currency)
                      )}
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
    </div>
  );
}
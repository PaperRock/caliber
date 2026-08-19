import { notFound } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Printer, Send, Trash2, XCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  markInvoiceSent,
  cancelInvoice,
  deleteInvoice,
} from "@/app/actions/invoices";
import { deletePayment } from "@/app/actions/payments";
import { computeInvoiceStatus } from "@/lib/invoice-math";
import { formatMoney, formatRate } from "@/lib/money";
import { formatDate } from "@/lib/format";
import {
  PageHeader,
  EmptyState,
  StatusBadge,
} from "@/components/page-header";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaymentForm } from "@/components/forms/payment-form";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: {
      client: true,
      project: true,
      lineItems: { orderBy: { sortOrder: "asc" } },
      payments: { orderBy: { date: "desc" } },
    },
  });

  if (!invoice) notFound();

  const paidAmount = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
  const status = computeInvoiceStatus(
    invoice.status,
    paidAmount,
    invoice.totalAmount,
    invoice.dueDate,
  );
  const balance = Math.max(0, invoice.totalAmount - paidAmount);

  return (
    <div className="space-y-6">
      <PageHeader
        title={invoice.number}
        description={`${invoice.client.name}${
          invoice.project ? ` · ${invoice.project.name}` : ""
        }`}
        actions={
          <>
            <StatusBadge kind="invoice" status={status} />
            <Button asChild variant="outline">
              <Link href={`/invoices/${invoice.id}/print`}>
                <Printer />
                Print / PDF
              </Link>
            </Button>
            {admin && invoice.status === "DRAFT" && (
              <>
                <form action={markInvoiceSent.bind(null, invoice.id)}>
                  <Button variant="outline" type="submit">
                    <Send />
                    Mark sent
                  </Button>
                </form>
                <form action={deleteInvoice.bind(null, invoice.id)}>
                  <Button variant="ghost" type="submit">
                    <Trash2 />
                    Delete
                  </Button>
                </form>
              </>
            )}
            {admin && status !== "PAID" && invoice.status !== "CANCELLED" && (
              <form action={cancelInvoice.bind(null, invoice.id)}>
                <Button variant="outline" type="submit">
                  <XCircle />
                  Cancel invoice
                </Button>
              </form>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {formatMoney(invoice.totalAmount, invoice.currency)}
            </p>
            <p className="text-xs text-muted-foreground">
              Issued {formatDate(invoice.issueDate)} · due {formatDate(invoice.dueDate)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Paid
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
              {formatMoney(paidAmount, invoice.currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Balance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {formatMoney(balance, invoice.currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-muted-foreground" />
              <span className="text-lg font-semibold capitalize">
                {status.toLowerCase().replace("_", " ")}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {invoice.notes && (
        <div className="rounded-xl border bg-muted/40 p-4 text-sm">
          <p className="font-medium">Notes</p>
          <p className="mt-1 text-muted-foreground">{invoice.notes}</p>
        </div>
      )}

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Hours</TableHead>
              <TableHead className="text-right">Rate</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoice.lineItems.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.description}</TableCell>
                <TableCell className="text-right">{item.hours.toFixed(1)}</TableCell>
                <TableCell className="text-right">
                  {formatRate(item.rate, invoice.currency)}
                </TableCell>
                <TableCell className="text-right">
                  {formatMoney(item.amount, invoice.currency)}
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={3} className="text-right font-medium">
                Total
              </TableCell>
              <TableCell className="text-right font-semibold">
                {formatMoney(invoice.totalAmount, invoice.currency)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-sm font-semibold">Payments</h2>
          {invoice.payments.length === 0 ? (
            <EmptyState title="No payments yet" description="Record the first payment when it arrives." />
          ) : (
            <div className="rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    {admin && <TableHead />}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoice.payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell>{formatDate(payment.date)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {payment.method.toLowerCase().replace("_", " ")}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {payment.reference ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatMoney(payment.amount, invoice.currency)}
                      </TableCell>
                      {admin && (
                        <TableCell className="text-right">
                          <form action={deletePayment.bind(null, payment.id)}>
                            <Button variant="ghost" size="icon-sm" type="submit" aria-label="Delete payment">
                              <Trash2 />
                            </Button>
                          </form>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>

        {admin && status !== "PAID" && invoice.status !== "CANCELLED" && (
          <section>
            <PaymentForm
              invoiceId={invoice.id}
              remainingBalance={balance}
            />
          </section>
        )}
      </div>
    </div>
  );
}
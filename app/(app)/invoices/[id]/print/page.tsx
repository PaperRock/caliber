import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import { getAgency } from "@/lib/agency";
import { computeInvoiceStatus } from "@/lib/invoice-math";
import { formatMoney, formatRate } from "@/lib/money";
import { formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { InvoicePrintButton } from "@/components/invoice-print-button";

export const metadata = { title: "Invoice | Caliber" };

export default async function PrintInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getCurrentUser();

  const [invoice, agency] = await Promise.all([
    prisma.invoice.findUnique({
      where: { id },
      include: {
        client: true,
        project: true,
        lineItems: { orderBy: { sortOrder: "asc" } },
        payments: true,
      },
    }),
    getAgency(),
  ]);

  if (!invoice) notFound();

  const paid = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
  const status = computeInvoiceStatus(
    invoice.status,
    paid,
    invoice.totalAmount,
    invoice.dueDate,
  );

  return (
    <div className="space-y-4">
      <div className="print-hide flex items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/invoices/${invoice.id}`}>
            <ArrowLeft />
            Back to invoice
          </Link>
        </Button>
        <InvoicePrintButton />
      </div>

      <div className="print-page mx-auto max-w-3xl rounded-xl border bg-card p-8 shadow-sm">
        <div className="flex flex-col justify-between gap-6 sm:flex-row">
          <div>
            <p className="text-xl font-bold tracking-tight">{agency.name}</p>
            {agency.address && (
              <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                {agency.address}
              </p>
            )}
            <p className="mt-1 text-sm text-muted-foreground">
              {[agency.email, agency.phone].filter(Boolean).join(" · ")}
            </p>
            {agency.taxId && (
              <p className="text-sm text-muted-foreground">{agency.taxId}</p>
            )}
          </div>
          <div className="sm:text-right">
            <p className="text-2xl font-bold tracking-tight">INVOICE</p>
            <p className="mt-1 text-lg font-semibold">{invoice.number}</p>
            <StatusBadge kind="invoice" status={status} />
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex gap-2 sm:justify-end">
                <dt className="text-muted-foreground">Issued</dt>
                <dd>{formatDate(invoice.issueDate)}</dd>
              </div>
              <div className="flex gap-2 sm:justify-end">
                <dt className="text-muted-foreground">Due</dt>
                <dd>{formatDate(invoice.dueDate)}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-8 rounded-lg bg-muted/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Bill to
          </p>
          <p className="mt-1 font-semibold">{invoice.client.name}</p>
          {invoice.client.company && (
            <p className="text-sm text-muted-foreground">
              {invoice.client.company}
            </p>
          )}
          {invoice.client.email && (
            <p className="text-sm text-muted-foreground">{invoice.client.email}</p>
          )}
          {invoice.project && (
            <p className="mt-1 text-sm text-muted-foreground">
              Project: {invoice.project.name}
            </p>
          )}
        </div>

        <table className="mt-8 w-full text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th className="pb-2 text-left font-medium">Description</th>
              <th className="pb-2 text-right font-medium">Hours</th>
              <th className="pb-2 text-right font-medium">Rate</th>
              <th className="pb-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lineItems.map((item) => (
              <tr key={item.id} className="border-b">
                <td className="py-2.5 font-medium">{item.description}</td>
                <td className="py-2.5 text-right">{item.hours.toFixed(1)}</td>
                <td className="py-2.5 text-right">
                  {formatRate(item.rate, invoice.currency)}
                </td>
                <td className="py-2.5 text-right">
                  {formatMoney(item.amount, invoice.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 flex justify-end">
          <dl className="w-56 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd>{formatMoney(invoice.totalAmount, invoice.currency)}</dd>
            </div>
            {paid > 0 && (
              <>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Paid</dt>
                  <dd>{formatMoney(paid, invoice.currency)}</dd>
                </div>
                <div className="flex justify-between border-t pt-1.5 font-semibold">
                  <dt>Balance due</dt>
                  <dd>
                    {formatMoney(
                      Math.max(0, invoice.totalAmount - paid),
                      invoice.currency,
                    )}
                  </dd>
                </div>
              </>
            )}
          </dl>
        </div>

        {invoice.notes && (
          <div className="mt-8 rounded-lg bg-muted/50 p-4 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Notes
            </p>
            <p className="mt-1 whitespace-pre-line">{invoice.notes}</p>
          </div>
        )}

        {agency.terms && (
          <div className="mt-8 border-t pt-4 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">Payment terms</p>
            <p className="mt-1 whitespace-pre-line">{agency.terms}</p>
          </div>
        )}

        <div className="mt-8 border-t pt-4 text-center text-xs text-muted-foreground">
          <p>
            Thank you for your business, {invoice.client.name}. · {agency.name}
          </p>
        </div>
      </div>
    </div>
  );
}
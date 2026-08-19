import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function PaymentsPage() {
  const payments = await prisma.payment.findMany({
    orderBy: { date: "desc" },
    take: 100,
    include: { invoice: { include: { client: true } } },
  });

  const totalCollected = await prisma.payment.aggregate({
    _sum: { amount: true },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description={`${formatMoney(totalCollected._sum.amount ?? 0)} collected`}
      />

      {payments.length === 0 ? (
        <EmptyState
          title="No payments yet"
          description="Payments appear here once money starts coming in."
        />
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>{formatDate(payment.date)}</TableCell>
                  <TableCell className="font-medium">
                    <Link
                      href={`/invoices/${payment.invoiceId}`}
                      className="hover:underline"
                    >
                      {payment.invoice.number}
                    </Link>
                  </TableCell>
                  <TableCell>{payment.invoice.client.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {payment.method.toLowerCase().replace("_", " ")}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {payment.reference ?? "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatMoney(payment.amount, payment.invoice.currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
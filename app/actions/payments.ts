"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { PaymentSchema, type FormState } from "@/lib/validations";
import { computeInvoiceStatus } from "@/lib/invoice-math";

export async function recordPayment(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const validated = PaymentSchema.safeParse({
    invoiceId: formData.get("invoiceId") ?? "",
    amount: formData.get("amount") ?? "",
    date: formData.get("date") ?? "",
    method: formData.get("method") ?? "BANK_TRANSFER",
    reference: formData.get("reference") ?? "",
  });

  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors };
  }

  const { invoiceId, amount, date, method, reference } = validated.data;

  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { payments: true },
  });
  if (!invoice) {
    return { message: "Invoice not found." };
  }
  if (invoice.status === "DRAFT" || invoice.status === "CANCELLED") {
    return { message: "Payments can only be recorded on sent invoices." };
  }

  const paidSoFar = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
  if (paidSoFar + amount > invoice.totalAmount) {
    return {
      message: "Payment exceeds the outstanding balance on this invoice.",
    };
  }

  await prisma.payment.create({
    data: {
      invoiceId,
      amount,
      date: new Date(`${date}T00:00:00`),
      method,
      reference: reference || null,
    },
  });

  const newPaid = paidSoFar + amount;
  const nextStatus = computeInvoiceStatus(
    invoice.status,
    newPaid,
    invoice.totalAmount,
    invoice.dueDate,
  );

  await prisma.invoice.update({
    where: { id: invoiceId },
    data: { status: nextStatus },
  });

  revalidatePath("/dashboard");
  revalidatePath("/invoices");
  revalidatePath(`/invoices/${invoiceId}`);
  redirect(`/invoices/${invoiceId}`);
}

export async function deletePayment(paymentId: string): Promise<void> {
  await requireAdmin();

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { invoice: { include: { payments: true } } },
  });
  if (!payment) redirect("/invoices");

  await prisma.payment.delete({ where: { id: paymentId } });

  const remaining = payment.invoice.payments
    .filter((p) => p.id !== paymentId)
    .reduce((sum, p) => sum + p.amount, 0);
  const nextStatus = computeInvoiceStatus(
    payment.invoice.status,
    remaining,
    payment.invoice.totalAmount,
    payment.invoice.dueDate,
  );

  await prisma.invoice.update({
    where: { id: payment.invoiceId },
    data: { status: nextStatus },
  });

  revalidatePath("/dashboard");
  revalidatePath("/invoices");
  revalidatePath(`/invoices/${payment.invoiceId}`);
  redirect(`/invoices/${payment.invoiceId}`);
}
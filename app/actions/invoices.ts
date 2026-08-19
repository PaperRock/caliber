"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";
import { requireAdmin } from "@/lib/dal";
import { InvoiceDraftSchema, type FormState } from "@/lib/validations";
import {
  buildLineItemsFromTime,
  invoiceTotal,
  nextInvoiceNumber,
} from "@/lib/invoice-math";

export async function createInvoice(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const validated = InvoiceDraftSchema.safeParse({
    clientId: formData.get("clientId") ?? "",
    projectId:
      formData.get("projectId") === "all" || !formData.get("projectId")
        ? null
        : formData.get("projectId"),
    issueDate: formData.get("issueDate") ?? "",
    dueDate: formData.get("dueDate") ?? "",
    notes: formData.get("notes") ?? "",
  });

  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors };
  }

  const { clientId, projectId, issueDate, dueDate, notes } = validated.data;

  const issue = new Date(`${issueDate}T00:00:00`);
  const due = new Date(`${dueDate}T00:00:00`);
  if (due < issue) {
    return { message: "Due date cannot be before the issue date." };
  }

  const timeEntries = await prisma.timeEntry.findMany({
    where: {
      billable: true,
      invoiced: false,
      task: {
        project: projectId ? { id: projectId } : { clientId },
      },
    },
    include: {
      task: { include: { project: { include: { client: true } } } },
    },
    orderBy: [{ date: "asc" }],
  });

  if (timeEntries.length === 0) {
    return {
      message: "No unbilled billable time found for the selected scope.",
    };
  }

  // Group entries by project, then by task, applying the project's rate.
  const byProject = new Map<
    string,
    {
      projectId: string;
      projectName: string;
      clientId: string;
      currency: string;
      rate: number;
      entries: Array<{ id: string; durationMinutes: number; description: string }>;
    }
  >();

  for (const entry of timeEntries) {
    const { project } = entry.task;
    const rate = project.billRate ?? project.client.defaultBillRate ?? 0;

    const group = byProject.get(project.id) ?? {
      projectId: project.id,
      projectName: project.name,
      clientId: project.clientId,
      currency: project.client.currency,
      rate,
      entries: [],
    };
    group.entries.push({
      id: entry.id,
      durationMinutes: entry.durationMinutes,
      description: entry.task.title,
    });
    byProject.set(project.id, group);
  }

  const lineItems = [...byProject.values()].flatMap((projectGroup) =>
    buildLineItemsFromTime(projectGroup.entries, projectGroup.rate),
  );

  const totalAmount = invoiceTotal(lineItems);

  const invoiceCount = await prisma.invoice.count();
  const number = nextInvoiceNumber(invoiceCount);

  let invoice;
  await prisma.$transaction(async (tx) => {
    invoice = await tx.invoice.create({
      data: {
        number,
        clientId,
        projectId: projectId ?? null,
        status: "DRAFT",
        issueDate: issue,
        dueDate: due,
        currency: timeEntries[0].task.project.client.currency,
        totalAmount,
        notes: notes || null,
        lineItems: {
          create: lineItems.map((item, index) => ({
            description: item.description,
            hours: item.hours,
            rate: item.rate,
            amount: item.amount,
            timeEntryIds: item.timeEntryIds ?? Prisma.JsonNull,
            sortOrder: index,
          })),
        },
      },
    });

    await tx.timeEntry.updateMany({
      where: { id: { in: timeEntries.map((e) => e.id) } },
      data: { invoiced: true },
    });
  });

  revalidatePath("/invoices");
  revalidatePath("/dashboard");
  redirect(`/invoices/${invoice!.id}`);
}

export async function markInvoiceSent(invoiceId: string): Promise<void> {
  await requireAdmin();

  await prisma.invoice.updateMany({
    where: { id: invoiceId, status: "DRAFT" },
    data: { status: "SENT" },
  });

  revalidatePath(`/invoices/${invoiceId}`);
  revalidatePath("/invoices");
  redirect(`/invoices/${invoiceId}`);
}

export async function cancelInvoice(invoiceId: string): Promise<void> {
  await requireAdmin();

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice) redirect("/invoices");
  if (invoice.status === "PAID") {
    redirect(`/invoices/${invoiceId}`);
  }

  await prisma.invoice.update({
    where: { id: invoiceId },
    data: { status: "CANCELLED" },
  });

  revalidatePath(`/invoices/${invoiceId}`);
  revalidatePath("/invoices");
  redirect(`/invoices/${invoiceId}`);
}

export async function deleteInvoice(invoiceId: string): Promise<void> {
  await requireAdmin();

  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { lineItems: true },
  });
  if (!invoice) redirect("/invoices");
  if (invoice.status !== "DRAFT" && invoice.status !== "CANCELLED") {
    redirect(`/invoices/${invoiceId}`);
  }

  await prisma.$transaction(async (tx) => {
    for (const item of invoice.lineItems) {
      const ids = (item.timeEntryIds as string[] | null) ?? [];
      if (ids.length > 0) {
        await tx.timeEntry.updateMany({
          where: { id: { in: ids } },
          data: { invoiced: false },
        });
      }
    }
    await tx.invoice.delete({ where: { id: invoiceId } });
  });

  revalidatePath("/invoices");
  revalidatePath("/dashboard");
  redirect("/invoices");
}
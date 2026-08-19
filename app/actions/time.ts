"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import { TimeEntrySchema } from "@/lib/validations";
import { hoursToMinutes } from "@/lib/format";

export async function createTimeEntry(formData: FormData): Promise<void> {
  const user = await getCurrentUser();

  const hours = Number(formData.get("hours"));

  const validated = TimeEntrySchema.safeParse({
    taskId: formData.get("taskId") ?? "",
    date: formData.get("date") ?? "",
    durationMinutes: hours ? hoursToMinutes(hours) : formData.get("durationMinutes"),
    notes: formData.get("notes") ?? "",
    billable: formData.get("billable") === "on",
  });

  if (!validated.success) {
    redirect("/time/new?error=validation");
  }

  await prisma.timeEntry.create({
    data: {
      taskId: validated.data.taskId,
      userId: user.id,
      date: new Date(`${validated.data.date}T00:00:00`),
      durationMinutes: validated.data.durationMinutes,
      notes: validated.data.notes || null,
      billable: validated.data.billable,
    },
  });

  revalidatePath("/time");
  revalidatePath("/dashboard");
  redirect("/time");
}

export async function updateTimeEntry(
  entryId: string,
  formData: FormData,
): Promise<void> {
  const user = await getCurrentUser();

  const entry = await prisma.timeEntry.findUnique({ where: { id: entryId } });
  if (!entry) redirect("/time");
  if (entry.userId !== user.id && user.role !== "ADMIN") {
    redirect("/time");
  }

  const hours = Number(formData.get("hours"));

  const validated = TimeEntrySchema.safeParse({
    taskId: formData.get("taskId") ?? "",
    date: formData.get("date") ?? "",
    durationMinutes: hours ? hoursToMinutes(hours) : formData.get("durationMinutes"),
    notes: formData.get("notes") ?? "",
    billable: formData.get("billable") === "on",
  });

  if (!validated.success) {
    redirect(`/time/${entryId}/edit?error=validation`);
  }

  await prisma.timeEntry.update({
    where: { id: entryId },
    data: {
      taskId: validated.data.taskId,
      date: new Date(`${validated.data.date}T00:00:00`),
      durationMinutes: validated.data.durationMinutes,
      notes: validated.data.notes || null,
      billable: validated.data.billable,
    },
  });

  revalidatePath("/time");
  revalidatePath("/dashboard");
  redirect("/time");
}

export async function deleteTimeEntry(entryId: string): Promise<void> {
  const user = await getCurrentUser();

  const entry = await prisma.timeEntry.findUnique({ where: { id: entryId } });
  if (!entry) redirect("/time");
  if (entry.userId !== user.id && user.role !== "ADMIN") {
    redirect("/time");
  }
  if (entry.invoiced) {
    redirect("/time");
  }

  await prisma.timeEntry.delete({ where: { id: entryId } });

  revalidatePath("/time");
  revalidatePath("/dashboard");
  redirect("/time");
}
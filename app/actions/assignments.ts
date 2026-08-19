"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { AssignmentSchema } from "@/lib/validations";
import { hoursToMinutes } from "@/lib/format";

export async function createAssignment(formData: FormData): Promise<void> {
  await requireAdmin();

  const hours = Number(formData.get("hours"));

  const validated = AssignmentSchema.safeParse({
    taskId: formData.get("taskId") ?? "",
    userId: formData.get("userId") ?? "",
    startDate: formData.get("startDate") ?? "",
    endDate: formData.get("endDate") ?? "",
    durationMinutes: hours ? hoursToMinutes(hours) : formData.get("durationMinutes"),
    notes: formData.get("notes") ?? "",
  });

  if (!validated.success) {
    redirect("/schedule?error=validation");
  }

  const { taskId, userId, startDate, endDate, durationMinutes, notes } =
    validated.data;

  await prisma.assignment.create({
    data: {
      taskId,
      userId,
      startDate: new Date(`${startDate}T00:00:00`),
      endDate: new Date(`${endDate}T00:00:00`),
      durationMinutes,
      notes: notes || null,
    },
  });

  revalidatePath("/schedule");
  revalidatePath("/dashboard");
  redirect("/schedule");
}

export async function updateAssignment(
  assignmentId: string,
  formData: FormData,
): Promise<void> {
  await requireAdmin();

  const hours = Number(formData.get("hours"));

  const validated = AssignmentSchema.safeParse({
    taskId: formData.get("taskId") ?? "",
    userId: formData.get("userId") ?? "",
    startDate: formData.get("startDate") ?? "",
    endDate: formData.get("endDate") ?? "",
    durationMinutes: hours ? hoursToMinutes(hours) : formData.get("durationMinutes"),
    notes: formData.get("notes") ?? "",
  });

  if (!validated.success) {
    redirect(`/schedule/${assignmentId}/edit?error=validation`);
  }

  const { taskId, userId, startDate, endDate, durationMinutes, notes } =
    validated.data;

  await prisma.assignment.update({
    where: { id: assignmentId },
    data: {
      taskId,
      userId,
      startDate: new Date(`${startDate}T00:00:00`),
      endDate: new Date(`${endDate}T00:00:00`),
      durationMinutes,
      notes: notes || null,
    },
  });

  revalidatePath("/schedule");
  revalidatePath("/dashboard");
  redirect("/schedule");
}

export async function deleteAssignment(assignmentId: string): Promise<void> {
  await requireAdmin();

  await prisma.assignment.delete({ where: { id: assignmentId } });

  revalidatePath("/schedule");
  revalidatePath("/dashboard");
  redirect("/schedule");
}
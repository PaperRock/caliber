"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import { TimeOffSchema } from "@/lib/validations";

export async function createTimeOff(formData: FormData): Promise<void> {
  const user = await getCurrentUser();

  const rawUserId = String(formData.get("userId") ?? "");

  const validated = TimeOffSchema.safeParse({
    userId: rawUserId,
    startDate: formData.get("startDate") ?? "",
    endDate: formData.get("endDate") ?? "",
    label: formData.get("label") ?? "",
  });

  if (!validated.success) {
    redirect("/time-off?error=validation");
  }

  const { userId, startDate, endDate, label } = validated.data;

  if (userId !== user.id && user.role !== "ADMIN") {
    redirect("/time-off");
  }

  await prisma.timeOff.create({
    data: {
      userId,
      startDate: new Date(`${startDate}T00:00:00`),
      endDate: new Date(`${endDate}T00:00:00`),
      label: label || "Time off",
    },
  });

  revalidatePath("/time-off");
  revalidatePath("/schedule");
  revalidatePath("/dashboard");
  redirect("/time-off");
}

export async function deleteTimeOff(timeOffId: string): Promise<void> {
  const user = await getCurrentUser();

  const timeOff = await prisma.timeOff.findUnique({ where: { id: timeOffId } });
  if (!timeOff) redirect("/time-off");
  if (timeOff.userId !== user.id && user.role !== "ADMIN") {
    redirect("/time-off");
  }

  await prisma.timeOff.delete({ where: { id: timeOffId } });

  revalidatePath("/time-off");
  revalidatePath("/schedule");
  revalidatePath("/dashboard");
  redirect("/time-off");
}
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import { TaskSchema } from "@/lib/validations";

export async function createTask(formData: FormData): Promise<void> {
  const user = await getCurrentUser();

  const validated = TaskSchema.safeParse({
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    projectId: formData.get("projectId") ?? "",
    assigneeId: formData.get("assigneeId") || null,
    status: formData.get("status") ?? "TODO",
    estimatedHours: formData.get("estimatedHours") === "" ? null : Number(formData.get("estimatedHours")),
  });

  if (!validated.success) {
    redirect("/tasks?error=validation");
  }

  const assigneeRaw = formData.get("assigneeId");
  const assigneeId =
    user.role === "ADMIN"
      ? assigneeRaw === "unassigned" || !assigneeRaw
        ? null
        : (assigneeRaw as string)
      : user.id;

  await prisma.task.create({
    data: {
      title: validated.data.title,
      description: validated.data.description || null,
      projectId: validated.data.projectId,
      assigneeId,
      status: validated.data.status,
      estimatedHours: validated.data.estimatedHours,
    },
  });

  revalidatePath("/tasks");
  redirect("/tasks");
}

export async function updateTask(taskId: string, formData: FormData): Promise<void> {
  const user = await getCurrentUser();

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) redirect("/tasks");

  const assigneeRaw = formData.get("assigneeId");
  const assigneeId =
    user.role === "ADMIN"
      ? assigneeRaw === "unassigned" || !assigneeRaw
        ? null
        : (assigneeRaw as string)
      : task.assigneeId;

  const validated = TaskSchema.safeParse({
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    projectId: (formData.get("projectId") as string) || task.projectId,
    assigneeId,
    status: formData.get("status") ?? task.status,
    estimatedHours: formData.get("estimatedHours") === "" ? null : Number(formData.get("estimatedHours")),
  });

  if (!validated.success) {
    redirect(`/tasks/${taskId}/edit?error=validation`);
  }

  await prisma.task.update({
    where: { id: taskId },
    data: {
      title: validated.data.title,
      description: validated.data.description || null,
      projectId: validated.data.projectId,
      assigneeId: validated.data.assigneeId || null,
      status: validated.data.status,
      estimatedHours: validated.data.estimatedHours,
    },
  });

  revalidatePath("/tasks");
  redirect("/tasks");
}

export async function updateTaskStatus(taskId: string, formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  const status = formData.get("status")?.toString();

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) redirect("/tasks");

  if (user.role !== "ADMIN" && task.assigneeId !== user.id) {
    redirect("/tasks");
  }

  if (!status || !["TODO", "INPROGRESS", "REVIEW", "DONE", "CANCELLED"].includes(status)) {
    redirect("/tasks");
  }

  await prisma.task.update({
    where: { id: taskId },
    data: { status: status as "TODO" },
  });

  revalidatePath("/tasks");
  redirect("/tasks");
}
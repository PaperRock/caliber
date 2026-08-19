"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { ProjectSchema } from "@/lib/validations";
import { toCents } from "@/lib/money";

export async function createProject(formData: FormData): Promise<void> {
  await requireAdmin();

  const validated = ProjectSchema.safeParse({
    name: formData.get("name") ?? "",
    clientId: formData.get("clientId") ?? "",
    description: formData.get("description") ?? "",
    status: formData.get("status") ?? "ACTIVE",
    budgetAmount: formData.get("budgetAmount") === "" ? null : Number(formData.get("budgetAmount")),
    budgetHours: formData.get("budgetHours") === "" ? null : Number(formData.get("budgetHours")),
    billRate: formData.get("billRate") === "" ? null : Number(formData.get("billRate")),
    costRate: formData.get("costRate") === "" ? null : Number(formData.get("costRate")),
    startDate: formData.get("startDate") || null,
    endDate: formData.get("endDate") || null,
  });

  if (!validated.success) {
    redirect("/projects?error=validation");
  }

  await prisma.project.create({
    data: {
      name: validated.data.name,
      clientId: validated.data.clientId,
      description: validated.data.description || null,
      status: validated.data.status,
      budgetAmount:
        validated.data.budgetAmount == null ? null : toCents(validated.data.budgetAmount),
      budgetHours: validated.data.budgetHours,
      billRate:
        validated.data.billRate == null ? null : toCents(validated.data.billRate),
      costRate:
        validated.data.costRate == null ? null : toCents(validated.data.costRate),
      startDate: validated.data.startDate ? new Date(validated.data.startDate) : null,
      endDate: validated.data.endDate ? new Date(validated.data.endDate) : null,
    },
  });

  revalidatePath("/projects");
  redirect("/projects");
}

export async function updateProject(projectId: string, formData: FormData): Promise<void> {
  await requireAdmin();

  const validated = ProjectSchema.safeParse({
    name: formData.get("name") ?? "",
    clientId: formData.get("clientId") ?? "",
    description: formData.get("description") ?? "",
    status: formData.get("status") ?? "ACTIVE",
    budgetAmount: formData.get("budgetAmount") === "" ? null : Number(formData.get("budgetAmount")),
    budgetHours: formData.get("budgetHours") === "" ? null : Number(formData.get("budgetHours")),
    billRate: formData.get("billRate") === "" ? null : Number(formData.get("billRate")),
    costRate: formData.get("costRate") === "" ? null : Number(formData.get("costRate")),
    startDate: formData.get("startDate") || null,
    endDate: formData.get("endDate") || null,
  });

  if (!validated.success) {
    redirect(`/projects/${projectId}?error=validation`);
  }

  await prisma.project.update({
    where: { id: projectId },
    data: {
      name: validated.data.name,
      clientId: validated.data.clientId,
      description: validated.data.description || null,
      status: validated.data.status,
      budgetAmount:
        validated.data.budgetAmount == null ? null : toCents(validated.data.budgetAmount),
      budgetHours: validated.data.budgetHours,
      billRate:
        validated.data.billRate == null ? null : toCents(validated.data.billRate),
      costRate:
        validated.data.costRate == null ? null : toCents(validated.data.costRate),
      startDate: validated.data.startDate ? new Date(validated.data.startDate) : null,
      endDate: validated.data.endDate ? new Date(validated.data.endDate) : null,
    },
  });

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  redirect(`/projects/${projectId}`);
}
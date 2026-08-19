"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { ClientSchema } from "@/lib/validations";
import { toCents } from "@/lib/money";

export async function createClient(formData: FormData): Promise<void> {
  await requireAdmin();

  const validated = ClientSchema.safeParse({
    name: formData.get("name") ?? "",
    company: formData.get("company") ?? "",
    email: formData.get("email") ?? "",
    currency: formData.get("currency") ?? "USD",
    defaultBillRate: formData.get("defaultBillRate") === "" ? null : Number(formData.get("defaultBillRate")),
  });

  if (!validated.success) {
    redirect("/clients?error=validation");
  }

  const { name, company, email, currency, defaultBillRate } = validated.data;

  await prisma.client.create({
    data: {
      name,
      company: company || null,
      email: email || null,
      currency,
      defaultBillRate:
        defaultBillRate == null ? null : toCents(defaultBillRate),
    },
  });

  revalidatePath("/clients");
  redirect("/clients");
}

export async function updateClient(clientId: string, formData: FormData): Promise<void> {
  await requireAdmin();

  const validated = ClientSchema.safeParse({
    name: formData.get("name") ?? "",
    company: formData.get("company") ?? "",
    email: formData.get("email") ?? "",
    currency: formData.get("currency") ?? "USD",
    defaultBillRate: formData.get("defaultBillRate") === "" ? null : Number(formData.get("defaultBillRate")),
    active: formData.get("active") === "on",
  });

  if (!validated.success) {
    redirect("/clients?error=validation");
  }

  const { name, company, email, currency, defaultBillRate, active } = validated.data;

  await prisma.client.update({
    where: { id: clientId },
    data: {
      name,
      company: company || null,
      email: email || null,
      currency,
      defaultBillRate:
        defaultBillRate == null ? null : toCents(defaultBillRate),
      active,
    },
  });

  revalidatePath("/clients");
  redirect("/clients");
}
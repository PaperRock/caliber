"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { AgencySchema } from "@/lib/validations";

export async function updateAgency(formData: FormData): Promise<void> {
  await requireAdmin();

  const validated = AgencySchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    address: formData.get("address") ?? "",
    taxId: formData.get("taxId") ?? "",
    terms: formData.get("terms") ?? "",
  });

  if (!validated.success) {
    redirect("/settings?error=validation");
  }

  const { name, email, phone, address, taxId, terms } = validated.data;

  await prisma.agency.upsert({
    where: { id: "default" },
    update: {
      name,
      email: email || null,
      phone: phone || null,
      address: address || null,
      taxId: taxId || null,
      terms: terms || null,
    },
    create: {
      id: "default",
      name,
      email: email || null,
      phone: phone || null,
      address: address || null,
      taxId: taxId || null,
      terms: terms || null,
    },
  });

  revalidatePath("/settings");
  redirect("/settings?updated=1");
}
"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { UserSchema } from "@/lib/validations";

export async function createUser(formData: FormData): Promise<void> {
  await requireAdmin();

  const validated = UserSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    role: formData.get("role") ?? "TEAM",
  });

  if (!validated.success) {
    redirect("/users?error=validation");
  }

  const existing = await prisma.user.findUnique({
    where: { email: validated.data.email },
  });
  if (existing) {
    redirect("/users?error=duplicate");
  }

  const passwordHash = await bcrypt.hash(validated.data.password, 10);

  await prisma.user.create({
    data: {
      name: validated.data.name,
      email: validated.data.email,
      passwordHash,
      role: validated.data.role,
    },
  });

  revalidatePath("/users");
  redirect("/users");
}

export async function toggleUserActive(userId: string): Promise<void> {
  await requireAdmin();

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) redirect("/users");
  if (user.role === "ADMIN") {
    redirect("/users");
  }

  await prisma.user.update({
    where: { id: userId },
    data: { isActive: !user.isActive },
  });

  revalidatePath("/users");
  redirect("/users");
}

export async function setUserRole(userId: string, formData: FormData): Promise<void> {
  await requireAdmin();

  const role = formData.get("role")?.toString();
  if (role !== "ADMIN" && role !== "TEAM") {
    redirect("/users");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) redirect("/users");

  await prisma.user.update({
    where: { id: userId },
    data: { role },
  });

  revalidatePath("/users");
  redirect("/users");
}
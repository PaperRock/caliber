import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProjectForm } from "@/components/forms/project-form";

export const metadata = { title: "New project | Caliber" };

export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string }>;
}) {
  const { client } = await searchParams;

  const clients = await prisma.client.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft />
        Back to projects
      </Link>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">New project</h1>
        <p className="text-sm text-muted-foreground">
          Budgets and rates drive the project&apos;s health and profitability views.
        </p>
      </div>
      <ProjectForm clients={clients} initialClientId={client} />
    </div>
  );
}
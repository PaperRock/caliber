import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ClientForm } from "@/components/forms/client-form";

export const metadata = { title: "Edit client | Caliber" };

export default async function EditClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = await prisma.client.findUnique({ where: { id } });
  if (!client) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link
        href="/clients"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft />
        Back to clients
      </Link>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Edit client</h1>
      </div>
      <ClientForm client={client} />
    </div>
  );
}
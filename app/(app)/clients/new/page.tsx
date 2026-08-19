import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ClientForm } from "@/components/forms/client-form";

export const metadata = { title: "New client | Caliber" };

export default function NewClientPage() {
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
        <h1 className="text-xl font-semibold tracking-tight">New client</h1>
        <p className="text-sm text-muted-foreground">
          The default bill rate is used when a project doesn&apos;t set its own.
        </p>
      </div>
      <ClientForm />
    </div>
  );
}
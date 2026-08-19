import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdmin } from "@/lib/dal";
import { formatMoney } from "@/lib/money";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function ClientsPage() {
  const user = await getCurrentUser();
  const admin = isAdmin(user.role);

  const clients = await prisma.client.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
    include: {
      _count: { select: { projects: true } },
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        description="The people and companies you bill."
        actions={
          admin && (
            <Button asChild>
              <Link href="/clients/new">
                <Plus />
                New client
              </Link>
            </Button>
          )
        }
      />

      {clients.length === 0 ? (
        <EmptyState
          title="No clients yet"
          description="Create your first client to start tracking projects and invoices."
          action={
            admin && (
              <Button asChild>
                <Link href="/clients/new">New client</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Default rate</TableHead>
                <TableHead>Projects</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow key={client.id}>
                  <TableCell className="font-medium">
                    <Link
                      href={`/projects?client=${client.id}`}
                      className="hover:underline"
                    >
                      {client.name}
                    </Link>
                    {client.company && (
                      <span className="ml-1 text-muted-foreground">
                        · {client.company}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {client.email ?? "—"}
                  </TableCell>
                  <TableCell>
                    {client.defaultBillRate
                      ? formatMoney(client.defaultBillRate, client.currency)
                      : "—"}
                  </TableCell>
                  <TableCell>{client._count.projects}</TableCell>
                  <TableCell>
                    {client.active ? "Active" : "Inactive"}
                  </TableCell>
                  <TableCell className="text-right">
                    {admin && (
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/clients/${client.id}/edit`}>Edit</Link>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
import { prisma } from "@/lib/prisma";
import { requireAdmin, getCurrentUser } from "@/lib/dal";
import { toggleUserActive } from "@/app/actions/users";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RoleSelect } from "@/components/role-select";
import { CreateUserDialog } from "@/components/create-user-dialog";

export default async function UsersPage() {
  await requireAdmin();
  const currentUser = await getCurrentUser();

  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      _count: { select: { timeEntries: true, assignedTasks: true } },
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team"
        description="Members who log time and get work assigned."
        actions={<CreateUserDialog />}
      />

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Time entries</TableHead>
              <TableHead>Tasks</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((member) => (
              <TableRow key={member.id}>
                <TableCell>
                  <p className="font-medium">{member.name}</p>
                  <p className="text-xs text-muted-foreground">{member.email}</p>
                </TableCell>
                <TableCell>
                  {member.id === currentUser.id ? (
                    <Badge variant="secondary" className="capitalize">
                      {member.role.toLowerCase()} (you)
                    </Badge>
                  ) : (
                    <RoleSelect userId={member.id} role={member.role} />
                  )}
                </TableCell>
                <TableCell>{member._count.timeEntries}</TableCell>
                <TableCell>{member._count.assignedTasks}</TableCell>
                <TableCell>
                  {member.isActive ? (
                    <Badge variant="secondary">Active</Badge>
                  ) : (
                    <Badge variant="outline">Inactive</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {member.id !== currentUser.id && member.role !== "ADMIN" && (
                    <form action={toggleUserActive.bind(null, member.id)}>
                      <Button variant="ghost" size="sm" type="submit">
                        {member.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </form>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
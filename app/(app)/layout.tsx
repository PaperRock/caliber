import { getCurrentUser } from "@/lib/dal";
import { AppNav } from "@/components/app-nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen w-full">
      <AppNav
        user={{ name: user.name, role: user.role }}
      />
      <main className="flex-1">
        <div className="mx-auto w-full max-w-6xl p-4 py-6 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
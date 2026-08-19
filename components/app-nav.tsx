"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Banknote,
  CalendarRange,
  Clock,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  Palmtree,
  Settings,
  Users,
  LogOut,
  Menu,
} from "lucide-react";
import { logout } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

type NavUser = {
  name: string;
  role: string;
};

const baseNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/tasks", label: "Tasks", icon: ListTodo },
  { href: "/schedule", label: "Schedule", icon: CalendarRange },
  { href: "/time", label: "Time", icon: Clock },
  { href: "/time-off", label: "Time off", icon: Palmtree },
  { href: "/invoices", label: "Invoices", icon: FileText },
  { href: "/payments", label: "Payments", icon: Banknote },
];

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function AppNav({ user }: { user: NavUser }) {
  const pathname = usePathname();
  const isAdmin = user.role === "ADMIN";
  const nav = isAdmin
    ? [
        ...baseNav,
        { href: "/users", label: "Team", icon: Users },
        { href: "/settings", label: "Settings", icon: Settings },
      ]
    : baseNav;

  const navContent = (
    <>
      <div className="flex items-center gap-2 px-2">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
          C
        </div>
        <span className="text-base font-semibold tracking-tight">Caliber</span>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {nav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t pt-3">
        <div className="flex items-center gap-2.5 px-2">
          <Avatar className="size-8">
            <AvatarFallback className="text-xs">{initials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="text-xs text-muted-foreground capitalize">{user.role.toLowerCase()}</p>
          </div>
        </div>
        <form action={logout}>
          <Button type="submit" variant="ghost" size="sm" className="w-full justify-start text-muted-foreground">
            <LogOut />
            Sign out
          </Button>
        </form>
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r bg-sidebar px-4 py-6 lg:flex lg:flex-col lg:gap-6">
        {navContent}
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur lg:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Open menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <div className="flex h-full flex-col gap-6 py-4">{navContent}</div>
          </SheetContent>
        </Sheet>
        <span className="text-base font-semibold tracking-tight">Caliber</span>
        <Badge variant="secondary" className="ml-auto">
          {user.role === "ADMIN" ? "Admin" : "Team"}
        </Badge>
      </header>
    </>
  );
}
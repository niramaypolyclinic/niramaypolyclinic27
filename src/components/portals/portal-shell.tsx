"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState, type ReactNode } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  CalendarCheck,
  ClipboardList,
  Cross,
  ExternalLink,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Pill,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export type PortalNavIcon =
  | "LayoutDashboard"
  | "CalendarCheck"
  | "Calendar"
  | "FlaskConical"
  | "Pill"
  | "Package"
  | "ClipboardList"
  | "Stethoscope"
  | "Activity"
  | "Building2"
  | "Users"
  | "Bell"
  | "BarChart3"
  | "ShieldCheck"
  | "Settings";

const ICON_MAP: Record<PortalNavIcon, typeof LayoutDashboard> = {
  LayoutDashboard,
  CalendarCheck,
  Calendar,
  FlaskConical,
  Pill,
  Package,
  ClipboardList,
  Stethoscope,
  Activity,
  Building2,
  Users,
  Bell,
  BarChart3,
  ShieldCheck,
  Settings,
};

export interface PortalNavItem {
  href: string;
  label: string;
  icon: PortalNavIcon;
}

export function PortalShell({
  portalName,
  roleLabel,
  navItems,
  children,
}: {
  portalName: string;
  roleLabel: string;
  navItems: PortalNavItem[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const Icon = ICON_MAP[item.icon] ?? LayoutDashboard;
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-white shadow-xs"
                : "text-clinic-navy/80 hover:bg-secondary/60 hover:text-clinic-navy"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-clinic-bg">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
            <Cross className="h-4.5 w-4.5" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold text-clinic-navy">
              ClinicCare
            </span>
            <span className="block text-[11px] font-medium text-primary">
              {portalName}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">{renderLinks()}</div>

        <div className="border-t border-border p-4 space-y-2 text-xs">
          <div className="text-muted-foreground">Switch Preview Portal:</div>
          <div className="flex flex-wrap gap-1.5">
            <Link
              href="/patient/dashboard"
              className="rounded-md border border-border px-2 py-1 hover:bg-muted"
            >
              Patient
            </Link>
            <Link
              href="/doctor/dashboard"
              className="rounded-md border border-border px-2 py-1 hover:bg-muted"
            >
              Doctor
            </Link>
            <Link
              href="/admin/dashboard"
              className="rounded-md border border-border px-2 py-1 hover:bg-muted"
            >
              Admin
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Open portal navigation"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72">
                <SheetHeader className="border-b pb-4 text-left">
                  <SheetTitle className="text-clinic-navy">
                    {portalName}
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4">
                  {renderLinks(() => setMobileOpen(false))}
                </div>
              </SheetContent>
            </Sheet>
            <Badge variant="secondary" className="text-primary font-semibold">
              {roleLabel}
            </Badge>
          </div>

          <div className="flex items-center gap-2.5">
            <Button asChild variant="outline" size="sm">
              <Link href="/">
                Public Site
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => signOut({ callbackUrl: "/auth/login" })}
            >
              <LogOut className="mr-1.5 h-3.5 w-3.5" />
              Logout
            </Button>
          </div>
        </header>

        <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-2 text-xs text-amber-900 sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>
              <strong>Operational Preview Mode:</strong> Interactive logic &
              validations run against the runtime store; PostgreSQL persistence &
              Auth.js role locking activate when Phase 2 is completed.
            </span>
          </span>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

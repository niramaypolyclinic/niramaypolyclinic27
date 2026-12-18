"use client";

import Image from "next/image";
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
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Pill,
  Settings,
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
  section?: string;
}

export function PortalShell({
  portalName,
  roleLabel,
  navItems,
  notificationsHref,
  children,
}: {
  portalName: string;
  roleLabel: string;
  navItems: PortalNavItem[];
  notificationsHref?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeItem = navItems.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  // Group items by optional section while preserving declaration order
  const groupedSections: { section: string | null; items: PortalNavItem[] }[] =
    [];
  for (const item of navItems) {
    const sec = item.section ?? null;
    const last = groupedSections[groupedSections.length - 1];
    if (last && last.section === sec) {
      last.items.push(item);
    } else {
      groupedSections.push({ section: sec, items: [item] });
    }
  }

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="space-y-5">
      {groupedSections.map((group, idx) => (
        <div key={group.section ?? `group-${idx}`} className="space-y-1">
          {group.section && (
            <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
              {group.section}
            </div>
          )}
          {group.items.map((item) => {
            const Icon = ICON_MAP[item.icon] ?? LayoutDashboard;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all",
                  active
                    ? "bg-primary text-white shadow-sm shadow-primary/20"
                    : "text-clinic-navy/80 hover:bg-secondary/70 hover:text-clinic-navy"
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      active
                        ? "text-white"
                        : "text-muted-foreground group-hover:text-primary"
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {active && (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/80" />
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const brandHeader = (
    <Link href="/" className="flex items-center gap-2.5 min-w-0">
      <Image
        src="/LOGO.jpeg"
        alt="Niramay Polyclinic Logo"
        width={180}
        height={120}
        className="h-14 w-auto rounded-lg object-contain"
        priority
      />
    </Link>
  );

  return (
    <div className="min-h-screen bg-clinic-bg">
      {/* Fixed Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col border-r border-border/80 bg-white">
        <div className="flex h-20 shrink-0 items-center justify-between border-b border-border/70 px-4">
          {brandHeader}
          <Badge
            variant="secondary"
            className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-primary"
          >
            {portalName.split(" ")[0]}
          </Badge>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">{renderLinks()}</div>

        <div className="shrink-0 border-t border-border/70 p-3">
          <div className="rounded-xl bg-gradient-to-br from-secondary/80 to-clinic-bg p-3 border border-primary/15">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-clinic-navy">
                Niramay Polyclinic
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              Tumni Kawahagi Bazar, Assam – 783127
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-primary">
              Clinic Helpline: +91 8761835091
            </p>
          </div>
        </div>
      </aside>

      {/* Scrollable Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border/80 bg-white/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-white/85 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="lg:hidden shrink-0 rounded-xl"
                  aria-label="Open portal navigation"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[84vw] max-w-72 p-0 flex flex-col">
                <SheetHeader className="border-b border-border/70 px-4 py-4 text-left">
                  <SheetTitle className="flex items-center gap-3">
                    <Image
                      src="/LOGO.jpeg"
                      alt="Niramay Polyclinic Logo"
                      width={180}
                      height={120}
                      className="h-16 w-auto rounded-lg object-contain"
                      priority
                    />
                  </SheetTitle>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto px-3.5 py-4">
                  {renderLinks(() => setMobileOpen(false))}
                </div>
              </SheetContent>
            </Sheet>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-medium text-primary">{portalName}</span>
                <span>/</span>
                <span className="truncate font-medium text-clinic-navy">
                  {activeItem?.label ?? "Overview"}
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-2 mt-0.5">
                <Badge
                  variant="secondary"
                  className="rounded-md bg-secondary/80 px-2 py-0 text-[11px] font-semibold text-primary"
                >
                  {roleLabel}
                </Badge>
                <span className="text-[11px] text-muted-foreground">
                  Asia/Kolkata (IST) • PostgreSQL Active
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {notificationsHref && (
              <Button
                asChild
                variant="outline"
                size="icon"
                className="rounded-xl"
                aria-label="Notifications"
              >
                <Link href={notificationsHref}>
                  <Bell className="h-4 w-4 text-clinic-navy" />
                </Link>
              </Button>
            )}
            <Button
              asChild
              variant="outline"
              size="sm"
              className="rounded-xl"
            >
              <Link href="/">
                <span className="hidden sm:inline">Public Website</span>
                <span className="sm:hidden">Site</span>
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              onClick={() => signOut({ callbackUrl: "/auth/login" })}
            >
              <LogOut className="mr-1.5 h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7">{children}</main>
      </div>
    </div>
  );
}

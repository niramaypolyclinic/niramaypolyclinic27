import type { ReactNode } from "react";
import {
  PortalShell,
  type PortalNavItem,
} from "@/components/portals/portal-shell";

const ADMIN_NAV: PortalNavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/admin/departments", label: "Departments", icon: "Building2" },
  { href: "/admin/doctors", label: "Doctors", icon: "Stethoscope" },
  { href: "/admin/schedules", label: "Doctor Schedules", icon: "Calendar" },
  { href: "/admin/appointments", label: "Appointments", icon: "CalendarCheck" },
  { href: "/admin/patients", label: "Patients & Customers", icon: "Users" },
  {
    href: "/admin/diagnostic-services",
    label: "Diagnostic Services",
    icon: "Activity",
  },
  {
    href: "/admin/diagnostics",
    label: "X-Ray & Blood Bookings",
    icon: "FlaskConical",
  },
  { href: "/admin/medicines", label: "Medicines & Categories", icon: "Pill" },
  { href: "/admin/inventory", label: "Inventory & Batches", icon: "Package" },
  { href: "/admin/orders", label: "Pharmacy Orders (COD)", icon: "ClipboardList" },
  { href: "/admin/notifications", label: "Notifications", icon: "Bell" },
  { href: "/admin/reports", label: "Reports & CSV", icon: "BarChart3" },
  { href: "/admin/staff", label: "Staff & Audit Logs", icon: "ShieldCheck" },
  { href: "/admin/settings", label: "Clinic & Web Settings", icon: "Settings" },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <PortalShell
      portalName="Admin & Pharmacy"
      roleLabel="Clinic Admin"
      navItems={ADMIN_NAV}
    >
      {children}
    </PortalShell>
  );
}

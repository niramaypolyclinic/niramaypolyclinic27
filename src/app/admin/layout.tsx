import type { ReactNode } from "react";
import {
  PortalShell,
  type PortalNavItem,
} from "@/components/portals/portal-shell";

const ADMIN_NAV: PortalNavItem[] = [
  {
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: "LayoutDashboard",
    section: "Overview",
  },
  {
    href: "/admin/reports",
    label: "Reports & CSV",
    icon: "BarChart3",
    section: "Overview",
  },
  {
    href: "/admin/appointments",
    label: "Appointments",
    icon: "CalendarCheck",
    section: "Clinic Operations",
  },
  {
    href: "/admin/doctors",
    label: "Doctors",
    icon: "Stethoscope",
    section: "Clinic Operations",
  },
  {
    href: "/admin/schedules",
    label: "Doctor Schedules",
    icon: "Calendar",
    section: "Clinic Operations",
  },
  {
    href: "/admin/departments",
    label: "Departments",
    icon: "Building2",
    section: "Clinic Operations",
  },
  {
    href: "/admin/patients",
    label: "Patients & Customers",
    icon: "Users",
    section: "Clinic Operations",
  },
  {
    href: "/admin/diagnostic-services",
    label: "Diagnostic Services",
    icon: "Activity",
    section: "Diagnostics Centre",
  },
  {
    href: "/admin/diagnostics",
    label: "X-Ray, USG & Lab Bookings",
    icon: "FlaskConical",
    section: "Diagnostics Centre",
  },
  {
    href: "/admin/medicines",
    label: "Medicines & Categories",
    icon: "Pill",
    section: "In-House Pharmacy",
  },
  {
    href: "/admin/inventory",
    label: "Inventory & Batches",
    icon: "Package",
    section: "In-House Pharmacy",
  },
  {
    href: "/admin/orders",
    label: "Pharmacy Orders (COD)",
    icon: "ClipboardList",
    section: "In-House Pharmacy",
  },
  {
    href: "/admin/notifications",
    label: "Notifications",
    icon: "Bell",
    section: "System & Settings",
  },
  {
    href: "/admin/staff",
    label: "Staff & Audit Logs",
    icon: "ShieldCheck",
    section: "System & Settings",
  },
  {
    href: "/admin/settings",
    label: "Clinic & Web Settings",
    icon: "Settings",
    section: "System & Settings",
  },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <PortalShell
      portalName="Admin & Pharmacy"
      roleLabel="Clinic Admin"
      navItems={ADMIN_NAV}
      notificationsHref="/admin/notifications"
    >
      {children}
    </PortalShell>
  );
}

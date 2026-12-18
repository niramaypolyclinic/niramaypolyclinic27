import type { ReactNode } from "react";
import {
  PortalShell,
  type PortalNavItem,
} from "@/components/portals/portal-shell";

const PATIENT_NAV: PortalNavItem[] = [
  { href: "/patient/dashboard", label: "Overview", icon: "LayoutDashboard" },
  {
    href: "/patient/appointments",
    label: "My Appointments",
    icon: "CalendarCheck",
  },
  {
    href: "/patient/diagnostics",
    label: "My Diagnostics",
    icon: "FlaskConical",
  },
  { href: "/patient/orders", label: "My Pharmacy Orders", icon: "Pill" },
  { href: "/patient/notifications", label: "Notifications & Consent", icon: "Bell" },
];

export default function PatientLayout({ children }: { children: ReactNode }) {
  return (
    <PortalShell
      portalName="Patient Portal"
      roleLabel="Patient"
      navItems={PATIENT_NAV}
    >
      {children}
    </PortalShell>
  );
}

import type { ReactNode } from "react";
import {
  PortalShell,
  type PortalNavItem,
} from "@/components/portals/portal-shell";

const DOCTOR_NAV: PortalNavItem[] = [
  { href: "/doctor/dashboard", label: "Doctor Appointments", icon: "Stethoscope" },
  { href: "/doctor/schedule", label: "My Schedule & Leaves", icon: "Calendar" },
];

export default function DoctorLayout({ children }: { children: ReactNode }) {
  return (
    <PortalShell
      portalName="Doctor Portal"
      roleLabel="Doctor"
      navItems={DOCTOR_NAV}
    >
      {children}
    </PortalShell>
  );
}

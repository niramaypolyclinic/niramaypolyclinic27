"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  CalendarCheck,
  Clock,
  Menu,
  Phone,
  ShoppingCart,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useCart } from "@/components/pharmacy/cart-provider";
import { cn } from "@/lib/utils";
import type { ClinicPublicSettings } from "@/types/public";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/doctors", label: "Doctors" },
  { href: "/departments", label: "Departments" },
  { href: "/diagnostics", label: "Diagnostics" },
  { href: "/pharmacy", label: "Pharmacy" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ settings }: { settings: ClinicPublicSettings }) {
  const pathname = usePathname();
  const { totalItems, hydrated } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActiveLink = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
      {/* Top Clinic Info Bar */}
      <div className="bg-clinic-navy text-white text-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Phone className="h-3.5 w-3.5 text-secondary" />
              <span>Clinic Helpline: {settings.phone}</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-white/85">
              <Clock className="h-3.5 w-3.5 text-secondary" />
              <span>{settings.address}, {settings.city}, {settings.state} – {settings.pincode}</span>
            </span>
          </div>
          <div className="flex items-center gap-3 text-white/90">
            <span className="hidden md:inline">
              Multi-Speciality OPD • Digital X-Ray, USG, ECG &amp; Pathology Lab • In-House Pharmacy
            </span>
            <Link
              href="/diagnostics"
              className="underline underline-offset-4 hover:text-secondary transition-colors"
            >
              Book Diagnostic
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="mx-auto flex h-20 sm:h-22 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 shrink-0">
          <Image
            src="/LOGO.jpeg"
            alt="Niramay Polyclinic Logo"
            width={186}
            height={125}
            className="h-16 sm:h-[74px] w-auto rounded-xl object-contain"
            priority
          />
          <div className="hidden sm:block leading-tight border-l border-border/80 pl-3">
            <span className="block text-base font-extrabold tracking-tight text-clinic-navy">
              {settings.clinicName}
            </span>
            <span className="block text-xs font-medium text-muted-foreground">
              OPD, Diagnostics &amp; Pharmacy
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1"
        >
          {NAV_LINKS.map((link) => {
            const active = isActiveLink(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-secondary text-primary font-semibold"
                    : "text-clinic-navy/80 hover:bg-muted hover:text-clinic-navy"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="flex items-center gap-2">
          <Link
            href="/cart"
            aria-label="Shopping cart"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-white text-clinic-navy hover:bg-secondary/60 transition-colors"
          >
            <ShoppingCart className="h-4.5 w-4.5" />
            {hydrated && totalItems > 0 && (
              <Badge className="absolute -right-1.5 -top-1.5 h-5 min-w-5 justify-center rounded-full px-1 text-[11px] font-bold">
                {totalItems}
              </Badge>
            )}
          </Link>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="hidden sm:inline-flex"
          >
            <Link href="/auth/login">
              <UserCheck className="mr-1.5 h-4 w-4" />
              Login
            </Link>
          </Button>

          <Button asChild size="sm" className="hidden md:inline-flex shadow-sm">
            <Link href="/book-appointment">
              <CalendarCheck className="mr-1.5 h-4 w-4" />
              Book Appointment
            </Link>
          </Button>

          {/* Mobile Drawer Trigger */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[88vw] max-w-[340px] overflow-y-auto px-5 py-6">
              <SheetHeader className="border-b pb-4 text-left">
                <SheetTitle className="flex items-center gap-3 text-clinic-navy">
                  <Image
                    src="/LOGO.jpeg"
                    alt="Niramay Polyclinic Logo"
                    width={160}
                    height={108}
                    className="h-16 w-auto rounded-xl border border-border/60 bg-white object-contain"
                    priority
                  />
                  <div className="leading-tight">
                    <span className="block text-base font-extrabold text-clinic-navy">
                      {settings.clinicName}
                    </span>
                    <span className="block text-xs font-medium text-muted-foreground">
                      OPD &amp; Pharmacy
                    </span>
                  </div>
                </SheetTitle>
              </SheetHeader>

              <div className="mt-5 flex flex-col gap-1">
                {NAV_LINKS.map((link) => {
                  const active = isActiveLink(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-secondary text-primary font-semibold"
                          : "text-clinic-navy hover:bg-muted"
                      )}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-col gap-2.5 border-t pt-5">
                <Button asChild className="w-full" onClick={() => setMobileOpen(false)}>
                  <Link href="/book-appointment">
                    <CalendarCheck className="mr-2 h-4 w-4" />
                    Book Appointment
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="w-full"
                  onClick={() => setMobileOpen(false)}
                >
                  <Link href="/cart">
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    View Cart ({hydrated ? totalItems : 0})
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="secondary"
                  className="w-full"
                  onClick={() => setMobileOpen(false)}
                >
                  <Link href="/auth/login">
                    <UserCheck className="mr-2 h-4 w-4" />
                    Patient / Staff Login
                  </Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

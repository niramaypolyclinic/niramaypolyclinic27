"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  Home,
  PhoneCall,
  Pill,
  Stethoscope,
} from "lucide-react";
import { useCart } from "@/components/pharmacy/cart-provider";
import { cn } from "@/lib/utils";

interface MobileBottomNavProps {
  phone: string;
}

export function MobileBottomNav({ phone }: MobileBottomNavProps) {
  const pathname = usePathname();
  const { totalItems } = useCart();

  const telHref = `tel:${phone.replace(/[^\d+]/g, "")}`;

  const isRouteActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 md:bottom-3 md:px-4">
      <nav
        aria-label="Quick clinic app navigation"
        className="pointer-events-auto mx-auto grid w-full max-w-lg grid-cols-5 items-center border-t border-border/90 bg-white/95 px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(13,43,89,0.10)] backdrop-blur-md supports-[backdrop-filter]:bg-white/90 md:rounded-2xl md:border md:pb-1.5 md:shadow-[0_10px_30px_rgba(13,43,89,0.16)]"
      >
        <Link
          href="/book-appointment"
          className={cn(
            "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors",
            isRouteActive("/book-appointment")
              ? "text-primary font-semibold"
              : "text-clinic-navy/75 hover:text-primary"
          )}
        >
          <span
            className={cn(
              "flex h-7 w-10 items-center justify-center rounded-full transition-colors",
              isRouteActive("/book-appointment")
                ? "bg-secondary text-primary"
                : "text-current"
            )}
          >
            <CalendarCheck className="h-4.5 w-4.5" />
          </span>
          <span className="truncate max-w-full">Appointments</span>
        </Link>

        <Link
          href="/pharmacy"
          className={cn(
            "relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors",
            isRouteActive("/pharmacy") || isRouteActive("/cart")
              ? "text-primary font-semibold"
              : "text-clinic-navy/75 hover:text-primary"
          )}
        >
          <span
            className={cn(
              "relative flex h-7 w-10 items-center justify-center rounded-full transition-colors",
              isRouteActive("/pharmacy") || isRouteActive("/cart")
                ? "bg-secondary text-primary"
                : "text-current"
            )}
          >
            <Pill className="h-4.5 w-4.5" />
            {totalItems > 0 && (
              <span className="absolute -top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-white">
                {totalItems}
              </span>
            )}
          </span>
          <span className="truncate max-w-full">Pharmacy</span>
        </Link>

        <Link
          href="/"
          className={cn(
            "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors",
            isRouteActive("/")
              ? "text-primary font-semibold"
              : "text-clinic-navy/75 hover:text-primary"
          )}
        >
          <span
            className={cn(
              "flex h-7 w-10 items-center justify-center rounded-full transition-colors",
              isRouteActive("/")
                ? "bg-secondary text-primary"
                : "text-current"
            )}
          >
            <Home className="h-4.5 w-4.5" />
          </span>
          <span className="truncate max-w-full">Home</span>
        </Link>

        <Link
          href="/doctors"
          className={cn(
            "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors",
            isRouteActive("/doctors")
              ? "text-primary font-semibold"
              : "text-clinic-navy/75 hover:text-primary"
          )}
        >
          <span
            className={cn(
              "flex h-7 w-10 items-center justify-center rounded-full transition-colors",
              isRouteActive("/doctors")
                ? "bg-secondary text-primary"
                : "text-current"
            )}
          >
            <Stethoscope className="h-4.5 w-4.5" />
          </span>
          <span className="truncate max-w-full">Doctors</span>
        </Link>

        <a
          href={telHref}
          aria-label={`Call Niramay Polyclinic at ${phone}`}
          className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold text-primary transition-transform active:scale-95"
        >
          <span className="flex h-7 w-10 items-center justify-center rounded-full bg-primary text-white shadow-sm">
            <PhoneCall className="h-4 w-4" />
          </span>
          <span className="truncate max-w-full">Call</span>
        </a>
      </nav>
    </div>
  );
}

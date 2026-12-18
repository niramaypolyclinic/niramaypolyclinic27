import Link from "next/link";
import { cacheLife } from "next/cache";
import { Clock, Cross, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import type { ClinicPublicSettings } from "@/types/public";

export async function SiteFooter({
  settings,
}: {
  settings: ClinicPublicSettings;
}) {
  "use cache";
  cacheLife("days");
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-clinic-navy text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
                <Cross className="h-5 w-5" />
              </span>
              <div>
                <span className="block text-lg font-bold tracking-tight">
                  ClinicCare
                </span>
                <span className="block text-xs text-secondary/80">
                  Clinic, Diagnostics & Pharmacy
                </span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-white/75">
              {settings.tagline}. Dedicated multispecialty care, digital X-ray &
              pathology, and pharmacist-verified Cash on Delivery medicines.
            </p>
            <div className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs text-secondary">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Licensed Clinic Pharmacy • COD Available</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-secondary">
              Clinic & Portals
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About Our Clinic
                </Link>
              </li>
              <li>
                <Link href="/doctors" className="hover:text-white transition-colors">
                  Our Doctors
                </Link>
              </li>
              <li>
                <Link href="/departments" className="hover:text-white transition-colors">
                  Medical Departments
                </Link>
              </li>
              <li>
                <Link href="/book-appointment" className="hover:text-white transition-colors">
                  Book Appointment
                </Link>
              </li>
              <li>
                <Link href="/auth/login" className="hover:text-white transition-colors">
                  Patient & Staff Login
                </Link>
              </li>
              <li>
                <Link href="/auth/register" className="hover:text-white transition-colors">
                  Patient Registration
                </Link>
              </li>
            </ul>
          </div>

          {/* Diagnostics & Pharmacy */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-secondary">
              Services & Pharmacy
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li>
                <Link href="/diagnostics" className="hover:text-white transition-colors">
                  Diagnostic Services
                </Link>
              </li>
              <li>
                <Link href="/diagnostics/xray" className="hover:text-white transition-colors">
                  Digital X-Ray Services
                </Link>
              </li>
              <li>
                <Link href="/diagnostics/blood-tests" className="hover:text-white transition-colors">
                  Blood Test Panels
                </Link>
              </li>
              <li>
                <Link href="/pharmacy" className="hover:text-white transition-colors">
                  Online Pharmacy
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-white transition-colors">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact & Directions
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Hours */}
          <div className="space-y-3 text-sm text-white/80">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-secondary">
              Visit & Hours
            </h3>
            <div className="flex items-start gap-2.5 pt-1">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
              <span>
                {settings.address}, {settings.city}, {settings.state} -{" "}
                {settings.pincode}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-secondary" />
              <span>{settings.phone}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-secondary" />
              <span>{settings.email}</span>
            </div>
            <div className="pt-2 space-y-1.5">
              {settings.openingHours.map((item) => (
                <div key={item.days} className="flex items-start gap-2 text-xs text-white/75">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" />
                  <span>
                    <strong className="text-white">{item.days}:</strong> {item.hours}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/65 sm:flex-row">
          <p>
            © {currentYear} {settings.clinicName}. All rights reserved.
            Timezone: {settings.timezone}.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms & Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

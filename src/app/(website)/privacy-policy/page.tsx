import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { getClinicSettings } from "@/lib/cached-public-catalog";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Niramay Polyclinic privacy practices, patient medical confidentiality, and DPDP data protection notice.",
};

export default async function PrivacyPolicyPage() {
  const settings = await getClinicSettings();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <Badge variant="secondary" className="text-primary font-semibold">
        Legal & Data Protection
      </Badge>
      <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy">
        Privacy Policy
      </h1>
      <p className="text-sm text-muted-foreground">
        Effective for {settings.clinicName} • Jurisdiction: India (Digital
        Personal Data Protection Act, 2023)
      </p>

      <div className="space-y-6 rounded-2xl border border-border bg-white p-6 sm:p-8 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-clinic-navy">
            1. Information We Collect
          </h2>
          <p>
            When you book a doctor appointment, schedule an X-ray or blood test,
            or place a Cash-on-Delivery pharmacy order, we collect only the
            personal details required to provide healthcare and fulfillment
            services: your name, phone number, email address, age/date of birth,
            delivery address, PIN code, and uploaded medical prescriptions where
            legally required.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-clinic-navy">
            2. Medical Confidentiality & Access Control
          </h2>
          <p>
            Patient consultation details and prescription uploads are isolated
            from public endpoints and restricted by server-side role-based
            access control. Doctors only access appointments assigned to them,
            and pharmacy staff only review prescriptions attached to active
            pharmacy orders.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-clinic-navy">
            3. Notifications & Consent
          </h2>
          <p>
            Email and WhatsApp appointment reminders or pharmacy delivery updates
            are sent only according to your recorded notification consent. You
            may opt out of WhatsApp updates at any time via your patient portal
            or by contacting {settings.email}.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-clinic-navy">
            4. Your DPDP Rights & Grievance Contact
          </h2>
          <p>
            You may request correction, updating, or deletion of eligible
            personal account records by writing to {settings.email} or calling{" "}
            {settings.phone}.
          </p>
        </section>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { getClinicSettings } from "@/lib/cached-public-catalog";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Niramay Polyclinic terms for doctor appointments, cancellations, diagnostic preparation, and Cash on Delivery pharmacy orders.",
};

export default async function TermsPage() {
  const settings = await getClinicSettings();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <Badge variant="secondary" className="text-primary font-semibold">
        Clinic Guidelines
      </Badge>
      <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy">
        Terms & Conditions
      </h1>
      <p className="text-sm text-muted-foreground">
        Applicable to services provided by {settings.clinicName} (Timezone:{" "}
        {settings.timezone})
      </p>

      <div className="space-y-6 rounded-2xl border border-border bg-white p-6 sm:p-8 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-clinic-navy">
            1. Doctor Appointments & Cancellations
          </h2>
          <p>
            All appointment slots are scheduled in Indian Standard Time (
            {settings.timezone}). Patients are requested to arrive 10 minutes
            prior to their slot. Cancellations must follow our{" "}
            {settings.cancellationPolicyHours}-hour clinic cancellation policy so
            the slot can be released to other patients.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-clinic-navy">
            2. Diagnostic Services (X-Ray & Blood Tests)
          </h2>
          <p>
            Patients booking blood tests or digital X-rays are responsible for
            following listed fasting and safety preparation guidelines (such as
            disclosing pregnancy prior to X-ray imaging).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-clinic-navy">
            3. Online Pharmacy & Prescription Compliance
          </h2>
          <p>
            Orders are fulfilled exclusively via Cash on Delivery (COD) within
            serviceable PIN codes ({settings.serviceablePincodes.join(", ")}).
            Medicines marked &ldquo;Rx Required&rdquo; will only be approved and
            dispatched after a registered pharmacist verifies a valid doctor&apos;s
            prescription. {settings.clinicName} reserves the right to reject
            invalid or incomplete prescription orders.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-clinic-navy">
            4. Medical Disclaimer
          </h2>
          <p>
            Information displayed on this website is for clinic scheduling and
            product reference only and does not replace an in-person clinical
            diagnosis. In case of a medical emergency, please visit the nearest
            emergency hospital immediately.
          </p>
        </section>
      </div>
    </div>
  );
}

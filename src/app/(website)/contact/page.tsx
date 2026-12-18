import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ContactForm } from "@/components/website/contact-form";
import { getClinicSettings } from "@/lib/cached-public-catalog";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach Niramay Polyclinic at Tumni Kawahagi Bazar, South Salmara, Assam – 783127. Call 8761835091 for 24×7 emergency, OPD appointments, X-ray, USG, ECG, pathology & pharmacy.",
};

export default async function ContactPage() {
  const settings = await getClinicSettings();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="max-w-2xl space-y-3">
        <Badge variant="secondary" className="text-primary font-semibold">
          Get in Touch
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
          Contact {settings.clinicName}
        </h1>
        <p className="text-base text-muted-foreground">
          Have a question about doctor availability, lab preparation, or medicine
          delivery? Reach our front desk directly.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ContactForm clinicPhone={settings.phone} />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card className="border-border bg-white shadow-sm">
            <CardContent className="space-y-4 p-6 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <div className="font-semibold text-clinic-navy">Address</div>
                  <div className="text-muted-foreground">
                    {settings.address}, {settings.city}, {settings.state} -{" "}
                    {settings.pincode}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <div className="font-semibold text-clinic-navy">Phone</div>
                  <div className="text-muted-foreground">
                    Main: {settings.phone}
                    <br />
                    Emergency: {settings.emergencyPhone}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <div className="font-semibold text-clinic-navy">Email</div>
                  <div className="text-muted-foreground">{settings.email}</div>
                </div>
              </div>
              <div className="border-t border-border pt-4 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-clinic-navy">
                  <Clock className="h-4 w-4 text-primary" />
                  Clinic Hours ({settings.timezone})
                </div>
                {settings.openingHours.map((slot) => (
                  <div
                    key={slot.days}
                    className="flex justify-between gap-2 text-xs text-muted-foreground"
                  >
                    <span className="font-medium text-clinic-navy">
                      {slot.days}
                    </span>
                    <span>{slot.hours}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="overflow-hidden rounded-3xl border border-border bg-white p-2 shadow-sm">
            <iframe
              title={`${settings.clinicName} Location Map`}
              src={settings.mapEmbedUrl}
              className="h-72 w-full rounded-2xl border-0"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

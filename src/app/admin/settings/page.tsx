"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ClinicPublicSettings } from "@/types/public";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<ClinicPublicSettings | null>(null);
  const [pincodesText, setPincodesText] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setSettings(data.settings ?? null);
        setPincodesText(
          (data.settings?.serviceablePincodes ?? []).join(", ")
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    const parsedPins = pincodesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clinicName: settings.clinicName,
        tagline: settings.tagline,
        phone: settings.phone,
        emergencyPhone: settings.emergencyPhone,
        whatsappNumber: settings.whatsappNumber,
        email: settings.email,
        address: settings.address,
        city: settings.city,
        state: settings.state,
        pincode: settings.pincode,
        mapEmbedUrl: settings.mapEmbedUrl,
        mapDirectionsUrl: settings.mapDirectionsUrl,
        deliveryCharge: settings.deliveryCharge,
        freeDeliveryThreshold: settings.freeDeliveryThreshold,
        serviceablePincodes: parsedPins,
        cancellationPolicyHours: settings.cancellationPolicyHours,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Unable to save settings.");
      return;
    }
    setSettings(data.settings);
    toast.success("Clinic & website settings updated.");
  };

  if (!settings) {
    return (
      <div className="rounded-xl border bg-white p-8 text-sm text-muted-foreground">
        Loading clinic settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Clinic & Website Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure public clinic details, Google Maps URL, appointment
          cancellation window, and pharmacy COD delivery rules.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="border-border bg-white shadow-xs">
          <CardHeader>
            <CardTitle className="text-base text-clinic-navy">
              Clinic Identity & Contact
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Clinic Name</Label>
              <Input
                value={settings.clinicName}
                onChange={(e) =>
                  setSettings({ ...settings, clinicName: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Tagline</Label>
              <Input
                value={settings.tagline}
                onChange={(e) =>
                  setSettings({ ...settings, tagline: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Main Phone</Label>
              <Input
                value={settings.phone}
                onChange={(e) =>
                  setSettings({ ...settings, phone: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                value={settings.email}
                onChange={(e) =>
                  setSettings({ ...settings, email: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Address</Label>
              <Input
                value={settings.address}
                onChange={(e) =>
                  setSettings({ ...settings, address: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Configurable Map Embed URL</Label>
              <Input
                value={settings.mapEmbedUrl}
                onChange={(e) =>
                  setSettings({ ...settings, mapEmbedUrl: e.target.value })
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-white shadow-xs">
          <CardHeader>
            <CardTitle className="text-base text-clinic-navy">
              Appointment & Pharmacy COD Rules
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Cancellation Policy (Hours Before Slot)</Label>
              <Input
                type="number"
                value={settings.cancellationPolicyHours}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    cancellationPolicyHours: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Pharmacy Delivery Charge (INR)</Label>
              <Input
                type="number"
                value={settings.deliveryCharge}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    deliveryCharge: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Free Delivery Threshold (INR)</Label>
              <Input
                type="number"
                value={settings.freeDeliveryThreshold}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    freeDeliveryThreshold: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Serviceable PIN Codes (Comma-Separated)</Label>
              <Input
                value={pincodesText}
                onChange={(e) => setPincodesText(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Button type="submit" size="lg">
          Save Clinic Settings
        </Button>
      </form>
    </div>
  );
}

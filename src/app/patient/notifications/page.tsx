"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { NotificationLogRecord } from "@/types/operations";

export default function PatientNotificationsPage() {
  const [phone, setPhone] = useState("9830123456");
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [emailOptIn, setEmailOptIn] = useState(true);
  const [logs, setLogs] = useState<NotificationLogRecord[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/notifications", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setLogs(data.notifications ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const saveConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_CONSENT",
        phone,
        whatsappOptIn,
        emailOptIn,
      }),
    });
    if (res.ok) {
      toast.success("Notification consent preferences saved.");
    } else {
      toast.error("Unable to update consent.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Notifications & Communication Consent
        </h1>
        <p className="text-sm text-muted-foreground">
          Control your WhatsApp and Email appointment/order notification
          preferences.
        </p>
      </div>

      <Card className="border-border bg-white shadow-xs max-w-xl">
        <CardHeader>
          <CardTitle className="text-base text-clinic-navy">
            Communication Preferences
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveConsent} className="space-y-4 text-sm">
            <div className="space-y-1.5">
              <Label>Registered Mobile Number</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
            <div className="flex items-center gap-2.5">
              <Checkbox
                id="pat-wa"
                checked={whatsappOptIn}
                onCheckedChange={(c) => setWhatsappOptIn(c === true)}
              />
              <Label htmlFor="pat-wa">
                Receive WhatsApp confirmations, reminders, and COD updates
              </Label>
            </div>
            <div className="flex items-center gap-2.5">
              <Checkbox
                id="pat-em"
                checked={emailOptIn}
                onCheckedChange={(c) => setEmailOptIn(c === true)}
              />
              <Label htmlFor="pat-em">Receive Email receipts & reminders</Label>
            </div>
            <Button type="submit">Save Consent Preferences</Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-border bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="text-base text-clinic-navy">
            Recent Notification Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No notifications recorded yet.
            </p>
          ) : (
            logs.slice(0, 10).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-clinic-navy">
                    {log.templateKey} ({log.channel})
                  </div>
                  <div className="text-muted-foreground">
                    {log.messagePreview}
                  </div>
                </div>
                <Badge variant="outline">{log.status}</Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

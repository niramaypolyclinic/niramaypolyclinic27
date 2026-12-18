"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, RefreshCw, Send } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AppointmentRecord, NotificationLogRecord } from "@/types/operations";

interface ProviderStatus {
  emailConfigured: boolean;
  emailProvider: string;
  whatsappConfigured: boolean;
  whatsappProvider: string;
}

export default function AdminNotificationsPage() {
  const [logs, setLogs] = useState<NotificationLogRecord[]>([]);
  const [provider, setProvider] = useState<ProviderStatus | null>(null);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);

  const refresh = useCallback(async () => {
    const [nRes, aRes] = await Promise.all([
      fetch("/api/notifications", { cache: "no-store" }),
      fetch("/api/appointments", { cache: "no-store" }),
    ]);
    const nJson = await nRes.json();
    const aJson = await aRes.json();
    setLogs(nJson.notifications ?? []);
    setProvider(nJson.providerStatus ?? null);
    setAppointments(aJson.appointments ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/notifications", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/appointments", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([nJson, aJson]) => {
        if (cancelled) return;
        setLogs(nJson.notifications ?? []);
        setProvider(nJson.providerStatus ?? null);
        setAppointments(aJson.appointments ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const sendReminder = async (appointmentId: string) => {
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REMINDER", appointmentId }),
    });
    if (res.ok) {
      toast.success("Appointment reminder logged/dispatched.");
      await refresh();
    }
  };

  const retryLog = async (notificationId: string) => {
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "RETRY", notificationId }),
    });
    if (res.ok) {
      toast.info("Notification retry executed.");
      await refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Email & WhatsApp Notifications
        </h1>
        <p className="text-sm text-muted-foreground">
          Tracks Email (Resend) and Meta WhatsApp Cloud API dispatches, opt-in
          consent, retries, and transparent development test mode logs.
        </p>
      </div>

      {provider && (
        <Alert className="border-primary/30 bg-white">
          <Bell className="h-4 w-4 text-primary" />
          <AlertTitle className="text-clinic-navy">
            Provider Mode Status
          </AlertTitle>
          <AlertDescription className="mt-1 flex flex-wrap gap-3 text-xs">
            <span>
              Email Provider:{" "}
              <Badge variant={provider.emailConfigured ? "default" : "secondary"}>
                {provider.emailProvider}
              </Badge>
            </span>
            <span>
              WhatsApp Provider:{" "}
              <Badge
                variant={provider.whatsappConfigured ? "default" : "secondary"}
              >
                {provider.whatsappProvider}
              </Badge>
            </span>
          </AlertDescription>
        </Alert>
      )}

      <Card className="border-border bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="text-base text-clinic-navy">
            Send Appointment Reminder
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {appointments
            .filter((a) => a.status === "CONFIRMED" || a.status === "PENDING")
            .slice(0, 4)
            .map((apt) => (
              <Button
                key={apt.id}
                size="sm"
                variant="outline"
                onClick={() => sendReminder(apt.id)}
              >
                <Send className="mr-1.5 h-3.5 w-3.5" />
                Remind {apt.bookingCode} ({apt.patientName})
              </Button>
            ))}
        </CardContent>
      </Card>

      <Card className="border-border bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="text-base text-clinic-navy">
            Notification History ({logs.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No notifications dispatched yet. Book an appointment, diagnostic
              test, or COD order, or trigger a reminder above.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Channel</TableHead>
                  <TableHead>Template</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <Badge variant="outline">{log.channel}</Badge>
                    </TableCell>
                    <TableCell className="text-xs font-medium">
                      {log.templateKey}
                    </TableCell>
                    <TableCell className="text-xs">
                      {log.recipientName} ({log.recipient})
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {log.referenceCode ?? "-"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          log.status === "FAILED"
                            ? "destructive"
                            : log.status === "SENT"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {log.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {log.providerMode}
                    </TableCell>
                    <TableCell>
                      {log.status === "FAILED" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => retryLog(log.id)}
                        >
                          <RefreshCw className="mr-1 h-3.5 w-3.5" />
                          Retry
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PREVIEW_DOCTORS } from "@/lib/clinic-seed-preview";
import type { DoctorScheduleConfig } from "@/types/operations";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function AdminSchedulesPage() {
  const [doctorSlug, setDoctorSlug] = useState(PREVIEW_DOCTORS[0].slug);
  const [schedule, setSchedule] = useState<DoctorScheduleConfig | null>(null);
  const [leaveDate, setLeaveDate] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/appointments/schedules?doctorSlug=${encodeURIComponent(doctorSlug)}`,
      { cache: "no-store" }
    )
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setSchedule(data.schedule ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [doctorSlug]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedule) return;
    const res = await fetch("/api/appointments/schedules", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(schedule),
    });
    const data = await res.json();
    if (res.ok) {
      setSchedule(data.schedule);
      toast.success("Doctor schedule updated.");
    } else {
      toast.error(data.error || "Failed to update schedule.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-clinic-navy">
            Doctor Schedule Rules
          </h1>
          <p className="text-sm text-muted-foreground">
            Configure working days, shifts, slot duration, daily caps, manual
            approval, and holidays/leaves.
          </p>
        </div>

        <div className="w-64">
          <Select value={doctorSlug} onValueChange={setDoctorSlug}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PREVIEW_DOCTORS.map((d) => (
                <SelectItem key={d.id} value={d.slug}>
                  {d.fullName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {schedule && (
        <Card className="border-border bg-white shadow-xs">
          <CardHeader>
            <CardTitle className="text-clinic-navy">
              Schedule Configuration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={save} className="space-y-5 text-sm">
              <div className="space-y-2">
                <Label>Working Days</Label>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAYS.map((day, idx) => {
                    const active = schedule.workingDays.includes(idx);
                    return (
                      <Button
                        key={day}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        onClick={() => {
                          const next = active
                            ? schedule.workingDays.filter((d) => d !== idx)
                            : [...schedule.workingDays, idx];
                          if (next.length > 0) {
                            setSchedule({ ...schedule, workingDays: next });
                          }
                        }}
                      >
                        {day}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Primary Shift Start (HH:mm)</Label>
                  <Input
                    type="time"
                    value={schedule.shifts[0]?.start ?? "10:00"}
                    onChange={(e) =>
                      setSchedule({
                        ...schedule,
                        shifts: [
                          {
                            start: e.target.value,
                            end: schedule.shifts[0]?.end ?? "14:00",
                          },
                          ...schedule.shifts.slice(1),
                        ],
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Primary Shift End (HH:mm)</Label>
                  <Input
                    type="time"
                    value={schedule.shifts[0]?.end ?? "14:00"}
                    onChange={(e) =>
                      setSchedule({
                        ...schedule,
                        shifts: [
                          {
                            start: schedule.shifts[0]?.start ?? "10:00",
                            end: e.target.value,
                          },
                          ...schedule.shifts.slice(1),
                        ],
                      })
                    }
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Slot Duration (minutes)</Label>
                  <Input
                    type="number"
                    min={10}
                    max={60}
                    value={schedule.slotDurationMinutes}
                    onChange={(e) =>
                      setSchedule({
                        ...schedule,
                        slotDurationMinutes: Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Max Daily Appointments</Label>
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    value={schedule.maxDailyAppointments}
                    onChange={(e) =>
                      setSchedule({
                        ...schedule,
                        maxDailyAppointments: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="manual-approval"
                  checked={schedule.requiresManualApproval}
                  onCheckedChange={(checked) =>
                    setSchedule({
                      ...schedule,
                      requiresManualApproval: checked === true,
                    })
                  }
                />
                <Label htmlFor="manual-approval">
                  Require manual Admin approval (new bookings start as PENDING)
                </Label>
              </div>

              <div className="space-y-2 border-t border-border pt-4">
                <Label>Leave Dates</Label>
                <div className="flex gap-2">
                  <Input
                    type="date"
                    value={leaveDate}
                    onChange={(e) => setLeaveDate(e.target.value)}
                    className="w-48"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (!leaveDate) return;
                      setSchedule({
                        ...schedule,
                        leaveDates: [...schedule.leaveDates, leaveDate],
                      });
                      setLeaveDate("");
                    }}
                  >
                    Add Leave
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {schedule.leaveDates.map((d) => (
                    <Button
                      key={d}
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setSchedule({
                          ...schedule,
                          leaveDates: schedule.leaveDates.filter(
                            (x) => x !== d
                          ),
                        })
                      }
                    >
                      {d} ×
                    </Button>
                  ))}
                </div>
              </div>

              <Button type="submit">Save Schedule Changes</Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

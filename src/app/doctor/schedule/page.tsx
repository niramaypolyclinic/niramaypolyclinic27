"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function DoctorSchedulePage() {
  const [doctorSlug, setDoctorSlug] = useState(PREVIEW_DOCTORS[0].slug);
  const [schedule, setSchedule] = useState<DoctorScheduleConfig | null>(null);
  const [newLeaveDate, setNewLeaveDate] = useState("");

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

  const handleSave = async (next: DoctorScheduleConfig) => {
    const res = await fetch("/api/appointments/schedules", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    const data = await res.json();
    if (res.ok) {
      setSchedule(data.schedule);
      toast.success("Schedule & leave dates updated.");
    } else {
      toast.error(data.error || "Unable to update schedule.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-clinic-navy">
            Doctor Schedule & Leave Dates
          </h1>
          <p className="text-sm text-muted-foreground">
            Changes immediately update live slot generation (`Asia/Kolkata`).
          </p>
        </div>

        <div className="w-full sm:w-64">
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
              Active OPD Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 text-sm">
            <div>
              <Label className="text-xs uppercase text-muted-foreground">
                Working Days (Toggle)
              </Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {WEEKDAY_NAMES.map((dayName, idx) => {
                  const active = schedule.workingDays.includes(idx);
                  return (
                    <Button
                      key={dayName}
                      type="button"
                      size="sm"
                      variant={active ? "default" : "outline"}
                      onClick={() => {
                        const nextDays = active
                          ? schedule.workingDays.filter((d) => d !== idx)
                          : [...schedule.workingDays, idx];
                        if (nextDays.length === 0) return;
                        handleSave({ ...schedule, workingDays: nextDays });
                      }}
                    >
                      {dayName}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <div className="text-xs text-muted-foreground">Shifts</div>
                <div className="mt-1 font-semibold text-clinic-navy">
                  {schedule.shifts.map((s) => `${s.start}–${s.end}`).join(", ")}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Break Times</div>
                <div className="mt-1 font-semibold text-clinic-navy">
                  {schedule.breaks.length > 0
                    ? schedule.breaks.map((b) => `${b.start}–${b.end}`).join(", ")
                    : "None"}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">
                  Duration / Daily Cap
                </div>
                <div className="mt-1 font-semibold text-clinic-navy">
                  {schedule.slotDurationMinutes} mins • Max{" "}
                  {schedule.maxDailyAppointments}/day
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-4 space-y-3">
              <Label>Individual Leave Dates</Label>
              <div className="flex flex-wrap gap-2">
                <Input
                  type="date"
                  value={newLeaveDate}
                  onChange={(e) => setNewLeaveDate(e.target.value)}
                  className="w-full sm:w-48"
                />
                <Button
                  type="button"
                  onClick={() => {
                    if (!newLeaveDate) return;
                    handleSave({
                      ...schedule,
                      leaveDates: [...schedule.leaveDates, newLeaveDate],
                    });
                    setNewLeaveDate("");
                  }}
                >
                  Add Leave Date
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {schedule.leaveDates.length === 0 ? (
                  <span className="text-xs text-muted-foreground">
                    No upcoming leave dates configured.
                  </span>
                ) : (
                  schedule.leaveDates.map((date) => (
                    <Badge
                      key={date}
                      variant="secondary"
                      className="gap-2 px-3 py-1"
                    >
                      {date}
                      <button
                        type="button"
                        className="text-destructive font-bold"
                        onClick={() =>
                          handleSave({
                            ...schedule,
                            leaveDates: schedule.leaveDates.filter(
                              (d) => d !== date
                            ),
                          })
                        }
                      >
                        ×
                      </button>
                    </Badge>
                  ))
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

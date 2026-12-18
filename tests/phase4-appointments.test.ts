import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { ConflictError, PolicyError } from "../src/lib/errors";
import { resetOperationsStore } from "../src/lib/operations-store";
import { addDaysIST, getDayOfWeekIST, getTodayIST, parseISTDateTime } from "../src/lib/timezone";
import {
  bookAppointment,
  cancelAppointment,
  getAvailableSlots,
  rescheduleAppointment,
  updateDoctorSchedule,
} from "../src/services/appointment.service";

function findNextWorkingDate(workingDays: number[], minOffset = 2): string {
  const today = getTodayIST();
  for (let i = minOffset; i < 20; i++) {
    const candidate = addDaysIST(today, i);
    if (workingDays.includes(getDayOfWeekIST(candidate))) {
      return candidate;
    }
  }
  throw new Error("Could not find working date");
}

describe("Phase 4 appointment booking & double-booking prevention", () => {
  beforeEach(() => {
    resetOperationsStore();
  });

  it("generates slots excluding doctor breaks and booked times", async () => {
    const date = findNextWorkingDate([1, 2, 3, 4, 5, 6]);
    const report = await getAvailableSlots("dr-rahul-sharma", date);

    assert.equal(report.timezone, "Asia/Kolkata");
    assert.equal(report.isAvailableDay, true);
    // Break is 12:00 - 12:15 for Dr. Rahul Sharma
    assert.equal(
      report.slots.some((s) => s.time === "12:00"),
      false
    );
    assert.equal(
      report.slots.some((s) => s.time === "10:15" && s.available),
      true
    );
  });

  it("prevents simultaneous double booking on the same doctor & slot", async () => {
    const date = findNextWorkingDate([1, 2, 3, 4, 5, 6]);
    const payload = {
      doctorSlug: "dr-rahul-sharma",
      appointmentDate: date,
      slotTime: "10:30",
      patientName: "Patient One",
      patientPhone: "9830011111",
      patientAge: 35,
      patientGender: "MALE" as const,
    };

    const results = await Promise.allSettled([
      bookAppointment(payload),
      bookAppointment({
        ...payload,
        patientName: "Patient Two",
        patientPhone: "9830022222",
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    assert.ok((rejected[0] as PromiseRejectedResult).reason instanceof ConflictError);
  });

  it("blocks booking on doctor leave dates and enforces daily appointment cap", async () => {
    const date = findNextWorkingDate([1, 2, 3, 4, 5, 6]);
    await updateDoctorSchedule({
      doctorSlug: "dr-rahul-sharma",
      workingDays: [1, 2, 3, 4, 5, 6],
      shifts: [{ start: "10:00", end: "14:00" }],
      breaks: [{ start: "12:00", end: "12:15" }],
      slotDurationMinutes: 15,
      maxDailyAppointments: 1,
      leaveDates: [date],
      requiresManualApproval: false,
    });

    const leaveSlots = await getAvailableSlots("dr-rahul-sharma", date);
    assert.equal(leaveSlots.isAvailableDay, false);

    // Pick another working date to test maxDailyAppointments = 1
    const otherDate = findNextWorkingDate([1, 2, 3, 4, 5, 6], 4);
    if (otherDate !== date) {
      await bookAppointment({
        doctorSlug: "dr-rahul-sharma",
        appointmentDate: otherDate,
        slotTime: "10:15",
        patientName: "First Cap Patient",
        patientPhone: "9830033333",
        patientAge: 40,
        patientGender: "FEMALE",
      });

      await assert.rejects(
        bookAppointment({
          doctorSlug: "dr-rahul-sharma",
          appointmentDate: otherDate,
          slotTime: "10:45",
          patientName: "Second Cap Patient",
          patientPhone: "9830044444",
          patientAge: 42,
          patientGender: "MALE",
        }),
        PolicyError
      );
    }
  });

  it("enforces cancellation policy and releases cancelled slots for rebooking", async () => {
    const date = findNextWorkingDate([1, 2, 3, 4, 5, 6], 3);
    const created = await bookAppointment({
      doctorSlug: "dr-rahul-sharma",
      appointmentDate: date,
      slotTime: "11:00",
      patientName: "Reschedule Patient",
      patientPhone: "9830055555",
      patientAge: 29,
      patientGender: "FEMALE",
    });

    // Attempting cancel 1 hour before slot fails policy
    const oneHourBefore = new Date(
      parseISTDateTime(date, "11:00").getTime() - 60 * 60 * 1000
    );
    await assert.rejects(
      cancelAppointment(created.id, { now: oneHourBefore }),
      PolicyError
    );

    // Cancelling 6 hours before succeeds and releases the slot
    const sixHoursBefore = new Date(
      parseISTDateTime(date, "11:00").getTime() - 6 * 60 * 60 * 1000
    );
    const cancelled = await cancelAppointment(created.id, {
      now: sixHoursBefore,
    });
    assert.equal(cancelled.status, "CANCELLED");

    const rebooked = await bookAppointment({
      doctorSlug: "dr-rahul-sharma",
      appointmentDate: date,
      slotTime: "11:00",
      patientName: "New Patient",
      patientPhone: "9830066666",
      patientAge: 31,
      patientGender: "MALE",
    });
    assert.equal(rebooked.slotTime, "11:00");

    // Reschedule moves slot cleanly
    const moved = await rescheduleAppointment(rebooked.id, date, "11:15");
    assert.equal(moved.slotTime, "11:15");
  });
});

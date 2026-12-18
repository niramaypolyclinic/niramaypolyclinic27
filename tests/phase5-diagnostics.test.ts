import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { ConflictError } from "../src/lib/errors";
import { resetOperationsStore } from "../src/lib/operations-store";
import { addDaysIST, getDayOfWeekIST, getTodayIST } from "../src/lib/timezone";
import {
  bookDiagnosticService,
  getDiagnosticSlots,
  updateDiagnosticBookingStatus,
} from "../src/services/diagnostic.service";

function findNextWeekdayOrSunday(wantSunday: boolean): string {
  const today = getTodayIST();
  for (let i = 1; i < 15; i++) {
    const candidate = addDaysIST(today, i);
    const dow = getDayOfWeekIST(candidate);
    if (wantSunday && dow === 0) return candidate;
    if (!wantSunday && dow !== 0) return candidate;
  }
  throw new Error("Date lookup failed");
}

describe("Phase 5 diagnostic services (X-ray & Blood Tests)", () => {
  beforeEach(() => {
    resetOperationsStore();
  });

  it("closes X-ray on Sundays while keeping Sunday morning blood tests open", async () => {
    const nextSunday = findNextWeekdayOrSunday(true);
    const xraySlots = await getDiagnosticSlots("chest-xray-pa-view", nextSunday);
    const bloodSlots = await getDiagnosticSlots(
      "complete-blood-count-cbc",
      nextSunday
    );

    assert.equal(xraySlots.isAvailableDay, false);
    assert.equal(bloodSlots.isAvailableDay, true);
    assert.ok(bloodSlots.slots.some((s) => s.time === "09:00" && s.available));
  });

  it("enforces diagnostic slot capacity and allows status transitions", async () => {
    const weekday = findNextWeekdayOrSunday(false);

    for (let i = 1; i <= 3; i++) {
      await bookDiagnosticService({
        serviceSlug: "chest-xray-pa-view",
        bookingDate: weekday,
        slotTime: "11:00",
        patientName: `Xray Patient ${i}`,
        patientPhone: `983001110${i}`,
        patientAge: 30 + i,
        patientGender: "MALE",
      });
    }

    await assert.rejects(
      bookDiagnosticService({
        serviceSlug: "chest-xray-pa-view",
        bookingDate: weekday,
        slotTime: "11:00",
        patientName: "Overflow Patient",
        patientPhone: "9830011199",
        patientAge: 40,
        patientGender: "FEMALE",
      }),
      ConflictError
    );

    const extra = await bookDiagnosticService({
      serviceSlug: "complete-blood-count-cbc",
      bookingDate: weekday,
      slotTime: "08:30",
      patientName: "Blood Panel Patient",
      patientPhone: "9830099999",
      patientAge: 28,
      patientGender: "FEMALE",
    });

    const collected = await updateDiagnosticBookingStatus(
      extra.id,
      "SAMPLE_COLLECTED"
    );
    assert.equal(collected.status, "SAMPLE_COLLECTED");
    const completed = await updateDiagnosticBookingStatus(extra.id, "COMPLETED");
    assert.equal(completed.status, "COMPLETED");
  });
});

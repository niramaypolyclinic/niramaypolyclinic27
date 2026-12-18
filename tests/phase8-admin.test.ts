import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { PolicyError } from "../src/lib/errors";
import { resetOperationsStore } from "../src/lib/operations-store";
import { addDaysIST, getDayOfWeekIST, getTodayIST } from "../src/lib/timezone";
import {
  deleteDepartment,
  generateCsvReport,
  getAdminAnalytics,
  listAuditLogs,
  updateClinicSettingsAdmin,
  upsertDepartment,
  upsertDoctor,
} from "../src/services/admin.service";
import { getAvailableSlots } from "../src/services/appointment.service";
import { createCodOrder } from "../src/services/pharmacy.service";

describe("Phase 8 admin management, analytics, CSV reports & settings", () => {
  beforeEach(() => {
    resetOperationsStore();
  });

  it("prevents deleting referenced departments and allows deleting unreferenced ones with audit logs", async () => {
    await assert.rejects(deleteDepartment("dept-cardiology"), PolicyError);

    const temp = await upsertDepartment({
      name: "Ophthalmology",
      shortDescription: "Eye care & vision screening consultations.",
      description: "Comprehensive outpatient eye care and vision evaluations.",
      iconName: "Stethoscope",
      highlights: ["Vision Check"],
      isActive: true,
    });

    await deleteDepartment(temp.id);
    const logs = await listAuditLogs();
    assert.ok(logs.some((l) => l.action === "DELETE_DEPARTMENT"));
  });

  it("automatically provisions schedules for newly added doctors", async () => {
    const doc = await upsertDoctor({
      fullName: "Dr. Sneha Sen",
      qualification: "MBBS, MD (Dermatology)",
      specialization: "Consultant Dermatologist",
      departmentSlug: "dermatology",
      experienceYears: 9,
      consultationFee: 650,
      biography: "Clinical dermatologist focused on acne and allergy care.",
      availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      workingHoursLabel: "10:00 AM - 2:00 PM",
      slotDurationMinutes: 15,
      breakTimeLabel: "12:00 PM - 12:15 PM",
      languages: ["English", "Bengali"],
      imageUrl: "/images/doctors/dr-priya-nair.svg",
      isFeatured: true,
      isActive: true,
    });

    let workingDate = addDaysIST(getTodayIST(), 2);
    if (getDayOfWeekIST(workingDate) === 0) {
      workingDate = addDaysIST(workingDate, 1);
    }

    const slots = await getAvailableSlots(doc.slug, workingDate);
    assert.equal(slots.isAvailableDay, true);
    assert.ok(slots.slots.length > 0);
  });

  it("applies updated clinic serviceable PIN codes to COD checkout immediately", async () => {
    await updateClinicSettingsAdmin({
      serviceablePincodes: ["783127", "783301"],
    });

    const order = await createCodOrder({
      customerName: "New PIN Customer",
      customerPhone: "9830011122",
      deliveryAddress: "Tumni Kawahagi Bazar, South Salmara, Assam",
      pincode: "783301",
      items: [{ medicineId: "med-dolo-650", quantity: 1 }],
    });
    assert.equal(order.pincode, "783301");
  });

  it("computes analytics KPIs and exports RFC-4180 CSV reports", async () => {
    const analytics = await getAdminAnalytics();
    assert.ok(analytics.kpis.totalAppointments >= 2);
    assert.ok(analytics.kpis.totalDoctors >= 3);
    assert.ok(analytics.charts.departmentBookings.length >= 1);

    const aptCsv = await generateCsvReport("appointments");
    assert.ok(aptCsv.filename.endsWith(".csv"));
    assert.ok(aptCsv.csv.includes("Booking Code,Date,Slot"));
    assert.ok(aptCsv.csv.includes("APT-1001"));
  });
});

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getActiveDepartments,
  getActiveDoctors,
  getClinicSettings,
  getDepartmentBySlug,
  getDiagnosticServices,
  getDoctorBySlug,
  getMedicineBySlug,
  getMedicines,
} from "../src/services/public-catalog.service";

describe("Phase 3 public catalog service", () => {
  it("loads clinic settings configured for Asia/Kolkata and COD delivery", async () => {
    const settings = await getClinicSettings();
    assert.equal(settings.timezone, "Asia/Kolkata");
    assert.ok(settings.serviceablePincodes.includes("700091"));
    assert.ok(settings.deliveryCharge > 0);
  });

  it("returns the three initial doctors and resolves doctor profiles by slug", async () => {
    const doctors = await getActiveDoctors();
    assert.equal(doctors.length, 3);

    const drRahul = await getDoctorBySlug("dr-rahul-sharma");
    assert.ok(drRahul);
    assert.equal(drRahul.departmentSlug, "cardiology");
  });

  it("links departments to their assigned doctors", async () => {
    const departments = await getActiveDepartments();
    assert.ok(departments.length >= 7);

    const cardiology = await getDepartmentBySlug("cardiology");
    assert.ok(cardiology);
    assert.equal(cardiology.doctors.length, 1);
  });

  it("separates X-ray and Blood Test diagnostic services", async () => {
    const xrays = await getDiagnosticServices("X_RAY");
    const bloodTests = await getDiagnosticServices("BLOOD_TEST");

    assert.ok(xrays.length >= 3);
    assert.ok(bloodTests.length >= 5);
    assert.ok(xrays.every((item) => item.category === "X_RAY"));
    assert.ok(bloodTests.every((item) => item.category === "BLOOD_TEST"));
  });

  it("filters pharmacy medicines by search query and prescription status", async () => {
    const searchResults = await getMedicines({ query: "Paracetamol" });
    assert.equal(searchResults.length, 1);
    assert.equal(searchResults[0]?.slug, "dolo-650-paracetamol-tablets");

    const rxOnly = await getMedicines({ prescriptionOnly: true });
    assert.ok(rxOnly.length >= 3);
    assert.ok(rxOnly.every((m) => m.prescriptionRequired));

    const telma = await getMedicineBySlug("telma-40-telmisartan-tablets");
    assert.ok(telma);
    assert.equal(telma.prescriptionRequired, true);
  });
});

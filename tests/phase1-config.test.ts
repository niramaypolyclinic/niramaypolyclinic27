import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CLINIC_TIMEZONE, ROLE_LABELS } from "../src/types/index";

describe("Phase 1 core configuration", () => {
  it("configures Asia/Kolkata as the default clinic timezone", () => {
    assert.equal(CLINIC_TIMEZONE, "Asia/Kolkata");
  });

  it("defines all required role labels", () => {
    assert.deepEqual(Object.keys(ROLE_LABELS), [
      "ADMIN",
      "STAFF",
      "DOCTOR",
      "PATIENT",
    ]);
  });
});

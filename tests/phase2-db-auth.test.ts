import { describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { isDatabaseConfigured } from "../src/lib/db-mode";
import { getDefaultDashboardForRole } from "../src/lib/permissions";

describe("Phase 2 database mode, password hashing & RBAC helpers", () => {
  it("treats placeholder Supabase URLs as unconfigured rather than live", () => {
    const prev = process.env.DATABASE_URL;
    process.env.DATABASE_URL =
      "postgresql://postgres:secret@db.your-project.supabase.co:6543/postgres?pgbouncer=true";
    assert.equal(isDatabaseConfigured(), false);

    process.env.DATABASE_URL =
      "postgresql://postgres:realpass@aws-0-ap-south-1.pooler.supabase.com:6543/postgres";
    assert.equal(isDatabaseConfigured(), true);

    process.env.DATABASE_URL = prev;
  });

  it("maps each role to its authorized portal dashboard", () => {
    assert.equal(getDefaultDashboardForRole("ADMIN"), "/admin/dashboard");
    assert.equal(getDefaultDashboardForRole("STAFF"), "/admin/dashboard");
    assert.equal(getDefaultDashboardForRole("DOCTOR"), "/doctor/dashboard");
    assert.equal(getDefaultDashboardForRole("PATIENT"), "/patient/dashboard");
  });

  it("hashes and verifies passwords securely with bcryptjs", async () => {
    const hash = await bcrypt.hash("ClinicCare#2026", 10);
    assert.notEqual(hash, "ClinicCare#2026");
    assert.equal(await bcrypt.compare("ClinicCare#2026", hash), true);
    assert.equal(await bcrypt.compare("WrongPassword", hash), false);
  });
});

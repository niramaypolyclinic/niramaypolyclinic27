import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ValidationError } from "../src/lib/errors";
import { checkRateLimit } from "../src/lib/rate-limit";
import { validateUploadFile } from "../src/lib/storage";

describe("Phase 9 security: rate limiting & file upload validation", () => {
  it("enforces sliding-window rate limits per key", () => {
    const key = `test-rl-${Date.now()}`;
    const r1 = checkRateLimit({ key, limit: 2, windowMs: 60_000 });
    const r2 = checkRateLimit({ key, limit: 2, windowMs: 60_000 });
    const r3 = checkRateLimit({ key, limit: 2, windowMs: 60_000 });

    assert.equal(r1.allowed, true);
    assert.equal(r2.allowed, true);
    assert.equal(r3.allowed, false);
    assert.equal(r3.remaining, 0);
  });

  it("blocks invalid MIME types, oversized files, and sanitizes filenames", () => {
    assert.throws(
      () =>
        validateUploadFile({
          bucket: "prescriptions",
          mimeType: "application/x-msdownload",
          sizeBytes: 1024,
          originalName: "malware.exe",
        }),
      ValidationError
    );

    assert.throws(
      () =>
        validateUploadFile({
          bucket: "prescriptions",
          mimeType: "application/pdf",
          sizeBytes: 6 * 1024 * 1024,
          originalName: "huge-rx.pdf",
        }),
      ValidationError
    );

    // SVG is allowed in clinic-media, disallowed in prescriptions
    assert.throws(
      () =>
        validateUploadFile({
          bucket: "prescriptions",
          mimeType: "image/svg+xml",
          sizeBytes: 512,
          originalName: "vector.svg",
        }),
      ValidationError
    );

    const sanitized = validateUploadFile({
      bucket: "prescriptions",
      mimeType: "application/pdf",
      sizeBytes: 2048,
      originalName: "../../etc/passwd-rx.pdf",
    });
    assert.equal(sanitized.includes("/"), false);
    assert.equal(sanitized.includes("\\"), false);
  });
});

import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";
import { requireRole } from "@/lib/permissions";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { storeUploadedFile } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit({
      key: `upload:${ip}`,
      limit: 20,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many upload requests. Please wait a minute." },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const bucket = formData.get("bucket");
    const file = formData.get("file");

    if (bucket !== "clinic-media" && bucket !== "prescriptions") {
      throw new ValidationError("Invalid upload bucket.");
    }

    if (bucket === "clinic-media") {
      await requireRole(["ADMIN", "STAFF"]);
    }

    if (!(file instanceof File)) {
      throw new ValidationError("No file provided.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await storeUploadedFile({
      bucket,
      fileBuffer: buffer,
      mimeType: file.type,
      originalName: file.name,
    });

    return NextResponse.json(stored, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ValidationError } from "@/lib/errors";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
]);

const PRESCRIPTION_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "application/pdf",
]);

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
}

export function validateUploadFile(params: {
  bucket: "clinic-media" | "prescriptions";
  mimeType: string;
  sizeBytes: number;
  originalName: string;
}) {
  if (params.sizeBytes <= 0 || params.sizeBytes > MAX_UPLOAD_BYTES) {
    throw new ValidationError("File size must be between 1 byte and 5 MB.");
  }

  const allowed =
    params.bucket === "clinic-media"
      ? IMAGE_MIME_TYPES
      : PRESCRIPTION_MIME_TYPES;

  if (!allowed.has(params.mimeType)) {
    throw new ValidationError(
      params.bucket === "clinic-media"
        ? "Only JPEG, PNG, WEBP, or SVG images are allowed."
        : "Only JPG, PNG, or PDF prescription files are allowed."
    );
  }

  return sanitizeFilename(params.originalName);
}

/**
 * Uploads validated media or private prescription files to Supabase Storage
 * when configured, falling back safely to local private/public storage otherwise.
 */
export async function storeUploadedFile(params: {
  bucket: "clinic-media" | "prescriptions";
  fileBuffer: Buffer;
  mimeType: string;
  originalName: string;
}): Promise<{
  storageProvider: "SUPABASE_STORAGE" | "LOCAL_STORAGE";
  objectPath: string;
  publicUrl?: string;
}> {
  const safeName = validateUploadFile({
    bucket: params.bucket,
    mimeType: params.mimeType,
    sizeBytes: params.fileBuffer.byteLength,
    originalName: params.originalName,
  });

  const objectPath = `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}-${safeName}`;

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (supabaseUrl && serviceRoleKey) {
    const uploadEndpoint = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/${params.bucket}/${objectPath}`;
    const res = await fetch(uploadEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        apikey: serviceRoleKey,
        "Content-Type": params.mimeType,
        "x-upsert": "false",
      },
      body: new Uint8Array(params.fileBuffer),
    });

    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`Supabase Storage upload failed: ${res.status} ${msg}`);
    }

    return {
      storageProvider: "SUPABASE_STORAGE",
      objectPath,
      publicUrl:
        params.bucket === "clinic-media"
          ? `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/clinic-media/${objectPath}`
          : undefined,
    };
  }

  // Local fallback: prescriptions stay outside `public/` so they are never publicly served
  const targetDir =
    params.bucket === "clinic-media"
      ? path.join(process.cwd(), "public", "uploads")
      : path.join(process.cwd(), "storage", "prescriptions");

  await mkdir(targetDir, { recursive: true });
  await writeFile(path.join(targetDir, objectPath), params.fileBuffer);

  return {
    storageProvider: "LOCAL_STORAGE",
    objectPath,
    publicUrl:
      params.bucket === "clinic-media" ? `/uploads/${objectPath}` : undefined,
  };
}

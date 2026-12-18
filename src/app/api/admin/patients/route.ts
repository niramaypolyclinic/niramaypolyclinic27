import { connection, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import {
  deletePatientRecord,
  getPatientsAndCustomersDirectory,
  updatePatientRecord,
} from "@/services/admin.service";
import { updatePatientSchema } from "@/validations/admin";

export async function GET() {
  try {
    await connection();
    await requireRole(["ADMIN", "STAFF"]);
    const directory = await getPatientsAndCustomersDirectory();
    return NextResponse.json({ directory });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const body = await request.json();
    const parsed = updatePatientSchema.parse(body);
    await updatePatientRecord(parsed);
    const directory = await getPatientsAndCustomersDirectory();
    return NextResponse.json({ updated: true, directory });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireRole(["ADMIN"]);
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get("phone")?.trim() ?? "";
    if (!phone) {
      return NextResponse.json({ error: "phone is required." }, { status: 400 });
    }
    await deletePatientRecord(phone);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

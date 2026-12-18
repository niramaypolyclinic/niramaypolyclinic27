import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import { deleteDoctor, listAdminDoctors, upsertDoctor } from "@/services/admin.service";
import { upsertDoctorSchema } from "@/validations/admin";

export async function GET() {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const doctors = await listAdminDoctors();
    return NextResponse.json({ doctors });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireRole(["ADMIN"]);
    const body = await request.json();
    const parsed = upsertDoctorSchema.parse(body);
    const doctor = await upsertDoctor(parsed);
    revalidateTag("clinic-catalog", { expire: 0 });
    return NextResponse.json({ doctor }, { status: parsed.id ? 200 : 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireRole(["ADMIN"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim() ?? "";
    if (!id) {
      return NextResponse.json({ error: "id is required." }, { status: 400 });
    }
    await deleteDoctor(id);
    revalidateTag("clinic-catalog", { expire: 0 });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

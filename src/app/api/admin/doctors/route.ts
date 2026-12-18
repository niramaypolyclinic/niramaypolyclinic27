import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { listAdminDoctors, upsertDoctor } from "@/services/admin.service";
import { upsertDoctorSchema } from "@/validations/admin";

export async function GET() {
  try {
    const doctors = await listAdminDoctors();
    return NextResponse.json({ doctors });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = upsertDoctorSchema.parse(body);
    const doctor = await upsertDoctor(parsed);
    return NextResponse.json({ doctor }, { status: parsed.id ? 200 : 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

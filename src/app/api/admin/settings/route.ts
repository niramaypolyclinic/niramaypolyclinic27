import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import {
  getClinicSettingsAdmin,
  updateClinicSettingsAdmin,
} from "@/services/admin.service";
import { updateClinicSettingsSchema } from "@/validations/admin";

export async function GET() {
  try {
    const settings = await getClinicSettingsAdmin();
    return NextResponse.json({ settings });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const parsed = updateClinicSettingsSchema.parse(body);
    const settings = await updateClinicSettingsAdmin(parsed);
    return NextResponse.json({ settings });
  } catch (error) {
    return handleApiError(error);
  }
}

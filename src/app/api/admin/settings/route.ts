import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import {
  getClinicSettingsAdmin,
  updateClinicSettingsAdmin,
} from "@/services/admin.service";
import { updateClinicSettingsSchema } from "@/validations/admin";

export async function GET() {
  try {
    await requireRole(["ADMIN"]);
    const settings = await getClinicSettingsAdmin();
    return NextResponse.json({ settings });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    await requireRole(["ADMIN"]);
    const body = await request.json();
    const parsed = updateClinicSettingsSchema.parse(body);
    const settings = await updateClinicSettingsAdmin(parsed);
    revalidateTag("clinic-catalog", { expire: 0 });
    return NextResponse.json({ settings });
  } catch (error) {
    return handleApiError(error);
  }
}

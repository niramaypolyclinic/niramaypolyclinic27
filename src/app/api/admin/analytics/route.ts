import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import { getAdminAnalytics } from "@/services/admin.service";

export async function GET() {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const analytics = await getAdminAnalytics();
    return NextResponse.json(analytics);
  } catch (error) {
    return handleApiError(error);
  }
}

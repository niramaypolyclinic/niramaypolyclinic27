import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { getAdminAnalytics } from "@/services/admin.service";

export async function GET() {
  try {
    const analytics = await getAdminAnalytics();
    return NextResponse.json(analytics);
  } catch (error) {
    return handleApiError(error);
  }
}

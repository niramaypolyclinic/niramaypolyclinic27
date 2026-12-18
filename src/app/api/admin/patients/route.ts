import { connection, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import { getPatientsAndCustomersDirectory } from "@/services/admin.service";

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

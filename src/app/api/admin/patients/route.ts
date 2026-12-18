import { connection, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { getPatientsAndCustomersDirectory } from "@/services/admin.service";

export async function GET() {
  try {
    await connection();
    const directory = await getPatientsAndCustomersDirectory();
    return NextResponse.json({ directory });
  } catch (error) {
    return handleApiError(error);
  }
}

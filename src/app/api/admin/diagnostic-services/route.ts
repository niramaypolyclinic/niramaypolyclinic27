import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import {
  listAdminDiagnosticServices,
  upsertDiagnosticService,
} from "@/services/admin.service";
import { upsertDiagnosticServiceSchema } from "@/validations/admin";

export async function GET() {
  try {
    const services = await listAdminDiagnosticServices();
    return NextResponse.json({ services });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = upsertDiagnosticServiceSchema.parse(body);
    const service = await upsertDiagnosticService(parsed);
    return NextResponse.json({ service }, { status: parsed.id ? 200 : 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

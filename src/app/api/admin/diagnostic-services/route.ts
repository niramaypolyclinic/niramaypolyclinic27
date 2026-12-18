import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import {
  deleteDiagnosticService,
  listAdminDiagnosticServices,
  upsertDiagnosticService,
} from "@/services/admin.service";
import { upsertDiagnosticServiceSchema } from "@/validations/admin";

export async function GET() {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const services = await listAdminDiagnosticServices();
    return NextResponse.json({ services });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const body = await request.json();
    const parsed = upsertDiagnosticServiceSchema.parse(body);
    const service = await upsertDiagnosticService(parsed);
    revalidateTag("clinic-catalog", { expire: 0 });
    return NextResponse.json({ service }, { status: parsed.id ? 200 : 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim() ?? "";
    if (!id) {
      return NextResponse.json({ error: "id is required." }, { status: 400 });
    }
    await deleteDiagnosticService(id);
    revalidateTag("clinic-catalog", { expire: 0 });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

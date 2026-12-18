import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import {
  createStaffMember,
  listAuditLogs,
  listStaffMembers,
  updateStaffMember,
} from "@/services/admin.service";
import { createStaffSchema } from "@/validations/admin";

export async function GET() {
  try {
    await requireRole(["ADMIN"]);
    const [staff, auditLogs] = await Promise.all([
      listStaffMembers(),
      listAuditLogs(),
    ]);
    return NextResponse.json({ staff, auditLogs });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireRole(["ADMIN"]);
    const body = await request.json();
    const parsed = createStaffSchema.parse(body);
    const member = await createStaffMember(parsed);
    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireRole(["ADMIN"]);
    const body = await request.json();
    const member = await updateStaffMember(String(body.id), {
      role: body.role,
      isActive: typeof body.isActive === "boolean" ? body.isActive : undefined,
    });
    return NextResponse.json({ member });
  } catch (error) {
    return handleApiError(error);
  }
}

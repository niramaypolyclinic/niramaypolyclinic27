import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import {
  createStaffMember,
  deleteStaffMember,
  listAuditLogs,
  listStaffMembers,
  updateStaffMember,
} from "@/services/admin.service";
import { createStaffSchema, updateStaffSchema } from "@/validations/admin";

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
    const parsed = updateStaffSchema.parse(body);
    const member = await updateStaffMember(parsed.id, {
      fullName: parsed.fullName,
      phone: parsed.phone,
      role: parsed.role,
      isActive: parsed.isActive,
    });
    return NextResponse.json({ member });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await requireRole(["ADMIN"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim() ?? "";
    if (!id) {
      return NextResponse.json({ error: "id is required." }, { status: 400 });
    }
    await deleteStaffMember(id, session?.user.id);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

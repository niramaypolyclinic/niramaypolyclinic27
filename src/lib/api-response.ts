import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { DomainError } from "@/lib/errors";

export function handleApiError(error: unknown) {
  unstable_rethrow(error);

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Invalid request data.",
        issues: error.issues,
      },
      { status: 400 }
    );
  }

  if (error instanceof DomainError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.statusCode }
    );
  }

  const errObj = error as { code?: string; message?: string } | null;
  const prismaCode = errObj?.code;
  const msg = errObj?.message ?? "";
  if (
    prismaCode === "P1001" ||
    prismaCode === "P1002" ||
    prismaCode === "P1008" ||
    prismaCode === "P1017" ||
    msg.includes("Can't reach database server") ||
    msg.includes("Connection terminated unexpectedly")
  ) {
    console.error("[API_DB_UNAVAILABLE]", msg.split("\n")[0]);
    return NextResponse.json(
      {
        error: "Database is temporarily unreachable. Please retry in a moment.",
        code: "DATABASE_UNAVAILABLE",
      },
      { status: 503 }
    );
  }

  console.error("[API_ERROR]", error);
  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500 }
  );
}

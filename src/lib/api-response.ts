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
    prismaCode === "P2024" ||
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

  if (prismaCode === "P2028" || prismaCode === "P2034") {
    console.error("[API_DB_CONFLICT_OR_TIMEOUT]", prismaCode, msg.split("\n")[0]);
    return NextResponse.json(
      {
        error:
          "The request took too long or conflicted with another update. Please try again.",
        code: "TRANSACTION_RETRY",
      },
      { status: 409 }
    );
  }

  console.error("[API_ERROR]", error);
  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500 }
  );
}

import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { isDatabaseConfigured } from "@/lib/db-mode";
import { ConflictError, PolicyError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required."),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(100),
  dpdpConsent: z.literal(true, {
    error: "Privacy Policy and DPDP consent is required.",
  }),
  whatsappOptIn: z.boolean().default(true),
});

export async function POST(request: Request) {
  try {
    const rate = checkRateLimit({
      key: `register:${getClientIp(request)}`,
      limit: 10,
      windowMs: 10 * 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429 }
      );
    }

    if (!isDatabaseConfigured()) {
      throw new PolicyError(
        "Database connection is not configured yet. Configure DATABASE_URL in .env to enable account registration."
      );
    }

    const body = await request.json();
    const parsed = registerSchema.parse(body);
    const normalizedEmail = parsed.email.toLowerCase();

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: normalizedEmail }, { phone: parsed.phone }],
      },
    });
    if (existingUser) {
      throw new ConflictError(
        "An account with this email or mobile number already exists."
      );
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: parsed.fullName,
          email: normalizedEmail,
          phone: parsed.phone,
          passwordHash,
          role: "PATIENT",
        },
      });

      const patient = await tx.patient.upsert({
        where: { phone: parsed.phone },
        update: {
          userId: user.id,
          fullName: parsed.fullName,
          email: normalizedEmail,
          dpdpConsentAt: new Date(),
        },
        create: {
          userId: user.id,
          fullName: parsed.fullName,
          phone: parsed.phone,
          email: normalizedEmail,
          dpdpConsentAt: new Date(),
        },
      });

      await tx.notificationConsent.upsert({
        where: { phone: parsed.phone },
        update: {
          email: normalizedEmail,
          whatsappOptIn: parsed.whatsappOptIn,
          emailOptIn: true,
        },
        create: {
          phone: parsed.phone,
          email: normalizedEmail,
          whatsappOptIn: parsed.whatsappOptIn,
          emailOptIn: true,
        },
      });

      // Automatically link any prior guest orders or clinic bookings placed with the same mobile/email
      await tx.order.updateMany({
        where: {
          userId: null,
          OR: [{ customerPhone: parsed.phone }, { customerEmail: normalizedEmail }],
        },
        data: { userId: user.id },
      });

      await tx.appointment.updateMany({
        where: {
          OR: [{ patientPhone: parsed.phone }, { patientEmail: normalizedEmail }],
        },
        data: { patientId: patient.id },
      });

      await tx.diagnosticBooking.updateMany({
        where: {
          OR: [{ patientPhone: parsed.phone }, { patientEmail: normalizedEmail }],
        },
        data: { patientId: patient.id },
      });

      return { user, patient };
    });

    return NextResponse.json(
      {
        user: {
          id: created.user.id,
          name: created.user.name,
          email: created.user.email,
          role: created.user.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

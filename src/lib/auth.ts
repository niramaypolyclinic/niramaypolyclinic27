import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { isDatabaseConfigured } from "@/lib/db-mode";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@/types";

const credentialsSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  trustHost: true,
  pages: {
    signIn: "/auth/login",
  },
  providers: [
    Credentials({
      name: "ClinicCare Account",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) {
          console.warn("[auth] authorize rejected: validation_failed");
          return null;
        }

        if (!isDatabaseConfigured()) {
          console.warn("[auth] authorize rejected: db_unconfigured");
          return null;
        }

        const normalizedEmail = parsed.data.email.toLowerCase();
        const user = await prisma.user.findUnique({
          where: { email: normalizedEmail },
          include: {
            doctor: { select: { slug: true } },
            patient: { select: { id: true } },
          },
        });

        if (!user) {
          console.warn("[auth] authorize rejected: user_not_found", normalizedEmail);
          return null;
        }

        if (!user.isActive) {
          console.warn("[auth] authorize rejected: user_inactive", normalizedEmail);
          return null;
        }

        const validPassword = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );
        if (!validPassword) {
          const hasOuterWhitespace =
            parsed.data.password !== parsed.data.password.trim();
          console.warn(
            "[auth] authorize rejected:",
            hasOuterWhitespace ? "password_outer_whitespace" : "password_mismatch",
            normalizedEmail
          );
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role as UserRole,
          phone: user.phone,
          doctorSlug: user.doctor?.slug ?? null,
          patientId: user.patient?.id ?? null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.phone = user.phone ?? null;
        token.doctorSlug = user.doctorSlug ?? null;
        token.patientId = user.patientId ?? null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = (token.role as UserRole) ?? "PATIENT";
        session.user.phone = (token.phone as string | null) ?? null;
        session.user.doctorSlug = (token.doctorSlug as string | null) ?? null;
        session.user.patientId = (token.patientId as string | null) ?? null;
      }
      return session;
    },
  },
});

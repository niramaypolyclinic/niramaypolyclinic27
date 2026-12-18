import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/types";

declare module "next-auth" {
  interface User {
    role: UserRole;
    phone?: string | null;
    doctorSlug?: string | null;
    patientId?: string | null;
  }

  interface Session {
    user: {
      id: string;
      role: UserRole;
      phone?: string | null;
      doctorSlug?: string | null;
      patientId?: string | null;
    } & DefaultSession["user"];
  }
}

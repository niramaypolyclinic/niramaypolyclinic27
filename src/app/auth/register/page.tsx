import Link from "next/link";
import type { Metadata } from "next";
import { Cross } from "lucide-react";
import { RegisterForm } from "@/components/website/auth-forms";

export const metadata: Metadata = {
  title: "Patient Registration",
  description:
    "Register for a ClinicCare patient account to book appointments and manage pharmacy orders.",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-clinic-bg px-4 py-12">
      <Link href="/" className="mb-6 inline-flex items-center gap-2.5">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
          <Cross className="h-5 w-5" />
        </span>
        <span className="text-xl font-bold text-clinic-navy">ClinicCare</span>
      </Link>
      <RegisterForm />
    </div>
  );
}

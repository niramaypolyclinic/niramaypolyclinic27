import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { LoginForm } from "@/components/website/auth-forms";

export const metadata: Metadata = {
  title: "Login",
  description:
    "Sign in to your Niramay Polyclinic patient, doctor, or admin portal.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-clinic-bg px-4 py-12">
      <Link href="/" className="mb-6 inline-flex items-center gap-3">
        <Image
          src="/LOGO.jpeg"
          alt="Niramay Polyclinic"
          width={240}
          height={160}
          className="h-24 sm:h-28 w-auto rounded-2xl border border-border/60 bg-white p-1.5 shadow-sm object-contain"
          priority
        />
      </Link>
      <LoginForm />
    </div>
  );
}

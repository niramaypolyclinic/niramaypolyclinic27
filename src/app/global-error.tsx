"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#f6f9fc] p-6 text-[#0d2b59] font-sans">
        <div className="max-w-md rounded-2xl border border-[#d5e2ee] bg-white p-8 text-center shadow-sm space-y-4">
          <h1 className="text-xl font-bold">Niramay Polyclinic — Temporary Error</h1>
          <p className="text-sm text-[#4a617a]">
            A temporary server connection error occurred. Please retry in a few
            seconds or call our clinic helpline at +91 8761835091.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={reset}
              className="rounded-lg bg-[#0b6bbf] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="rounded-lg border border-[#d5e2ee] px-4 py-2 text-sm font-medium text-[#0d2b59] hover:bg-[#f6f9fc]"
            >
              Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}

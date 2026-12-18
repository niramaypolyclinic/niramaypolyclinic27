import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";
import { cn } from "@/lib/utils";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Niramay Polyclinic | Multi-Speciality OPD, Diagnostic Centre & Pharmacy",
    template: "%s | Niramay Polyclinic",
  },
  description:
    "Niramay Polyclinic, Tumni Kawahagi Bazar, South Salmara, Assam – 783127. 24×7 Emergency Service, Multi-Speciality OPD, Digital High-Frequency X-Ray, USG & Color Doppler, Advanced Pathology Lab (100+ tests), ECG & In-House Pharmacy. Call 8761835091.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        geistMono.variable,
        "font-sans",
        plusJakarta.variable
      )}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}

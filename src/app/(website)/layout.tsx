import type { ReactNode } from "react";
import { CartProvider } from "@/components/pharmacy/cart-provider";
import { MobileBottomNav } from "@/components/website/mobile-bottom-nav";
import { SiteFooter } from "@/components/website/site-footer";
import { SiteHeader } from "@/components/website/site-header";
import { getClinicSettings } from "@/lib/cached-public-catalog";

export default async function WebsiteLayout({
  children,
}: {
  children: ReactNode;
}) {
  const settings = await getClinicSettings();

  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col">
        <SiteHeader settings={settings} />
        <main className="flex-1">{children}</main>
        <SiteFooter settings={settings} />
        <MobileBottomNav phone={settings.phone} />
      </div>
    </CartProvider>
  );
}

import type { ReactNode } from "react";
import { CartProvider } from "@/components/pharmacy/cart-provider";
import { SiteFooter } from "@/components/website/site-footer";
import { SiteHeader } from "@/components/website/site-header";
import { getClinicSettings } from "@/services/public-catalog.service";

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
      </div>
    </CartProvider>
  );
}

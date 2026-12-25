import type { Metadata } from "next";
import type { ReactNode } from "react";
import { themeInitScript } from "@fabrials/ui";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SiteProviders } from "@/components/site-providers";
import { themeOptions } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://ui.fabrials.com"),
  title: { default: "Fabrials UI", template: "%s · Fabrials UI" },
  description:
    "The Fabrials design system and shadcn registry: React 19 components built on Base UI, chat interfaces and examples.",
  openGraph: {
    title: "Fabrials UI",
    description: "React components for products and agents: @fabrials/ui, @fabrials/ai-ui and shadcn registry.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript(themeOptions) }} />
      </head>
      <body>
        <a href="#main-content" className="site-skip">
          Skip to content
        </a>
        <SiteProviders>
          <SiteHeader />
          {children}
          <SiteFooter />
        </SiteProviders>
      </body>
    </html>
  );
}

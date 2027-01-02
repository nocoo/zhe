import { Toaster } from "@nocoo/basalt";
import type { Metadata, Viewport } from "next";
import { DM_Sans, Inter } from "next/font/google";
import { BasaltProviders } from "@/components/basalt-providers";
import { THEME_INIT_SCRIPT } from "@/lib/theme-init";
import { localClientScript } from "@/scripts/lib/local-client-script";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f2" },
    { media: "(prefers-color-scheme: dark)", color: "#131313" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.AUTH_URL || "https://zhe.to"),
  title: "zhe - 短链接服务",
  description: "A minimalist URL shortener service",
  openGraph: {
    title: "zhe - 短链接服务",
    description: "A minimalist URL shortener service",
    type: "website",
  },
  // icon.png, apple-icon.png, opengraph-image.png in app/ are
  // auto-discovered by Next.js file-based metadata convention
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        {localClientScript() && (
          <script
            // biome-ignore lint/security/noDangerouslySetInnerHtml: launcher-owned configuration only
            dangerouslySetInnerHTML={{ __html: localClientScript() }}
          />
        )}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static theme IIFE, no user input
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className={`${inter.variable} ${dmSans.variable} antialiased`}>
        <BasaltProviders>
          {children}
          <Toaster mobileOffset={{ bottom: "calc(var(--basalt-safe-bottom) + 6rem)" }} />
        </BasaltProviders>
      </body>
    </html>
  );
}

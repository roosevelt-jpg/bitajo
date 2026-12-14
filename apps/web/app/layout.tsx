import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { THEME_BOOT_SCRIPT } from "@/components/site/ThemeToggle";
import { readStringOverrides } from "@/lib/cms/strings-store";
import { setUiStringOverrides } from "@/lib/cms/ui-strings";
import { PRODUCTION_SITE_URL, resolvePublicSiteUrl } from "@/lib/site-url";
import "./bitajo.css";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    resolvePublicSiteUrl(process.env.NEXT_PUBLIC_SITE_URL) || PRODUCTION_SITE_URL,
  ),
  title: {
    default: "Sawa",
    template: "%s · Sawa",
  },
  description: "Your dollar, crypto and cedis/naira in one app.",
  applicationName: "Sawa",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Sawa",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
    shortcut: ["/favicon-32.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#2433ff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0c14" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const overrides = readStringOverrides();
  setUiStringOverrides(overrides);
  const bootstrap = JSON.stringify(overrides).replace(/</g, "\\u003c");

  return (
    <html
      lang="en"
      className={`${inter.variable} ${manrope.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <script
          dangerouslySetInnerHTML={{
            __html: `globalThis.__BITAJO_UI_STRINGS__=${bootstrap};`,
          }}
        />
      </head>
      <body>
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}

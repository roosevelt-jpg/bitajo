import type { Metadata, Viewport } from "next";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { readStringOverrides } from "@/lib/cms/strings-store";
import { setUiStringOverrides } from "@/lib/cms/ui-strings";
import "./bitajo.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "BITAJO",
    template: "%s · BITAJO",
  },
  description: "Your dollars, crypto and naira in one app.",
  applicationName: "BITAJO",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "BITAJO",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2433ff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const overrides = readStringOverrides();
  setUiStringOverrides(overrides);
  const bootstrap = JSON.stringify(overrides).replace(/</g, "\\u003c");

  return (
    <html lang="en" data-theme="light">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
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

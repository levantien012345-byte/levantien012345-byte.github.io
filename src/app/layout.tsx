import type { Metadata, Viewport } from "next";
import { WordPopupHost } from "@/components/lesson-flow";
import { SheetHost } from "@/components/sheets";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chinese SayHi — Học tiếng Trung",
  description: "Học tiếng Trung mỗi ngày cho người mới bắt đầu: từ vựng, viết chữ Hán, luyện nói.",
  applicationName: "Chinese SayHi",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Chinese SayHi",
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=panda", sizes: "48x48" },
      { url: "/icons/icon-32.png?v=panda", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png?v=panda", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png?v=panda", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png?v=panda", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#E23D2B",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <head>
        <link rel="apple-touch-startup-image" href="/splash/iphone-6.7.png?v=panda" media="(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)" />
        <link rel="apple-touch-startup-image" href="/splash/iphone-6.5.png?v=panda" media="(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3)" />
      </head>
      <body>
        <Providers>
          {children}
          <SheetHost />
          <WordPopupHost />
        </Providers>
      </body>
    </html>
  );
}

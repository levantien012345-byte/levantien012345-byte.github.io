import type { Metadata, Viewport } from "next";
import { WordPopupHost } from "@/components/lesson-flow";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tiểu Long — Học tiếng Trung",
  description: "Học tiếng Trung mỗi ngày cho người mới bắt đầu: từ vựng, viết chữ Hán, luyện nói.",
  applicationName: "Tiểu Long",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Tiểu Long",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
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
      <body>
        <Providers>
          {children}
          <WordPopupHost />
        </Providers>
      </body>
    </html>
  );
}

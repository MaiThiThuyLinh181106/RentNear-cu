import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "RentNear – Cần là có, ngay trong khu nhà bạn",
  description: "Bản demo trạm thuê đồ tiện ích chung cư RentNear: đặt đồ, thanh toán, quét QR mở tủ.",
  appleWebApp: { capable: true, title: "RentNear", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#d95c8c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${beVietnam.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}

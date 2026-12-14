import type { Metadata } from "next";
import { QrSheet } from "@/components/QrSheet";

export const metadata: Metadata = { title: "RentNear – In mã QR cho tủ" };

export default function QrPage() {
  return <QrSheet />;
}

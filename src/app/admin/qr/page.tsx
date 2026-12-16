import type { Metadata } from "next";
import { AdminGate } from "@/components/admin/AdminGate";
import { QrSheet } from "@/components/admin/QrSheet";

export const metadata: Metadata = { title: "RentNear – In mã QR cho tủ" };

export default function QrPage() {
  return (
    <AdminGate>
      <QrSheet />
    </AdminGate>
  );
}

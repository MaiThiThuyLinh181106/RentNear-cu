import type { Metadata } from "next";
import { AdminView } from "@/components/AdminView";

export const metadata: Metadata = { title: "RentNear – Quản trị trạm" };

export default function AdminPage() {
  return <AdminView />;
}

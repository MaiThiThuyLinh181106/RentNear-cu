import type { Metadata } from "next";
import { LoginView } from "@/components/auth/LoginView";

export const metadata: Metadata = { title: "RentNear – Đăng nhập" };

export default function LoginPage() {
  return <LoginView />;
}

"use client";

import { useAuth } from "@/lib/stores/auth-store";
import { useHydrated } from "@/lib/stores/demo-store";
import { LoginView } from "@/components/auth/LoginView";

/** Chỉ hiện nội dung khi đang đăng nhập tài khoản quản lý; chưa thì hiện màn đăng nhập quản lý. */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const hydrated = useHydrated();
  if (!hydrated) return <div className="min-h-dvh" />;
  if (!auth.admin) return <LoginView mode="admin" />;
  return <>{children}</>;
}

"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { currentUser, useAuth } from "@/lib/stores/auth-store";
import { useHydrated } from "@/lib/stores/demo-store";

/** Chỉ cho vào app khi đã đăng nhập; chưa thì chuyển sang trang đăng nhập rồi quay lại đúng trang này. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const hydrated = useHydrated();
  const router = useRouter();
  const pathname = usePathname();
  const user = currentUser(auth);

  useEffect(() => {
    if (hydrated && !user) {
      const next = pathname + window.location.search;
      router.replace(next === "/" ? "/dang-nhap" : `/dang-nhap?next=${encodeURIComponent(next)}`);
    }
  }, [hydrated, user, pathname, router]);

  if (!hydrated || !user) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <span className="size-8 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" aria-label="Đang tải" />
      </div>
    );
  }
  return <>{children}</>;
}

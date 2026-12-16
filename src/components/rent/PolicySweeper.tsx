"use client";

import { useEffect } from "react";
import { sweepPolicies } from "@/lib/stores/demo-store";

/** Mỗi phút kiểm tra đơn quá hạn 3 ngày để áp dụng quy trình mất đồ (giữ cọc, khoá tài khoản). */
export function PolicySweeper() {
  useEffect(() => {
    sweepPolicies();
    const t = window.setInterval(sweepPolicies, 60_000);
    return () => window.clearInterval(t);
  }, []);
  return null;
}

"use client";

import { useEffect, useState } from "react";
import { adminLogout, ADMIN_ACCOUNT, useAuth } from "@/lib/stores/auth-store";
import { sweepAllAccounts, useHydrated } from "@/lib/stores/demo-store";
import { useOps } from "@/lib/stores/ops-store";
import { LoginView } from "@/components/auth/LoginView";
import { DashboardTab } from "./DashboardTab";
import { MaintenanceTab } from "./MaintenanceTab";
import { OperationsTab } from "./OperationsTab";

type Tab = "overview" | "operations" | "maintenance";

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Tổng quan" },
  { id: "operations", label: "Vận hành trạm" },
  { id: "maintenance", label: "Bảo trì" },
];

/** Trang quản trị: cần đăng nhập tài khoản quản lý, gồm 3 tab Tổng quan, Vận hành trạm, Bảo trì. */
export function AdminApp() {
  const auth = useAuth();
  const ops = useOps();
  const hydrated = useHydrated();
  const [tab, setTab] = useState<Tab>("overview");
  const [now, setNow] = useState(() => (typeof window === "undefined" ? 0 : Date.now()));

  // Cập nhật mốc thời gian mỗi 30 giây để quá hạn, hàng chờ kiểm tra luôn mới
  useEffect(() => {
    // Áp dụng chính sách mất đồ (quá hạn 3 ngày) cho mọi tài khoản khách trên trình duyệt này
    sweepAllAccounts(Date.now());
    const t = window.setInterval(() => {
      sweepAllAccounts(Date.now());
      setNow(Date.now());
    }, 30_000);
    return () => window.clearInterval(t);
  }, []);

  if (!hydrated) return <div className="min-h-dvh" />;
  if (!auth.admin) return <LoginView mode="admin" onDone={() => setNow(Date.now())} />;

  const openIssues = ops.faults.filter((f) => f.fixedAt === null).length + ops.repairs.filter((r) => r.doneAt === null).length;

  return (
    <div className="min-h-dvh overflow-x-clip bg-slate-100">
      <header className="sticky top-0 z-30 bg-brand-900 text-white shadow-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-white font-display font-bold text-brand-700">R</span>
            <div>
              <p className="font-display text-base font-bold leading-tight">RentNear Admin</p>
              <p className="text-[11px] text-white/60">Quản lý 4 trạm · DEMO</p>
            </div>
          </div>
          <nav className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setNow(Date.now());
                }}
                className={`relative shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  tab === t.id ? "bg-white text-brand-800" : "text-white/80 hover:bg-white/10"
                }`}
              >
                {t.label}
                {t.id === "maintenance" && openIssues > 0 ? (
                  <span className="ml-1.5 rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">{openIssues}</span>
                ) : null}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 text-sm">
            <span className="hidden text-white/70 md:inline">{ADMIN_ACCOUNT.name}</span>
            <button type="button" onClick={adminLogout} className="rounded-full bg-white/10 px-3 py-1.5 hover:bg-white/20">
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl overflow-x-clip p-3 sm:p-6">
        {tab === "overview" ? <DashboardTab now={now} /> : null}
        {tab === "operations" ? <OperationsTab now={now} /> : null}
        {tab === "maintenance" ? <MaintenanceTab now={now} /> : null}
      </main>
    </div>
  );
}

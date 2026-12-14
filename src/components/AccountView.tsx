"use client";

import Link from "next/link";
import { useState } from "react";
import { formatVND, MEMBERSHIP } from "@/lib/catalog";
import {
  buyMembership,
  formatDate,
  isMember,
  resetDemo,
  showIntroAgain,
  useDemo,
  useHydrated,
  type PayMethod,
} from "@/lib/demo-store";
import { useRouter } from "next/navigation";

/** Bước 4: tài khoản demo, gói Hội viên và nút làm lại demo. */
export function AccountView() {
  const state = useDemo();
  const hydrated = useHydrated();
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [now, setNow] = useState(() => (typeof window === "undefined" ? 0 : Date.now()));

  if (!hydrated) return <div className="flex-1" />;

  const member = isMember(state, now);
  const rentals = state.orders.filter((o) => o.status !== "cancelled").length;

  function buy(method: PayMethod) {
    const res = buyMembership(method);
    setNow(Date.now());
    setMessage(res.ok ? "Đăng ký Hội viên thành công!" : (res.error ?? "Không đăng ký được."));
  }

  function reset() {
    if (window.confirm("Xóa toàn bộ đơn thuê, giao dịch và đưa ví về 2.000.000đ?")) {
      resetDemo();
      setMessage("Đã làm lại demo từ đầu.");
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-3 p-4">
      <section className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <span className="flex size-14 items-center justify-center rounded-full bg-brand-100 text-3xl" aria-hidden>
          🙂
        </span>
        <div className="flex-1">
          <p className="font-semibold">Cư dân dùng thử</p>
          <p className="text-xs text-gray-500">Căn hộ B3 · Trạm RentNear B1–B6</p>
          <p className="text-xs text-gray-500">{rentals} lượt thuê</p>
        </div>
        {member ? <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Hội viên</span> : null}
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <p className="font-semibold text-amber-900">⭐ Gói Hội viên {formatVND(MEMBERSHIP.price)}/tháng</p>
        <ul className="mt-2 space-y-1 text-sm text-amber-900">
          <li>• {MEMBERSHIP.freeRentals} lượt thuê đồ phổ thông miễn phí (mỗi lượt 1 ngày)</li>
          <li>• Giảm {MEMBERSHIP.premiumDiscount * 100}% tiền thuê đồ cao cấp</li>
        </ul>
        {member && state.memberUntil ? (
          <p className="mt-3 rounded-xl bg-white p-3 text-sm">
            Còn <b>{state.memberRentalsLeft}</b> lượt miễn phí · hiệu lực đến {formatDate(state.memberUntil)}
          </p>
        ) : null}
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => buy("zalopay")} className="flex-1 rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white">
            {member ? "Gia hạn" : "Đăng ký"} qua ZaloPay
          </button>
          <button
            type="button"
            onClick={() => buy("wallet")}
            className="flex-1 rounded-full bg-brand-600 py-2.5 text-sm font-semibold text-white"
          >
            Trả bằng Ví RentNear
          </button>
        </div>
        <p className="mt-2 text-[11px] text-amber-800/80">Thanh toán giả lập, không có tiền thật.</p>
      </section>

      {message ? <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-700">{message}</p> : null}

      <section className="divide-y divide-gray-100 rounded-2xl bg-white shadow-sm">
        <Link href="/wallet" className="flex items-center justify-between p-4 text-sm">
          <span>💳 Ví RentNear</span>
          <span className="text-gray-500">{formatVND(state.wallet)} ›</span>
        </Link>
        <Link href="/orders" className="flex items-center justify-between p-4 text-sm">
          <span>📦 Đơn thuê</span>
          <span className="text-gray-500">›</span>
        </Link>
        <button
          type="button"
          onClick={() => {
            showIntroAgain();
            router.push("/");
          }}
          className="flex w-full items-center justify-between p-4 text-left text-sm"
        >
          <span>📖 Xem lại hướng dẫn thuê đồ</span>
          <span className="text-gray-500">›</span>
        </button>
        <Link href="/admin" className="flex items-center justify-between p-4 text-sm">
          <span>🛠️ Trang quản trị trạm (dành cho vận hành)</span>
          <span className="text-gray-500">›</span>
        </Link>
      </section>

      <button type="button" onClick={reset} className="rounded-2xl border border-red-200 bg-white p-4 text-sm font-medium text-red-600">
        ↺ Làm lại demo từ đầu
      </button>
      <p className="text-center text-[11px] text-gray-400">
        Dữ liệu demo chỉ lưu trên trình duyệt này. Mỗi người thử có ví và đơn thuê riêng.
      </p>
    </main>
  );
}

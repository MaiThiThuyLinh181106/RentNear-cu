"use client";

import Link from "next/link";
import { useState } from "react";
import { formatVND, MEMBERSHIP } from "@/data/catalog";
import { currentUser, formatPhone, logout, useAuth } from "@/lib/stores/auth-store";
import {
  buyMembership,
  currentStation,
  formatDate,
  isMember,
  isNewAccount,
  resetDemo,
  showIntroAgain,
  START_BALANCE,
  useDemo,
  useHydrated,
  type PayMethod,
} from "@/lib/stores/demo-store";
import { useRouter } from "next/navigation";
import { ClaimsPanel } from "@/components/rent/PolicyBits";

/** Bước 4: tài khoản demo, gói Hội viên và nút làm lại demo. */
export function AccountView() {
  const state = useDemo();
  const user = currentUser(useAuth());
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
    if (window.confirm(`Xóa toàn bộ đơn thuê, giao dịch của tài khoản này và đưa ví về ${formatVND(START_BALANCE)}?`)) {
      resetDemo();
      setMessage("Đã làm lại demo từ đầu.");
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-3 p-4">
      <section className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <span className="flex size-14 items-center justify-center rounded-full bg-brand-100 font-display text-xl font-bold text-brand-700" aria-hidden>
          {initials(user?.name ?? "")}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{user?.name ?? "Khách"}</p>
          <p className="text-xs text-gray-500">{user ? formatPhone(user.phone) : ""}</p>
          <p className="text-xs text-gray-500">
            Trạm {currentStation(state).name} · {rentals} lượt thuê
          </p>
        </div>
        {member ? <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Hội viên</span> : null}
      </section>

      <section className="rounded-2xl bg-white p-4 text-sm shadow-sm">
        <h2 className="font-semibold">Xác minh và hạn mức</h2>
        <ul className="mt-2 space-y-1.5 text-gray-700">
          <li>✅ Số điện thoại đã xác minh bằng mã OTP</li>
          <li>{user?.idCard ? "✅ Đã chụp CCCD, thuê được món trên 1 triệu" : "⬜ Chưa chụp CCCD. Bạn sẽ được hỏi khi thuê món trên 1 triệu."}</li>
          <li>{user?.consentAt ? "✅ Đã đồng ý điều khoản bồi thường" : "⬜ Chưa đồng ý điều khoản bồi thường"}</li>
          <li>
            {state.lockedAt
              ? "🔒 Tài khoản đang bị khoá"
              : isNewAccount(state)
                ? "🆕 Tài khoản mới: thuê 1 món một lúc cho tới lần trả đúng hạn đầu tiên"
                : "⭐ Đã trả đúng hạn, thuê được nhiều món và combo"}
          </li>
        </ul>
        <Link href="/chinh-sach" className="mt-2 inline-block text-xs font-medium text-brand-700">
          Xem bảng phí hỏng, mất đồ và chính sách cọc ›
        </Link>
      </section>

      <ClaimsPanel state={state} />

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
      </section>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            logout();
            router.replace("/dang-nhap");
          }}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-sm font-medium text-slate-700"
        >
          Đăng xuất
        </button>
        <button type="button" onClick={reset} className="rounded-2xl border border-red-200 bg-white p-4 text-sm font-medium text-red-600">
          ↺ Làm lại demo
        </button>
      </div>
      <p className="text-center text-[11px] text-gray-400">
        Dữ liệu demo chỉ lưu trên trình duyệt này. Mỗi tài khoản có ví và đơn thuê riêng.
      </p>
    </main>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const last = parts[parts.length - 1][0] ?? "";
  return (parts.length > 1 ? parts[0][0] + last : last).toUpperCase();
}

"use client";

import { formatVND } from "@/data/catalog";
import { formatTime, heldDeposit, METHOD_LABEL, topUp, useDemo, useHydrated, type TxType } from "@/lib/stores/demo-store";

const TX_ICON: Record<TxType, string> = {
  topup: "➕",
  payment: "🧾",
  deposit_hold: "🔒",
  deposit_refund: "🔓",
  membership: "⭐",
  refund: "↩️",
  protection: "🛡️",
  late_fee: "⏰",
  deposit_forfeit: "⚠️",
  compensation: "🧰",
};

/** Bước 4: Ví RentNear (tiền ảo), tiền cọc đang giữ và lịch sử giao dịch. */
export function WalletView() {
  const state = useDemo();
  const hydrated = useHydrated();
  if (!hydrated) return <div className="flex-1" />;

  const held = heldDeposit(state);

  return (
    <main className="flex flex-1 flex-col gap-3 p-4">
      <section className="rounded-3xl bg-gradient-to-br from-brand-600 to-brand-700 p-5 text-white shadow">
        <p className="text-sm text-white/80">Số dư Ví RentNear</p>
        <p className="mt-1 text-3xl font-bold">{formatVND(state.wallet)}</p>
        <p className="mt-1 text-xs text-white/70">Tiền ảo dành cho bản demo, không quy đổi được.</p>
        <div className="mt-4 flex gap-2">
          {[200_000, 500_000].map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => topUp(amount)}
              className="rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold active:bg-white/30"
            >
              + {formatVND(amount)}
            </button>
          ))}
        </div>
      </section>

      <section className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <span className="text-2xl" aria-hidden>
          🔒
        </span>
        <div className="flex-1">
          <p className="text-sm font-medium">Tiền cọc đang tạm giữ</p>
          <p className="text-xs text-gray-500">Tự động hoàn khi bạn trả đồ vào tủ</p>
        </div>
        <p className="font-semibold">{formatVND(held)}</p>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Lịch sử giao dịch</h2>
        {state.txs.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">Chưa có giao dịch nào. Hãy thử thuê một món đồ!</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {state.txs.map((tx) => (
              <li key={tx.id} className="flex items-center gap-3 py-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-gray-100" aria-hidden>
                  {TX_ICON[tx.type]}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{tx.note}</p>
                  <p className="text-xs text-gray-500">
                    {formatTime(tx.at)} · {METHOD_LABEL[tx.method]}
                  </p>
                </div>
                {tx.amount === 0 ? (
                  <p className="text-xs text-gray-400">Ghi chú</p>
                ) : (
                  <p className={`text-sm font-semibold ${tx.amount >= 0 ? "text-brand-600" : "text-gray-800"}`}>
                    {tx.amount >= 0 ? "+" : "−"}
                    {formatVND(Math.abs(tx.amount))}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

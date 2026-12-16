"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatVND, getItem, getStation } from "@/data/catalog";
import { currentUser, useAuth } from "@/lib/stores/auth-store";
import { POLICY } from "@/data/policy";
import { ConsentStep, IdCardStep } from "@/components/rent/PolicyBits";
import {
  checkout,
  currentStation,
  METHOD_LABEL,
  orderStationId,
  protectionFor,
  quoteFor,
  rentCheck,
  useDemo,
  useHydrated,
  type Order,
  type PayMethod,
} from "@/lib/stores/demo-store";
import { getCombo } from "@/lib/pricing";
import { FullScreen } from "@/components/ui/Overlay";
import { ItemPhoto } from "@/components/ui/ItemPhoto";

const METHODS: { id: PayMethod; label: string; hint: string; color: string; letter: string }[] = [
  { id: "zalopay", label: "ZaloPay", hint: "Thanh toán 1 chạm (giả lập)", color: "bg-blue-600", letter: "Z" },
  { id: "momo", label: "MoMo", hint: "Thanh toán 1 chạm (giả lập)", color: "bg-pink-700", letter: "M" },
  { id: "wallet", label: "Ví RentNear", hint: "Tiền ảo của bản demo", color: "bg-brand-600", letter: "R" },
];

type Stage = "review" | "gateway" | "processing" | "done";

/** Bước 2: xem lại đơn, chọn ví và thanh toán giả lập. */
export function CheckoutView() {
  const router = useRouter();
  const state = useDemo();
  const hydrated = useHydrated();
  const user = currentUser(useAuth());
  const [method, setMethod] = useState<PayMethod>("zalopay");
  const [protection, setProtection] = useState(false);
  const [stage, setStage] = useState<Stage>("review");
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [now] = useState(() => (typeof window === "undefined" ? 0 : Date.now()));

  if (!hydrated) return <div className="flex-1" />;

  if (stage === "done" && order) return <Success order={order} />;

  const draft = state.draft;
  if (!draft) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
        <span className="text-5xl" aria-hidden>
          🛒
        </span>
        <p className="font-semibold">Chưa có đồ nào để thanh toán</p>
        <p className="text-sm text-gray-500">Chọn một món đồ rồi bấm &quot;Thuê ngay&quot;.</p>
        <Link href="/" className="rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white">
          Xem đồ cho thuê
        </Link>
      </main>
    );
  }

  const q = quoteFor(state, draft, now);
  const combo = getCombo(draft.comboId);
  const lockerSizes = q.lines.map((l) => l.item.lockerSize).join(", ");
  const check = rentCheck(state, user, draft.itemIds);
  const protectionPrice = protectionFor(draft.itemIds);
  const protectionTotal = protection ? protectionPrice : 0;
  const payTotal = q.payTotal + protectionTotal;
  const lateFeePerDay = q.lines.reduce((n, l) => n + l.item.pricePerDay, 0) * POLICY.lateFeeRate;
  const ready = !check.blocked && !check.needId && !check.needConsent;

  function pay() {
    setError(null);
    if (method === "wallet") {
      finish();
    } else {
      setStage("gateway");
    }
  }

  function finish() {
    setStage("processing");
    window.setTimeout(() => {
      const result = checkout(method, protection);
      if (result.ok) {
        setOrder(result.order);
        setStage("done");
      } else {
        setError(result.error);
        setStage("review");
      }
    }, 1200);
  }

  return (
    <main className="flex flex-1 flex-col gap-2 pb-4">
      <section className="bg-white p-4">
        <h2 className="mb-1 font-semibold">{combo ? combo.name : "Đồ thuê"}</h2>
        <p className="mb-3 text-xs text-gray-500">
          {q.days} ngày · lấy tại trạm {currentStation(state).name} · ngăn cỡ {lockerSizes}
        </p>
        <ul className="divide-y divide-gray-100">
          {q.lines.map((line) => (
            <li key={line.item.id} className="flex items-center gap-3 py-2">
              <ItemPhoto item={line.item} size={44} className="size-11 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{line.item.name}</p>
                <p className="text-xs text-gray-500">{line.notes.join(" · ") || `${formatVND(line.item.pricePerDay)}/ngày`}</p>
              </div>
              <p className="text-sm font-semibold">{formatVND(line.price)}</p>
            </li>
          ))}
        </ul>
      </section>

      {check.blocked ? <p className="mx-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{check.blocked}</p> : null}
      {check.needConsent ? (
        <div className="px-4">
          <ConsentStep />
        </div>
      ) : null}
      {check.needId ? (
        <div className="px-4">
          <IdCardStep />
        </div>
      ) : null}

      <section className="bg-white p-4">
        <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${protection ? "border-brand-500 bg-brand-50" : "border-gray-200"}`}>
          <input type="checkbox" checked={protection} onChange={(e) => setProtection(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-brand-600" />
          <span className="flex-1">
            <span className="flex justify-between gap-2 text-sm font-medium">
              <span>🛡️ Gói bảo vệ</span>
              <span>+{formatVND(protectionPrice)}</span>
            </span>
            <span className="mt-0.5 block text-xs text-gray-500">
              Miễn phí bồi thường nếu đồ hỏng nhẹ (thường mất 10–30% tiền cọc). {formatVND(POLICY.protection["pho-thong"])} mỗi món phổ
              thông, {formatVND(POLICY.protection["cao-cap"])} mỗi món cao cấp.
            </span>
          </span>
        </label>
        <ul className="mt-3 space-y-1 text-xs text-gray-600">
          <li>• Trả đồ là hoàn cọc ngay. Đồ hỏng được nhân viên kiểm tra và liên hệ bồi thường sau.</li>
          <li>
            • Trả trễ: {formatVND(lateFeePerDay)} mỗi ngày, trừ vào cọc. Quá {POLICY.lostAfterDays} ngày coi như mất: giữ toàn bộ cọc, thu thêm
            đến giá trị món và khoá tài khoản.
          </li>
        </ul>
        <Link href="/chinh-sach" className="mt-2 inline-block text-xs font-medium text-brand-700">
          Xem bảng phí hỏng, mất đồ ›
        </Link>
      </section>

      <section className="bg-white p-4">
        <h2 className="mb-3 font-semibold">Phương thức thanh toán</h2>
        <div className="flex flex-col gap-2">
          {METHODS.map((m) => (
            <label
              key={m.id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${
                method === m.id ? "border-brand-500 bg-brand-50" : "border-gray-200"
              }`}
            >
              <input
                type="radio"
                name="method"
                value={m.id}
                checked={method === m.id}
                onChange={() => setMethod(m.id)}
                className="sr-only"
              />
              <span className={`flex size-9 items-center justify-center rounded-lg font-bold text-white ${m.color}`} aria-hidden>
                {m.letter}
              </span>
              <span className="flex-1">
                <span className="block text-sm font-medium">{m.label}</span>
                <span className="block text-xs text-gray-500">
                  {m.id === "wallet" ? `Số dư ${formatVND(state.wallet)} (tiền ảo)` : m.hint}
                </span>
              </span>
              <span
                className={`size-5 rounded-full border-2 ${method === m.id ? "border-brand-600 bg-brand-600 shadow-[inset_0_0_0_3px_white]" : "border-gray-300"}`}
                aria-hidden
              />
            </label>
          ))}
        </div>
      </section>

      <section className="bg-white p-4 text-sm">
        <dl className="space-y-1">
          <Row label="Giá thuê" value={formatVND(q.subtotal)} />
          {q.discountTotal > 0 ? <Row label="Ưu đãi" value={`−${formatVND(q.discountTotal)}`} accent /> : null}
          {protectionTotal ? <Row label="Gói bảo vệ" value={formatVND(protectionTotal)} /> : null}
          <Row label="Tiền cọc theo giá trị món (tạm giữ)" value={formatVND(q.depositTotal)} />
          <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-semibold">
            <dt>Tổng thanh toán</dt>
            <dd className="text-brand-600">{formatVND(payTotal)}</dd>
          </div>
        </dl>
        {q.perks.length ? (
          <ul className="mt-3 space-y-1 text-xs text-amber-800">
            {q.perks.map((p) => (
              <li key={p}>🎁 {p}</li>
            ))}
          </ul>
        ) : null}
        <p className="mt-3 text-xs text-gray-500">
          Tiền cọc {formatVND(q.depositTotal)} được tạm giữ và tự động hoàn về {METHOD_LABEL[method]} khi bạn trả đồ vào tủ.
        </p>
      </section>

      {error ? <p className="mx-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}

      <div className="sticky bottom-[57px] mt-auto border-t border-gray-200 bg-white p-3">
        <button
          type="button"
          onClick={pay}
          disabled={stage === "processing" || !ready}
          className="w-full rounded-full bg-brand-600 py-3 font-semibold text-white active:bg-brand-700 disabled:opacity-60"
        >
          {stage === "processing" ? "Đang xử lý…" : `Thanh toán ${formatVND(payTotal)}`}
        </button>
        <button type="button" onClick={() => router.back()} className="mt-2 w-full py-1 text-sm text-gray-500">
          Quay lại
        </button>
      </div>

      {stage === "gateway" || (stage === "processing" && method !== "wallet") ? (
        <Gateway
          method={method}
          amount={payTotal}
          rent={q.rentTotal + protectionTotal}
          deposit={q.depositTotal}
          processing={stage === "processing"}
          onConfirm={finish}
          onCancel={() => setStage("review")}
        />
      ) : null}
    </main>
  );
}

/** Màn hình cổng thanh toán giả lập (không kết nối ZaloPay/MoMo thật). */
function Gateway({
  method,
  amount,
  rent,
  deposit,
  processing,
  onConfirm,
  onCancel,
}: {
  method: PayMethod;
  amount: number;
  rent: number;
  deposit: number;
  processing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const theme = method === "momo" ? "bg-pink-700" : "bg-blue-600";
  return (
    <FullScreen>
      <header className={`flex items-center justify-between px-4 py-3 text-white ${theme}`}>
        <button type="button" onClick={onCancel} disabled={processing} className="text-sm">
          Hủy
        </button>
        <p className="font-semibold">{METHOD_LABEL[method]}</p>
        <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold">GIẢ LẬP</span>
      </header>
      <div className={`px-6 pb-8 pt-6 text-center text-white ${theme}`}>
        <p className="text-sm text-white/80">Thanh toán cho</p>
        <p className="text-lg font-semibold">RentNear – Trạm thuê đồ</p>
        <p className="mt-3 text-3xl font-bold">{formatVND(amount)}</p>
      </div>
      <div className="-mt-4 flex flex-1 flex-col rounded-t-3xl bg-white p-5">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500">Tiền thuê{rent > 0 ? " (kèm gói bảo vệ nếu có)" : ""}</dt>
            <dd>{formatVND(rent)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Tiền cọc tạm giữ</dt>
            <dd>{formatVND(deposit)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Nguồn tiền</dt>
            <dd>Số dư ví (giả lập)</dd>
          </div>
        </dl>
        <p className="mt-4 rounded-xl bg-gray-50 p-3 text-xs text-gray-500">
          Đây là màn hình mô phỏng để trải nghiệm. Không có tiền thật nào bị trừ.
        </p>
        <button
          type="button"
          onClick={onConfirm}
          disabled={processing}
          className={`mt-auto w-full rounded-full py-3 font-semibold text-white disabled:opacity-70 ${theme}`}
        >
          {processing ? "Đang xác nhận…" : "Xác nhận thanh toán"}
        </button>
      </div>
    </FullScreen>
  );
}

function Success({ order }: { order: Order }) {
  return (
    <main className="flex flex-1 flex-col items-center gap-4 p-6 text-center">
      <span className="animate-pop-in mt-6 flex size-20 items-center justify-center rounded-full bg-brand-600 text-4xl text-white">
        ✓
      </span>
      <div>
        <p className="text-lg font-semibold">Thanh toán thành công</p>
        <p className="text-sm text-gray-500">
          Mã đơn <b>{order.code}</b> · {METHOD_LABEL[order.method]}
        </p>
      </div>

      <div className="w-full rounded-2xl bg-white p-4 text-left shadow-sm">
        <p className="mb-2 text-sm font-semibold">Đồ của bạn đã sẵn sàng trong tủ</p>
        <ul className="space-y-2">
          {order.lines.map((l) => {
            const item = getItem(l.itemId);
            return (
              <li key={l.lockerId} className="flex items-center gap-3">
                {item ? <ItemPhoto item={item} size={40} className="size-10 shrink-0 rounded-lg" /> : null}
                <span className="flex-1 text-sm">{item?.name}</span>
                <span className="rounded-lg bg-brand-50 px-2 py-1 text-sm font-semibold text-brand-700">Ngăn #{l.lockerId}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-gray-500">
          Đi ra trạm {getStation(orderStationId(order)).name} ({getStation(orderStationId(order)).spot.toLowerCase()}), quét mã QR trên tủ để mở đúng ngăn.
        </p>
      </div>

      <Link href="/orders" className="w-full rounded-full bg-brand-600 py-3 font-semibold text-white">
        Quét QR mở tủ lấy đồ
      </Link>
      <Link href="/" className="text-sm text-gray-500">
        Về trang chủ
      </Link>
    </main>
  );
}

function Row({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`flex justify-between ${accent ? "text-amber-700" : "text-gray-600"}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

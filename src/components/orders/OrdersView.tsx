"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatVND, getItem, getStation } from "@/data/catalog";
import {
  cancelOrder,
  CLAIM_LABEL,
  formatTime,
  lateFeeAt,
  METHOD_LABEL,
  orderStationId,
  STATUS_LABEL,
  useDemo,
  useHydrated,
  type Claim,
  type Order,
} from "@/lib/stores/demo-store";
import { POLICY } from "@/data/policy";
import { ClaimsPanel } from "@/components/rent/PolicyBits";
import { getCombo } from "@/lib/pricing";
import { LockerFlow } from "@/components/orders/LockerFlow";
import { ItemPhoto } from "@/components/ui/ItemPhoto";

const STATUS_STYLE: Record<Order["status"], string> = {
  paid: "bg-amber-100 text-amber-800",
  picked_up: "bg-brand-100 text-brand-700",
  returned: "bg-gray-100 text-gray-600",
  cancelled: "bg-gray-100 text-gray-400",
  lost: "bg-rose-100 text-rose-700",
};

/** Bước 3: danh sách đơn thuê, mở tủ lấy đồ, trả đồ và hoàn cọc. */
export function OrdersView() {
  const state = useDemo();
  const hydrated = useHydrated();
  const [tab, setTab] = useState<"active" | "done">("active");
  const [flow, setFlow] = useState<{ order: Order; mode: "pickup" | "return" } | null>(null);
  const [now, setNow] = useState(() => (typeof window === "undefined" ? 0 : Date.now()));

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  if (!hydrated) return <div className="flex-1" />;

  const active = state.orders.filter((o) => o.status === "paid" || o.status === "picked_up");
  const done = state.orders.filter((o) => o.status === "returned" || o.status === "cancelled" || o.status === "lost");
  const list = tab === "active" ? active : done;

  return (
    <main className="flex flex-1 flex-col">
      <div className="grid grid-cols-2 border-b border-gray-200 bg-white text-sm">
        <TabButton active={tab === "active"} onClick={() => setTab("active")}>
          Đang hoạt động ({active.length})
        </TabButton>
        <TabButton active={tab === "done"} onClick={() => setTab("done")}>
          Đã xong ({done.length})
        </TabButton>
      </div>

      {state.claims.length || state.lockedAt ? (
        <div className="px-4 pt-4">
          <ClaimsPanel state={state} compact />
        </div>
      ) : null}

      {list.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <span className="text-5xl" aria-hidden>
            📦
          </span>
          <p className="font-semibold">{tab === "active" ? "Chưa có đơn nào đang thuê" : "Chưa có đơn đã xong"}</p>
          {tab === "active" ? (
            <Link href="/" className="rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white">
              Chọn đồ để thuê
            </Link>
          ) : null}
        </div>
      ) : (
        <ul className="flex flex-col gap-3 p-4">
          {list.map((o) => (
            <OrderCard
              key={o.id}
              order={o}
              now={now}
              claims={state.claims.filter((c) => c.orderId === o.id)}
              onPickup={() => setFlow({ order: o, mode: "pickup" })}
              onReturn={() => setFlow({ order: o, mode: "return" })}
            />
          ))}
        </ul>
      )}

      {flow ? (
        <LockerFlow
          order={flow.order}
          mode={flow.mode}
          onClose={() => {
            if (flow.mode === "return") setTab("done");
            setFlow(null);
          }}
        />
      ) : null}
    </main>
  );
}

function OrderCard({
  order,
  now,
  claims,
  onPickup,
  onReturn,
}: {
  order: Order;
  now: number;
  claims: Claim[];
  onPickup: () => void;
  onReturn: () => void;
}) {
  const combo = getCombo(order.comboId);
  const items = order.lines.map((l) => getItem(l.itemId));
  const title = combo ? combo.name : items.map((i) => i?.name).join(", ");

  return (
    <li className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="relative size-12 shrink-0">
          {items[0] ? <ItemPhoto item={items[0]} size={48} className="size-12 rounded-xl" /> : null}
          {items.length > 1 ? (
            <span className="absolute -bottom-1 -right-1 rounded-full bg-brand-700 px-1.5 text-[10px] font-semibold text-white ring-2 ring-white">
              +{items.length - 1}
            </span>
          ) : null}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{title}</p>
          <p className="text-xs text-gray-500">
            Đơn {order.code} · {order.days} ngày · {METHOD_LABEL[order.method]}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[order.status]}`}>
          {STATUS_LABEL[order.status]}
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <Fact label="Ngăn tủ" value={`#${order.lines.map((l) => l.lockerId).join(", #")}`} />
        <Fact label="Tiền thuê" value={formatVND(order.rentTotal)} />
        <Fact
          label={
            order.status === "returned"
              ? "Cọc đã hoàn"
              : order.status === "cancelled"
                ? "Đã hoàn"
                : order.status === "lost"
                  ? "Cọc bị giữ"
                  : "Cọc tạm giữ"
          }
          value={formatVND(
            order.status === "cancelled"
              ? order.rentTotal + order.depositTotal + (order.protectionTotal ?? 0)
              : order.status === "returned"
                ? order.depositTotal - (order.lateFee ?? 0)
                : order.depositTotal,
          )}
        />
      </dl>

      {order.status === "paid" ? (
        <>
          <p className="mt-3 text-xs text-gray-500">Đồ đã sẵn trong tủ. Ra trạm {getStation(orderStationId(order)).name} ({getStation(orderStationId(order)).spot.toLowerCase()}) và quét QR trên tủ.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={onPickup} className="flex-1 rounded-full bg-brand-600 py-2.5 text-sm font-semibold text-white">
              📷 Quét QR mở tủ
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Hủy đơn và hoàn lại toàn bộ tiền thuê, tiền cọc?")) cancelOrder(order.id);
              }}
              className="rounded-full border border-gray-300 px-4 py-2.5 text-sm text-gray-600"
            >
              Hủy đơn
            </button>
          </div>
        </>
      ) : null}

      {order.protectionTotal ? <p className="mt-2 text-xs text-brand-700">🛡️ Có gói bảo vệ: miễn phí nếu đồ hỏng nhẹ.</p> : null}

      {order.status === "picked_up" && order.dueAt ? (
        <>
          <Reminder order={order} now={now} names={items.map((i) => i?.name).join(", ")} />
          <button type="button" onClick={onReturn} className="mt-3 w-full rounded-full bg-brand-600 py-2.5 text-sm font-semibold text-white">
            Trả đồ
          </button>
        </>
      ) : null}

      {order.status === "returned" && order.returnedAt ? (
        <p className="mt-3 text-xs text-gray-500">
          Trả lúc {formatTime(order.returnedAt)} · đã hoàn cọc {formatVND(order.depositTotal - (order.lateFee ?? 0))} về{" "}
          {METHOD_LABEL[order.method]}
          {order.lateFee ? ` (đã trừ phí trễ ${order.lateDays} ngày ${formatVND(order.lateFee)})` : ""}.
        </p>
      ) : null}

      {order.status === "lost" ? (
        <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-800">
          Đơn quá hạn {POLICY.lostAfterDays} ngày chưa trả nên được coi như mất. RentNear giữ toàn bộ cọc {formatVND(order.depositTotal)},
          thu phần chênh đến giá trị món và tạm khoá tài khoản. Nếu bạn vẫn còn giữ đồ, hãy liên hệ RentNear hoặc ban quản lý tòa
          nhà để trả lại.
        </p>
      ) : null}

      {claims.length ? (
        <ul className="mt-2 space-y-1 text-xs">
          {claims.map((c) => (
            <li key={c.id} className={c.paidAt || c.waived || c.amount === 0 ? "text-gray-500" : "font-medium text-rose-700"}>
              {CLAIM_LABEL[c.kind]}:{" "}
              {c.waived ? "miễn phí nhờ gói bảo vệ" : c.amount === 0 ? "không phát sinh phí" : `${formatVND(c.amount)} · ${c.paidAt ? "đã thanh toán" : "chờ thanh toán"}`}
            </li>
          ))}
        </ul>
      ) : null}

      {order.pickupPhoto || order.returnPhoto ? <Photos order={order} /> : null}
    </li>
  );
}

/** Tin nhắn nhắc trả đồ qua Zalo OA: trước hạn, và khi đã quá hạn (kèm phí trễ tạm tính). */
function Reminder({ order, now, names }: { order: Order; now: number; names: string }) {
  const due = order.dueAt!;
  const late = lateFeeAt(order, now);
  const left = due - now;
  if (late.days > 0) {
    const daysToLost = Math.max(0, POLICY.lostAfterDays - Math.floor((now - due) / 86_400_000));
    return (
      <div className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-900">
        <p className="font-semibold">🔔 Zalo OA · RentNear · Quá hạn</p>
        <p className="mt-0.5">
          {names} đã quá hạn trả từ {formatTime(due)}. Phí trễ tạm tính {formatVND(late.fee)} ({late.days} ngày), sẽ trừ vào cọc khi
          trả. Còn {daysToLost} ngày nữa đơn sẽ bị coi như mất: giữ toàn bộ cọc, thu thêm đến giá trị món và khoá tài khoản.
        </p>
      </div>
    );
  }
  return (
    <div className="mt-3 rounded-xl bg-blue-50 p-3 text-xs text-blue-900">
      <p className="font-semibold">🔔 Zalo OA · RentNear{left < 6 * 3_600_000 ? " · Sắp đến hạn" : ""}</p>
      <p className="mt-0.5">
        Bạn đang thuê {names}. Nhớ trả vào tủ trước {formatTime(due)} để được hoàn cọc ngay nhé! Trả trễ tính phí theo ngày, trừ vào
        cọc.
      </p>
    </div>
  );
}

function Photos({ order }: { order: Order }) {
  const first = getItem(order.lines[0].itemId);
  const shots = [
    { label: "Lúc nhận", photo: order.pickupPhoto },
    { label: "Lúc trả", photo: order.returnPhoto },
  ].filter((s) => s.photo);
  return (
    <div className="mt-3 flex gap-3">
      {shots.map((s) => (
        <figure key={s.label} className="text-center text-[10px] text-gray-500">
          {s.photo === "sample" ? (
            first ? <ItemPhoto item={first} size={56} className="size-14 rounded-lg" /> : null
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.photo!} alt={`Ảnh ${s.label.toLowerCase()}`} className="size-14 rounded-lg object-cover" />
          )}
          <figcaption className="mt-1">{s.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-gray-50 px-1 py-2">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-semibold text-gray-800">{value}</dd>
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border-b-2 py-3 ${active ? "border-brand-600 font-semibold text-brand-700" : "border-transparent text-gray-500"}`}
    >
      {children}
    </button>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { formatVND, getItem, getStation, items, stations } from "@/lib/catalog";
import {
  formatTime,
  isMember,
  METHOD_LABEL,
  orderStationId,
  STATUS_LABEL,
  useDemo,
  useHydrated,
  type Order,
} from "@/lib/demo-store";
import { isOverdue, SLOT_LABEL, slotItemName, stationSlots, type SlotStatus } from "@/lib/station";

const SLOT_STYLE: Record<SlotStatus, string> = {
  stocked: "border-brand-500 bg-brand-50 text-brand-700",
  waiting: "border-amber-400 bg-amber-50 text-amber-800",
  out: "border-sky-400 bg-sky-50 text-sky-800",
  empty: "border-gray-200 bg-gray-50 text-gray-400",
};

const ORDER_STYLE: Record<Order["status"], string> = {
  paid: "bg-amber-100 text-amber-800",
  picked_up: "bg-sky-100 text-sky-800",
  returned: "bg-gray-100 text-gray-600",
  cancelled: "bg-gray-100 text-gray-400",
};

/**
 * Bước 5: bảng điều khiển vận hành trạm, đọc các đơn thuê demo trên trình duyệt này.
 * Mở trang này ở tab khác trong lúc thuê đồ: tủ và đơn cập nhật ngay.
 */
export function AdminView() {
  const state = useDemo();
  const hydrated = useHydrated();
  const [now] = useState(() => (typeof window === "undefined" ? 0 : Date.now()));
  const [filter, setFilter] = useState<"all" | Order["status"]>("all");
  const [picked, setPicked] = useState<string | null>(null);

  if (!hydrated) return <div className="min-h-dvh bg-slate-100" />;

  const station = getStation(picked ?? state.stationId);
  const stationOrders = state.orders.filter((o) => orderStationId(o) === station.id);
  const slots = stationSlots(state, station.id);
  const count = (st: SlotStatus) => slots.filter((s) => s.status === st).length;
  const live = stationOrders.filter((o) => o.status !== "cancelled");
  const revenue = live.reduce((n, o) => n + o.rentTotal, 0);
  const heldDeposit = stationOrders
    .filter((o) => o.status === "paid" || o.status === "picked_up")
    .reduce((n, o) => n + o.depositTotal, 0);
  const overdue = stationOrders.filter((o) => isOverdue(o, now));
  const orders = filter === "all" ? stationOrders : stationOrders.filter((o) => o.status === filter);

  // Món được thuê nhiều nhất
  const rentCount = new Map<string, number>();
  for (const o of live) for (const l of o.lines) rentCount.set(l.itemId, (rentCount.get(l.itemId) ?? 0) + 1);
  const top = [...rentCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div className="min-h-dvh bg-slate-100 p-4 sm:p-6">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500">Bảng điều khiển vận hành · DEMO</p>
          <h1 className="text-2xl font-bold">Trạm {station.name}</h1>
          <p className="text-sm text-slate-600">
            {station.address} · {station.spot}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/" className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm">
            ← Về app
          </Link>
          <Link href={`/admin/qr?tram=${station.id}`} className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white">
            In mã QR cho tủ
          </Link>
        </div>
      </header>

      <nav className="mb-4 flex flex-wrap gap-2">
        {stations.map((st) => {
          const n = state.orders.filter((o) => orderStationId(o) === st.id && o.status !== "cancelled").length;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setPicked(st.id)}
              className={`rounded-full px-4 py-2 text-sm font-medium ring-1 ${
                st.id === station.id ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-slate-700 ring-slate-200"
              }`}
            >
              {st.name}
              <span className={`ml-1.5 text-xs ${st.id === station.id ? "text-white/80" : "text-slate-400"}`}>{n} đơn</span>
            </button>
          );
        })}
      </nav>

      <p className="mb-4 rounded-xl bg-brand-50 p-3 text-xs text-brand-700">
        Số liệu lấy từ các đơn thử trên trình duyệt này. Mở trang này ở một tab khác rồi thuê đồ trong app: tủ và danh
        sách đơn sẽ đổi ngay.
      </p>

      <section className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        <Stat label="Ngăn có đồ sẵn" value={`${count("stocked")}/${slots.length}`} />
        <Stat label="Chờ khách lấy" value={count("waiting")} tone="amber" />
        <Stat label="Đang cho thuê" value={count("out")} tone="sky" />
        <Stat label="Quá hạn trả" value={overdue.length} tone={overdue.length ? "red" : undefined} />
        <Stat label="Doanh thu tiền thuê" value={formatVND(revenue)} />
        <Stat label="Cọc đang giữ" value={formatVND(heldDeposit)} />
        <Stat label="Hội viên" value={isMember(state, now) ? "Có" : "Chưa"} />
      </section>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Tủ thông minh ({slots.length} ngăn)</h2>
            <div className="flex flex-wrap gap-2 text-[11px]">
              {(Object.keys(SLOT_LABEL) as SlotStatus[]).map((s) => (
                <span key={s} className={`rounded border px-2 py-0.5 ${SLOT_STYLE[s]}`}>
                  {SLOT_LABEL[s]}
                </span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
            {slots.map((slot) => {
              const item = slot.itemId ? getItem(slot.itemId) : undefined;
              return (
                <Link
                  key={slot.id}
                  href={`/tram/${station.id}/tu/${slot.id}`}
                  className={`flex flex-col items-center justify-center rounded-lg border-2 p-1 text-center ${SLOT_STYLE[slot.status]} ${
                    slot.size === "L" ? "min-h-24" : slot.size === "M" ? "min-h-18" : "min-h-14"
                  }`}
                  title={`Ngăn #${slot.id} · ${SLOT_LABEL[slot.status]}${item ? ` · ${slotItemName(slot)}` : ""}${
                    slot.order ? ` · đơn ${slot.order.code}` : ""
                  }`}
                >
                  <span className="text-[10px] font-semibold">
                    #{slot.id} · {slot.size}
                  </span>
                  <span className={`text-2xl ${slot.status === "out" ? "opacity-30" : ""}`} aria-hidden>
                    {item?.emoji ?? ""}
                  </span>
                  {slot.order ? <span className="text-[9px] font-semibold">{slot.order.code}</span> : null}
                </Link>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-gray-500">Bấm vào một ngăn để mở trang mà khách thấy khi quét mã QR của ngăn đó.</p>
        </section>

        <section className="flex flex-col gap-4">
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="mb-2 font-semibold">Cần xử lý</h2>
            {overdue.length === 0 && count("waiting") === 0 ? (
              <p className="text-sm text-gray-500">Không có việc gì cần làm.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {overdue.map((o) => (
                  <li key={o.id} className="rounded-lg bg-red-50 p-2 text-red-800">
                    Đơn {o.code} quá hạn trả từ {o.dueAt ? formatTime(o.dueAt) : ""}. Nhắc khách qua Zalo OA.
                  </li>
                ))}
                {stationOrders
                  .filter((o) => o.status === "paid")
                  .map((o) => (
                    <li key={o.id} className="rounded-lg bg-amber-50 p-2 text-amber-900">
                      Đơn {o.code} đã thanh toán, đồ đang giữ ở ngăn #{o.lines.map((l) => l.lockerId).join(", #")}.
                    </li>
                  ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="mb-2 font-semibold">Được thuê nhiều nhất</h2>
            {top.length === 0 ? (
              <p className="text-sm text-gray-500">Chưa có lượt thuê nào.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {top.map(([id, n]) => (
                  <li key={id} className="flex justify-between">
                    <span>
                      {getItem(id)?.emoji} {getItem(id)?.name}
                    </span>
                    <span className="text-gray-500">{n} lượt</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-[11px] text-gray-400">
              Trạm có {items.reduce((n, i) => n + i.stock, 0)} món đồ thuộc {items.length} loại.
            </p>
          </div>
        </section>
      </div>

      <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Đơn thuê tại trạm ({stationOrders.length})</h2>
          <div className="flex flex-wrap gap-1 text-xs">
            {(["all", "paid", "picked_up", "returned", "cancelled"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1 ${filter === f ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600"}`}
              >
                {f === "all" ? "Tất cả" : STATUS_LABEL[f]}
              </button>
            ))}
          </div>
        </div>
        {orders.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            Chưa có đơn nào. <Link href="/" className="text-brand-700 underline">Thuê thử một món</Link> để thấy đơn hiện ở đây.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs text-gray-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Mã đơn</th>
                  <th className="py-2 pr-3 font-medium">Đồ thuê</th>
                  <th className="py-2 pr-3 font-medium">Ngăn</th>
                  <th className="py-2 pr-3 font-medium">Tiền thuê</th>
                  <th className="py-2 pr-3 font-medium">Cọc</th>
                  <th className="py-2 pr-3 font-medium">Thanh toán</th>
                  <th className="py-2 pr-3 font-medium">Đặt lúc</th>
                  <th className="py-2 font-medium">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2 pr-3 font-semibold">{o.code}</td>
                    <td className="py-2 pr-3">
                      {o.lines.map((l) => getItem(l.itemId)?.name).join(", ")}
                      <span className="text-gray-400"> · {o.days} ngày</span>
                    </td>
                    <td className="py-2 pr-3">#{o.lines.map((l) => l.lockerId).join(", #")}</td>
                    <td className="py-2 pr-3">{formatVND(o.rentTotal)}</td>
                    <td className="py-2 pr-3">{formatVND(o.depositTotal)}</td>
                    <td className="py-2 pr-3">{METHOD_LABEL[o.method]}</td>
                    <td className="py-2 pr-3 text-gray-500">{formatTime(o.createdAt)}</td>
                    <td className="py-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ORDER_STYLE[o.status]}`}>
                        {isOverdue(o, now) ? "Quá hạn" : STATUS_LABEL[o.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: "amber" | "sky" | "red" }) {
  const color = tone === "amber" ? "text-amber-700" : tone === "sky" ? "text-sky-700" : tone === "red" ? "text-red-600" : "";
  return (
    <div className="rounded-xl bg-white px-3 py-2 shadow-sm">
      <p className={`text-lg font-bold ${color}`}>{value}</p>
      <p className="text-[11px] text-gray-500">{label}</p>
    </div>
  );
}

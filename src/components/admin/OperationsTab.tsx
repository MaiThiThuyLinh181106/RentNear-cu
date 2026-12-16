"use client";

import Link from "next/link";
import { useState } from "react";
import { formatVND, getItem, getStation, items, stations } from "@/data/catalog";
import { allUsers, formatPhone, useAuth } from "@/lib/stores/auth-store";
import {
  formatTime,
  METHOD_LABEL,
  orderStationId,
  readAllAccounts,
  STATUS_LABEL,
  useDemo,
  type DemoState,
  type Order,
} from "@/lib/stores/demo-store";
import { useOps } from "@/lib/stores/ops-store";
import { isOverdue, SLOT_LABEL, slotItemName, stationSlots, type SlotStatus } from "@/lib/station";

const SLOT_STYLE: Record<SlotStatus, string> = {
  stocked: "border-brand-500 bg-brand-50 text-brand-700",
  waiting: "border-amber-400 bg-amber-50 text-amber-800",
  out: "border-sky-400 bg-sky-50 text-sky-800",
  blocked: "border-rose-400 bg-rose-50 text-rose-800",
  empty: "border-gray-200 bg-gray-50 text-gray-400",
};

const ORDER_STYLE: Record<Order["status"], string> = {
  paid: "bg-amber-100 text-amber-800",
  picked_up: "bg-sky-100 text-sky-800",
  returned: "bg-gray-100 text-gray-600",
  cancelled: "bg-gray-100 text-gray-400",
  lost: "bg-rose-100 text-rose-700",
};

/**
 * Tab Vận hành trạm: tủ 40 ngăn và đơn thuê của mọi tài khoản khách đã thuê thử trên trình duyệt này.
 * Chỉ quản lý mở được (trang quản trị yêu cầu đăng nhập tài khoản quản lý).
 */
export function OperationsTab({ now }: { now: number }) {
  const base = useDemo();
  useAuth();
  useOps();
  const [filter, setFilter] = useState<"all" | Order["status"]>("all");
  const [picked, setPicked] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<number | null>(null);

  // Gộp đơn của mọi tài khoản khách, ghi kèm tên khách
  const names = new Map(allUsers().map((u) => [u.id, `${u.name} · ${formatPhone(u.phone)}`]));
  const owner = new Map<string, string>();
  const allOrders: Order[] = [];
  for (const acc of readAllAccounts()) {
    for (const o of acc.state.orders) {
      allOrders.push(o);
      owner.set(o.id, names.get(acc.userId) ?? "Khách chưa đăng nhập");
    }
  }
  allOrders.sort((a, b) => b.createdAt - a.createdAt);
  const state: DemoState = { ...base, orders: allOrders };

  const station = getStation(picked ?? stations[0].id);
  const stationOrders = allOrders.filter((o) => orderStationId(o) === station.id);
  const slots = stationSlots(state, station.id);
  const count = (st: SlotStatus) => slots.filter((s) => s.status === st).length;
  const live = stationOrders.filter((o) => o.status !== "cancelled");
  const revenue = live.reduce((n, o) => n + o.rentTotal, 0);
  const heldDeposit = stationOrders
    .filter((o) => o.status === "paid" || o.status === "picked_up")
    .reduce((n, o) => n + o.depositTotal, 0);
  const overdue = stationOrders.filter((o) => isOverdue(o, now));
  const orders = filter === "all" ? stationOrders : stationOrders.filter((o) => o.status === filter);
  const slot = slotId === null ? null : (slots.find((x) => x.id === slotId) ?? null);
  const slotItem = slot?.itemId ? getItem(slot.itemId) : undefined;

  // Món được thuê nhiều nhất
  const rentCount = new Map<string, number>();
  for (const o of live) for (const l of o.lines) rentCount.set(l.itemId, (rentCount.get(l.itemId) ?? 0) + 1);
  const top = [...rentCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div className="min-w-0">
      <header className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold leading-snug sm:text-xl">Trạm {station.name}</h2>
          <p className="text-xs text-slate-600 sm:text-sm">
            {station.address} · {station.spot}
          </p>
        </div>
        <Link
          href={`/admin/qr?tram=${station.id}`}
          className="shrink-0 rounded-full bg-brand-600 px-3 py-2 text-xs font-semibold text-white sm:px-4 sm:text-sm"
        >
          In mã QR
        </Link>
      </header>

      <nav className="-mx-3 mb-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {stations.map((st) => {
          const n = allOrders.filter((o) => orderStationId(o) === st.id && o.status !== "cancelled").length;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                setPicked(st.id);
                setSlotId(null);
              }}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ring-1 sm:px-4 sm:py-2 ${
                st.id === station.id ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-slate-700 ring-slate-200"
              }`}
            >
              {st.name}
              <span className={`ml-1.5 text-xs ${st.id === station.id ? "text-white/80" : "text-slate-400"}`}>{n} đơn</span>
            </button>
          );
        })}
      </nav>

      <p className="mb-3 rounded-xl bg-brand-50 p-3 text-xs leading-relaxed text-brand-700">
        Tủ và đơn ở đây lấy từ các tài khoản khách đã thuê thử trên trình duyệt này (không gồm số liệu mẫu). Ngăn đỏ là
        ngăn đang sửa hoặc bị báo lỗi.
      </p>

      <section className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        <Stat label="Ngăn có đồ sẵn" value={`${count("stocked")}/${slots.length}`} />
        <Stat label="Chờ khách lấy" value={count("waiting")} tone="amber" />
        <Stat label="Đang cho thuê" value={count("out")} tone="sky" />
        <Stat label="Quá hạn trả" value={overdue.length} tone={overdue.length ? "red" : undefined} />
        <Stat label="Doanh thu tiền thuê" value={formatVND(revenue)} />
        <Stat label="Cọc đang giữ" value={formatVND(heldDeposit)} />
        <Stat
          label="Ngăn tạm khoá"
          value={count("blocked")}
          tone={count("blocked") ? "red" : undefined}
          className="col-span-2 sm:col-span-1"
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr] [&>*]:min-w-0">
        <section className="rounded-2xl bg-white p-3 shadow-sm sm:p-4">
          <h2 className="font-semibold">Tủ thông minh ({slots.length} ngăn)</h2>
          <div className="mb-3 mt-2 flex flex-wrap gap-1.5 text-[11px]">
            {(Object.keys(SLOT_LABEL) as SlotStatus[]).map((st) => (
              <span key={st} className={`rounded border px-1.5 py-0.5 ${SLOT_STYLE[st]}`}>
                {SLOT_LABEL[st]}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8 sm:gap-2">
            {slots.map((x) => {
              const item = x.itemId ? getItem(x.itemId) : undefined;
              return (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => setSlotId(x.id === slotId ? null : x.id)}
                  aria-pressed={x.id === slotId}
                  className={`flex min-w-0 flex-col items-center justify-center rounded-lg border-2 p-0.5 text-center ${SLOT_STYLE[x.status]} ${
                    x.size === "L" ? "min-h-20 sm:min-h-24" : x.size === "M" ? "min-h-16 sm:min-h-18" : "min-h-12 sm:min-h-14"
                  } ${x.id === slotId ? "ring-2 ring-brand-700 ring-offset-1" : ""}`}
                >
                  <span className="text-[10px] font-semibold leading-tight">#{x.id}</span>
                  <span className={`text-xl leading-none sm:text-2xl ${x.status === "out" ? "opacity-30" : ""}`} aria-hidden>
                    {item?.emoji ?? ""}
                  </span>
                  {x.order ? <span className="max-w-full truncate text-[9px] font-semibold">{x.order.code}</span> : null}
                </button>
              );
            })}
          </div>
          {slot ? (
            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
              <p className="font-semibold">
                Ngăn #{slot.id} · cỡ {slot.size} · {SLOT_LABEL[slot.status]}
              </p>
              <p className="text-slate-600">{slotItem ? slotItemName(slot) : "Ngăn trống, chưa xếp đồ."}</p>
              {slot.order ? (
                <p className="text-slate-600">
                  Đơn {slot.order.code} · {owner.get(slot.order.id)}
                </p>
              ) : null}
              {slot.blockedReason ? <p className="text-rose-700">{slot.blockedReason}</p> : null}
            </div>
          ) : (
            <p className="mt-3 text-[11px] text-gray-500">Bấm vào một ngăn để xem đồ, đơn thuê và lỗi của ngăn đó.</p>
          )}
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
                  <li key={id} className="flex justify-between gap-2">
                    <span className="min-w-0 truncate">
                      {getItem(id)?.emoji} {getItem(id)?.name}
                    </span>
                    <span className="shrink-0 text-gray-500">{n} lượt</span>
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

      <section className="mt-4 rounded-2xl bg-white p-3 shadow-sm sm:p-4">
        <h2 className="font-semibold">Đơn thuê tại trạm ({stationOrders.length})</h2>
        <div className="-mx-3 mb-3 mt-2 flex gap-1 overflow-x-auto px-3 text-xs sm:mx-0 sm:flex-wrap sm:px-0">
          {(["all", "paid", "picked_up", "returned", "cancelled"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 ${
                filter === f ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600"
              }`}
            >
              {f === "all" ? "Tất cả" : STATUS_LABEL[f]}
            </button>
          ))}
        </div>
        {orders.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">Chưa có đơn nào. Khi khách thuê thử trong app, đơn sẽ hiện ở đây.</p>
        ) : (
          <>
            {/* Điện thoại: mỗi đơn một thẻ */}
            <ul className="space-y-2 sm:hidden">
              {orders.map((o) => (
                <li key={o.id} className="rounded-xl border border-slate-100 p-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{o.code}</p>
                    <OrderBadge order={o} now={now} />
                  </div>
                  <p className="mt-0.5">
                    {o.lines.map((l) => getItem(l.itemId)?.name).join(", ")}
                    <span className="text-gray-400"> · {o.days} ngày</span>
                  </p>
                  <p className="text-xs text-gray-500">
                    {owner.get(o.id)} · ngăn #{o.lines.map((l) => l.lockerId).join(", #")}
                  </p>
                  <p className="mt-1 flex justify-between text-xs text-gray-500">
                    <span>
                      Thuê <b className="text-slate-800">{formatVND(o.rentTotal)}</b> · cọc {formatVND(o.depositTotal)}
                    </span>
                    <span>{formatTime(o.createdAt)}</span>
                  </p>
                </li>
              ))}
            </ul>

            {/* Máy tính, máy tính bảng: bảng đầy đủ */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="text-xs text-gray-500">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Mã đơn</th>
                    <th className="py-2 pr-3 font-medium">Khách</th>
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
                      <td className="py-2 pr-3 text-gray-600">{owner.get(o.id)}</td>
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
                        <OrderBadge order={o} now={now} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function OrderBadge({ order, now }: { order: Order; now: number }) {
  return (
    <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${ORDER_STYLE[order.status]}`}>
      {isOverdue(order, now) ? "Quá hạn" : STATUS_LABEL[order.status]}
    </span>
  );
}

function Stat({
  label,
  value,
  tone,
  className = "",
}: {
  label: string;
  value: string | number;
  tone?: "amber" | "sky" | "red";
  className?: string;
}) {
  const color = tone === "amber" ? "text-amber-700" : tone === "sky" ? "text-sky-700" : tone === "red" ? "text-red-600" : "";
  return (
    <div className={`min-w-0 rounded-xl bg-white px-3 py-2 shadow-sm ${className}`}>
      <p className={`truncate text-lg font-bold ${color}`}>{value}</p>
      <p className="text-[11px] text-gray-500">{label}</p>
    </div>
  );
}

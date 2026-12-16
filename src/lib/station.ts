/**
 * Bước 5: tình trạng trạm tính từ các đơn thuê demo.
 * Dùng chung cho trang quản trị và trang quét QR trên từng ngăn tủ.
 */

import { getItem, type LockerSize } from "@/data/catalog";
import { activeOrders, orderStationId, type DemoState, type Order } from "@/lib/stores/demo-store";
import { initialLockers } from "@/data/lockers";
import { blockedLockers, readOps } from "@/lib/stores/ops-store";

export type SlotStatus = "stocked" | "waiting" | "out" | "blocked" | "empty";

export type StationSlot = {
  id: number;
  size: LockerSize;
  itemId: string | null;
  status: SlotStatus;
  order: Order | null;
  /** Lý do ngăn đang tạm ngừng (đang sửa đồ hoặc ngăn bị báo lỗi). */
  blockedReason: string | null;
};

export const SLOT_LABEL: Record<SlotStatus, string> = {
  stocked: "Có đồ sẵn",
  waiting: "Chờ khách lấy",
  out: "Đang cho thuê",
  blocked: "Tạm khoá",
  empty: "Trống",
};

/** Trạng thái từng ngăn: đồ còn trong tủ, đã thanh toán chờ lấy, hay đang ở nhà khách. */
export function stationSlots(s: DemoState, stationId: string = s.stationId): StationSlot[] {
  const byLocker = new Map<number, Order>();
  for (const o of activeOrders(s)) {
    if (orderStationId(o) !== stationId) continue;
    for (const l of o.lines) byLocker.set(l.lockerId, o);
  }

  const blocked = blockedLockers(readOps(), stationId);

  return initialLockers().map((l) => {
    const order = byLocker.get(l.id) ?? null;
    const blockedReason = blocked.get(l.id) ?? null;
    let status: SlotStatus = l.itemId ? "stocked" : "empty";
    if (order) status = order.status === "paid" ? "waiting" : "out";
    else if (blockedReason) status = "blocked";
    return { id: l.id, size: l.size, itemId: l.itemId, status, order, blockedReason };
  });
}

export function slotItemName(slot: StationSlot) {
  return slot.itemId ? (getItem(slot.itemId)?.name ?? "") : "";
}

export function isOverdue(o: Order, now: number) {
  return o.status === "picked_up" && o.dueAt !== null && o.dueAt < now;
}

/** Khoảng cách đường chim bay giữa hai điểm, đơn vị km. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatKm(km: number) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1).replace(".", ",")} km`;
}

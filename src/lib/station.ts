/**
 * Bước 5: tình trạng trạm tính từ các đơn thuê demo.
 * Dùng chung cho trang quản trị và trang quét QR trên từng ngăn tủ.
 */

import { getItem, type LockerSize } from "./catalog";
import { activeOrders, type DemoState, type Order } from "./demo-store";
import { initialLockers } from "./lockers";

export type SlotStatus = "stocked" | "waiting" | "out" | "empty";

export type StationSlot = {
  id: number;
  size: LockerSize;
  itemId: string | null;
  status: SlotStatus;
  order: Order | null;
};

export const SLOT_LABEL: Record<SlotStatus, string> = {
  stocked: "Có đồ sẵn",
  waiting: "Chờ khách lấy",
  out: "Đang cho thuê",
  empty: "Trống",
};

/** Trạng thái từng ngăn: đồ còn trong tủ, đã thanh toán chờ lấy, hay đang ở nhà khách. */
export function stationSlots(s: DemoState): StationSlot[] {
  const byLocker = new Map<number, Order>();
  for (const o of activeOrders(s)) for (const l of o.lines) byLocker.set(l.lockerId, o);

  return initialLockers().map((l) => {
    const order = byLocker.get(l.id) ?? null;
    let status: SlotStatus = l.itemId ? "stocked" : "empty";
    if (order) status = order.status === "paid" ? "waiting" : "out";
    return { id: l.id, size: l.size, itemId: l.itemId, status, order };
  });
}

export function slotItemName(slot: StationSlot) {
  return slot.itemId ? (getItem(slot.itemId)?.name ?? "") : "";
}

export function isOverdue(o: Order, now: number) {
  return o.status === "picked_up" && o.dueAt !== null && o.dueAt < now;
}

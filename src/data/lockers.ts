import { items, type LockerSize } from "@/data/catalog";

export const LOCKER_LAYOUT: Record<LockerSize, number> = { S: 10, M: 20, L: 10 };

export type LockerSlot = {
  id: number;
  size: LockerSize;
  status: "empty" | "stocked" | "reserved" | "maintenance";
  itemId: string | null;
};

/** Trạng thái ban đầu của trạm: xếp từng chiếc đồ vào ngăn trống đúng kích cỡ. */
export function initialLockers(): LockerSlot[] {
  const slots: LockerSlot[] = [];
  let id = 1;
  for (const size of ["S", "M", "L"] as const) {
    for (let n = 0; n < LOCKER_LAYOUT[size]; n++) {
      slots.push({ id: id++, size, status: "empty", itemId: null });
    }
  }
  for (const item of items) {
    for (let n = 0; n < item.stock; n++) {
      const slot = slots.find((s) => s.size === item.lockerSize && !s.itemId);
      if (!slot) throw new Error(`Không đủ ngăn cỡ ${item.lockerSize} cho ${item.name}`);
      slot.itemId = item.id;
      slot.status = "stocked";
    }
  }
  return slots;
}

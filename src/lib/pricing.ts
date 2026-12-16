import { combos, getItem, MEMBERSHIP, type Item } from "@/data/catalog";

/** Cách tính tiền một đơn thuê (giá thuê, ưu đãi, tiền cọc). Không phụ thuộc trình duyệt. */

export const MAX_DAYS = 7;

export type QuoteInput = {
  itemIds: string[];
  days: number;
  comboId: string | null;
  /** Đơn đầu tiên của người dùng: miễn tiền thuê ngày đầu. */
  firstFree: boolean;
  /** Đang là hội viên. */
  member: boolean;
  /** Số lượt thuê đồ phổ thông còn lại trong gói hội viên. */
  memberRentalsLeft: number;
};

export type QuoteLine = {
  item: Item;
  base: number; // giá gốc = giá/ngày × số ngày
  discount: number;
  price: number; // phải trả cho món này
  deposit: number;
  notes: string[];
};

export type Quote = {
  lines: QuoteLine[];
  days: number;
  subtotal: number;
  discountTotal: number;
  rentTotal: number;
  depositTotal: number;
  payTotal: number; // tiền thuê + tiền cọc
  memberRentalsUsed: number;
  usedFirstFree: boolean;
  perks: string[];
};

export function getCombo(id: string | null) {
  return id ? combos.find((c) => c.id === id) : undefined;
}

export function quote(input: QuoteInput): Quote {
  const days = Math.min(MAX_DAYS, Math.max(1, Math.round(input.days)));
  const combo = getCombo(input.comboId);
  let memberLeft = input.member ? input.memberRentalsLeft : 0;
  let memberRentalsUsed = 0;
  const perks = new Set<string>();

  const lines: QuoteLine[] = [];
  for (const id of input.itemIds) {
    const item = getItem(id);
    if (!item) continue;
    const base = item.pricePerDay * days;
    let remaining = base;
    const notes: string[] = [];

    if (combo) {
      const off = Math.round(base * combo.discount);
      remaining -= off;
      notes.push(`Combo -${combo.discount * 100}%`);
      perks.add(`${combo.name}: giảm ${combo.discount * 100}% tiền thuê`);
    }

    if (input.firstFree) {
      // Miễn tiền thuê ngày đầu cho đơn đầu tiên
      const firstDay = Math.round(remaining / days);
      remaining -= firstDay;
      notes.push("Miễn phí ngày đầu");
      perks.add("Lượt thuê đầu tiên: miễn tiền thuê ngày đầu");
    } else if (input.member) {
      if (item.tier === "pho-thong" && memberLeft > 0) {
        const oneDay = Math.round(remaining / days);
        remaining -= oneDay;
        memberLeft -= 1;
        memberRentalsUsed += 1;
        notes.push("Dùng 1 lượt hội viên");
        perks.add("Hội viên: dùng lượt thuê miễn phí cho đồ phổ thông");
      } else if (item.tier === "cao-cap") {
        const off = Math.round(remaining * MEMBERSHIP.premiumDiscount);
        remaining -= off;
        notes.push(`Hội viên -${MEMBERSHIP.premiumDiscount * 100}%`);
        perks.add(`Hội viên: giảm ${MEMBERSHIP.premiumDiscount * 100}% đồ cao cấp`);
      }
    }

    remaining = Math.max(0, remaining);
    lines.push({ item, base, discount: base - remaining, price: remaining, deposit: item.deposit, notes });
  }

  const subtotal = lines.reduce((s, l) => s + l.base, 0);
  const rentTotal = lines.reduce((s, l) => s + l.price, 0);
  const depositTotal = lines.reduce((s, l) => s + l.deposit, 0);

  return {
    lines,
    days,
    subtotal,
    discountTotal: subtotal - rentTotal,
    rentTotal,
    depositTotal,
    payTotal: rentTotal + depositTotal,
    memberRentalsUsed,
    usedFirstFree: input.firstFree && lines.length > 0,
    perks: [...perks],
  };
}

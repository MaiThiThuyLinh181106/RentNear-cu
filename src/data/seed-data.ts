/**
 * Số liệu mẫu 90 ngày cho trang quản trị: đơn thuê, hội viên, lượt hết đồ, sửa chữa ở 4 trạm.
 * Sinh ra bằng bộ số ngẫu nhiên cố định theo từng ngày, nên mỗi lần mở trang đều ra cùng một bộ số
 * (chỉ trượt theo ngày hiện tại). Không lưu vào trình duyệt.
 *
 * Giả định theo phần tài chính của tiểu luận: một trạm cụm ~3.000 hộ khi ổn định có khoảng 900 lượt
 * thuê đồ, ~120 hội viên và ~3 triệu bán chéo vật tư mỗi tháng. Khu đông hộ hơn thì nhiều đơn hơn.
 * Mỗi trạm có 2–3 chiếc cho mỗi ngăn (đồ dự phòng trong kho, nhân viên luân chuyển vào tủ), mỗi chiếc
 * chỉ cho một khách thuê một lúc (hết đồ thì ghi nhận "lượt hết đồ"). Lượng khách tăng dần qua 3 tháng;
 * đơn đông vào tối ngày thường và cuối tuần.
 */

import { combos, getItem, items, stations, type CategorySlug } from "@/data/catalog";
import { protectionFee } from "@/data/policy";
import type { OrderLine, OrderStatus, PayMethod, Photo } from "@/lib/stores/demo-store";
import { initialLockers } from "@/data/lockers";
import type { RepairIssue } from "@/lib/stores/ops-store";

export const SEED_DAYS = 90;
const DAY = 86_400_000;
const HOUR = 3_600_000;

export type BizOrder = {
  id: string;
  code: string;
  stationId: string;
  customerId: string;
  /** Tên khách (chỉ có ở đơn thật của tài khoản trên trình duyệt này). */
  customerName?: string;
  createdAt: number;
  pickedUpAt: number | null;
  dueAt: number | null;
  returnedAt: number | null;
  days: number;
  comboId: string | null;
  lines: OrderLine[];
  rentTotal: number;
  depositTotal: number;
  discountTotal: number;
  method: PayMethod;
  status: OrderStatus;
  returnPhoto: Photo;
  source: "seed" | "live";
  /** Gói bảo vệ khách mua kèm đơn. */
  protectionTotal?: number;
  /** Phí trễ đã trừ vào cọc (đơn thật). Đơn mẫu tính từ hạn trả và giờ trả. */
  lateFee?: number;
  /** Bồi thường hỏng, mất đã thu (gồm cả cọc bị giữ khi không trả đồ). */
  compensation?: number;
  /** Chỉ có ở đơn thật: tài khoản, số điện thoại, ảnh lúc nhận. */
  userId?: string;
  customerPhone?: string;
  pickupPhoto?: Photo;
};

export type BizMembership = { id: string; stationId: string; customerId: string; at: number; amount: number; method: PayMethod; source: "seed" | "live" };
export type Stockout = { stationId: string; itemId: string; at: number };
/** Bán chéo vật tư (than, gas mini, túi lọc bụi…) tại trạm. */
export type SupplySale = { stationId: string; at: number; amount: number; label: string };
export type SeedRepair = { id: string; stationId: string; lockerId: number; itemId: string; issue: RepairIssue; cost: number; openedAt: number; doneAt: number };

export type SeedDataset = {
  from: number;
  now: number;
  orders: BizOrder[];
  memberships: BizMembership[];
  stockouts: Stockout[];
  repairs: SeedRepair[];
  sales: SupplySale[];
  /** Lần bảo dưỡng gần nhất của từng chiếc đồ trước khi có thao tác của nhân viên (khoá trạm:ngăn). */
  lastService: Record<string, number>;
};

// ---------- Bộ số ngẫu nhiên cố định ----------

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function poisson(rand: () => number, lambda: number) {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand();
  } while (p > L);
  return k - 1;
}

function pickWeighted<T>(rand: () => number, entries: [T, number][]): T {
  const total = entries.reduce((n, [, w]) => n + w, 0);
  let r = rand() * total;
  for (const [v, w] of entries) {
    r -= w;
    if (r <= 0) return v;
  }
  return entries[entries.length - 1][0];
}

// ---------- Đặc điểm từng trạm ----------

/** Hệ số lượng đơn theo quy mô khu (số hộ). */
const STATION_FACTOR: Record<string, number> = { "b1-b6": 0.95, "royal-city": 1.12, "times-city": 1.14, "goldmark-city": 1.03 };

/** Số chiếc đồ cho mỗi ngăn tủ (gồm đồ dự phòng trong kho của trạm). */
const STOCK_COPIES: Record<string, number> = { "b1-b6": 3, "royal-city": 4, "times-city": 4, "goldmark-city": 3 };

export function stockCopies(stationId: string) {
  return STOCK_COPIES[stationId] ?? 2;
}

const SUPPLIES: [string, number][] = [
  ["Than hoa cho bếp nướng", 35_000],
  ["Bình gas mini", 30_000],
  ["Túi lọc máy hút bụi", 45_000],
  ["Nước giặt thảm", 55_000],
  ["Pin AA cho tay cầm", 25_000],
];

/** Mỗi khu chuộng một nhóm đồ khác nhau, để biểu đồ có điểm đáng chú ý. */
const CATEGORY_PREF: Record<string, Record<CategorySlug, number>> = {
  "b1-b6": { "nha-cua": 1.8, "da-ngoai": 0.8, "su-kien": 0.7, "giai-tri": 0.8, "am-thuc": 1.1 },
  "royal-city": { "nha-cua": 0.9, "da-ngoai": 1, "su-kien": 1.6, "giai-tri": 1.1, "am-thuc": 1 },
  "times-city": { "nha-cua": 0.8, "da-ngoai": 1.5, "su-kien": 1, "giai-tri": 1.5, "am-thuc": 1 },
  "goldmark-city": { "nha-cua": 1, "da-ngoai": 0.9, "su-kien": 0.8, "giai-tri": 1, "am-thuc": 1.7 },
};

/** Tỉ trọng đơn theo giờ đặt (0–23h), ngày thường và cuối tuần. */
const HOURS_WEEKDAY = [0, 0, 0, 0, 0, 0, 0.3, 0.8, 0.6, 0.4, 0.4, 0.6, 1, 0.7, 0.4, 0.4, 0.7, 1.4, 2.4, 2.8, 2.6, 1.6, 0.8, 0.2];
const HOURS_WEEKEND = [0, 0, 0, 0, 0, 0, 0.2, 1.2, 2, 2.2, 1.8, 1.3, 1, 0.8, 0.9, 1.3, 1.7, 1.9, 2, 1.8, 1.4, 0.9, 0.5, 0.2];
/** Hệ số theo thứ: Chủ nhật = 0 … Thứ bảy = 6. */
const WEEKDAY_FACTOR = [1.35, 0.8, 0.8, 0.85, 0.9, 1.15, 1.55];

const DAYS_DIST: [number, number][] = [
  [1, 0.5],
  [2, 0.3],
  [3, 0.13],
  [5, 0.05],
  [7, 0.02],
];

/** Đơn/ngày ở trạm có hệ số 1 (khoảng 3.000 hộ) khi đã chạy ổn định: ~900 lượt đồ/tháng như tiểu luận. */
const BASE_ORDERS_PER_DAY = 19;

function localDayStart(ts: number) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

let memo: { key: number; data: SeedDataset } | null = null;

/** Bộ số liệu mẫu tính tới thời điểm `now` (giữ nguyên trong cùng một giờ). */
export function getSeedData(now: number): SeedDataset {
  const key = Math.floor(now / HOUR);
  if (memo && memo.key === key) return memo.data;
  const data = generate(key * HOUR);
  memo = { key, data };
  return data;
}

function generate(now: number): SeedDataset {
  const today = localDayStart(now);
  const from = today - SEED_DAYS * DAY;
  const orders: BizOrder[] = [];
  const memberships: BizMembership[] = [];
  const stockouts: Stockout[] = [];
  const repairs: SeedRepair[] = [];
  const sales: SupplySale[] = [];
  const lastService: Record<string, number> = {};
  const lockers = initialLockers();

  stations.forEach((station, si) => {
    const factor = STATION_FACTOR[station.id] ?? 1;
    const pref = CATEGORY_PREF[station.id];
    const busyUntil = new Map<string, number>();
    const copies = stockCopies(station.id);
    const seenCustomers = new Set<string>();
    const pool = Math.round(station.households * 0.12);

    const itemWeights: [string, number][] = items.map((it) => [it.id, (it.popular ? 1.5 : 1) * pref[it.category] * (0.6 + 0.3 * it.stock)]);
    const comboWeights: [string, number][] = combos.map((c) => [c.id, c.id === "cam-trai" ? pref["da-ngoai"] : pref["giai-tri"]]);

    const unitRand = mulberry32(9001 + si * 131);
    for (const l of lockers) {
      if (l.itemId) lastService[`${station.id}:${l.id}`] = today - Math.round((4 + unitRand() * 72) * DAY);
    }

    for (let d = 0; d < SEED_DAYS; d++) {
      const dayStart = from + d * DAY;
      const dayNumber = Math.floor(dayStart / DAY);
      const rand = mulberry32(dayNumber * 7919 + si * 104729 + 17);
      const weekday = new Date(dayStart + 12 * HOUR).getDay();
      const weekend = weekday === 0 || weekday === 6;
      // Tháng đầu đã có khách từ đợt ra mắt, sau đó tăng dần
      const trend = 0.97 + 0.08 * (d / (SEED_DAYS - 1));
      const noise = 0.8 + rand() * 0.4;
      const lambda = BASE_ORDERS_PER_DAY * factor * WEEKDAY_FACTOR[weekday] * trend * noise;
      const count = poisson(rand, lambda);
      const hourWeights: [number, number][] = (weekend ? HOURS_WEEKEND : HOURS_WEEKDAY).map((w, h) => [h, w]);

      const times = Array.from({ length: count }, () => {
        const h = pickWeighted(rand, hourWeights);
        return dayStart + h * HOUR + Math.floor(rand() * 60) * 60_000;
      }).sort((a, b) => a - b);

      for (const createdAt of times) {
        if (createdAt > now - HOUR) continue;
        // Món trong đơn
        let comboId: string | null = null;
        let wanted: string[];
        const r = rand();
        if (r < 0.08) {
          comboId = pickWeighted(rand, comboWeights);
          wanted = [...combos.find((c) => c.id === comboId)!.itemIds];
        } else {
          wanted = [pickWeighted(rand, itemWeights)];
          if (r > 0.75) {
            const second = pickWeighted(rand, itemWeights);
            if (second !== wanted[0]) wanted.push(second);
          }
        }

        const days = pickWeighted(rand, DAYS_DIST);
        const cancelled = rand() < 0.03;
        const pickedUpAt = cancelled ? null : createdAt + Math.round((10 + rand() * 80) * 60_000);
        const dueAt = pickedUpAt === null ? null : pickedUpAt + days * DAY;
        const late = rand() < 0.07;
        let returnedAt = dueAt === null ? null : late ? dueAt + Math.round((2 + rand() * 28) * HOUR) : dueAt - Math.round(rand() * 5 * HOUR);

        // Xếp từng món vào một chiếc còn trống
        const lines: OrderLine[] = [];
        const units: string[] = [];
        for (const itemId of wanted) {
          const item = getItem(itemId)!;
          const free: { lockerId: number; unit: string }[] = [];
          for (const l of lockers) {
            if (l.itemId !== itemId || lines.some((x) => x.lockerId === l.id)) continue;
            for (let c = 0; c < copies; c++) {
              const unit = `${l.id}#${c}`;
              if ((busyUntil.get(unit) ?? 0) <= createdAt) free.push({ lockerId: l.id, unit });
            }
          }
          if (free.length === 0) {
            stockouts.push({ stationId: station.id, itemId, at: createdAt });
            continue;
          }
          const pick = free[Math.floor(rand() * free.length)];
          units.push(pick.unit);
          lines.push({ itemId, lockerId: pick.lockerId, price: item.pricePerDay * days, deposit: item.deposit });
        }
        if (lines.length === 0) continue;
        if (comboId && lines.length !== wanted.length) comboId = null;

        const customerId = `${station.id}-c${Math.floor(pool * Math.pow(rand(), 2.2))}`;
        const firstOrder = !seenCustomers.has(customerId);
        seenCustomers.add(customerId);

        let discountTotal = 0;
        for (const line of lines) {
          let price = line.price;
          if (comboId) price -= Math.round(price * 0.15);
          if (firstOrder) price -= Math.round(price / days);
          discountTotal += line.price - price;
          line.price = price;
        }

        // Còn ở nhà khách: có hạn trả nhưng chưa trả tới hiện tại
        let status: OrderStatus = cancelled ? "cancelled" : "returned";
        if (!cancelled && returnedAt !== null && returnedAt > now) {
          status = "picked_up";
          // Vài đơn quá hạn để danh sách "Cần xử lý" có việc
          returnedAt = null;
        }
        if (!cancelled) {
          const until = (returnedAt ?? Math.max(now, dueAt ?? now) + DAY) + HOUR;
          for (const unit of units) busyUntil.set(unit, until);
        }

        const methodR = rand();
        const method: PayMethod = methodR < 0.5 ? "zalopay" : methodR < 0.85 ? "momo" : "wallet";
        const code = "RN" + String(1000 + Math.floor(rand() * 9000));
        // Khoảng 35% đơn mua gói bảo vệ (chọn theo số thứ tự, không dùng bộ số ngẫu nhiên để giữ nguyên số liệu cũ)
        const protectedOrder = !cancelled && (orders.length * 37 + d * 11) % 100 < 35;

        orders.push({
          id: `seed-${station.id}-${d}-${orders.length}`,
          code,
          stationId: station.id,
          customerId,
          createdAt,
          pickedUpAt,
          dueAt,
          returnedAt,
          days,
          comboId,
          lines,
          rentTotal: lines.reduce((n, l) => n + l.price, 0),
          depositTotal: lines.reduce((n, l) => n + l.deposit, 0),
          discountTotal,
          method,
          status,
          returnPhoto: status === "returned" ? "sample" : null,
          source: "seed",
          protectionTotal: protectedOrder ? lines.reduce((n, l) => n + protectionFee(getItem(l.itemId)!), 0) : 0,
        });
      }

      // Hội viên mới hoặc gia hạn: tăng dần theo thời gian
      const memberLambda = 4 * factor * trend;
      const newMembers = poisson(rand, memberLambda);
      for (let m = 0; m < newMembers; m++) {
        const at = dayStart + Math.round((8 + rand() * 14) * HOUR);
        if (at > now) continue;
        memberships.push({
          id: `seed-m-${station.id}-${d}-${m}`,
          stationId: station.id,
          customerId: `${station.id}-c${Math.floor(pool * Math.pow(rand(), 2.2))}`,
          at,
          amount: 99_000,
          method: rand() < 0.6 ? "zalopay" : "momo",
          source: "seed",
        });
      }

      // Bán chéo vật tư: khoảng 3 triệu mỗi tháng ở trạm 3.000 hộ
      const saleCount = poisson(rand, 3 * factor * trend);
      for (let k = 0; k < saleCount; k++) {
        const at = dayStart + Math.round((8 + rand() * 14) * HOUR);
        if (at > now) continue;
        const [label, amount] = SUPPLIES[Math.floor(rand() * SUPPLIES.length)];
        sales.push({ stationId: station.id, at, amount, label });
      }

      // Sửa chữa lặt vặt: khoảng 4–5 lần mỗi tháng mỗi trạm
      if (rand() < 0.15) {
        const stocked = lockers.filter((l) => l.itemId);
        const slot = stocked[Math.floor(rand() * stocked.length)];
        const issue: RepairIssue = pickWeighted(rand, [
          ["broken", 0.35],
          ["missing_part", 0.35],
          ["dirty", 0.3],
        ]);
        const cost = issue === "broken" ? 150_000 + Math.round(rand() * 6) * 50_000 : issue === "missing_part" ? 60_000 + Math.round(rand() * 4) * 20_000 : 30_000;
        const openedAt = dayStart + Math.round((9 + rand() * 9) * HOUR);
        const doneAt = openedAt + Math.round((0.5 + rand() * 2) * DAY);
        if (doneAt < now) repairs.push({ id: `seed-r-${station.id}-${d}`, stationId: station.id, lockerId: slot.id, itemId: slot.itemId!, issue, cost, openedAt, doneAt });
      }
    }
  });

  orders.sort((a, b) => b.createdAt - a.createdAt);
  return { from, now, orders, memberships, stockouts, repairs, sales, lastService };
}

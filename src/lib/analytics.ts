/**
 * Số liệu kinh doanh cho trang quản trị: gộp số liệu mẫu 90 ngày với đơn thật trên trình duyệt này,
 * rồi tính doanh thu, chi phí, lợi nhuận, công suất đồ, giờ cao điểm và gợi ý tối ưu.
 *
 * Tiền cọc KHÔNG tính vào doanh thu (cọc được hoàn khi khách trả đồ), chỉ theo dõi riêng.
 */

import { categories, getItem, getStation, items, stations, type CategorySlug } from "@/data/catalog";
import { orderStationId, readAllAccounts, type PayMethod } from "@/lib/stores/demo-store";
import { allUsers } from "@/lib/stores/auth-store";
import { lateDays, lateFee, POLICY } from "@/data/policy";
import type { Repair } from "@/lib/stores/ops-store";
import { getSeedData, stockCopies, type BizMembership, type BizOrder, type SeedDataset, type Stockout, type SupplySale } from "@/data/seed-data";

const DAY = 86_400_000;
const HOUR = 3_600_000;

/** Giả định chi phí cho một trạm, lấy theo phần tài chính của tiểu luận RentNear. */
export const COSTS = {
  /** Chia sẻ doanh thu cho Ban quản lý chung cư thay cho tiền thuê mặt bằng. */
  revenueShare: 0.15,
  /** Phí cổng thanh toán ZaloPay/MoMo (ví RentNear không mất phí). */
  paymentFee: 0.011,
  /** Vệ sinh, khử khuẩn mỗi lượt đồ được trả. */
  cleaningPerRental: 8_000,
  /** Giá vốn vật tư bán kèm (than, gas, túi lọc…), tính theo phần trăm giá bán. */
  supplyCostRate: 0.6,
  /** Chi phí cố định mỗi trạm mỗi tháng. */
  monthly: {
    staff: 6_000_000, // nhân sự vận hành, luân chuyển đồ (phân bổ)
    lockerDepreciation: 2_800_000, // tủ ~170 triệu, khấu hao 5 năm
    itemDepreciation: 3_400_000, // đồ cho thuê ~82 triệu, khấu hao 2 năm
    serverPower: 1_200_000, // máy chủ, điện, internet cho tủ
  },
};

export const MONTHLY_FIXED = Object.values(COSTS.monthly).reduce((a, b) => a + b, 0);

export const FIXED_LABEL: Record<keyof typeof COSTS.monthly, string> = {
  staff: "Nhân sự vận hành",
  lockerDepreciation: "Khấu hao tủ",
  itemDepreciation: "Khấu hao đồ cho thuê",
  serverPower: "Máy chủ, điện, internet",
};

export type Dataset = SeedDataset & { liveOrders: number };

/** Gộp số liệu mẫu với đơn và gói hội viên thật của mọi tài khoản trên trình duyệt này. */
export function buildDataset(now: number, includeSeed: boolean): Dataset {
  const seed = getSeedData(now);
  const people = new Map(allUsers().map((u) => [u.id, u]));
  const live: BizOrder[] = [];
  const liveMembers: BizMembership[] = [];
  for (const { userId, state } of readAllAccounts()) {
    for (const o of state.orders) {
      live.push({
        id: o.id,
        code: o.code,
        stationId: orderStationId(o),
        customerId: `live-${userId}`,
        customerName: people.get(userId)?.name ?? "Khách dùng thử",
        customerPhone: people.get(userId)?.phone,
        userId,
        createdAt: o.createdAt,
        pickedUpAt: o.pickedUpAt,
        dueAt: o.dueAt,
        returnedAt: o.returnedAt,
        days: o.days,
        comboId: o.comboId,
        lines: o.lines,
        rentTotal: o.rentTotal,
        depositTotal: o.depositTotal,
        discountTotal: o.lines.reduce((n, l) => n + (getItem(l.itemId)?.pricePerDay ?? 0) * o.days - l.price, 0),
        method: o.method,
        status: o.status,
        returnPhoto: o.returnPhoto,
        pickupPhoto: o.pickupPhoto,
        source: "live",
        protectionTotal: o.protectionTotal ?? 0,
        lateFee: o.lateFee ?? 0,
        compensation:
          state.claims.filter((c) => c.orderId === o.id && c.paidAt !== null).reduce((n, c) => n + c.amount, 0) +
          (o.status === "lost" ? o.depositTotal : 0),
      });
    }
    for (const t of state.txs) {
      if (t.type !== "membership") continue;
      liveMembers.push({ id: t.id, stationId: state.stationId, customerId: `live-${userId}`, at: t.at, amount: -t.amount, method: t.method, source: "live" });
    }
  }
  const orders = [...live, ...(includeSeed ? seed.orders : [])].sort((a, b) => b.createdAt - a.createdAt);
  return {
    ...seed,
    orders,
    memberships: [...liveMembers, ...(includeSeed ? seed.memberships : [])],
    stockouts: includeSeed ? seed.stockouts : [],
    sales: includeSeed ? seed.sales : [],
    repairs: includeSeed ? seed.repairs : [],
    liveOrders: live.length,
  };
}

export type Filter = { from: number; to: number; stationId: string | null };

const inRange = (t: number, f: Filter) => t >= f.from && t < f.to;
const atStation = (id: string, f: Filter) => f.stationId === null || f.stationId === id;

/** Số giờ mỗi chiếc đồ ở nhà khách nằm trong khoảng thời gian đang xem. */
function rentedHours(o: BizOrder, f: Filter, now: number) {
  if (o.pickedUpAt === null) return 0;
  const end = o.returnedAt ?? now;
  return Math.max(0, Math.min(end, f.to) - Math.max(o.pickedUpAt, f.from)) / HOUR;
}

export type Money = {
  rent: number;
  membership: number;
  supplies: number;
  /** Gói bảo vệ bán kèm. */
  protection: number;
  /** Phí trễ hạn và bồi thường hỏng, mất đã thu. */
  penalties: number;
  revenue: number;
  share: number;
  fees: number;
  cleaning: number;
  supplyCost: number;
  fixed: number;
  repairs: number;
  /** Quỹ dự phòng bù đồ hỏng, mất không thu được. */
  reserve: number;
  cost: number;
  profit: number;
};

/** Phí trễ của một đơn: đơn thật lấy số đã trừ vào cọc, đơn mẫu tính theo hạn trả và giờ trả. */
export function orderLateFee(o: BizOrder) {
  if (o.source === "live") return o.lateFee ?? 0;
  if (o.status !== "returned") return 0;
  return lateFee(
    lateDays(o.dueAt, o.returnedAt),
    o.lines.map((l) => getItem(l.itemId)!).filter(Boolean),
    o.depositTotal,
  );
}

function money(orders: BizOrder[], members: BizMembership[], sales: SupplySale[], repairCost: number, stationDays: number): Money {
  const paid = orders.filter((o) => o.status !== "cancelled");
  const rent = paid.reduce((n, o) => n + o.rentTotal, 0);
  const membership = members.reduce((n, m) => n + m.amount, 0);
  const supplies = sales.reduce((n, x) => n + x.amount, 0);
  const supplyCost = Math.round(supplies * COSTS.supplyCostRate);
  const protection = paid.reduce((n, o) => n + (o.protectionTotal ?? 0), 0);
  const penalties = paid.reduce((n, o) => n + orderLateFee(o) + (o.compensation ?? 0), 0);
  const revenue = rent + membership + supplies + protection + penalties;
  const gateway = (m: PayMethod) => m !== "wallet";
  const fees = Math.round(
    (paid.filter((o) => gateway(o.method)).reduce((n, o) => n + o.rentTotal, 0) + members.filter((m) => gateway(m.method)).reduce((n, m) => n + m.amount, 0)) *
      COSTS.paymentFee,
  );
  const share = Math.round(revenue * COSTS.revenueShare);
  const cleaning = paid.filter((o) => o.returnedAt !== null).reduce((n, o) => n + o.lines.length, 0) * COSTS.cleaningPerRental;
  const fixed = Math.round((MONTHLY_FIXED / 30) * stationDays);
  const reserve = Math.round(revenue * POLICY.reserveRate);
  const cost = share + fees + cleaning + supplyCost + fixed + repairCost + reserve;
  return {
    rent,
    membership,
    supplies,
    protection,
    penalties,
    revenue,
    share,
    fees,
    cleaning,
    supplyCost,
    fixed,
    repairs: repairCost,
    reserve,
    cost,
    profit: revenue - cost,
  };
}

export type ItemStat = {
  itemId: string;
  rentals: number;
  revenue: number;
  utilization: number;
  stockouts: number;
  units: number;
};

export type StationStat = {
  stationId: string;
  money: Money;
  orders: number;
  rentals: number;
  utilization: number;
  per100: number;
  customers: number;
};

export type Insight = { tone: "good" | "warn" | "idea"; title: string; text: string };

export type Stats = {
  money: Money;
  prev: Money | null;
  orders: number;
  prevOrders: number | null;
  rentals: number;
  cancelled: number;
  customers: number;
  repeatRate: number;
  avgOrder: number;
  utilization: number;
  lateRate: number;
  deposits: { collected: number; refunded: number; held: number };
  members: number;
  series: { label: string; revenue: number; cost: number; profit: number }[];
  /** Doanh thu, lợi nhuận từng trạm theo mốc thời gian (1, 3 hoặc 7 ngày) cho biểu đồ đường. */
  stationSeries: { labels: string[]; byStation: { stationId: string; revenue: number[]; profit: number[] }[] };
  byStation: StationStat[];
  byItem: ItemStat[];
  byCategory: { slug: CategorySlug; revenue: number; rentals: number }[];
  byMethod: { method: PayMethod; amount: number }[];
  heat: number[][];
  overdue: BizOrder[];
  insights: Insight[];
  repairList: { at: number; stationId: string; itemId: string; cost: number; label: string }[];
};

/** Khung giờ của bản đồ nhiệt giờ cao điểm. */
export const HEAT_BLOCKS = [6, 8, 10, 12, 14, 16, 18, 20, 22];
/** Thứ hai đứng đầu. */
export const HEAT_DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export function computeStats(data: Dataset, f: Filter, now: number, opsRepairs: Repair[]): Stats {
  const stationIds = f.stationId ? [f.stationId] : stations.map((s) => s.id);
  const days = Math.max(1, Math.round((f.to - f.from) / DAY));
  const orders = data.orders.filter((o) => atStation(o.stationId, f) && inRange(o.createdAt, f));
  const paid = orders.filter((o) => o.status !== "cancelled");
  const members = data.memberships.filter((m) => atStation(m.stationId, f) && inRange(m.at, f));
  const sales = data.sales.filter((x) => atStation(x.stationId, f) && inRange(x.at, f));

  const repairsInRange = [
    ...data.repairs.filter((r) => atStation(r.stationId, f) && inRange(r.doneAt, f)).map((r) => ({ at: r.doneAt, stationId: r.stationId, itemId: r.itemId, cost: r.cost, issue: r.issue })),
    ...opsRepairs.filter((r) => r.doneAt !== null && atStation(r.stationId, f) && inRange(r.doneAt, f)).map((r) => ({ at: r.doneAt!, stationId: r.stationId, itemId: r.itemId, cost: r.cost, issue: r.issue })),
  ];
  const repairCost = repairsInRange.reduce((n, r) => n + r.cost, 0);
  const m = money(orders, members, sales, repairCost, days * stationIds.length);

  // Kỳ trước cùng độ dài để so sánh
  let prev: Money | null = null;
  let prevOrders: number | null = null;
  const pf: Filter = { ...f, from: f.from - (f.to - f.from), to: f.from };
  if (pf.from >= data.from) {
    const po = data.orders.filter((o) => atStation(o.stationId, pf) && inRange(o.createdAt, pf));
    const pm = data.memberships.filter((x) => atStation(x.stationId, pf) && inRange(x.at, pf));
    const pr = data.repairs.filter((r) => atStation(r.stationId, pf) && inRange(r.doneAt, pf)).reduce((n, r) => n + r.cost, 0);
    const ps = data.sales.filter((x) => atStation(x.stationId, pf) && inRange(x.at, pf));
    prev = money(po, pm, ps, pr, days * stationIds.length);
    prevOrders = po.filter((o) => o.status !== "cancelled").length;
  }

  const rentals = paid.reduce((n, o) => n + o.lines.length, 0);
  const custCount = new Map<string, number>();
  for (const o of paid) custCount.set(o.customerId, (custCount.get(o.customerId) ?? 0) + 1);
  const repeat = [...custCount.values()].filter((n) => n > 1).length;

  const unitsAt = (id: string) => items.reduce((n, i) => n + i.stock, 0) * stockCopies(id);
  const totalUnits = stationIds.reduce((n, id) => n + unitsAt(id), 0);
  const periodHours = (f.to - f.from) / HOUR;
  const allInWindow = data.orders.filter((o) => atStation(o.stationId, f) && o.status !== "cancelled");
  const rentedTotal = allInWindow.reduce((n, o) => n + rentedHours(o, f, now) * o.lines.length, 0);

  const returned = paid.filter((o) => o.returnedAt !== null && o.dueAt !== null);
  const late = returned.filter((o) => o.returnedAt! > o.dueAt!).length;

  // Tiền cọc
  const collected = paid.reduce((n, o) => n + o.depositTotal, 0);
  const refunded = data.orders
    .filter((o) => atStation(o.stationId, f) && o.returnedAt !== null && inRange(o.returnedAt, f))
    .reduce((n, o) => n + o.depositTotal - orderLateFee(o), 0);
  const held = data.orders
    .filter((o) => atStation(o.stationId, f) && (o.status === "paid" || o.status === "picked_up"))
    .reduce((n, o) => n + o.depositTotal, 0);

  // Chuỗi theo ngày (≤ 31 ngày) hoặc theo tuần
  const bucket = days <= 31 ? DAY : 7 * DAY;
  const series: Stats["series"] = [];
  for (let start = f.from; start < f.to; start += bucket) {
    const bf: Filter = { ...f, from: start, to: Math.min(f.to, start + bucket) };
    const bd = (bf.to - bf.from) / DAY;
    const bo = orders.filter((o) => inRange(o.createdAt, bf));
    const bm = members.filter((x) => inRange(x.at, bf));
    const br = repairsInRange.filter((r) => inRange(r.at, bf)).reduce((n, r) => n + r.cost, 0);
    const bs = sales.filter((x) => inRange(x.at, bf));
    const mm = money(bo, bm, bs, br, bd * stationIds.length);
    const d = new Date(start);
    series.push({ label: `${d.getDate()}/${d.getMonth() + 1}`, revenue: mm.revenue, cost: mm.cost, profit: mm.profit });
  }

  const sBucket = days <= 7 ? DAY : days <= 31 ? 3 * DAY : 7 * DAY;
  const stationSeries: Stats["stationSeries"] = { labels: [], byStation: stationIds.map((id) => ({ stationId: id, revenue: [], profit: [] })) };
  for (let start = f.from; start < f.to; start += sBucket) {
    const bf: Filter = { ...f, from: start, to: Math.min(f.to, start + sBucket) };
    const bd = (bf.to - bf.from) / DAY;
    const d = new Date(start);
    stationSeries.labels.push(`${d.getDate()}/${d.getMonth() + 1}`);
    for (const row of stationSeries.byStation) {
      const id = row.stationId;
      const mm = money(
        orders.filter((o) => o.stationId === id && inRange(o.createdAt, bf)),
        members.filter((x) => x.stationId === id && inRange(x.at, bf)),
        sales.filter((x) => x.stationId === id && inRange(x.at, bf)),
        repairsInRange.filter((r) => r.stationId === id && inRange(r.at, bf)).reduce((n, r) => n + r.cost, 0),
        bd,
      );
      row.revenue.push(mm.revenue);
      row.profit.push(mm.profit);
    }
  }

  const byStation: StationStat[] = stationIds.map((id) => {
    const sf: Filter = { ...f, stationId: id };
    const so = orders.filter((o) => o.stationId === id);
    const sm = members.filter((x) => x.stationId === id);
    const sr = repairsInRange.filter((r) => r.stationId === id).reduce((n, r) => n + r.cost, 0);
    const sRentals = so.filter((o) => o.status !== "cancelled").reduce((n, o) => n + o.lines.length, 0);
    const sRented = data.orders.filter((o) => o.stationId === id && o.status !== "cancelled").reduce((n, o) => n + rentedHours(o, sf, now) * o.lines.length, 0);
    return {
      stationId: id,
      money: money(so, sm, sales.filter((x) => x.stationId === id), sr, days),
      orders: so.filter((o) => o.status !== "cancelled").length,
      rentals: sRentals,
      utilization: sRented / (unitsAt(id) * periodHours),
      per100: (sRentals / getStation(id).households) * 100 * (30 / days),
      customers: new Set(so.map((o) => o.customerId)).size,
    };
  });

  const stockouts = data.stockouts.filter((s) => atStation(s.stationId, f) && inRange(s.at, f));
  const byItem: ItemStat[] = items.map((it) => {
    let n = 0;
    let rev = 0;
    for (const o of paid)
      for (const l of o.lines)
        if (l.itemId === it.id) {
          n++;
          rev += l.price;
        }
    const hours = allInWindow.reduce((h, o) => h + rentedHours(o, f, now) * o.lines.filter((l) => l.itemId === it.id).length, 0);
    const units = stationIds.reduce((n, id) => n + it.stock * stockCopies(id), 0);
    return { itemId: it.id, rentals: n, revenue: rev, utilization: hours / (units * periodHours), stockouts: stockouts.filter((s) => s.itemId === it.id).length, units };
  });

  const byCategory = categories.map((c) => {
    const its = byItem.filter((x) => getItem(x.itemId)?.category === c.slug);
    return { slug: c.slug, revenue: its.reduce((n, x) => n + x.revenue, 0), rentals: its.reduce((n, x) => n + x.rentals, 0) };
  });

  const methods: PayMethod[] = ["zalopay", "momo", "wallet"];
  const byMethod = methods.map((method) => ({
    method,
    amount: paid.filter((o) => o.method === method).reduce((n, o) => n + o.rentTotal, 0) + members.filter((x) => x.method === method).reduce((n, x) => n + x.amount, 0),
  }));

  const heat = HEAT_DAYS.map(() => HEAT_BLOCKS.map(() => 0));
  for (const o of paid) {
    const d = new Date(o.createdAt);
    const row = (d.getDay() + 6) % 7;
    const col = HEAT_BLOCKS.findIndex((h, i) => d.getHours() >= h && d.getHours() < (HEAT_BLOCKS[i + 1] ?? 24));
    if (col >= 0) heat[row][col]++;
  }

  const overdue = data.orders
    .filter((o) => atStation(o.stationId, f) && o.status === "picked_up" && o.dueAt !== null && o.dueAt < now)
    .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0));

  const stats: Stats = {
    money: m,
    prev,
    orders: paid.length,
    prevOrders,
    rentals,
    cancelled: orders.length - paid.length,
    customers: custCount.size,
    repeatRate: custCount.size ? repeat / custCount.size : 0,
    avgOrder: paid.length ? m.rent / paid.length : 0,
    utilization: rentedTotal / (totalUnits * periodHours),
    lateRate: returned.length ? late / returned.length : 0,
    deposits: { collected, refunded, held },
    members: members.length,
    series,
    stationSeries,
    byStation,
    byItem,
    byCategory,
    byMethod,
    heat,
    overdue,
    insights: [],
    repairList: repairsInRange
      .sort((a, b) => b.at - a.at)
      .map((r) => ({ at: r.at, stationId: r.stationId, itemId: r.itemId, cost: r.cost, label: r.issue })),
  };
  stats.insights = buildInsights(stats, data, f, days);
  return stats;
}

function vnd(n: number) {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(".", ",")} triệu`;
  return `${Math.round(n / 1000)} nghìn`;
}

/** Gợi ý tối ưu lợi nhuận dựa trên số liệu kỳ đang xem. */
function buildInsights(s: Stats, data: Dataset, f: Filter, days: number): Insight[] {
  const out: Insight[] = [];

  // 1. Món hay hết đồ nhất: nên thêm chiếc
  const so = data.stockouts.filter((x) => atStation(x.stationId, f) && inRange(x.at, f));
  const byPair = new Map<string, Stockout[]>();
  for (const x of so) {
    const k = `${x.stationId}|${x.itemId}`;
    byPair.set(k, [...(byPair.get(k) ?? []), x]);
  }
  const worst = [...byPair.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  if (worst && worst[1].length >= 3) {
    const [stationId, itemId] = worst[0].split("|");
    const item = getItem(itemId)!;
    const lost = worst[1].length * item.pricePerDay * 1.7;
    out.push({
      tone: "warn",
      title: `Thêm 1 ${item.name[0].toLowerCase() + item.name.slice(1)} ở ${getStation(stationId).name}`,
      text: `${worst[1].length} lượt khách muốn thuê nhưng hết đồ trong ${days} ngày, mất khoảng ${vnd(lost)} doanh thu. Một chiếc mới giá ${vnd(item.retailPrice)}.`,
    });
  }

  // 2. Món ít người thuê: luân chuyển hoặc khuyến mãi
  const idle = s.byItem.filter((x) => x.units >= 2 && x.rentals > 0).sort((a, b) => a.utilization - b.utilization)[0];
  if (idle && idle.utilization < 0.25) {
    const item = getItem(idle.itemId)!;
    out.push({
      tone: "idea",
      title: `${item.name} đang nằm tủ nhiều`,
      text: `Chỉ được dùng ${Math.round(idle.utilization * 100)}% thời gian. Có thể chuyển bớt sang trạm thiếu đồ, hoặc đưa vào combo cuối tuần để tăng lượt thuê.`,
    });
  }

  // 3. Giờ cao điểm
  let best = { r: 0, c: 0, n: -1 };
  s.heat.forEach((row, r) => row.forEach((n, c) => n > best.n && (best = { r, c, n })));
  if (best.n > 0) {
    const h = HEAT_BLOCKS[best.c];
    out.push({
      tone: "idea",
      title: `Cao điểm: ${HEAT_DAYS[best.r] === "CN" ? "Chủ nhật" : "Thứ " + HEAT_DAYS[best.r].slice(1)}, ${h}h–${h + 2}h`,
      text: `Nên luân chuyển và vệ sinh đồ trước ${h}h để tủ đầy đồ đúng lúc nhiều người đặt nhất.`,
    });
  }

  // 4. Trạm lãi thấp nhất
  if (s.byStation.length > 1) {
    const low = [...s.byStation].sort((a, b) => a.money.profit / Math.max(1, a.money.revenue) - b.money.profit / Math.max(1, b.money.revenue))[0];
    const st = getStation(low.stationId);
    out.push({
      tone: "warn",
      title: `${st.name} có biên lợi nhuận thấp nhất`,
      text: `Doanh thu ${vnd(low.money.revenue)} trong ${days} ngày, còn lãi ${vnd(low.money.profit)} sau chi phí cố định ${vnd(low.money.fixed)}. Khu có ${st.households.toLocaleString("vi-VN")} hộ, nên cần tăng lượt thuê mỗi hộ: đẩy gói Hội viên và quảng bá trong nhóm Zalo cư dân.`,
    });
  }

  // 5. Xu hướng
  if (s.prev && s.prev.revenue > 0) {
    const g = (s.money.revenue - s.prev.revenue) / s.prev.revenue;
    out.push({
      tone: g >= 0 ? "good" : "warn",
      title: g >= 0 ? `Doanh thu tăng ${Math.round(g * 100)}% so với kỳ trước` : `Doanh thu giảm ${Math.round(-g * 100)}% so với kỳ trước`,
      text: `Lợi nhuận kỳ này ${vnd(s.money.profit)}, kỳ trước ${vnd(s.prev.profit)}. Hội viên đóng góp ${Math.round((s.money.membership / Math.max(1, s.money.revenue)) * 100)}% doanh thu.`,
    });
  }

  return out;
}

export type MonthBlock = { label: string; from: number; to: number; byStation: { stationId: string; money: Money; orders: number }[] };

/**
 * Doanh thu, lợi nhuận từng trạm theo từng tháng vận hành (3 khối 30 ngày tính ngược từ hôm nay),
 * dùng cho biểu đồ cột so sánh các trạm qua từng tháng.
 */
export function monthlyByStation(data: Dataset, now: number, opsRepairs: Repair[]): MonthBlock[] {
  const blocks: MonthBlock[] = [];
  const end = data.from + 90 * DAY;
  for (let k = 0; k < 3; k++) {
    const from = data.from + k * 30 * DAY;
    const to = k === 2 ? Math.max(end, now) : from + 30 * DAY;
    const byStation = stations.map((st) => {
      const f: Filter = { from, to, stationId: st.id };
      const orders = data.orders.filter((o) => o.stationId === st.id && inRange(o.createdAt, f));
      const members = data.memberships.filter((x) => x.stationId === st.id && inRange(x.at, f));
      const sales = data.sales.filter((x) => x.stationId === st.id && inRange(x.at, f));
      const rep =
        data.repairs.filter((r) => r.stationId === st.id && inRange(r.doneAt, f)).reduce((n, r) => n + r.cost, 0) +
        opsRepairs.filter((r) => r.doneAt !== null && r.stationId === st.id && inRange(r.doneAt, f)).reduce((n, r) => n + r.cost, 0);
      return { stationId: st.id, money: money(orders, members, sales, rep, 30), orders: orders.filter((o) => o.status !== "cancelled").length };
    });
    blocks.push({ label: `Tháng ${k + 1}`, from, to, byStation });
  }
  return blocks;
}

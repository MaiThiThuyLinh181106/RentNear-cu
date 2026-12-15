/**
 * Trạng thái demo của từng tài khoản, lưu ngay trên trình duyệt (localStorage).
 * Mỗi tài khoản có ví tiền ảo, đơn thuê và gói hội viên riêng, nên nhiều người
 * thử cùng lúc không ảnh hưởng nhau và không cần máy chủ hay database.
 */

import { useSyncExternalStore } from "react";
import { getItem, getStation, MEMBERSHIP, stations } from "./catalog";
import { currentUserId, subscribeAuth } from "./auth-store";
import { initialLockers } from "./lockers";
import { blockedLockers, readOps } from "./ops-store";
import { quote, type Quote } from "./pricing";

export type PayMethod = "zalopay" | "momo" | "wallet";
export type OrderStatus = "paid" | "picked_up" | "returned" | "cancelled";
/** Ảnh tình trạng đồ: ảnh chụp thật (data URL) hoặc "sample" khi người dùng bỏ qua. */
export type Photo = string | "sample" | null;

export type OrderLine = { itemId: string; lockerId: number; price: number; deposit: number };

export type Order = {
  id: string;
  /** Trạm nơi đặt đơn. Đơn cũ không có trường này thuộc trạm đầu tiên. */
  stationId?: string;
  code: string;
  createdAt: number;
  days: number;
  comboId: string | null;
  lines: OrderLine[];
  rentTotal: number;
  depositTotal: number;
  method: PayMethod;
  perks: string[];
  status: OrderStatus;
  pickedUpAt: number | null;
  dueAt: number | null;
  returnedAt: number | null;
  pickupPhoto: Photo;
  returnPhoto: Photo;
};

export type TxType = "topup" | "payment" | "deposit_hold" | "deposit_refund" | "membership" | "refund";

export type Tx = {
  id: string;
  at: number;
  type: TxType;
  amount: number; // âm = trả ra, dương = nhận về
  method: PayMethod;
  note: string;
};

export type Draft = { itemIds: string[]; days: number; comboId: string | null };

export type DemoState = {
  version: 1;
  wallet: number; // số dư Ví RentNear (tiền ảo)
  freeFirstUsed: boolean;
  memberUntil: number | null;
  memberRentalsLeft: number;
  orders: Order[];
  txs: Tx[];
  draft: Draft | null;
  seenIntro: boolean;
  /** Trạm người dùng đang chọn (gần nhà nhất). */
  stationId: string;
};

export const START_BALANCE = 2_000_000;
const KEY_PREFIX = "rentnear-demo-v1:";

/** Khoá lưu dữ liệu demo của tài khoản đang đăng nhập. */
function storageKey() {
  return KEY_PREFIX + (currentUserId() ?? "guest");
}

export const METHOD_LABEL: Record<PayMethod, string> = {
  zalopay: "ZaloPay",
  momo: "MoMo",
  wallet: "Ví RentNear",
};

function initialState(): DemoState {
  return {
    version: 1,
    wallet: START_BALANCE,
    freeFirstUsed: false,
    memberUntil: null,
    memberRentalsLeft: 0,
    orders: [],
    txs: [],
    draft: null,
    seenIntro: false,
    stationId: stations[0].id,
  };
}

const SERVER_STATE = initialState();
let cache: DemoState | null = null;
let cacheKey: string | null = null;
const listeners = new Set<() => void>();

function parse(raw: string | null): DemoState {
  return raw ? { ...initialState(), ...(JSON.parse(raw) as Partial<DemoState>) } : initialState();
}

function read(): DemoState {
  const key = storageKey();
  if (cache && cacheKey === key) return cache;
  cacheKey = key;
  try {
    cache = parse(window.localStorage.getItem(key));
  } catch {
    cache = initialState();
  }
  return cache;
}

/** Dữ liệu demo của mọi tài khoản trên trình duyệt này (cho trang quản trị). */
export function readAllAccounts(): { userId: string; state: DemoState }[] {
  const out: { userId: string; state: DemoState }[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key?.startsWith(KEY_PREFIX)) continue;
      out.push({ userId: key.slice(KEY_PREFIX.length), state: parse(window.localStorage.getItem(key)) });
    }
  } catch {
    // Bỏ qua.
  }
  return out;
}

function persist(state: DemoState) {
  const KEY = storageKey();
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Bộ nhớ đầy (thường do ảnh): bỏ ảnh của các đơn đã xong rồi lưu lại.
    try {
      const slim: DemoState = {
        ...state,
        orders: state.orders.map((o) =>
          o.status === "returned" || o.status === "cancelled" ? { ...o, pickupPhoto: null, returnPhoto: null } : o,
        ),
      };
      window.localStorage.setItem(KEY, JSON.stringify(slim));
    } catch {
      // Bỏ qua: trạng thái vẫn còn trong bộ nhớ cho tới khi tải lại trang.
    }
  }
}

function setState(next: DemoState) {
  cache = next;
  persist(next);
  listeners.forEach((l) => l());
}

export function update(fn: (s: DemoState) => DemoState) {
  setState(fn(read()));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === storageKey()) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  // Đổi tài khoản thì đọc lại dữ liệu của tài khoản mới.
  const unsubAuth = subscribeAuth(listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    unsubAuth();
  };
}

/** Đọc trạng thái demo. Lúc dựng trang trên máy chủ trả về trạng thái mặc định. */
export function useDemo(): DemoState {
  return useSyncExternalStore(subscribe, read, () => SERVER_STATE);
}

const noopSubscribe = () => () => {};
/** true sau khi trang đã chạy trên trình duyệt (đã đọc được localStorage). */
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

// ---------- Tiện ích ----------

function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function orderCode() {
  return "RN" + Math.floor(1000 + Math.random() * 9000);
}

export function isMember(s: DemoState, now: number) {
  return s.memberUntil !== null && s.memberUntil > now;
}

export function activeOrders(s: DemoState) {
  return s.orders.filter((o) => o.status === "paid" || o.status === "picked_up");
}

export function orderStationId(o: Order) {
  return o.stationId ?? stations[0].id;
}

/** Trạm người dùng đang chọn. */
export function currentStation(s: DemoState) {
  return getStation(s.stationId);
}

export function setStation(stationId: string) {
  update((s) => ({ ...s, stationId: getStation(stationId).id }));
}

/** Số chiếc còn có thể thuê tại một trạm (mặc định trạm đang chọn), theo các đơn của chính người xem. */
export function available(s: DemoState, itemId: string, stationId: string = s.stationId) {
  const item = getItem(itemId);
  if (!item) return 0;
  const busyLockers = new Set(
    activeOrders(s)
      .filter((o) => orderStationId(o) === stationId)
      .flatMap((o) => o.lines.map((l) => l.lockerId)),
  );
  const blocked = blockedLockers(readOps(), stationId);
  return initialLockers().filter((l) => l.itemId === itemId && !busyLockers.has(l.id) && !blocked.has(l.id)).length;
}

export function heldDeposit(s: DemoState) {
  return activeOrders(s).reduce((n, o) => n + o.depositTotal, 0);
}

export function quoteFor(s: DemoState, draft: Draft, now: number): Quote {
  return quote({
    itemIds: draft.itemIds,
    days: draft.days,
    comboId: draft.comboId,
    firstFree: !s.freeFirstUsed,
    member: isMember(s, now),
    memberRentalsLeft: s.memberRentalsLeft,
  });
}

// ---------- Hành động ----------

export function setDraft(draft: Draft) {
  update((s) => ({ ...s, draft }));
}

export function markIntroSeen() {
  update((s) => ({ ...s, seenIntro: true }));
}

/** Mở lại màn hướng dẫn cho người mới (từ trang Tài khoản). */
export function showIntroAgain() {
  update((s) => ({ ...s, seenIntro: false }));
}

export type PayResult = { ok: true; order: Order } | { ok: false; error: string };

/** Thanh toán bản nháp đơn thuê (giả lập) và tạo đơn, xếp đồ vào ngăn tủ. */
export function checkout(method: PayMethod): PayResult {
  const s = read();
  const draft = s.draft;
  if (!draft || draft.itemIds.length === 0) return { ok: false, error: "Chưa có món đồ nào trong đơn." };

  const now = Date.now();
  const q = quoteFor(s, draft, now);

  for (const id of draft.itemIds) {
    const need = draft.itemIds.filter((x) => x === id).length;
    if (available(s, id) < need) return { ok: false, error: `${getItem(id)?.name ?? "Món đồ"} vừa hết tại trạm.` };
  }
  if (method === "wallet" && s.wallet < q.payTotal) {
    return { ok: false, error: "Số dư Ví RentNear không đủ. Hãy nạp thêm tiền ảo hoặc chọn ZaloPay/MoMo." };
  }

  // Chọn ngăn tủ đang chứa món đồ và chưa thuộc đơn nào đang hoạt động
  const busyLockers = new Set(
    activeOrders(s)
      .filter((o) => orderStationId(o) === s.stationId)
      .flatMap((o) => o.lines.map((l) => l.lockerId)),
  );
  const blocked = blockedLockers(readOps(), s.stationId);
  const lockers = initialLockers();
  const lines: OrderLine[] = [];
  for (const line of q.lines) {
    const slot = lockers.find((l) => l.itemId === line.item.id && !busyLockers.has(l.id) && !blocked.has(l.id));
    if (!slot) return { ok: false, error: `${line.item.name} vừa hết tại trạm.` };
    busyLockers.add(slot.id);
    lines.push({ itemId: line.item.id, lockerId: slot.id, price: line.price, deposit: line.deposit });
  }

  const order: Order = {
    id: uid(),
    stationId: s.stationId,
    code: orderCode(),
    createdAt: now,
    days: q.days,
    comboId: draft.comboId,
    lines,
    rentTotal: q.rentTotal,
    depositTotal: q.depositTotal,
    method,
    perks: q.perks,
    status: "paid",
    pickedUpAt: null,
    dueAt: null,
    returnedAt: null,
    pickupPhoto: null,
    returnPhoto: null,
  };

  const names = lines.map((l) => getItem(l.itemId)?.name).join(", ");
  const txs: Tx[] = [
    { id: uid(), at: now, type: "payment", amount: -q.rentTotal, method, note: `Tiền thuê ${q.days} ngày · ${names}` },
    { id: uid(), at: now, type: "deposit_hold", amount: -q.depositTotal, method, note: `Tạm giữ cọc · đơn ${order.code}` },
  ];

  setState({
    ...s,
    wallet: method === "wallet" ? s.wallet - q.payTotal : s.wallet,
    freeFirstUsed: s.freeFirstUsed || q.usedFirstFree,
    memberRentalsLeft: s.memberRentalsLeft - q.memberRentalsUsed,
    orders: [order, ...s.orders],
    txs: [...txs.reverse(), ...s.txs],
    draft: null,
  });
  return { ok: true, order };
}

export function cancelOrder(orderId: string) {
  update((s) => {
    const o = s.orders.find((x) => x.id === orderId);
    if (!o || o.status !== "paid") return s;
    const now = Date.now();
    const refund = o.rentTotal + o.depositTotal;
    return {
      ...s,
      wallet: o.method === "wallet" ? s.wallet + refund : s.wallet,
      orders: s.orders.map((x) => (x.id === orderId ? { ...x, status: "cancelled" as const } : x)),
      txs: [
        { id: uid(), at: now, type: "refund", amount: refund, method: o.method, note: `Hủy đơn ${o.code}, hoàn tiền thuê và cọc` },
        ...s.txs,
      ],
    };
  });
}

export function confirmPickup(orderId: string, photo: Photo) {
  update((s) => {
    const now = Date.now();
    return {
      ...s,
      orders: s.orders.map((o) =>
        o.id === orderId && o.status === "paid"
          ? { ...o, status: "picked_up" as const, pickedUpAt: now, dueAt: now + o.days * 86_400_000, pickupPhoto: photo }
          : o,
      ),
    };
  });
}

export function confirmReturn(orderId: string, photo: Photo) {
  update((s) => {
    const o = s.orders.find((x) => x.id === orderId);
    if (!o || o.status !== "picked_up") return s;
    const now = Date.now();
    return {
      ...s,
      wallet: o.method === "wallet" ? s.wallet + o.depositTotal : s.wallet,
      orders: s.orders.map((x) =>
        x.id === orderId ? { ...x, status: "returned" as const, returnedAt: now, returnPhoto: photo } : x,
      ),
      txs: [
        {
          id: uid(),
          at: now,
          type: "deposit_refund",
          amount: o.depositTotal,
          method: o.method,
          note: `Hoàn cọc tự động · đơn ${o.code}`,
        },
        ...s.txs,
      ],
    };
  });
}

export function topUp(amount: number) {
  update((s) => ({
    ...s,
    wallet: s.wallet + amount,
    txs: [{ id: uid(), at: Date.now(), type: "topup", amount, method: "wallet", note: "Nạp tiền ảo (demo)" }, ...s.txs],
  }));
}

export function buyMembership(method: PayMethod): { ok: boolean; error?: string } {
  const s = read();
  const now = Date.now();
  if (method === "wallet" && s.wallet < MEMBERSHIP.price) return { ok: false, error: "Số dư Ví RentNear không đủ." };
  const base = isMember(s, now) && s.memberUntil ? s.memberUntil : now;
  setState({
    ...s,
    wallet: method === "wallet" ? s.wallet - MEMBERSHIP.price : s.wallet,
    memberUntil: base + 30 * 86_400_000,
    memberRentalsLeft: s.memberRentalsLeft + MEMBERSHIP.freeRentals,
    txs: [
      { id: uid(), at: now, type: "membership", amount: -MEMBERSHIP.price, method, note: "Gói Hội viên 1 tháng" },
      ...s.txs,
    ],
  });
  return { ok: true };
}

export function resetDemo() {
  setState(initialState());
}

// ---------- Hiển thị ----------

export function formatTime(ts: number) {
  return new Date(ts).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
}

export function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  paid: "Chờ lấy đồ",
  picked_up: "Đang thuê",
  returned: "Đã trả",
  cancelled: "Đã hủy",
};

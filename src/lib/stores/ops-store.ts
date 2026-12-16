/**
 * Dữ liệu bảo trì của đội vận hành, lưu trên trình duyệt (localStorage), dùng chung cho mọi tài khoản
 * trên trình duyệt này:
 * - kết quả kiểm tra đồ sau khi khách trả,
 * - phiếu sửa chữa (đồ hỏng tạm ngừng cho thuê),
 * - lần bảo dưỡng gần nhất của từng chiếc đồ,
 * - báo lỗi ngăn tủ (ngăn bị khoá cho tới khi sửa xong).
 */

import { useSyncExternalStore } from "react";

export type InspectionResult = "ok" | "damaged";

export type Inspection = { result: InspectionResult; issue?: RepairIssue; at: number };

export type RepairIssue = "broken" | "missing_part" | "dirty";

export const REPAIR_ISSUES: Record<RepairIssue, { label: string; cost: number }> = {
  broken: { label: "Hỏng, cần sửa", cost: 250_000 },
  missing_part: { label: "Thiếu phụ kiện", cost: 120_000 },
  dirty: { label: "Bẩn, cần vệ sinh lại", cost: 30_000 },
};

export type Repair = {
  id: string;
  stationId: string;
  lockerId: number;
  itemId: string;
  issue: RepairIssue;
  cost: number;
  orderCode: string | null;
  openedAt: number;
  doneAt: number | null;
};

export type FaultReason = "wont_open" | "stuck" | "dirty" | "other";

export const FAULT_REASONS: Record<FaultReason, string> = {
  wont_open: "Ngăn không mở",
  stuck: "Cửa ngăn bị kẹt, không đóng được",
  dirty: "Ngăn bẩn hoặc có mùi",
  other: "Lỗi khác",
};

export type Fault = {
  id: string;
  stationId: string;
  lockerId: number;
  reason: FaultReason;
  /** Ai báo: "khách" kèm mã đơn, hoặc "nhân viên". */
  by: string;
  at: number;
  fixedAt: number | null;
};

type OpsState = {
  version: 1;
  inspections: Record<string, Inspection>;
  repairs: Repair[];
  /** Thời điểm bảo dưỡng gần nhất do nhân viên bấm, theo từng chiếc đồ (khoá trạm:ngăn). */
  services: Record<string, number>;
  faults: Fault[];
};

const KEY = "rentnear-ops-v1";
const HOUR = 3_600_000;

/** Lần mở đầu tiên: có sẵn vài việc đang chờ để tab Bảo trì không trống. */
function initialState(now: number): OpsState {
  return {
    version: 1,
    inspections: {},
    services: {},
    repairs: [
      {
        id: "seed-repair-1",
        stationId: "royal-city",
        lockerId: 33,
        itemId: "loa-keo",
        issue: "broken",
        cost: REPAIR_ISSUES.broken.cost,
        orderCode: "RN5821",
        openedAt: now - 20 * HOUR,
        doneAt: null,
      },
    ],
    faults: [
      { id: "seed-fault-1", stationId: "times-city", lockerId: 14, reason: "stuck", by: "Khách · đơn RN7314", at: now - 3 * HOUR, fixedAt: null },
      { id: "seed-fault-2", stationId: "b1-b6", lockerId: 6, reason: "wont_open", by: "Khách · đơn RN2048", at: now - 26 * HOUR, fixedAt: now - 22 * HOUR },
    ],
  };
}

const SERVER_STATE: OpsState = { version: 1, inspections: {}, repairs: [], services: {}, faults: [] };
let cache: OpsState | null = null;
const listeners = new Set<() => void>();

function read(): OpsState {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      cache = { ...initialState(0), repairs: [], faults: [], ...(JSON.parse(raw) as Partial<OpsState>) };
    } else {
      cache = initialState(Date.now());
      window.localStorage.setItem(KEY, JSON.stringify(cache));
    }
  } catch {
    cache = initialState(Date.now());
  }
  return cache;
}

function setState(next: OpsState) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Bỏ qua.
  }
  listeners.forEach((l) => l());
}

function update(fn: (s: OpsState) => OpsState) {
  setState(fn(read()));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useOps() {
  return useSyncExternalStore(subscribe, read, () => SERVER_STATE);
}

/** Đọc không qua hook (dùng khi tính số đồ còn cho thuê). */
export function readOps(): OpsState {
  if (typeof window === "undefined") return SERVER_STATE;
  return read();
}

export function unitKey(stationId: string, lockerId: number) {
  return `${stationId}:${lockerId}`;
}

export function inspectionKey(orderId: string, lockerId: number) {
  return `${orderId}#${lockerId}`;
}

/** Các ngăn đang tạm ngừng cho thuê tại một trạm, kèm lý do. */
export function blockedLockers(s: OpsState, stationId: string): Map<number, string> {
  const out = new Map<number, string>();
  for (const r of s.repairs) {
    if (r.stationId === stationId && r.doneAt === null) out.set(r.lockerId, `Đang sửa: ${REPAIR_ISSUES[r.issue].label}`);
  }
  for (const f of s.faults) {
    if (f.stationId === stationId && f.fixedAt === null) out.set(f.lockerId, `Ngăn bị khoá: ${FAULT_REASONS[f.reason]}`);
  }
  return out;
}

// ---------- Hành động ----------

function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Khách hoặc nhân viên báo lỗi một ngăn: ngăn bị khoá ngay. */
export function reportFault(stationId: string, lockerId: number, reason: FaultReason, by: string) {
  update((s) => {
    if (s.faults.some((f) => f.stationId === stationId && f.lockerId === lockerId && f.fixedAt === null)) return s;
    return { ...s, faults: [{ id: uid(), stationId, lockerId, reason, by, at: Date.now(), fixedAt: null }, ...s.faults] };
  });
}

export function fixFault(id: string) {
  update((s) => ({ ...s, faults: s.faults.map((f) => (f.id === id ? { ...f, fixedAt: Date.now() } : f)) }));
}

/** Kết quả kiểm tra một món sau khi khách trả. Hỏng thì mở phiếu sửa và tạm ngừng cho thuê chiếc đó. */
export function inspect(
  key: string,
  result: InspectionResult,
  unit: { stationId: string; lockerId: number; itemId: string; orderCode: string },
  issue?: RepairIssue,
) {
  update((s) => {
    const now = Date.now();
    const next: OpsState = { ...s, inspections: { ...s.inspections, [key]: { result, issue, at: now } } };
    if (result === "damaged" && issue) {
      next.repairs = [
        {
          id: uid(),
          ...unit,
          issue,
          cost: REPAIR_ISSUES[issue].cost,
          openedAt: now,
          doneAt: null,
        },
        ...s.repairs,
      ];
    }
    return next;
  });
}

export function finishRepair(id: string) {
  update((s) => ({ ...s, repairs: s.repairs.map((r) => (r.id === id ? { ...r, doneAt: Date.now() } : r)) }));
}

export function markServiced(stationId: string, lockerId: number) {
  update((s) => ({ ...s, services: { ...s.services, [unitKey(stationId, lockerId)]: Date.now() } }));
}

export function resetOps() {
  setState(initialState(Date.now()));
}
